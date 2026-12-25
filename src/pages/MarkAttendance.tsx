import { useMemo, useState } from 'react';
import { Modal } from '../components/Modal';
import { useAttendance } from '../context/AttendanceContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { AttendanceStatus, ClassName } from '../types';
import { getClassMonthlyAverage } from '../utils/attendanceStats';
import {
  formatDisplayDate,
  formatTimestamp,
  getCurrentYearMonth,
  getNonWorkingDayInfo,
  getTodayISO,
} from '../utils/dateUtils';
import {
  canEditAttendanceRecord,
  canUnlockAttendance,
  getAccessibleClasses,
} from '../utils/permissions';
import styles from './MarkAttendance.module.css';

interface MarkAttendanceProps {
  initialClass?: ClassName;
  initialDate?: string;
}

export function MarkAttendance({
  initialClass,
  initialDate,
}: MarkAttendanceProps) {
  const { currentUser } = useAuth();
  const {
    students,
    attendanceRecords,
    holidays,
    getStudentsByClass,
    getAttendanceForClassDate,
    saveDailyAttendance,
    setAttendanceLock,
  } = useAttendance();
  const { showToast } = useToast();

  const accessibleClasses = useMemo(
    () => getAccessibleClasses(currentUser),
    [currentUser],
  );
  const todayISO = getTodayISO();

  const [selectedClass, setSelectedClass] = useState<ClassName>(() => {
    if (initialClass && accessibleClasses.includes(initialClass)) {
      return initialClass;
    }
    return accessibleClasses[0] ?? 'Class 1';
  });
  const [selectedDate, setSelectedDate] = useState<string>(
    initialDate ?? todayISO,
  );
  const [draftOverrides, setDraftOverrides] = useState<
    Record<string, Record<string, AttendanceStatus>>
  >({});
  const [confirmOverwriteOpen, setConfirmOverwriteOpen] = useState(false);

  const effectiveClass = accessibleClasses.includes(selectedClass)
    ? selectedClass
    : (accessibleClasses[0] ?? 'Class 1');

  const classStudents = useMemo(
    () => getStudentsByClass(effectiveClass),
    [getStudentsByClass, effectiveClass],
  );
  const existingRecord = useMemo(
    () => getAttendanceForClassDate(effectiveClass, selectedDate),
    [getAttendanceForClassDate, effectiveClass, selectedDate],
  );
  const monthlyAvg = useMemo(
    () =>
      getClassMonthlyAverage(
        effectiveClass,
        selectedDate.slice(0, 7) || getCurrentYearMonth(),
        students,
        attendanceRecords,
        holidays,
      ),
    [effectiveClass, selectedDate, students, attendanceRecords, holidays],
  );

  const draftKey = `${effectiveClass}|${selectedDate}`;
  const currentOverrides = draftOverrides[draftKey];

  // 1-Minute Rule UX: default all students to Present ('P') when no record exists
  const resolvedDraft = useMemo(() => {
    const result: Record<string, AttendanceStatus> = {};
    for (const student of classStudents) {
      result[student.id] =
        currentOverrides?.[student.id] ??
        existingRecord?.records[student.id] ??
        'P';
    }
    return result;
  }, [classStudents, currentOverrides, existingRecord]);

  const editPermission = canEditAttendanceRecord(
    currentUser,
    effectiveClass,
    selectedDate,
    existingRecord,
    todayISO,
  );
  const isReadOnly = !editPermission.allowed;
  const nonWorking = getNonWorkingDayInfo(selectedDate, holidays);
  const isAdmin = canUnlockAttendance(currentUser);

  const counts = useMemo(() => {
    let present = 0;
    let absent = 0;
    let leave = 0;
    for (const student of classStudents) {
      const status = resolvedDraft[student.id] ?? 'P';
      if (status === 'P') present += 1;
      else if (status === 'A') absent += 1;
      else leave += 1;
    }
    return { present, absent, leave, total: classStudents.length };
  }, [classStudents, resolvedDraft]);

  const clearDraftForCurrent = () => {
    setDraftOverrides((prev) => {
      if (!(draftKey in prev)) return prev;
      const next = { ...prev };
      delete next[draftKey];
      return next;
    });
  };

  const handleSetStatus = (studentId: string, status: AttendanceStatus) => {
    if (isReadOnly) return;
    setDraftOverrides((prev) => ({
      ...prev,
      [draftKey]: {
        ...(prev[draftKey] ?? resolvedDraft),
        [studentId]: status,
      },
    }));
  };

  const handleMarkAllPresent = () => {
    if (isReadOnly) return;
    const allPresent: Record<string, AttendanceStatus> = {};
    for (const student of classStudents) {
      allPresent[student.id] = 'P';
    }
    setDraftOverrides((prev) => ({ ...prev, [draftKey]: allPresent }));
    showToast('All students reset to Present (P).', 'info');
  };

  const performSave = () => {
    const result = saveDailyAttendance({
      date: selectedDate,
      className: effectiveClass,
      records: resolvedDraft,
    });
    setConfirmOverwriteOpen(false);
    if (!result.ok) {
      showToast(result.error ?? 'Failed to save attendance.', 'error');
      return;
    }
    clearDraftForCurrent();
    showToast(
      currentUser?.role === 'teacher'
        ? `Attendance saved and locked for ${effectiveClass} (${formatDisplayDate(selectedDate)}).`
        : `Attendance saved for ${effectiveClass} (${formatDisplayDate(selectedDate)}).`,
      'success',
    );
  };

  const handleSaveClick = () => {
    if (isReadOnly) return;
    if (existingRecord) {
      setConfirmOverwriteOpen(true);
      return;
    }
    performSave();
  };

  const handleToggleLock = () => {
    if (!existingRecord) return;
    const nextLock = !existingRecord.isLocked;
    const result = setAttendanceLock(effectiveClass, selectedDate, nextLock);
    if (!result.ok) {
      showToast(result.error ?? 'Unable to update lock state.', 'error');
      return;
    }
    showToast(
      `Record ${nextLock ? 'locked' : 'unlocked'} for ${effectiveClass}.`,
      'success',
    );
  };

  if (accessibleClasses.length === 0) {
    return (
      <section className={styles.rosterCard}>
        <p className={styles.emptyState}>
          No classes are assigned to your account. Contact the Admin.
        </p>
      </section>
    );
  }

  return (
    <div className={styles.page}>
      <section
        className={styles.overviewCard}
        aria-label="Assigned class roll call overview"
      >
        <div className={styles.overviewTop}>
          <div>
            <h2 className={styles.title}>{effectiveClass} · Roll Call</h2>
            <p className={styles.subtitle}>
              {formatDisplayDate(selectedDate)} · {counts.total} Students ·
              Defaults to Present (P)
            </p>
          </div>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            <span
              className={`${styles.statusBadge} ${
                existingRecord ? styles.badgeMarked : styles.badgePending
              }`}
            >
              {existingRecord ? 'Submitted' : 'Pending'}
            </span>
            {existingRecord?.isLocked && (
              <span className={`${styles.statusBadge} ${styles.badgeLocked}`}>
                Locked
              </span>
            )}
          </div>
        </div>

        <div className={styles.summaryStrip}>
          <div className={`${styles.summaryItem} ${styles.itemP}`}>
            <span className={styles.summaryLabel}>Present</span>
            <span className={`${styles.summaryVal} ${styles.valP}`}>
              {counts.present}
            </span>
          </div>
          <div className={`${styles.summaryItem} ${styles.itemA}`}>
            <span className={styles.summaryLabel}>Absent</span>
            <span className={`${styles.summaryVal} ${styles.valA}`}>
              {counts.absent}
            </span>
          </div>
          <div className={`${styles.summaryItem} ${styles.itemL}`}>
            <span className={styles.summaryLabel}>Leave</span>
            <span className={`${styles.summaryVal} ${styles.valL}`}>
              {counts.leave}
            </span>
          </div>
          <div className={`${styles.summaryItem} ${styles.itemAvg}`}>
            <span className={styles.summaryLabel}>Month Avg</span>
            <span className={`${styles.summaryVal} ${styles.valAvg}`}>
              {monthlyAvg.workingDays > 0
                ? `${monthlyAvg.averagePercentage}%`
                : '—'}
            </span>
          </div>
        </div>

        <div className={styles.controls}>
          <div className={styles.field}>
            <label htmlFor="mark-class" className={styles.label}>
              Class
            </label>
            <select
              id="mark-class"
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

          <div className={styles.field}>
            <label htmlFor="mark-date" className={styles.label}>
              Date
            </label>
            <input
              id="mark-date"
              type="date"
              className={styles.input}
              value={selectedDate}
              onChange={(event) => setSelectedDate(event.target.value)}
            />
          </div>

          <div className={styles.controlsRight}>
            <button
              type="button"
              className={styles.btnSecondary}
              disabled={isReadOnly}
              onClick={handleMarkAllPresent}
            >
              Mark All Present
            </button>
            {isAdmin && existingRecord && (
              <button
                type="button"
                className={styles.btnSecondary}
                onClick={handleToggleLock}
              >
                {existingRecord.isLocked ? 'Unlock Record' : 'Lock Record'}
              </button>
            )}
          </div>
        </div>

        <div
          className={styles.lockNote}
          role={isReadOnly ? 'alert' : 'note'}
        >
          <svg
            width="15"
            height="15"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            style={{ flexShrink: 0 }}
          >
            <rect x="4" y="9" width="12" height="8" rx="1.5" />
            <path d="M7 9V6.5C7 4.8 8.3 3.5 10 3.5C11.7 3.5 13 4.8 13 6.5V9" />
          </svg>
          <span>
            {isReadOnly
              ? editPermission.reason
              : currentUser?.role === 'teacher'
                ? 'Locked — contact Admin to modify after submitting today’s attendance'
                : 'Admin override enabled — edits are logged with timestamp'}
          </span>
        </div>
      </section>

      {nonWorking.isNonWorking && (
        <div className={styles.bannerHoliday} role="status">
          {formatDisplayDate(selectedDate)} is a non-working day (
          {nonWorking.label}). It is automatically excluded from working-day
          calculations.
        </div>
      )}

      {existingRecord && (
        <div className={styles.auditBar}>
          <span>
            Marked by <strong>{existingRecord.markedBy}</strong>
          </span>
          <span>
            Last edited by <strong>{existingRecord.lastEditedBy}</strong> on{' '}
            {formatTimestamp(existingRecord.lastEditedAt)}
          </span>
        </div>
      )}

      <section className={styles.rosterCard} aria-label="Class roll call sheet">
        {classStudents.length === 0 ? (
          <p className={styles.emptyState}>
            No students are currently enrolled in {effectiveClass}.
          </p>
        ) : (
          <div className={styles.rosterList}>
            {classStudents.map((student) => {
              const currentStatus = resolvedDraft[student.id] ?? 'P';
              return (
                <article key={student.id} className={styles.studentRow}>
                  <div className={styles.studentInfo}>
                    <span className={styles.rollNo}>
                      {String(student.rollNumber).padStart(2, '0')}
                    </span>
                    <div>
                      <div className={styles.studentName}>{student.name}</div>
                      <div className={styles.studentPhone}>
                        {student.parentPhone}
                      </div>
                    </div>
                  </div>

                  <div
                    className={styles.statusGroup}
                    role="group"
                    aria-label={`Attendance for ${student.name}`}
                  >
                    {(['P', 'A', 'L'] as const).map((status) => {
                      const isSelected = currentStatus === status;
                      const activeClass =
                        status === 'P'
                          ? styles.statusPActive
                          : status === 'A'
                            ? styles.statusAActive
                            : styles.statusLActive;
                      const label =
                        status === 'P'
                          ? 'Present'
                          : status === 'A'
                            ? 'Absent'
                            : 'Leave';
                      return (
                        <button
                          key={status}
                          type="button"
                          disabled={isReadOnly}
                          aria-pressed={isSelected}
                          aria-label={`${label} (${status})`}
                          className={`${styles.statusBtn} ${isSelected ? activeClass : ''}`}
                          onClick={() => handleSetStatus(student.id, status)}
                        >
                          {status}
                        </button>
                      );
                    })}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <div className={styles.actionBar}>
          <span className={styles.subtitle}>
            {currentUser?.role === 'teacher'
              ? '1-Minute Roll Call · Submitting locks today’s record.'
              : 'Admin edits update the audit trail automatically.'}
          </span>
          <button
            type="button"
            className={styles.btnPrimary}
            disabled={isReadOnly || classStudents.length === 0}
            onClick={handleSaveClick}
          >
            {existingRecord ? 'Update Attendance' : 'Save Attendance'}
          </button>
        </div>
      </section>

      <Modal
        isOpen={confirmOverwriteOpen}
        title="Confirm Overwrite"
        onClose={() => setConfirmOverwriteOpen(false)}
        footer={
          <>
            <button
              type="button"
              className={styles.btnSecondary}
              onClick={() => setConfirmOverwriteOpen(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className={styles.btnPrimary}
              onClick={performSave}
            >
              Overwrite &amp; Save
            </button>
          </>
        }
      >
        <p style={{ fontSize: '0.9rem', lineHeight: 1.5 }}>
          Attendance already exists for <strong>{effectiveClass}</strong> on{' '}
          <strong>{formatDisplayDate(selectedDate)}</strong>. Do you want to
          overwrite the existing record?
        </p>
      </Modal>
    </div>
  );
}
