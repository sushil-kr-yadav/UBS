import { KPICard } from '../components/KPICard';
import { useAttendance } from '../context/AttendanceContext';
import { useAuth } from '../context/AuthContext';
import type { ClassName, PageId } from '../types';
import {
  getClassDailySummary,
  getClassMonthlyAverage,
} from '../utils/attendanceStats';
import {
  formatLongDate,
  formatMonthLabel,
  getCurrentYearMonth,
  getNonWorkingDayInfo,
  getTodayISO,
} from '../utils/dateUtils';
import { getAccessibleClasses } from '../utils/permissions';
import styles from './Dashboard.module.css';

interface TeacherDashboardProps {
  onNavigate: (
    page: PageId,
    options?: { className?: ClassName; date?: string },
  ) => void;
}

export function TeacherDashboard({ onNavigate }: TeacherDashboardProps) {
  const { currentUser } = useAuth();
  const { students, attendanceRecords, holidays } = useAttendance();
  const assignedClasses = getAccessibleClasses(currentUser);
  const todayISO = getTodayISO();
  const currentMonth = getCurrentYearMonth();
  const nonWorking = getNonWorkingDayInfo(todayISO, holidays);

  const classCards = assignedClasses.map((className) => {
    const daily = getClassDailySummary(
      className,
      todayISO,
      students,
      attendanceRecords,
    );
    const monthly = getClassMonthlyAverage(
      className,
      currentMonth,
      students,
      attendanceRecords,
      holidays,
    );
    const absentOrLeave = daily.record
      ? students
          .filter((s) => s.className === className)
          .filter(
            (s) =>
              daily.record?.records[s.id] === 'A' ||
              daily.record?.records[s.id] === 'L',
          )
          .map((s) => ({
            student: s,
            status: daily.record?.records[s.id] ?? 'A',
          }))
      : [];

    return { className, daily, monthly, absentOrLeave };
  });

  const primaryClass = assignedClasses[0];
  const totalPresent = classCards.reduce(
    (sum, c) => sum + c.daily.presentCount,
    0,
  );
  const totalAbsent = classCards.reduce(
    (sum, c) => sum + c.daily.absentCount,
    0,
  );
  const totalLeave = classCards.reduce((sum, c) => sum + c.daily.leaveCount, 0);

  return (
    <div className={styles.page}>
      <div className={styles.headerRow}>
        <div className={styles.titleGroup}>
          <h1 className={styles.title}>Teacher Dashboard</h1>
          <span className={styles.titleIcon} aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="4" width="14" height="13" rx="1.5" />
              <path d="M7 2.5V5.5" />
              <path d="M13 2.5V5.5" />
              <path d="M7.2 12L9.2 14L13 10" />
            </svg>
          </span>
          <span className={styles.subtitle}>
            {assignedClasses.length > 0
              ? `Assigned: ${assignedClasses.join(', ')}`
              : 'No classes assigned'}{' '}
            · {formatLongDate(todayISO)}
          </span>
        </div>
        {primaryClass && (
          <button
            type="button"
            className={styles.btnCta}
            onClick={() =>
              onNavigate('mark-attendance', {
                className: primaryClass,
                date: todayISO,
              })
            }
          >
            Mark Today&apos;s Attendance
          </button>
        )}
      </div>

      {nonWorking.isNonWorking && (
        <div className={styles.notice}>
          Today is a non-working day ({nonWorking.label}). Attendance averages
          exclude Sundays and declared holidays.
        </div>
      )}

      <div className={styles.kpiGridFour}>
        <KPICard
          label="Present Today"
          value={totalPresent}
          variant="present"
          hint="Across assigned class(es)"
        />
        <KPICard
          label="Absent Today"
          value={totalAbsent}
          variant="absent"
          hint="Marked absent"
        />
        <KPICard
          label="On Leave Today"
          value={totalLeave}
          variant="leave"
          hint="Informed leave"
        />
        <KPICard
          label="Classes Submitted"
          value={`${classCards.filter((c) => c.daily.isMarked).length} / ${classCards.length}`}
          variant="hero"
          hint={formatMonthLabel(currentMonth)}
        />
      </div>

      {classCards.length === 0 ? (
        <section className={styles.panel}>
          <p className={styles.emptyState}>
            No classes are currently assigned to your account. Contact the
            Admin to assign a class.
          </p>
        </section>
      ) : (
        <section className={styles.panel} aria-labelledby="assigned-heading">
          <div className={styles.panelHeader}>
            <h3 id="assigned-heading" className={styles.panelTitle}>
              Assigned Class Summary
            </h3>
            <span className={styles.panelMeta}>
              Monthly average excludes Sundays &amp; holidays
            </span>
          </div>

          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Class</th>
                  <th>Students</th>
                  <th>Today&apos;s Status</th>
                  <th>P / A / L</th>
                  <th>Monthly Avg %</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {classCards.map(({ className, daily, monthly }) => (
                  <tr key={className}>
                    <td className={styles.className}>{className}</td>
                    <td className={styles.numCell}>{daily.totalStudents}</td>
                    <td>
                      {daily.isMarked ? (
                        <div className={styles.actionsCell}>
                          <span className={`${styles.badge} ${styles.badgeMarked}`}>
                            Submitted
                          </span>
                          {daily.isLocked && (
                            <span className={`${styles.badge} ${styles.badgeLocked}`}>
                              Locked
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className={`${styles.badge} ${styles.badgePending}`}>
                          Pending
                        </span>
                      )}
                    </td>
                    <td className={styles.numCell}>
                      {daily.isMarked
                        ? `${daily.presentCount} / ${daily.absentCount} / ${daily.leaveCount}`
                        : '—'}
                    </td>
                    <td className={styles.numCell}>
                      {monthly.workingDays > 0
                        ? `${monthly.averagePercentage}% (${monthly.workingDays} days)`
                        : '—'}
                    </td>
                    <td>
                      <button
                        type="button"
                        className={
                          daily.isMarked ? styles.btnSecondary : styles.btnPrimary
                        }
                        onClick={() =>
                          onNavigate('mark-attendance', {
                            className,
                            date: todayISO,
                          })
                        }
                      >
                        {!daily.isMarked
                          ? 'Take Roll Call'
                          : daily.isLocked
                            ? 'View Record'
                            : 'Edit Record'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {classCards.some((card) => card.absentOrLeave.length > 0) && (
        <section className={styles.panel} aria-labelledby="absentees-heading">
          <div className={styles.panelHeader}>
            <h3 id="absentees-heading" className={styles.panelTitle}>
              Today&apos;s Absent &amp; Leave List
            </h3>
            <span className={styles.panelMeta}>Quick parent follow-up</span>
          </div>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Class</th>
                  <th>Roll No.</th>
                  <th>Status</th>
                  <th>Parent Phone</th>
                </tr>
              </thead>
              <tbody>
                {classCards.flatMap((card) =>
                  card.absentOrLeave.map(({ student, status }) => (
                    <tr key={student.id}>
                      <td className={styles.className}>{student.name}</td>
                      <td>{student.className}</td>
                      <td className={styles.numCell}>{student.rollNumber}</td>
                      <td>
                        <span
                          className={`${styles.badge} ${
                            status === 'A'
                              ? styles.badgeDanger
                              : styles.badgePending
                          }`}
                        >
                          {status === 'A' ? 'Absent (A)' : 'Leave (L)'}
                        </span>
                      </td>
                      <td className={styles.numCell}>{student.parentPhone}</td>
                    </tr>
                  )),
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
