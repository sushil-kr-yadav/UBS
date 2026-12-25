import type {
  DailyAttendance,
  Holiday,
  Student,
  Teacher,
  User,
} from '../types';

const KEYS = {
  users: 'ups_ams_v2_users',
  sessionUserId: 'ups_ams_v2_session_user_id',
  students: 'ups_ams_v2_students',
  teachers: 'ups_ams_v2_teachers',
  attendance: 'ups_ams_v2_attendance',
  holidays: 'ups_ams_v2_holidays',
} as const;

export interface StorageRepository {
  loadUsers: (fallback: User[]) => User[];
  saveUsers: (users: User[]) => void;
  loadSessionUserId: () => string | null;
  saveSessionUserId: (userId: string | null) => void;
  loadStudents: (fallback: Student[]) => Student[];
  saveStudents: (students: Student[]) => void;
  loadTeachers: (fallback: Teacher[]) => Teacher[];
  saveTeachers: (teachers: Teacher[]) => void;
  loadAttendance: (fallback: DailyAttendance[]) => DailyAttendance[];
  saveAttendance: (records: DailyAttendance[]) => void;
  loadHolidays: (fallback: Holiday[]) => Holiday[];
  saveHolidays: (holidays: Holiday[]) => void;
  clearAll: () => void;
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as T;
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-mode errors gracefully
  }
}

/**
 * LocalStorage-backed repository layer.
 * Swap this implementation with a Firebase Firestore or Supabase client later
 * without changing React contexts or page components.
 */
export const localStorageRepository: StorageRepository = {
  loadUsers: (fallback) => readJson<User[]>(KEYS.users, fallback),
  saveUsers: (users) => writeJson(KEYS.users, users),
  loadSessionUserId: () => {
    try {
      return window.localStorage.getItem(KEYS.sessionUserId);
    } catch {
      return null;
    }
  },
  saveSessionUserId: (userId) => {
    try {
      if (userId) {
        window.localStorage.setItem(KEYS.sessionUserId, userId);
      } else {
        window.localStorage.removeItem(KEYS.sessionUserId);
      }
    } catch {
      // Ignore storage errors
    }
  },
  loadStudents: (fallback) => readJson<Student[]>(KEYS.students, fallback),
  saveStudents: (students) => writeJson(KEYS.students, students),
  loadTeachers: (fallback) => readJson<Teacher[]>(KEYS.teachers, fallback),
  saveTeachers: (teachers) => writeJson(KEYS.teachers, teachers),
  loadAttendance: (fallback) =>
    readJson<DailyAttendance[]>(KEYS.attendance, fallback),
  saveAttendance: (records) => writeJson(KEYS.attendance, records),
  loadHolidays: (fallback) => readJson<Holiday[]>(KEYS.holidays, fallback),
  saveHolidays: (holidays) => writeJson(KEYS.holidays, holidays),
  clearAll: () => {
    try {
      for (const key of Object.values(KEYS)) {
        window.localStorage.removeItem(key);
      }
    } catch {
      // Ignore storage errors
    }
  },
};
