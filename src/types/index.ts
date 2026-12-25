export const CLASS_NAMES = [
  'Nursery',
  'LKG',
  'UKG',
  'Class 1',
  'Class 2',
  'Class 3',
  'Class 4',
  'Class 5',
  'Class 6',
  'Class 7',
  'Class 8',
] as const;

export type ClassName = (typeof CLASS_NAMES)[number];

export type Role = 'admin' | 'teacher';

export type AttendanceStatus = 'P' | 'A' | 'L';

export interface User {
  id: string;
  username: string;
  password: string;
  name: string;
  role: Role;
  assignedClasses?: ClassName[];
}

export interface Student {
  id: string;
  name: string;
  rollNumber: number;
  className: ClassName;
  parentPhone: string;
}

export interface Teacher {
  id: string;
  userId: string;
  name: string;
  username: string;
  phone: string;
  assignedClasses: ClassName[];
}

export interface DailyAttendance {
  date: string; // YYYY-MM-DD
  className: ClassName;
  records: Record<string, AttendanceStatus>;
  isLocked: boolean;
  markedBy: string;
  lastEditedBy: string;
  lastEditedAt: string; // ISO timestamp
}

export interface Holiday {
  date: string; // YYYY-MM-DD
  reason: string;
}

export type PageId =
  | 'admin-dashboard'
  | 'teacher-dashboard'
  | 'mark-attendance'
  | 'reports'
  | 'students'
  | 'teachers'
  | 'holidays';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastMessage {
  id: string;
  type: ToastType;
  message: string;
}

export interface ActionResult {
  ok: boolean;
  error?: string;
}
