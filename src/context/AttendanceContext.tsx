import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  SEED_HOLIDAYS,
  SEED_STUDENTS,
  SEED_TEACHERS,
  createInitialAttendance,
} from '../data/seedData';
import { localStorageRepository } from '../services/storageRepository';
import type {
  ActionResult,
  AttendanceStatus,
  ClassName,
  DailyAttendance,
  Holiday,
  Student,
  Teacher,
} from '../types';
import {
  canEditAttendanceRecord,
  canManageHolidays,
  canManageStudents,
  canManageTeachers,
  canUnlockAttendance,
} from '../utils/permissions';
import { useAuth } from './AuthContext';

interface SaveAttendancePayload {
  date: string;
  className: ClassName;
  records: Record<string, AttendanceStatus>;
}

interface AddTeacherPayload {
  name: string;
  username: string;
  password: string;
  phone: string;
  assignedClasses: ClassName[];
}

interface UpdateTeacherPayload {
  id: string;
  name: string;
  username: string;
  password?: string;
  phone: string;
  assignedClasses: ClassName[];
}

interface AttendanceContextValue {
  students: Student[];
  teachers: Teacher[];
  attendanceRecords: DailyAttendance[];
  holidays: Holiday[];
  getStudentsByClass: (className: ClassName) => Student[];
  getAttendanceForClassDate: (
    className: ClassName,
    date: string,
  ) => DailyAttendance | undefined;
  saveDailyAttendance: (payload: SaveAttendancePayload) => ActionResult;
  setAttendanceLock: (
    className: ClassName,
    date: string,
    isLocked: boolean,
  ) => ActionResult;
  addStudent: (student: Omit<Student, 'id'>) => ActionResult;
  updateStudent: (student: Student) => ActionResult;
  deleteStudent: (studentId: string) => ActionResult;
  addTeacher: (teacher: AddTeacherPayload) => ActionResult;
  updateTeacher: (teacher: UpdateTeacherPayload) => ActionResult;
  deleteTeacher: (teacherId: string) => ActionResult;
  addHoliday: (holiday: Holiday) => ActionResult;
  removeHoliday: (date: string) => ActionResult;
  resetDemoData: () => ActionResult;
}

const AttendanceContext = createContext<AttendanceContextValue | undefined>(
  undefined,
);

