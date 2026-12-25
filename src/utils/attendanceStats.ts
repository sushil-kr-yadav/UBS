import type {
  AttendanceStatus,
  ClassName,
  DailyAttendance,
  Holiday,
  Student,
} from '../types';
import { getNonWorkingDayInfo } from './dateUtils';

export interface StudentAttendanceEntry {
  date: string;
  status: AttendanceStatus;
}

export interface StudentAttendanceSummary {
  totalWorkingDays: number;
  presentDays: number;
  absentDays: number;
  leaveDays: number;
  percentage: number;
  isLowAttendance: boolean;
  entries: StudentAttendanceEntry[];
}

export interface ClassDailySummary {
  className: ClassName;
  date: string;
  totalStudents: number;
  presentCount: number;
  absentCount: number;
  leaveCount: number;
  percentage: number;
  isMarked: boolean;
  isLocked: boolean;
  record?: DailyAttendance;
}

export const LOW_ATTENDANCE_THRESHOLD = 75;

/**
 * Excludes any attendance records that fall on a Sunday or declared school holiday.
 */
export function filterWorkingRecords(
  records: DailyAttendance[],
  holidays: Holiday[],
): DailyAttendance[] {
  return records.filter(
    (record) => !getNonWorkingDayInfo(record.date, holidays).isNonWorking,
  );
}

/**
 * Rounds attendance percentage to one decimal place (0 when working days is 0).
 */
export function calculatePercentage(
  present: number,
  workingDays: number,
): number {
  if (workingDays <= 0) return 0;
  return Math.round((present / workingDays) * 1000) / 10;
}

/**
 * Computes a single student's summary across working days only (Sundays & holidays excluded).
 */
export function getStudentSummary(
  studentId: string,
  className: ClassName,
  records: DailyAttendance[],
  holidays: Holiday[],
  yearMonth?: string,
): StudentAttendanceSummary {
  const workingRecords = filterWorkingRecords(records, holidays)
    .filter((entry) => entry.className === className)
    .filter((entry) => (yearMonth ? entry.date.startsWith(yearMonth) : true))
    .sort((a, b) => a.date.localeCompare(b.date));

  const entries: StudentAttendanceEntry[] = [];
  let presentDays = 0;
  let absentDays = 0;
  let leaveDays = 0;

  for (const record of workingRecords) {
    const status = record.records[studentId];
    if (!status) continue;
    entries.push({ date: record.date, status });
    if (status === 'P') presentDays += 1;
    else if (status === 'A') absentDays += 1;
    else leaveDays += 1;
  }

  const totalWorkingDays = entries.length;
  const percentage = calculatePercentage(presentDays, totalWorkingDays);

  return {
    totalWorkingDays,
    presentDays,
    absentDays,
    leaveDays,
    percentage,
    isLowAttendance:
      totalWorkingDays > 0 && percentage < LOW_ATTENDANCE_THRESHOLD,
    entries,
  };
}

/**
 * Summarizes one class's attendance status for a single date.
 */
export function getClassDailySummary(
  className: ClassName,
  date: string,
  students: Student[],
  records: DailyAttendance[],
): ClassDailySummary {
  const classStudents = students.filter((s) => s.className === className);
  const record = records.find(
    (item) => item.className === className && item.date === date,
  );

  if (!record) {
    return {
      className,
      date,
      totalStudents: classStudents.length,
      presentCount: 0,
      absentCount: 0,
      leaveCount: 0,
      percentage: 0,
      isMarked: false,
      isLocked: false,
    };
  }

  let presentCount = 0;
  let absentCount = 0;
  let leaveCount = 0;

  for (const student of classStudents) {
    const status = record.records[student.id];
    if (status === 'P') presentCount += 1;
    else if (status === 'A') absentCount += 1;
    else if (status === 'L') leaveCount += 1;
  }

  const counted = presentCount + absentCount + leaveCount;

  return {
    className,
    date,
    totalStudents: classStudents.length,
    presentCount,
    absentCount,
    leaveCount,
    percentage: calculatePercentage(presentCount, counted),
    isMarked: true,
    isLocked: record.isLocked,
    record,
  };
}

/**
 * Computes monthly average attendance % for a class across working days only.
 */
export function getClassMonthlyAverage(
  className: ClassName,
  yearMonth: string,
  students: Student[],
  records: DailyAttendance[],
  holidays: Holiday[],
): { workingDays: number; averagePercentage: number } {
  const classStudentIds = new Set(
    students.filter((s) => s.className === className).map((s) => s.id),
  );
  const workingRecords = filterWorkingRecords(records, holidays).filter(
    (entry) =>
      entry.className === className && entry.date.startsWith(yearMonth),
  );

  let presentTotal = 0;
  let statusTotal = 0;

  for (const record of workingRecords) {
    for (const [studentId, status] of Object.entries(record.records)) {
      if (!classStudentIds.has(studentId)) continue;
      statusTotal += 1;
      if (status === 'P') presentTotal += 1;
    }
  }

  return {
    workingDays: workingRecords.length,
    averagePercentage: calculatePercentage(presentTotal, statusTotal),
  };
}
