import { useMemo, useState } from 'react';
import { useAttendance } from '../context/AttendanceContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { AttendanceStatus, ClassName } from '../types';
import {
  filterWorkingRecords,
  getClassMonthlyAverage,
  getStudentSummary,
} from '../utils/attendanceStats';
import {
  formatDisplayDate,
  formatMonthLabel,
  formatShortDate,
  getCurrentYearMonth,
  getNonWorkingDayInfo,
  getTodayISO,
} from '../utils/dateUtils';
import { downloadCsv } from '../utils/exportCsv';
import { triggerPrintPdf } from '../utils/exportPdf';
import { getAccessibleClasses } from '../utils/permissions';
import styles from './Reports.module.css';

type ReportTab = 'daily' | 'classwise' | 'monthly' | 'student';

export function Reports() {
  const { currentUser } = useAuth();
  const { students, attendanceRecords, holidays, getStudentsByClass } =
    useAttendance();
  const { showToast } = useToast();

  const accessibleClasses = useMemo(
    () => getAccessibleClasses(currentUser),
    [currentUser],
  );
  const [activeTab, setActiveTab] = useState<ReportTab>('monthly');
  const [selectedClass, setSelectedClass] = useState<ClassName>(
    () => accessibleClasses[0] ?? 'Class 1',
  );
  const [selectedDate, setSelectedDate] = useState<string>(getTodayISO());
  const [selectedMonth, setSelectedMonth] = useState<string>(
    getCurrentYearMonth(),
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');

  const effectiveClass = accessibleClasses.includes(selectedClass)
    ? selectedClass
    : (accessibleClasses[0] ?? 'Class 1');

  const classStudents = useMemo(
    () => getStudentsByClass(effectiveClass),
    [getStudentsByClass, effectiveClass],
  );

  // Daily report data
  const dailyRecord = useMemo(
    () =>
      attendanceRecords.find(
        (entry) =>
          entry.className === effectiveClass && entry.date === selectedDate,
      ),
    [attendanceRecords, effectiveClass, selectedDate],
  );
  const dailyNonWorking = getNonWorkingDayInfo(selectedDate, holidays);

  // Class-wise monthly comparison
  const classwiseRows = useMemo(
    () =>
      accessibleClasses.map((cls) => {
        const roster = students.filter((s) => s.className === cls);
        const monthly = getClassMonthlyAverage(
          cls,
          selectedMonth,
          students,
          attendanceRecords,
          holidays,
        );
        const flagged = roster.filter(
          (s) =>
            getStudentSummary(
              s.id,
              cls,
              attendanceRecords,
              holidays,
              selectedMonth,
            ).isLowAttendance,
        ).length;
        return {
          className: cls,
          strength: roster.length,
          workingDays: monthly.workingDays,
          averagePercentage: monthly.averagePercentage,
          flaggedCount: flagged,
        };
      }),
    [accessibleClasses, students, attendanceRecords, holidays, selectedMonth],
  );

  // Monthly matrix working dates (Sundays and holidays excluded)
  const monthlyWorkingRecords = useMemo(
    () =>
      filterWorkingRecords(attendanceRecords, holidays)
        .filter(
          (entry) =>
            entry.className === effectiveClass &&
            entry.date.startsWith(selectedMonth),
        )
        .sort((a, b) => a.date.localeCompare(b.date)),
    [attendanceRecords, holidays, effectiveClass, selectedMonth],
  );

  // Declared holidays within selected month for clear exclusion note
  const monthHolidays = useMemo(
    () => holidays.filter((h) => h.date.startsWith(selectedMonth)),
    [holidays, selectedMonth],
  );

  // Student search strictly scoped to user's accessible classes
  const searchableStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students
      .filter((s) => accessibleClasses.includes(s.className))
      .filter((s) => {
        if (!q) return true;
        return (
          s.name.toLowerCase().includes(q) ||
          String(s.rollNumber).includes(q) ||
          s.className.toLowerCase().includes(q)
        );
      })
      .sort((a, b) =>
        a.className === b.className
          ? a.rollNumber - b.rollNumber
          : a.className.localeCompare(b.className),
      );
  }, [students, accessibleClasses, searchQuery]);

  const activeStudent = useMemo(() => {
    const found = searchableStudents.find((s) => s.id === selectedStudentId);
    return found ?? searchableStudents[0];
  }, [searchableStudents, selectedStudentId]);

  const activeStudentSummary = useMemo(() => {
    if (!activeStudent) return null;
    return getStudentSummary(
      activeStudent.id,
      activeStudent.className,
      attendanceRecords,
      holidays,
    );
  }, [activeStudent, attendanceRecords, holidays]);

  const handleExportCsv = () => {
    if (activeTab === 'daily') {
      if (!dailyRecord) {
        showToast('No attendance record found for selected date.', 'warning');
        return;
      }
      downloadCsv(
        `UPS_${effectiveClass.replace(/\s+/g, '_')}_${selectedDate}.csv`,
        ['Roll No', 'Student Name', 'Class', 'Date', 'Status', 'Parent Phone'],
        classStudents.map((s) => [
          s.rollNumber,
          s.name,
          s.className,
          selectedDate,
          dailyRecord.records[s.id] ?? '—',
          s.parentPhone,
        ]),
      );
      showToast('Daily report exported as CSV.', 'success');
      return;
    }

    if (activeTab === 'classwise') {
      downloadCsv(
        `UPS_Classwise_${selectedMonth}.csv`,
        ['Class', 'Students', 'Working Days', 'Average %', 'Below 75%'],
        classwiseRows.map((row) => [
          row.className,
          row.strength,
          row.workingDays,
          `${row.averagePercentage}%`,
          row.flaggedCount,
        ]),
      );
      showToast('Class-wise report exported as CSV.', 'success');
      return;
    }

    if (activeTab === 'monthly') {
      const dateHeaders = monthlyWorkingRecords.map((r) => formatShortDate(r.date));
      const rows = classStudents.map((student) => {
        const summary = getStudentSummary(
          student.id,
          effectiveClass,
          attendanceRecords,
          holidays,
          selectedMonth,
        );
        const dayCells = monthlyWorkingRecords.map(
          (r) => r.records[student.id] ?? '—',
        );
        return [
          student.rollNumber,
          student.name,
          ...dayCells,
          summary.totalWorkingDays,
          summary.presentDays,
          summary.absentDays,
          summary.leaveDays,
          `${summary.percentage}%`,
        ];
      });
      downloadCsv(
        `UPS_${effectiveClass.replace(/\s+/g, '_')}_${selectedMonth}.csv`,
        [
          'Roll No',
          'Student Name',
          ...dateHeaders,
          'Working Days',
          'P',
          'A',
          'L',
          'Attendance %',
        ],
        rows,
      );
      showToast('Monthly matrix exported as CSV.', 'success');
      return;
    }

    if (activeStudent && activeStudentSummary) {
      downloadCsv(
        `UPS_Student_${activeStudent.name.replace(/\s+/g, '_')}.csv`,
        ['Date', 'Status'],
        activeStudentSummary.entries.map((e) => [e.date, e.status]),
      );
      showToast('Student history exported as CSV.', 'success');
    }
  };

  const handlePrintPdf = () => {
    triggerPrintPdf(
      `Unique Public School — ${activeTab.toUpperCase()} Report`,
    );
  };

  const statusClass = (status?: AttendanceStatus) => {
    if (status === 'P') return styles.codeP;
    if (status === 'A') return styles.codeA;
    if (status === 'L') return styles.codeL;
    return '';
  };

  return (
    <div className={styles.page}>
      <div className={`${styles.headerRow} no-print`}>
        <div className={styles.titleGroup}>
          <h1 className={styles.title}>Reports &amp; Exports</h1>
          <span className={styles.titleIcon} aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 16V10" />
              <path d="M10 16V4" />
              <path d="M16 16V7" />
              <path d="M2.5 16.5H17.5" />
            </svg>
          </span>
        </div>
        <div className={styles.exportRow}>
          <button
            type="button"
            className={styles.btnSecondary}
            onClick={handleExportCsv}
          >
            Export Excel (CSV)
          </button>
          <button
            type="button"
            className={styles.btnPrimary}
            onClick={handlePrintPdf}
          >
            Download PDF
          </button>
        </div>
      </div>

      <div className={`${styles.tabBar} no-print`}>
        <div className={styles.tabs} role="tablist" aria-label="Report Views">
          {(
            [
              ['daily', 'Date-wise'],
              ['classwise', 'Class-wise'],
              ['monthly', 'Monthly Matrix'],
              ['student', 'Student Search'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={activeTab === id}
              className={`${styles.tab} ${activeTab === id ? styles.tabActive : ''}`}
              onClick={() => setActiveTab(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {activeTab !== 'student' && (
        <div className={`${styles.controls} no-print`}>
          {activeTab !== 'classwise' && (
            <div className={styles.field}>
              <label htmlFor="report-class" className={styles.label}>
                Class
              </label>
              <select
                id="report-class"
                className={styles.input}
                value={effectiveClass}
                onChange={(event) =>
                  setSelectedClass(event.target.value as ClassName)
                }
              >
                {accessibleClasses.map((cls) => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>
            </div>
          )}

          {activeTab === 'daily' ? (
            <div className={styles.field}>
              <label htmlFor="report-date" className={styles.label}>
                Date
              </label>
              <input
                id="report-date"
                type="date"
                className={styles.input}
                value={selectedDate}
                onChange={(event) => setSelectedDate(event.target.value)}
              />
            </div>
          ) : (
            <div className={styles.field}>
              <label htmlFor="report-month" className={styles.label}>
                Month
              </label>
              <input
                id="report-month"
                type="month"
                className={styles.input}
                value={selectedMonth}
                onChange={(event) => setSelectedMonth(event.target.value)}
              />
            </div>
          )}
        </div>
      )}

      <div className="print-area">
        <div className={`${styles.printHeading} print-only`}>
          <strong>UNIQUE PUBLIC SCHOOL</strong> — Attendance Management System
          <br />
          <span>
            Report: {activeTab.toUpperCase()} |{' '}
            {activeTab === 'daily'
              ? `${effectiveClass} | ${formatDisplayDate(selectedDate)}`
              : activeTab === 'classwise'
                ? formatMonthLabel(selectedMonth)
                : `${effectiveClass} | ${formatMonthLabel(selectedMonth)}`}
          </span>
        </div>

        {activeTab === 'daily' && (
          <div key="daily" className={styles.tabStage}>
          <section className={styles.panel}>
            <div className={styles.panelHeader}>
              <h3 className={styles.panelTitle}>
                {effectiveClass} — {formatDisplayDate(selectedDate)}
              </h3>
              <span className={styles.panelMeta}>
                {dailyNonWorking.isNonWorking
                  ? `Non-working day: ${dailyNonWorking.label}`
                  : dailyRecord
                    ? `Marked by ${dailyRecord.markedBy}`
                    : 'Not marked'}
              </span>
            </div>

            {!dailyRecord ? (
              <p className={styles.emptyState}>
                No attendance record exists for {effectiveClass} on{' '}
                {formatDisplayDate(selectedDate)}.
              </p>
            ) : (
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Roll No.</th>
                      <th>Student Name</th>
                      <th>Status</th>
                      <th>Parent Phone</th>
                    </tr>
                  </thead>
                  <tbody>
                    {classStudents.map((student) => {
                      const status = dailyRecord.records[student.id];
                      return (
                        <tr key={student.id}>
                          <td className={styles.numCell}>
                            {String(student.rollNumber).padStart(2, '0')}
                          </td>
                          <td>{student.name}</td>
                          <td
                            className={`${styles.codeCell} ${statusClass(status)}`}
                          >
                            {status ?? '—'}
                          </td>
                          <td className="mono">{student.parentPhone}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
          </div>
        )}

        {activeTab === 'classwise' && (
          <div key="classwise" className={styles.tabStage}>
          <section className={styles.panel}>
            <div className={styles.panelHeader}>
              <h3 className={styles.panelTitle}>
                Class-wise Summary — {formatMonthLabel(selectedMonth)}
              </h3>
              <span className={styles.panelMeta}>
                Sundays &amp; holidays excluded
              </span>
            </div>

            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Class</th>
                    <th className={styles.numCell}>Students</th>
                    <th className={styles.numCell}>Working Days</th>
                    <th className={styles.numCell}>Avg Attendance %</th>
                    <th className={styles.numCell}>Below 75%</th>
                  </tr>
                </thead>
                <tbody>
                  {classwiseRows.map((row) => (
                    <tr key={row.className}>
                      <td style={{ fontWeight: 600, color: 'var(--color-brand-primary)' }}>
                        {row.className}
                      </td>
                      <td className={styles.numCell}>{row.strength}</td>
                      <td className={styles.numCell}>{row.workingDays}</td>
                      <td className={styles.numCell}>
                        {row.workingDays > 0 ? (
                          <span
                            className={
                              row.averagePercentage < 75
                                ? styles.badgeLow
                                : styles.badgeOk
                            }
                          >
                            {row.averagePercentage}%
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className={styles.numCell}>
                        {row.flaggedCount > 0 ? (
                          <span className={styles.badgeLow}>
                            {row.flaggedCount}
                          </span>
                        ) : (
                          '0'
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
          </div>
        )}

        {activeTab === 'monthly' && (
          <div key="monthly" className={styles.tabStage}>
          <section className={styles.panel}>
            <div className={styles.panelHeader}>
              <h3 className={styles.panelTitle}>
                {effectiveClass} — {formatMonthLabel(selectedMonth)} Matrix
              </h3>
              <span className={styles.panelMeta}>
                {monthlyWorkingRecords.length} working days
                {monthHolidays.length > 0
                  ? ` · Excluded: ${monthHolidays.map((h) => `${formatShortDate(h.date)} (${h.reason})`).join(', ')}`
                  : ''}
              </span>
            </div>

            {monthlyWorkingRecords.length === 0 ? (
              <p className={styles.emptyState}>
                No working-day attendance records found for{' '}
                {formatMonthLabel(selectedMonth)}.
              </p>
            ) : (
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Roll</th>
                      <th>Student</th>
                      {monthlyWorkingRecords.map((rec) => (
                        <th key={rec.date} className={styles.numCell}>
                          {rec.date.slice(8, 10)}
                        </th>
                      ))}
                      <th className={styles.numCell}>P</th>
                      <th className={styles.numCell}>A</th>
                      <th className={styles.numCell}>L</th>
                      <th className={styles.numCell}>%</th>
                    </tr>
                  </thead>
                  <tbody>
                    {classStudents.map((student) => {
                      const summary = getStudentSummary(
                        student.id,
                        effectiveClass,
                        attendanceRecords,
                        holidays,
                        selectedMonth,
                      );
                      return (
                        <tr key={student.id}>
                          <td className={styles.numCell}>
                            {String(student.rollNumber).padStart(2, '0')}
                          </td>
                          <td>{student.name}</td>
                          {monthlyWorkingRecords.map((rec) => {
                            const st = rec.records[student.id];
                            return (
                              <td
                                key={rec.date}
                                className={`${styles.codeCell} ${statusClass(st)}`}
                              >
                                {st ?? '—'}
                              </td>
                            );
                          })}
                          <td className={styles.numCell}>{summary.presentDays}</td>
                          <td className={styles.numCell}>{summary.absentDays}</td>
                          <td className={styles.numCell}>{summary.leaveDays}</td>
                          <td className={styles.numCell}>
                            <span
                              className={
                                summary.isLowAttendance
                                  ? styles.badgeLow
                                  : styles.badgeOk
                              }
                            >
                              {summary.percentage}%
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
          </div>
        )}

        {activeTab === 'student' && (
          <div key="student" className={`${styles.studentGrid} ${styles.tabStage}`}>
            <section className={`${styles.panel} no-print`}>
              <div className={styles.panelHeader}>
                <h3 className={styles.panelTitle}>Search Student</h3>
              </div>
              <div style={{ padding: '12px' }}>
                <input
                  type="search"
                  className={styles.input}
                  style={{ width: '100%' }}
                  placeholder="Name, roll number, or class..."
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                />
              </div>
              <div style={{ maxHeight: '420px', overflowY: 'auto' }}>
                {searchableStudents.map((student) => (
                  <button
                    key={student.id}
                    type="button"
                    className={`${styles.studentBtn} ${
                      activeStudent?.id === student.id
                        ? styles.studentSelected
                        : ''
                    }`}
                    onClick={() => setSelectedStudentId(student.id)}
                  >
                    <span>
                      <strong>{student.name}</strong>
                      <br />
                      <small className="mono">
                        {student.className} · Roll{' '}
                        {String(student.rollNumber).padStart(2, '0')}
                      </small>
                    </span>
                  </button>
                ))}
              </div>
            </section>

            <section className={styles.panel}>
              {!activeStudent || !activeStudentSummary ? (
                <p className={styles.emptyState}>
                  Select a student to inspect their attendance history.
                </p>
              ) : (
                <>
                  <div className={styles.panelHeader}>
                    <div>
                      <h3 className={styles.panelTitle}>{activeStudent.name}</h3>
                      <span className={styles.panelMeta}>
                        {activeStudent.className} · Roll{' '}
                        {String(activeStudent.rollNumber).padStart(2, '0')} ·{' '}
                        {activeStudent.parentPhone}
                      </span>
                    </div>
                    <span
                      className={
                        activeStudentSummary.isLowAttendance
                          ? styles.badgeLow
                          : styles.badgeOk
                      }
                    >
                      {activeStudentSummary.percentage}% (
                      {activeStudentSummary.presentDays}/
                      {activeStudentSummary.totalWorkingDays})
                    </span>
                  </div>

                  <div className={styles.tableWrap}>
                    <table className={styles.table}>
                      <thead>
                        <tr>
                          <th>Date</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[...activeStudentSummary.entries]
                          .reverse()
                          .map((entry) => (
                            <tr key={entry.date}>
                              <td>{formatDisplayDate(entry.date)}</td>
                              <td
                                className={`${styles.codeCell} ${statusClass(entry.status)}`}
                              >
                                {entry.status === 'P'
                                  ? 'Present (P)'
                                  : entry.status === 'A'
                                    ? 'Absent (A)'
                                    : 'Leave (L)'}
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