function generateId(prefix: string): string {
  const clean = prefix.toLowerCase().replace(/\s+/g, '');
  return `${clean}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function AttendanceProvider({ children }: { children: ReactNode }) {
  const { currentUser, users, syncTeacherUser, deleteTeacherUser, resetUsers } =
    useAuth();

  const [students, setStudents] = useState<Student[]>(() =>
    localStorageRepository.loadStudents(SEED_STUDENTS),
  );
  const [teachers, setTeachers] = useState<Teacher[]>(() =>
    localStorageRepository.loadTeachers(SEED_TEACHERS),
  );
  const [holidays, setHolidays] = useState<Holiday[]>(() =>
    localStorageRepository.loadHolidays(SEED_HOLIDAYS),
  );
  const [attendanceRecords, setAttendanceRecords] = useState<DailyAttendance[]>(
    () =>
      localStorageRepository.loadAttendance(
        createInitialAttendance(SEED_STUDENTS, SEED_HOLIDAYS),
      ),
  );

  useEffect(() => {
    localStorageRepository.saveStudents(students);
  }, [students]);

  useEffect(() => {
    localStorageRepository.saveTeachers(teachers);
  }, [teachers]);

  useEffect(() => {
    localStorageRepository.saveHolidays(holidays);
  }, [holidays]);

  useEffect(() => {
    localStorageRepository.saveAttendance(attendanceRecords);
  }, [attendanceRecords]);

  const getStudentsByClass = useCallback(
    (className: ClassName): Student[] =>
      students
        .filter((student) => student.className === className)
        .sort((a, b) => a.rollNumber - b.rollNumber),
    [students],
  );

  const getAttendanceForClassDate = useCallback(
    (className: ClassName, date: string): DailyAttendance | undefined =>
      attendanceRecords.find(
        (record) => record.className === className && record.date === date,
      ),
    [attendanceRecords],
  );

  const saveDailyAttendance = useCallback(
    (payload: SaveAttendancePayload): ActionResult => {
      if (!currentUser) {
        return { ok: false, error: 'Please sign in to save attendance.' };
      }

      const existing = attendanceRecords.find(
        (item) =>
          item.date === payload.date && item.className === payload.className,
      );
      const permission = canEditAttendanceRecord(
        currentUser,
        payload.className,
        payload.date,
        existing,
      );

      if (!permission.allowed) {
        return {
          ok: false,
          error: permission.reason ?? 'You do not have permission to edit.',
        };
      }

      const nowISO = new Date().toISOString();
      const entry: DailyAttendance = {
        date: payload.date,
        className: payload.className,
        records: { ...payload.records },
        // Teachers automatically lock attendance upon submission; Admin preserves lock or sets locked
        isLocked: currentUser.role === 'teacher' ? true : (existing?.isLocked ?? true),
        markedBy: existing?.markedBy ?? currentUser.name,
        lastEditedBy: currentUser.name,
        lastEditedAt: nowISO,
      };

      setAttendanceRecords((prev) => {
        const index = prev.findIndex(
          (item) =>
            item.date === entry.date && item.className === entry.className,
        );
        if (index === -1) {
          return [...prev, entry];
        }
        const next = [...prev];
        next[index] = entry;
        return next;
      });

      return { ok: true };
    },
    [attendanceRecords, currentUser],
  );

  const setAttendanceLock = useCallback(
    (className: ClassName, date: string, isLocked: boolean): ActionResult => {
      if (!canUnlockAttendance(currentUser) || !currentUser) {
        return { ok: false, error: 'Only Admin can lock or unlock records.' };
      }

      const exists = attendanceRecords.some(
        (item) => item.className === className && item.date === date,
      );
      if (!exists) {
        return { ok: false, error: 'No attendance record found for that date.' };
      }

      const nowISO = new Date().toISOString();
      setAttendanceRecords((prev) =>
        prev.map((item) =>
          item.className === className && item.date === date
            ? {
                ...item,
                isLocked,
                lastEditedBy: currentUser.name,
                lastEditedAt: nowISO,
              }
            : item,
        ),
      );
      return { ok: true };
    },
    [attendanceRecords, currentUser],
  );

  const addStudent = useCallback(
    (student: Omit<Student, 'id'>): ActionResult => {
      if (!canManageStudents(currentUser)) {
        return { ok: false, error: 'Only Admin can add students.' };
      }

      const trimmedName = student.name.trim();
      const trimmedPhone = student.parentPhone.trim();
      if (!trimmedName) {
        return { ok: false, error: 'Student name is required.' };
      }
      if (!Number.isInteger(student.rollNumber) || student.rollNumber < 1) {
        return { ok: false, error: 'Roll number must be a positive integer.' };
      }
      if (!trimmedPhone) {
        return { ok: false, error: 'Parent phone number is required.' };
      }

      const duplicate = students.some(
        (item) =>
          item.className === student.className &&
          item.rollNumber === student.rollNumber,
      );
      if (duplicate) {
        return {
          ok: false,
          error: `Roll number ${student.rollNumber} already exists in ${student.className}.`,
        };
      }

      setStudents((prev) => [
        ...prev,
        {
          id: generateId(student.className),
          name: trimmedName,
          rollNumber: student.rollNumber,
          className: student.className,
          parentPhone: trimmedPhone,
        },
      ]);
      return { ok: true };
    },
    [currentUser, students],
  );

  const updateStudent = useCallback(
    (updated: Student): ActionResult => {
      if (!canManageStudents(currentUser)) {
        return { ok: false, error: 'Only Admin can edit students.' };
      }

      const trimmedName = updated.name.trim();
      const trimmedPhone = updated.parentPhone.trim();
      if (!trimmedName) {
        return { ok: false, error: 'Student name is required.' };
      }
      if (!Number.isInteger(updated.rollNumber) || updated.rollNumber < 1) {
        return { ok: false, error: 'Roll number must be a positive integer.' };
      }
      if (!trimmedPhone) {
        return { ok: false, error: 'Parent phone number is required.' };
      }

      const duplicate = students.some(
        (item) =>
          item.id !== updated.id &&
          item.className === updated.className &&
          item.rollNumber === updated.rollNumber,
      );
      if (duplicate) {
        return {
          ok: false,
          error: `Roll number ${updated.rollNumber} already exists in ${updated.className}.`,
        };
      }

      setStudents((prev) =>
        prev.map((item) =>
          item.id === updated.id
            ? {
                ...updated,
                name: trimmedName,
                parentPhone: trimmedPhone,
              }
            : item,
        ),
      );
      return { ok: true };
    },
    [currentUser, students],
  );

  const deleteStudent = useCallback(
    (studentId: string): ActionResult => {
      if (!canManageStudents(currentUser)) {
        return { ok: false, error: 'Only Admin can delete students.' };
      }

      setStudents((prev) => prev.filter((student) => student.id !== studentId));
      setAttendanceRecords((prev) =>
        prev.map((entry) => {
          if (!(studentId in entry.records)) return entry;
          const remaining = { ...entry.records };
          delete remaining[studentId];
          return { ...entry, records: remaining };
        }),
      );
      return { ok: true };
    },
    [currentUser],
  );

  const addTeacher = useCallback(
    (payload: AddTeacherPayload): ActionResult => {
      if (!canManageTeachers(currentUser)) {
        return { ok: false, error: 'Only Admin can add teachers.' };
      }

      const name = payload.name.trim();
      const username = payload.username.trim().toLowerCase();
      const phone = payload.phone.trim();
      if (!name || !username || !payload.password.trim()) {
        return {
          ok: false,
          error: 'Name, username, and password are required.',
        };
      }
      if (payload.assignedClasses.length === 0) {
        return { ok: false, error: 'Assign at least one class.' };
      }

      const usernameExists = users.some(
        (user) => user.username.toLowerCase() === username,
      );
      if (usernameExists) {
        return { ok: false, error: `Username "${username}" is already taken.` };
      }

      const teacherId = generateId('tch');
      const userId = generateId('usr');

      setTeachers((prev) => [
        ...prev,
        {
          id: teacherId,
          userId,
          name,
          username,
          phone: phone || '—',
          assignedClasses: [...payload.assignedClasses],
        },
      ]);

      syncTeacherUser({
        userId,
        username,
        password: payload.password.trim(),
        name,
        assignedClasses: payload.assignedClasses,
      });

      return { ok: true };
    },
    [currentUser, syncTeacherUser, users],
  );

  const updateTeacher = useCallback(
    (payload: UpdateTeacherPayload): ActionResult => {
      if (!canManageTeachers(currentUser)) {
        return { ok: false, error: 'Only Admin can edit teachers.' };
      }

      const existing = teachers.find((item) => item.id === payload.id);
      if (!existing) {
        return { ok: false, error: 'Teacher not found.' };
      }

      const name = payload.name.trim();
      const username = payload.username.trim().toLowerCase();
      const phone = payload.phone.trim();
      if (!name || !username) {
        return { ok: false, error: 'Name and username are required.' };
      }
      if (payload.assignedClasses.length === 0) {
        return { ok: false, error: 'Assign at least one class.' };
      }

      const usernameExists = users.some(
        (user) =>
          user.id !== existing.userId &&
          user.username.toLowerCase() === username,
      );
      if (usernameExists) {
        return { ok: false, error: `Username "${username}" is already taken.` };
      }

      setTeachers((prev) =>
        prev.map((item) =>
          item.id === payload.id
            ? {
                ...item,
                name,
                username,
                phone: phone || '—',
                assignedClasses: [...payload.assignedClasses],
              }
            : item,
        ),
      );

      syncTeacherUser({
        userId: existing.userId,
        username,
        password: payload.password?.trim() || undefined,
        name,
        assignedClasses: payload.assignedClasses,
      });

      return { ok: true };
    },
    [currentUser, syncTeacherUser, teachers, users],
  );

  const deleteTeacher = useCallback(
    (teacherId: string): ActionResult => {
      if (!canManageTeachers(currentUser)) {
        return { ok: false, error: 'Only Admin can remove teachers.' };
      }

      const existing = teachers.find((item) => item.id === teacherId);
      if (!existing) {
        return { ok: false, error: 'Teacher not found.' };
      }

      setTeachers((prev) => prev.filter((item) => item.id !== teacherId));
      deleteTeacherUser(existing.userId);
      return { ok: true };
    },
    [currentUser, deleteTeacherUser, teachers],
  );

  const addHoliday = useCallback(
    (holiday: Holiday): ActionResult => {
      if (!canManageHolidays(currentUser)) {
        return { ok: false, error: 'Only Admin can manage holidays.' };
      }

      const reason = holiday.reason.trim();
      if (!holiday.date || !reason) {
        return { ok: false, error: 'Date and holiday reason are required.' };
      }

      if (holidays.some((item) => item.date === holiday.date)) {
        return {
          ok: false,
          error: `A holiday is already marked on ${holiday.date}.`,
        };
      }

      setHolidays((prev) =>
        [...prev, { date: holiday.date, reason }].sort((a, b) =>
          a.date.localeCompare(b.date),
        ),
      );
      return { ok: true };
    },
    [currentUser, holidays],
  );

  const removeHoliday = useCallback(
    (date: string): ActionResult => {
      if (!canManageHolidays(currentUser)) {
        return { ok: false, error: 'Only Admin can remove holidays.' };
      }

      setHolidays((prev) => prev.filter((item) => item.date !== date));
      return { ok: true };
    },
    [currentUser],
  );

  const resetDemoData = useCallback((): ActionResult => {
    if (!canManageHolidays(currentUser) || !currentUser) {
      return { ok: false, error: 'Only Admin can reset demo data.' };
    }
    localStorageRepository.clearAll();
    localStorageRepository.saveSessionUserId(currentUser.id);
    resetUsers();
    setStudents(SEED_STUDENTS);
    setTeachers(SEED_TEACHERS);
    setHolidays(SEED_HOLIDAYS);
    setAttendanceRecords(createInitialAttendance(SEED_STUDENTS, SEED_HOLIDAYS));
    return { ok: true };
  }, [currentUser, resetUsers]);

  const value = useMemo<AttendanceContextValue>(
    () => ({
      students,
      teachers,
      attendanceRecords,
      holidays,
      getStudentsByClass,
      getAttendanceForClassDate,
      saveDailyAttendance,
      setAttendanceLock,
      addStudent,
      updateStudent,
      deleteStudent,
      addTeacher,
      updateTeacher,
      deleteTeacher,
      addHoliday,
      removeHoliday,
      resetDemoData,
    }),
    [
      students,
      teachers,
      attendanceRecords,
      holidays,
      getStudentsByClass,
      getAttendanceForClassDate,
      saveDailyAttendance,
      setAttendanceLock,
      addStudent,
      updateStudent,
      deleteStudent,
      addTeacher,
      updateTeacher,
      deleteTeacher,
      addHoliday,
      removeHoliday,
      resetDemoData,
    ],
  );

  return (
    <AttendanceContext.Provider value={value}>
      {children}
    </AttendanceContext.Provider>
  );
}

export function useAttendance(): AttendanceContextValue {
  const context = useContext(AttendanceContext);
  if (!context) {
    throw new Error('useAttendance must be used within an AttendanceProvider');
  }
  return context;
}
