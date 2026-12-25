import type { Holiday } from '../types';

/**
 * Formats a Date instance into a local YYYY-MM-DD string.
 * Avoids toISOString() so IST/positive-offset dates never shift back a day.
 */
export function formatISODate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Returns today's calendar date in local YYYY-MM-DD format.
 */
export function getTodayISO(): string {
  return formatISODate(new Date());
}

/**
 * Parses a YYYY-MM-DD string as local midnight.
 */
export function parseISODate(isoDate: string): Date {
  const [yearStr, monthStr, dayStr] = isoDate.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);

  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    throw new Error(`Invalid ISO date string: "${isoDate}"`);
  }

  return new Date(year, month - 1, day);
}

/**
 * Formats a YYYY-MM-DD string into a concise Indian display format (e.g. "Fri, 25 Dec 2026").
 */
export function formatDisplayDate(isoDate: string): string {
  const date = parseISODate(isoDate);
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

/**
 * Formats a YYYY-MM-DD string into a full display format (e.g. "Friday, 25 December 2026").
 */
export function formatLongDate(isoDate: string): string {
  const date = parseISODate(isoDate);
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

/**
 * Formats a YYYY-MM-DD string as compact day + short month (e.g. "25 Dec").
 */
export function formatShortDate(isoDate: string): string {
  const date = parseISODate(isoDate);
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
  }).format(date);
}

/**
 * Computes the Indian academic session (April–March), e.g. "2026–27".
 */
export function getAcademicSession(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = date.getMonth(); // 0-indexed: 3 = April
  if (month >= 3) {
    return `${year}–${String((year + 1) % 100).padStart(2, '0')}`;
  }
  return `${year - 1}–${String(year % 100).padStart(2, '0')}`;
}

/**
 * Returns true when the given YYYY-MM-DD falls on a Sunday.
 */
export function isSunday(isoDate: string): boolean {
  return parseISODate(isoDate).getDay() === 0;
}

/**
 * Finds the declared school holiday matching a given YYYY-MM-DD date.
 */
export function getHolidayForDate(
  isoDate: string,
  holidays: Holiday[],
): Holiday | undefined {
  return holidays.find((holiday) => holiday.date === isoDate);
}

/**
 * Returns whether a date is a non-working day (Sunday or declared holiday).
 */
export function getNonWorkingDayInfo(
  isoDate: string,
  holidays: Holiday[],
): { isNonWorking: boolean; kind?: 'sunday' | 'holiday'; label?: string } {
  if (isSunday(isoDate)) {
    return { isNonWorking: true, kind: 'sunday', label: 'Sunday' };
  }
  const holiday = getHolidayForDate(isoDate, holidays);
  if (holiday) {
    return { isNonWorking: true, kind: 'holiday', label: holiday.reason };
  }
  return { isNonWorking: false };
}

/**
 * Returns the previous `count` working dates before `beforeDate` (chronological order),
 * automatically skipping Sundays and declared school holidays.
 */
export function getPastWorkingDates(
  count: number,
  holidays: Holiday[],
  beforeDate: string = getTodayISO(),
): string[] {
  const dates: string[] = [];
  const cursor = parseISODate(beforeDate);
  let guard = 0;

  while (dates.length < count && guard < 365) {
    cursor.setDate(cursor.getDate() - 1);
    const iso = formatISODate(cursor);
    if (!getNonWorkingDayInfo(iso, holidays).isNonWorking) {
      dates.push(iso);
    }
    guard += 1;
  }

  return dates.reverse();
}

/**
 * Returns current local YYYY-MM string.
 */
export function getCurrentYearMonth(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

/**
 * Returns all YYYY-MM-DD date strings inside a YYYY-MM month.
 */
export function getMonthDates(yearMonth: string): string[] {
  const [yearStr, monthStr] = yearMonth.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    return [];
  }
  const daysInMonth = new Date(year, month, 0).getDate();
  const dates: string[] = [];
  for (let day = 1; day <= daysInMonth; day += 1) {
    dates.push(
      `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
    );
  }
  return dates;
}

/**
 * Returns weekday index (0 = Sun ... 6 = Sat) for the first day of a YYYY-MM month.
 */
export function getMonthStartWeekday(yearMonth: string): number {
  const [yearStr, monthStr] = yearMonth.split('-');
  return new Date(Number(yearStr), Number(monthStr) - 1, 1).getDay();
}

/**
 * Formats a YYYY-MM string as "December 2026".
 */
export function formatMonthLabel(yearMonth: string): string {
  const [yearStr, monthStr] = yearMonth.split('-');
  const date = new Date(Number(yearStr), Number(monthStr) - 1, 1);
  return new Intl.DateTimeFormat('en-IN', {
    month: 'long',
    year: 'numeric',
  }).format(date);
}

/**
 * Formats an ISO timestamp for audit trail display (e.g. "25 Dec 2026, 09:42 AM").
 */
export function formatTimestamp(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) {
    return isoTimestamp;
  }
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date);
}
