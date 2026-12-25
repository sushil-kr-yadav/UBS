import type { MouseEvent } from 'react';
import { useTheme } from '../context/ThemeContext';
import styles from './ThemeToggle.module.css';

interface ThemeToggleProps {
  compact?: boolean;
  className?: string;
}

export function ThemeToggle({ compact = false, className }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    toggleTheme({
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    });
  };

  return (
    <button
      type="button"
      className={`${styles.toggle} ${compact ? styles.compact : ''} ${className ?? ''}`}
      data-theme-state={theme}
      onClick={handleClick}
      aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      aria-pressed={isDark}
      title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
    >
      <span className={styles.iconSlot} aria-hidden="true">
        <svg
          className={`${styles.icon} ${styles.sunIcon}`}
          width="17"
          height="17"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="12" r="4.2" />
          <path d="M12 2.5V5" />
          <path d="M12 19V21.5" />
          <path d="M4.93 4.93L6.7 6.7" />
          <path d="M17.3 17.3L19.07 19.07" />
          <path d="M2.5 12H5" />
          <path d="M19 12H21.5" />
          <path d="M4.93 19.07L6.7 17.3" />
          <path d="M17.3 6.7L19.07 4.93" />
        </svg>

        <svg
          className={`${styles.icon} ${styles.moonIcon}`}
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z" />
        </svg>
      </span>

      {!compact && (
        <span className={styles.label}>{isDark ? 'Dark' : 'Light'}</span>
      )}
    </button>
  );
}
