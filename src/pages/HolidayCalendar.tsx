import { useState, type FormEvent } from 'react';
import { AdminDirectoryTabs } from '../components/AdminDirectoryTabs';
import { useAttendance } from '../context/AttendanceContext';
import { useToast } from '../context/ToastContext';
import type { PageId } from '../types';
import { formatLongDate } from '../utils/dateUtils';
import styles from './Management.module.css';

interface HolidayCalendarProps {
  onNavigate?: (page: PageId) => void;
}

export function HolidayCalendar({ onNavigate }: HolidayCalendarProps) {
  const { holidays, addHoliday, removeHoliday, resetDemoData } =
    useAttendance();
  const { showToast } = useToast();

  const [date, setDate] = useState('');
  const [reason, setReason] = useState('');

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = addHoliday({ date, reason });
    if (!result.ok) {
      showToast(result.error ?? 'Could not add holiday.', 'error');
      return;
    }
    setDate('');
    setReason('');
    showToast('Holiday added to school calendar.', 'success');
  };

  const handleRemove = (holidayDate: string, holidayReason: string) => {
    const result = removeHoliday(holidayDate);
    if (!result.ok) {
      showToast(result.error ?? 'Could not remove holiday.', 'error');
      return;
    }
    showToast(`Removed holiday: ${holidayReason}.`, 'info');
  };

  const handleResetDemo = () => {
    if (
      !window.confirm(
        'Reset all students, teachers, holidays, and attendance records back to default demo data?',
      )
    ) {
      return;
    }
    const result = resetDemoData();
    if (result.ok) {
      showToast('Demo data restored to defaults.', 'success');
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.headerRow}>
        <div>
          <h2 className={styles.title}>School Directory &amp; Calendar</h2>
          <p className={styles.subtitle}>
            Manage declared school holidays. Sundays are excluded automatically.
          </p>
        </div>
        <button
          type="button"
          className={styles.btnSecondary}
          onClick={handleResetDemo}
        >
          Reset Demo Data
        </button>
      </div>

      {onNavigate && (
        <AdminDirectoryTabs activePage="holidays" onNavigate={onNavigate} />
      )}

      <div className={styles.infoBanner}>
        All Sundays and dates listed below are automatically excluded from total
        working days and attendance percentage calculations across dashboards and
        reports.
      </div>

      <form className={styles.controls} onSubmit={handleSubmit}>
        <div className={styles.field}>
          <label htmlFor="holiday-date" className={styles.label}>
            Holiday Date
          </label>
          <input
            id="holiday-date"
            type="date"
            className={styles.input}
            value={date}
            onChange={(event) => setDate(event.target.value)}
            required
          />
        </div>

        <div className={styles.field} style={{ flex: 1 }}>
          <label htmlFor="holiday-reason" className={styles.label}>
            Occasion / Reason
          </label>
          <input
            id="holiday-reason"
            type="text"
            className={styles.input}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="e.g. Holi, Diwali Break, Annual Sports Day"
            required
          />
        </div>

        <button type="submit" className={styles.btnPrimary}>
          + Add Holiday
        </button>
      </form>

      <section className={styles.panel}>
        <div className={styles.panelHeader}>
          <h3 className={styles.panelTitle}>Declared Holidays</h3>
          <span className={styles.panelMeta}>
            {holidays.length} holiday{holidays.length === 1 ? '' : 's'}
          </span>
        </div>

        {holidays.length === 0 ? (
          <p className={styles.emptyState}>No holidays declared yet.</p>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Occasion / Reason</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {holidays.map((holiday) => (
                  <tr key={holiday.date}>
                    <td className={styles.numCell}>
                      {formatLongDate(holiday.date)}
                    </td>
                    <td className={styles.primaryText}>{holiday.reason}</td>
                    <td>
                      <button
                        type="button"
                        className={styles.btnDanger}
                        onClick={() =>
                          handleRemove(holiday.date, holiday.reason)
                        }
                      >
                        Remove
                      </button>
                    </td>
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
