import {
  CLASS_NAMES,
  type ClassName,
  type DailyAttendance,
  type PageId,
  type Role,
  type Student,
  type User,
} from '../types';
import { getTodayISO } from './dateUtils';

export const LOCKED_MESSAGE = 'Locked — contact Admin to modify';

const ROLE_PAGES: Record<Role, PageId[]> = {
  admin: [
    'admin-dashboard',
    'mark-attendance',
    'reports',
    'students',
    'teachers',
    'holidays',
  ],
  teacher: ['teacher-dashboard', 'mark-attendance', 'reports', 'students'],
};

export function getDefaultPageForRole(role: Role): PageId {
  return role === 'admin' ? 'admin-dashboard' : 'teacher-dashboard';
}

export function canAccessPage(user: User | null, page: PageId): boolean {
  if (!user) return false;
  return ROLE_PAGES[user.role].includes(page);
}

export function getAccessibleClasses(user: User | null): ClassName[] {
  if (!user) return [];
  if (user.role === 'admin') {
    return [...CLASS_NAMES];
  }
  return user.assignedClasses ? [...user.assignedClasses] : [];
}

export function canAccessClass(
  user: User | null,
  className: ClassName,
): boolean {
  return getAccessibleClasses(user).includes(className);
}

export function canManageStudents(user: User | null): boolean {
  return user?.role === 'admin';
}

export function canManageTeachers(user: User | null): boolean {
  return user?.role === 'admin';
}

export function canManageHolidays(user: User | null): boolean {
  return user?.role === 'admin';
}

export function canUnlockAttendance(user: User | null): boolean {
  return user?.role === 'admin';
}

export function canExportReports(user: User | null): boolean {
  return user?.role === 'admin' || user?.role === 'teacher';
}

export function canEditAttendanceRecord(
  user: User | null,
  className: ClassName,
  date: string,
  existingRecord?: DailyAttendance,
  todayISO: string = getTodayISO(),
): { allowed: boolean; reason?: string } {
  if (!user) {
    return { allowed: false, reason: 'Please sign in to continue.' };
  }

  if (user.role === 'admin') {
    return { allowed: true };
  }

  if (!canAccessClass(user, className)) {
    return {
      allowed: false,
      reason: `You are not assigned to ${className}.`,
    };
  }

  if (date !== todayISO || existingRecord?.isLocked) {
    return { allowed: false, reason: LOCKED_MESSAGE };
  }

  return { allowed: true };
}

export function canViewStudentRecord(
  user: User | null,
  student: Student,
): boolean {
  if (!user) return false;
  if (user.role === 'admin') return true;
  return canAccessClass(user, student.className);
}
