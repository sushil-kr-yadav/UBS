import { KPICard } from '../components/KPICard';
import { useAttendance } from '../context/AttendanceContext';
import { useToast } from '../context/ToastContext';
import { CLASS_NAMES, type ClassName, type PageId } from '../types';
import {
  calculatePercentage,
  getClassDailySummary,
  getStudentSummary,
} from '../utils/attendanceStats';
import {
  formatLongDate,
  getNonWorkingDayInfo,
  getTodayISO,
} from '../utils/dateUtils';
import styles from './Dashboard.module.css';

interface AdminDashboardProps {
  onNavigate: (
    page: PageId,
    options?: { className?: ClassName; date?: string },
  ) => void;
  searchQuery?: string;
}

export function AdminDashboard({
  onNavigate,
  searchQuery = '',
}: AdminDashboardProps) {
  const { students, teachers, attendanceRecords, holidays, setAttendanceLock } =
    useAttendance();
  const { showToast } = useToast();
  const todayISO = getTodayISO();
  const nonWorking = getNonWorkingDayInfo(todayISO, holidays);

  const getTeacherName = (className: ClassName): string => {
    const match = teachers.find((t) => t.assignedClasses.includes(className));
    return match ? match.name : 'Unassigned';
  };

  const classSummaries = CLASS_NAMES.map((className) => ({
    ...getClassDailySummary(className, todayISO, students, attendanceRecords),
    teacherName: getTeacherName(className),
  }));

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredSummaries = normalizedQuery
    ? classSummaries.filter(
        (row) =>
          row.className.toLowerCase().includes(normalizedQuery) ||
          row.teacherName.toLowerCase().includes(normalizedQuery),
      )
    : classSummaries;

  const markedClasses = classSummaries.filter((c) => c.isMarked).length;
  const lockedClasses = classSummaries.filter((c) => c.isLocked).length;
  const pendingClasses = CLASS_NAMES.length - markedClasses;
  const totalPresent = classSummaries.reduce((sum, c) => sum + c.presentCount, 0);
  const totalAbsent = classSummaries.reduce((sum, c) => sum + c.absentCount, 0);
  const totalLeave = classSummaries.reduce((sum, c) => sum + c.leaveCount, 0);
  const totalMarkedStudents = totalPresent + totalAbsent + totalLeave;
  const overallPercent = calculatePercentage(totalPresent, totalMarkedStudents);

  const lowAttendanceStudents = students
    .map((student) => ({
      student,
      summary: getStudentSummary(
        student.id,
        student.className,
        attendanceRecords,
        holidays,
      ),
    }))
    .filter((entry) => entry.summary.isLowAttendance)
    .filter((entry) =>
      normalizedQuery
        ? entry.student.name.toLowerCase().includes(normalizedQuery) ||
          entry.student.className.toLowerCase().includes(normalizedQuery) ||
          String(entry.student.rollNumber).includes(normalizedQuery)
        : true,
    )
    .sort((a, b) => a.summary.percentage - b.summary.percentage);

  const handleToggleLock = (className: ClassName, currentLocked: boolean) => {
    const result = setAttendanceLock(className, todayISO, !currentLocked);
    if (!result.ok) {
      showToast(result.error ?? 'Could not update lock status.', 'error');
      return;
    }
    showToast(
      `${className} attendance ${!currentLocked ? 'locked' : 'unlocked'} for today.`,
      'success',
    );
  };

  return (
    <div className={styles.page}>
      <div className={styles.headerRow}>
        <div className={styles.titleGroup}>
          <h1 className={styles.title}>Admin Dashboard</h1>
          <span className={styles.titleIcon} aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 16V10" />
              <path d="M10 16V4" />
              <path d="M16 16V7" />
              <path d="M2.5 16.5H17.5" />
            </svg>
          </span>
          <span className={styles.subtitle}>{formatLongDate(todayISO)}</span>
        </div>

        <div className={styles.chipGroup}>
          <span className={`${styles.badge} ${styles.badgeMarked}`}>
            {markedClasses} Marked
          </span>
          <span className={`${styles.badge} ${styles.badgeLocked}`}>
            {lockedClasses} Locked
          </span>
          <span className={`${styles.badge} ${styles.badgePending}`}>
            {pendingClasses} Pending
          </span>
        </div>
      </div>

      {nonWorking.isNonWorking && (
        <div className={styles.notice}>
          Today is marked as a non-working day ({nonWorking.label}). It is
          automatically excluded from working-day totals and percentage
          calculations.
        </div>
      )}

      <section aria-label="Daily Attendance Summary">
        <h2 className={styles.sectionLabel}>Quick Summary</h2>
        <div className={styles.kpiGrid}>
          <KPICard
            label="Daily Attendance"
            value={`${overallPercent}%`}
            variant="hero"
            hint={`${markedClasses} of ${CLASS_NAMES.length} classes marked`}
            icon={
              <svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 13L7.5 8.5L11 12L17 6" />
                <path d="M13 6H17V10" />
              </svg>
            }
          />
          <KPICard
            label="Total Students"
            value={students.length}
            hint="Nursery to Class 8"
            icon={
              <svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M2.5 8L10 4L17.5 8L10 12L2.5 8Z" />
                <path d="M5.5 9.8V14C5.5 15.2 7.5 16 10 16C12.5 16 14.5 15.2 14.5 14V9.8" />
              </svg>
            }
          />
          <KPICard
            label="Present (P)"
            value={String(totalPresent).padStart(2, '0')}
            variant="present"
            hint="Across marked classes"
            icon={
              <svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="10" cy="10" r="7.5" />
                <path d="M6.8 10.2L9 12.4L13.4 8" />
              </svg>
            }
          />
          <KPICard
            label="Absent (A)"
            value={String(totalAbsent).padStart(2, '0')}
            variant="absent"
            hint="Unexcused today"
            icon={
              <svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="10" cy="10" r="7.5" />
                <path d="M7.5 7.5L12.5 12.5" />
                <path d="M12.5 7.5L7.5 12.5" />
              </svg>
            }
          />
          <KPICard
            label="Leave (L)"
            value={String(totalLeave).padStart(2, '0')}
            variant="leave"
            hint="Approved leave"
            icon={
              <svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="4" width="14" height="13" rx="1.5" />
                <path d="M7 2.5V5.5" />
                <path d="M13 2.5V5.5" />
                <path d="M7 10.5H13" />
                <path d="M7 13.5H10.5" />
              </svg>
            }
          />
        </div>
      </section>

      <section className={styles.panel} aria-labelledby="class-status-heading">
        <div className={styles.panelHeader}>
          <h2 id="class-status-heading" className={styles.panelTitle}>
            All Classes — Roll Call Status
          </h2>
          <span className={styles.panelMeta}>Nursery through Class 8th</span>
        </div>

        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Class</th>
                <th>Class Teacher</th>
                <th className={styles.alignRight}>Strength</th>
                <th>Status</th>
                <th className={styles.alignRight}>P</th>
                <th className={styles.alignRight}>A</th>
                <th className={styles.alignRight}>L</th>
                <th className={styles.alignRight}>Daily %</th>
                <th className={styles.alignRight}>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredSummaries.map((row) => (
                <tr key={row.className}>
                  <td className={styles.className}>{row.className}</td>
                  <td className={styles.teacherCell}>{row.teacherName}</td>
                  <td className={`${styles.numCell} ${styles.alignRight}`}>
                    {row.totalStudents}
                  </td>
                  <td>
                    {row.isMarked ? (
                      <div className={styles.actionsCell}>
                        <span
                          className={`${styles.badge} ${
                            row.isLocked
                              ? styles.badgeLocked
                              : styles.badgeMarked
                          }`}
                        >
                          {row.isLocked ? 'Locked' : 'Marked'}
                        </span>
                      </div>
                    ) : (
                      <span className={`${styles.badge} ${styles.badgePending}`}>
                        Pending
                      </span>
                    )}
                  </td>
                  <td
                    className={`${styles.numCell} ${styles.alignRight} ${row.isMarked ? styles.numP : ''}`}
                  >
                    {row.isMarked ? row.presentCount : '—'}
                  </td>
                  <td
                    className={`${styles.numCell} ${styles.alignRight} ${row.isMarked ? styles.numA : ''}`}
                  >
                    {row.isMarked ? row.absentCount : '—'}
                  </td>
                  <td
                    className={`${styles.numCell} ${styles.alignRight} ${row.isMarked ? styles.numL : ''}`}
                  >
                    {row.isMarked ? row.leaveCount : '—'}
                  </td>
                  <td className={`${styles.numCell} ${styles.alignRight}`}>
                    {row.isMarked ? `${row.percentage.toFixed(1)}%` : '—'}
                  </td>
                  <td className={styles.alignRight}>
                    <div className={styles.actionsCell}>
                      <button
                        type="button"
                        className={
                          row.isMarked ? styles.btnSecondary : styles.btnPrimary
                        }
                        onClick={() =>
                          onNavigate('mark-attendance', {
                            className: row.className,
                            date: todayISO,
                          })
                        }
                      >
                        {row.isMarked ? 'Edit' : 'Take'}
                      </button>
                      {row.isMarked && (
                        <button
                          type="button"
                          className={styles.btnSecondary}
                          onClick={() =>
                            handleToggleLock(row.className, row.isLocked)
                          }
                        >
                          {row.isLocked ? 'Unlock' : 'Lock'}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className={styles.panel} aria-labelledby="low-att-heading">
        <div className={styles.panelHeader}>
          <h2 id="low-att-heading" className={styles.panelTitle}>
            Low Attendance Watchlist (Below 75%)
          </h2>
          <span className={styles.panelMeta}>
            {lowAttendanceStudents.length} flagged
          </span>
        </div>

        {lowAttendanceStudents.length === 0 ? (
          <p className={styles.emptyState}>
            No students below the 75% attendance threshold.
          </p>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Class</th>
                  <th className={styles.alignRight}>Roll No.</th>
                  <th className={styles.alignRight}>Present / Working</th>
                  <th className={styles.alignRight}>Attendance %</th>
                  <th>Parent Phone (Ref)</th>
                </tr>
              </thead>
              <tbody>
                {lowAttendanceStudents.map(({ student, summary }) => (
                  <tr key={student.id}>
                    <td className={styles.className}>{student.name}</td>
                    <td>{student.className}</td>
                    <td className={`${styles.numCell} ${styles.alignRight}`}>
                      {String(student.rollNumber).padStart(2, '0')}
                    </td>
                    <td className={`${styles.numCell} ${styles.alignRight}`}>
                      {summary.presentDays} / {summary.totalWorkingDays}
                    </td>
                    <td className={styles.alignRight}>
                      <span className={`${styles.badge} ${styles.badgeDanger}`}>
                        {summary.percentage}%
                      </span>
                    </td>
                    <td className={styles.numCell}>{student.parentPhone}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
