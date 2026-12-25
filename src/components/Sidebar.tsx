import type { ReactNode } from 'react';
import { useAttendance } from '../context/AttendanceContext';
import { useAuth } from '../context/AuthContext';
import type { PageId } from '../types';
import {
  calculatePercentage,
  getClassDailySummary,
} from '../utils/attendanceStats';
import { getTodayISO } from '../utils/dateUtils';
import { canAccessPage, getAccessibleClasses } from '../utils/permissions';
import styles from './Sidebar.module.css';

interface NavEntry {
  id: PageId;
  label: string;
  shortLabel: string;
  icon: (className: string) => ReactNode;
}

const ALL_NAV_ITEMS: NavEntry[] = [
  {
    id: 'admin-dashboard',
    label: 'Dashboard',
    shortLabel: 'Dashboard',
    icon: (cls) => (
      <svg className={cls} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="3" width="6" height="6" rx="1" />
        <rect x="11" y="3" width="6" height="4" rx="1" />
        <rect x="11" y="9" width="6" height="8" rx="1" />
        <rect x="3" y="11" width="6" height="6" rx="1" />
      </svg>
    ),
  },
  {
    id: 'teacher-dashboard',
    label: 'Dashboard',
    shortLabel: 'Dashboard',
    icon: (cls) => (
      <svg className={cls} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="3" width="6" height="6" rx="1" />
        <rect x="11" y="3" width="6" height="4" rx="1" />
        <rect x="11" y="9" width="6" height="8" rx="1" />
        <rect x="3" y="11" width="6" height="6" rx="1" />
      </svg>
    ),
  },
  {
    id: 'mark-attendance',
    label: 'Mark Attendance',
    shortLabel: 'Roll Call',
    icon: (cls) => (
      <svg className={cls} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="4" width="14" height="13" rx="1.5" />
        <path d="M7 2.5V5.5" />
        <path d="M13 2.5V5.5" />
        <path d="M3 8H17" />
        <path d="M7.2 12.2L9.2 14.2L13 10.4" />
      </svg>
    ),
  },
  {
    id: 'reports',
    label: 'Reports',
    shortLabel: 'Reports',
    icon: (cls) => (
      <svg className={cls} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 16.5V9.5" />
        <path d="M8.5 16.5V4.5" />
        <path d="M13 16.5V7.5" />
        <path d="M17 16.5H3" />
      </svg>
    ),
  },
  {
    id: 'students',
    label: 'Students',
    shortLabel: 'Students',
    icon: (cls) => (
      <svg className={cls} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="8" cy="6.5" r="2.6" />
        <path d="M2.8 16C3.4 13 5.5 11.4 8 11.4C10.5 11.4 12.6 13 13.2 16" />
        <circle cx="14" cy="7.5" r="2" />
        <path d="M14.2 11.8C15.8 12.1 17 13.4 17.3 15.8" />
      </svg>
    ),
  },
  {
    id: 'teachers',
    label: 'Teachers',
    shortLabel: 'Teachers',
    icon: (cls) => (
      <svg className={cls} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="4" width="14" height="11" rx="1.5" />
        <path d="M7 8.5H13" />
        <path d="M7 11.5H10.5" />
        <path d="M7 17L10 15L13 17" />
      </svg>
    ),
  },
  {
    id: 'holidays',
    label: 'Holidays',
    shortLabel: 'Holidays',
    icon: (cls) => (
      <svg className={cls} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="4" width="14" height="13" rx="1.5" />
        <path d="M7 2.5V5.5" />
        <path d="M13 2.5V5.5" />
        <path d="M3 8H17" />
        <path d="M8 12L12 15" />
        <path d="M12 12L8 15" />
      </svg>
    ),
  },
];

interface SidebarProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
}

export function Sidebar({ activePage, onNavigate }: SidebarProps) {
  const { currentUser } = useAuth();
  const { students, attendanceRecords } = useAttendance();
  const visibleItems = ALL_NAV_ITEMS.filter((item) =>
    canAccessPage(currentUser, item.id),
  );
  const accessibleClasses = getAccessibleClasses(currentUser);
  const todayISO = getTodayISO();

  const summaries = accessibleClasses.map((cls) =>
    getClassDailySummary(cls, todayISO, students, attendanceRecords),
  );
  const markedCount = summaries.filter((s) => s.isMarked).length;
  const totalClasses = accessibleClasses.length;
  const markedPct = totalClasses > 0 ? Math.round((markedCount / totalClasses) * 100) : 0;

  const presentTotal = summaries.reduce((sum, s) => sum + s.presentCount, 0);
  const countedTotal = summaries.reduce(
    (sum, s) => sum + s.presentCount + s.absentCount + s.leaveCount,
    0,
  );
  const dailyPct = calculatePercentage(presentTotal, countedTotal);

  return (
    <>
      <aside className={`${styles.sidebar} no-print`} aria-label="Primary navigation">
        <div className={styles.topGroup}>
          <button
            type="button"
            className={styles.ctaBtn}
            onClick={() => onNavigate('mark-attendance')}
          >
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
              <circle cx="10" cy="10" r="7.5" />
              <path d="M10 6.8V13.2" />
              <path d="M6.8 10H13.2" />
            </svg>
            <span>Take Roll Call</span>
          </button>

          <nav aria-label="Staff Navigation">
            <ul className={styles.list}>
              {visibleItems.map((item) => {
                const isActive = item.id === activePage;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      className={`${styles.navBtn} ${isActive ? styles.active : ''}`}
                      aria-current={isActive ? 'page' : undefined}
                      onClick={() => onNavigate(item.id)}
                    >
                      {item.icon(styles.icon)}
                      <span>{item.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>

        <div className={styles.progressBox}>
          <span className={styles.progressHeading}>Today&apos;s Submission</span>

          <div className={styles.progressItem}>
            <div className={styles.progressRow}>
              <span>Classes Marked</span>
              <span className={styles.progressNum}>
                {markedCount} / {totalClasses}
              </span>
            </div>
            <div className={styles.progressTrack}>
              <div
                className={styles.progressFill}
                style={{ transform: `scaleX(${Math.min(100, markedPct) / 100})` }}
              />
            </div>
          </div>

          <div className={styles.progressItem}>
            <div className={styles.progressRow}>
              <span>Daily Attendance</span>
              <span className={styles.progressNum}>{dailyPct}%</span>
            </div>
            <div className={styles.progressTrack}>
              <div
                className={styles.progressFill}
                style={{ transform: `scaleX(${Math.min(100, dailyPct) / 100})` }}
              />
            </div>
          </div>

          <p className={styles.taglineFooter}>
            Smart Attendance, Better Education!
          </p>
        </div>
      </aside>

      <nav className={`${styles.bottomNav} no-print`} aria-label="Mobile navigation">
        {visibleItems.map((item) => {
          const isActive = item.id === activePage;
          return (
            <button
              key={item.id}
              type="button"
              className={`${styles.bottomBtn} ${isActive ? styles.bottomActive : ''}`}
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onNavigate(item.id)}
            >
              {item.icon(styles.bottomIcon)}
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
