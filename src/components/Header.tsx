import { useAuth } from '../context/AuthContext';
import type { Role } from '../types';
import { SchoolLogo } from './SchoolLogo';
import { ThemeToggle } from './ThemeToggle';
import styles from './Header.module.css';

const ROLE_LABELS: Record<Role, string> = {
  admin: 'Admin',
  teacher: 'Teacher',
};

const ROLE_CLASS: Record<Role, string> = {
  admin: styles.roleAdmin,
  teacher: styles.roleTeacher,
};

function getInitials(name: string): string {
  const parts = name
    .replace(/^(Dr\.|Mr\.|Mrs\.|Ms\.)\s+/i, '')
    .trim()
    .split(/\s+/);
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

interface HeaderProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
}

export function Header({ searchQuery, onSearchChange }: HeaderProps) {
  const { currentUser, logout } = useAuth();

  return (
    <header className={`${styles.header} no-print`}>
      <div className={styles.brandBlock}>
        <SchoolLogo className={styles.logo} />
        <div className={styles.brandText}>
          <span className={styles.title}>UNIQUE PUBLIC SCHOOL</span>
          <span className={styles.subtitle}>Attendance System</span>
        </div>
      </div>

      <div className={styles.rightBar}>
        <div className={styles.searchWrap}>
          <svg
            className={styles.searchIcon}
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="9" cy="9" r="5.5" />
            <path d="M13.5 13.5L17 17" />
          </svg>
          <input
            type="search"
            className={styles.searchInput}
            aria-label="Search class, teacher, or roll number"
            placeholder="Search class, teacher, or roll no..."
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
          />
        </div>

        <div className={styles.controls}>
          <ThemeToggle />
          {currentUser && (
            <div className={styles.userBlock}>
              <div className={styles.userInfo}>
                <span className={styles.userName}>{currentUser.name}</span>
                <span
                  className={`${styles.roleBadge} ${ROLE_CLASS[currentUser.role]}`}
                >
                  {ROLE_LABELS[currentUser.role]}
                </span>
              </div>
              <span className={styles.avatar} aria-hidden="true">
                {getInitials(currentUser.name)}
              </span>
              <button
                type="button"
                className={styles.logoutBtn}
                onClick={logout}
                aria-label="Logout"
              >
                <svg
                  className={styles.logoutIcon}
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M7.5 16.5H4.5C3.95 16.5 3.5 16.05 3.5 15.5V4.5C3.5 3.95 3.95 3.5 4.5 3.5H7.5" />
                  <path d="M13 13.5L16.5 10L13 6.5" />
                  <path d="M16.5 10H7.5" />
                </svg>
                <span>Logout</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
