import {
  CLASS_NAMES,
  type AttendanceStatus,
  type ClassName,
  type DailyAttendance,
  type Holiday,
  type Student,
  type Teacher,
  type User,
} from '../types';
import {
  formatISODate,
  getPastWorkingDates,
  getTodayISO,
  isSunday,
  parseISODate,
} from '../utils/dateUtils';

export const SEED_STUDENTS: Student[] = [
  // Nursery (6)
  { id: 'nur-01', name: 'Aarav Sharma', rollNumber: 1, className: 'Nursery', parentPhone: '+91 98101 23401' },
  { id: 'nur-02', name: 'Ananya Verma', rollNumber: 2, className: 'Nursery', parentPhone: '+91 98101 23402' },
  { id: 'nur-03', name: 'Kabir Patel', rollNumber: 3, className: 'Nursery', parentPhone: '+91 98101 23403' },
  { id: 'nur-04', name: 'Myra Nair', rollNumber: 4, className: 'Nursery', parentPhone: '+91 98101 23404' },
  { id: 'nur-05', name: 'Reyansh Gupta', rollNumber: 5, className: 'Nursery', parentPhone: '+91 98101 23405' },
  { id: 'nur-06', name: 'Zara Siddiqui', rollNumber: 6, className: 'Nursery', parentPhone: '+91 98101 23406' },

  // LKG (6)
  { id: 'lkg-01', name: 'Advait Kulkarni', rollNumber: 1, className: 'LKG', parentPhone: '+91 98102 34501' },
  { id: 'lkg-02', name: 'Diya Reddy', rollNumber: 2, className: 'LKG', parentPhone: '+91 98102 34502' },
  { id: 'lkg-03', name: 'Ishaan Mehta', rollNumber: 3, className: 'LKG', parentPhone: '+91 98102 34503' },
  { id: 'lkg-04', name: 'Kiara Joshi', rollNumber: 4, className: 'LKG', parentPhone: '+91 98102 34504' },
  { id: 'lkg-05', name: 'Pranav Iyer', rollNumber: 5, className: 'LKG', parentPhone: '+91 98102 34505' },
  { id: 'lkg-06', name: 'Sana Khan', rollNumber: 6, className: 'LKG', parentPhone: '+91 98102 34506' },

  // UKG (6)
  { id: 'ukg-01', name: 'Arjun Malhotra', rollNumber: 1, className: 'UKG', parentPhone: '+91 98103 45601' },
  { id: 'ukg-02', name: 'Avni Chatterjee', rollNumber: 2, className: 'UKG', parentPhone: '+91 98103 45602' },
  { id: 'ukg-03', name: 'Dhruv Bansal', rollNumber: 3, className: 'UKG', parentPhone: '+91 98103 45603' },
  { id: 'ukg-04', name: 'Inaya Shaikh', rollNumber: 4, className: 'UKG', parentPhone: '+91 98103 45604' },
  { id: 'ukg-05', name: 'Neev Deshmukh', rollNumber: 5, className: 'UKG', parentPhone: '+91 98103 45605' },
  { id: 'ukg-06', name: 'Tara Menon', rollNumber: 6, className: 'UKG', parentPhone: '+91 98103 45606' },

  // Class 1 (6)
  { id: 'cls1-01', name: 'Atharv Singh', rollNumber: 1, className: 'Class 1', parentPhone: '+91 98104 56701' },
  { id: 'cls1-02', name: 'Bhavna Tiwari', rollNumber: 2, className: 'Class 1', parentPhone: '+91 98104 56702' },
  { id: 'cls1-03', name: 'Devansh Agarwal', rollNumber: 3, className: 'Class 1', parentPhone: '+91 98104 56703' },
  { id: 'cls1-04', name: 'Ira Mukherjee', rollNumber: 4, className: 'Class 1', parentPhone: '+91 98104 56704' },
  { id: 'cls1-05', name: 'Kunal Rathore', rollNumber: 5, className: 'Class 1', parentPhone: '+91 98104 56705' },
  { id: 'cls1-06', name: 'Meera Pillai', rollNumber: 6, className: 'Class 1', parentPhone: '+91 98104 56706' },

  // Class 2 (6)
  { id: 'cls2-01', name: 'Aditya Mishra', rollNumber: 1, className: 'Class 2', parentPhone: '+91 98105 67801' },
  { id: 'cls2-02', name: 'Chhavi Saxena', rollNumber: 2, className: 'Class 2', parentPhone: '+91 98105 67802' },
  { id: 'cls2-03', name: 'Harshvardhan Rao', rollNumber: 3, className: 'Class 2', parentPhone: '+91 98105 67803' },
  { id: 'cls2-04', name: 'Jhanvi Bhatt', rollNumber: 4, className: 'Class 2', parentPhone: '+91 98105 67804' },
  { id: 'cls2-05', name: 'Mohammed Ayaan', rollNumber: 5, className: 'Class 2', parentPhone: '+91 98105 67805' },
  { id: 'cls2-06', name: 'Riddhi Kapoor', rollNumber: 6, className: 'Class 2', parentPhone: '+91 98105 67806' },

  // Class 3 (6)
  { id: 'cls3-01', name: 'Aryan Yadav', rollNumber: 1, className: 'Class 3', parentPhone: '+91 98106 78901' },
  { id: 'cls3-02', name: 'Gauri Chauhan', rollNumber: 2, className: 'Class 3', parentPhone: '+91 98106 78902' },
  { id: 'cls3-03', name: 'Lakshya Jain', rollNumber: 3, className: 'Class 3', parentPhone: '+91 98106 78903' },
  { id: 'cls3-04', name: 'Navya Subramanian', rollNumber: 4, className: 'Class 3', parentPhone: '+91 98106 78904' },
  { id: 'cls3-05', name: 'Rohan Das', rollNumber: 5, className: 'Class 3', parentPhone: '+91 98106 78905' },
  { id: 'cls3-06', name: 'Siya Pandey', rollNumber: 6, className: 'Class 3', parentPhone: '+91 98106 78906' },

  // Class 4 (5)
  { id: 'cls4-01', name: 'Anirudh Venkatesh', rollNumber: 1, className: 'Class 4', parentPhone: '+91 98107 89001' },
  { id: 'cls4-02', name: 'Ishita Sen', rollNumber: 2, className: 'Class 4', parentPhone: '+91 98107 89002' },
  { id: 'cls4-03', name: 'Manav Arora', rollNumber: 3, className: 'Class 4', parentPhone: '+91 98107 89003' },
  { id: 'cls4-04', name: 'Pari Thakur', rollNumber: 4, className: 'Class 4', parentPhone: '+91 98107 89004' },
  { id: 'cls4-05', name: 'Yashraj Solanki', rollNumber: 5, className: 'Class 4', parentPhone: '+91 98107 89005' },

  // Class 5 (6)
  { id: 'cls5-01', name: 'Aayush Dubey', rollNumber: 1, className: 'Class 5', parentPhone: '+91 98108 90101' },
  { id: 'cls5-02', name: 'Bhumika Shetty', rollNumber: 2, className: 'Class 5', parentPhone: '+91 98108 90102' },
  { id: 'cls5-03', name: 'Farhan Qureshi', rollNumber: 3, className: 'Class 5', parentPhone: '+91 98108 90103' },
  { id: 'cls5-04', name: 'Kavya Nambiar', rollNumber: 4, className: 'Class 5', parentPhone: '+91 98108 90104' },
  { id: 'cls5-05', name: 'Nikhil Srivastava', rollNumber: 5, className: 'Class 5', parentPhone: '+91 98108 90105' },
  { id: 'cls5-06', name: 'Tanvi Gokhale', rollNumber: 6, className: 'Class 5', parentPhone: '+91 98108 90106' },

  // Class 6 (5)
  { id: 'cls6-01', name: 'Abhinav Tripathi', rollNumber: 1, className: 'Class 6', parentPhone: '+91 98109 01201' },
  { id: 'cls6-02', name: 'Divya Krishnan', rollNumber: 2, className: 'Class 6', parentPhone: '+91 98109 01202' },
  { id: 'cls6-03', name: 'Gurpreet Kaur', rollNumber: 3, className: 'Class 6', parentPhone: '+91 98109 01203' },
  { id: 'cls6-04', name: 'Siddharth Pawar', rollNumber: 4, className: 'Class 6', parentPhone: '+91 98109 01204' },
  { id: 'cls6-05', name: 'Vanshika Rawat', rollNumber: 5, className: 'Class 6', parentPhone: '+91 98109 01205' },

  // Class 7 (6)
  { id: 'cls7-01', name: 'Aakriti Ghosh', rollNumber: 1, className: 'Class 7', parentPhone: '+91 98110 12301' },
  { id: 'cls7-02', name: 'Chirag Prajapati', rollNumber: 2, className: 'Class 7', parentPhone: '+91 98110 12302' },
  { id: 'cls7-03', name: 'Harpreet Gill', rollNumber: 3, className: 'Class 7', parentPhone: '+91 98110 12303' },
  { id: 'cls7-04', name: 'Nandini Kulkarni', rollNumber: 4, className: 'Class 7', parentPhone: '+91 98110 12304' },
  { id: 'cls7-05', name: 'Rehan Ansari', rollNumber: 5, className: 'Class 7', parentPhone: '+91 98110 12305' },
  { id: 'cls7-06', name: 'Shreya Hegde', rollNumber: 6, className: 'Class 7', parentPhone: '+91 98110 12306' },

  // Class 8 (6)
  { id: 'cls8-01', name: 'Akshat Bhardwaj', rollNumber: 1, className: 'Class 8', parentPhone: '+91 98111 23401' },
  { id: 'cls8-02', name: 'Deepika Kashyap', rollNumber: 2, className: 'Class 8', parentPhone: '+91 98111 23402' },
  { id: 'cls8-03', name: 'Karthik Rajagopal', rollNumber: 3, className: 'Class 8', parentPhone: '+91 98111 23403' },
  { id: 'cls8-04', name: 'Mahima Choudhary', rollNumber: 4, className: 'Class 8', parentPhone: '+91 98111 23404' },
  { id: 'cls8-05', name: 'Pratiksha Sawant', rollNumber: 5, className: 'Class 8', parentPhone: '+91 98111 23405' },
  { id: 'cls8-06', name: 'Raghavendra Shukla', rollNumber: 6, className: 'Class 8', parentPhone: '+91 98111 23406' },
];

export const SEED_TEACHERS: Teacher[] = [
  {
    id: 'tch-1',
    userId: 'usr-teacher1',
    name: 'Mrs. Sunita Sharma',
    username: 'teacher1',
    phone: '+91 98201 11001',
    assignedClasses: ['Class 1'],
  },
  {
    id: 'tch-5',
    userId: 'usr-teacher5',
    name: 'Mr. Arvind Verma',
    username: 'teacher5',
    phone: '+91 98201 11005',
    assignedClasses: ['Class 5'],
  },
  {
    id: 'tch-pre',
    userId: 'usr-teacher-pre',
    name: 'Ms. Kavita Joshi',
    username: 'teacher_pre',
    phone: '+91 98201 11002',
    assignedClasses: ['Nursery', 'LKG', 'UKG'],
  },
  {
    id: 'tch-pri',
    userId: 'usr-teacher-pri',
    name: 'Mr. Manoj Tiwari',
    username: 'teacher_pri',
    phone: '+91 98201 11003',
    assignedClasses: ['Class 2', 'Class 3', 'Class 4'],
  },
  {
    id: 'tch-mid',
    userId: 'usr-teacher-mid',
    name: 'Mrs. Rekha Nair',
    username: 'teacher_mid',
    phone: '+91 98201 11006',
    assignedClasses: ['Class 6', 'Class 7', 'Class 8'],
  },
];

export const SEED_USERS: User[] = [
  {
    id: 'usr-admin',
    username: 'admin',
    password: 'admin123',
    name: 'Dr. Rajeshwar Prasad',
    role: 'admin',
  },
  {
    id: 'usr-teacher1',
    username: 'teacher1',
    password: 'teach123',
    name: 'Mrs. Sunita Sharma',
    role: 'teacher',
    assignedClasses: ['Class 1'],
  },
  {
    id: 'usr-teacher5',
    username: 'teacher5',
    password: 'teach123',
    name: 'Mr. Arvind Verma',
    role: 'teacher',
    assignedClasses: ['Class 5'],
  },
  {
    id: 'usr-teacher-pre',
    username: 'teacher_pre',
    password: 'teach123',
    name: 'Ms. Kavita Joshi',
    role: 'teacher',
    assignedClasses: ['Nursery', 'LKG', 'UKG'],
  },
  {
    id: 'usr-teacher-pri',
    username: 'teacher_pri',
    password: 'teach123',
    name: 'Mr. Manoj Tiwari',
    role: 'teacher',
    assignedClasses: ['Class 2', 'Class 3', 'Class 4'],
  },
  {
    id: 'usr-teacher-mid',
    username: 'teacher_mid',
    password: 'teach123',
    name: 'Mrs. Rekha Nair',
    role: 'teacher',
    assignedClasses: ['Class 6', 'Class 7', 'Class 8'],
  },
];

function buildSeedHolidays(): Holiday[] {
  const today = parseISODate(getTodayISO());
  const year = today.getFullYear();

  const shiftDays = (offset: number): string => {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset);
    if (isSunday(formatISODate(d))) {
      d.setDate(d.getDate() + (offset >= 0 ? 1 : -1));
    }
    return formatISODate(d);
  };

  const recentHoliday = shiftDays(-5);
  const upcomingHoliday = shiftDays(6);

  const raw: Holiday[] = [
    { date: `${year}-01-26`, reason: 'Republic Day' },
    { date: `${year}-08-15`, reason: 'Independence Day' },
    { date: `${year}-10-02`, reason: 'Gandhi Jayanti' },
    { date: recentHoliday, reason: 'School Annual Day' },
    { date: upcomingHoliday, reason: 'Winter Break' },
  ];

  // Ensure uniqueness by date and exclude today so live roll call is ready
  const todayISO = getTodayISO();
  const seen = new Set<string>();
  return raw
    .filter((item) => item.date !== todayISO)
    .filter((item) => {
      if (seen.has(item.date)) return false;
      seen.add(item.date);
      return true;
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}

export const SEED_HOLIDAYS: Holiday[] = buildSeedHolidays();

const TODAY_MARKED_CLASSES: ClassName[] = [
  'Nursery',
  'LKG',
  'Class 2',
  'Class 3',
  'Class 6',
];

function findTeacherNameForClass(className: ClassName): string {
  const teacher = SEED_TEACHERS.find((item) =>
    item.assignedClasses.includes(className),
  );
  return teacher ? teacher.name : 'Dr. Rajeshwar Prasad';
}

function deterministicStatus(
  studentId: string,
  dayIndex: number,
  classIndex: number,
): AttendanceStatus {
  // Keep cls1-01 below 75% (8/12 => 66.7%) so Admin low-attendance alerts look realistic
  if (studentId === 'cls1-01') {
    const pattern: AttendanceStatus[] = [
      'P', 'A', 'P', 'P', 'L', 'P', 'A', 'P', 'P', 'A', 'P', 'P',
    ];
    return pattern[dayIndex % pattern.length] ?? 'P';
  }

  // Two more students below 75% so Admin Dashboard low-attendance alerts look realistic
  if (studentId === 'cls5-03' || studentId === 'cls3-05') {
    const pattern: AttendanceStatus[] = [
      'P', 'A', 'P', 'A', 'P', 'L', 'P', 'A', 'P', 'A', 'P', 'P',
    ];
    return pattern[dayIndex % pattern.length] ?? 'P';
  }

  // Deterministic hash-like variation (~85-92% present)
  let hash = dayIndex * 17 + classIndex * 31;
  for (let i = 0; i < studentId.length; i += 1) {
    hash += studentId.charCodeAt(i) * (i + 3);
  }
  const mod = hash % 20;
  if (mod === 0 || mod === 1) return 'A';
  if (mod === 2) return 'L';
  return 'P';
}

export function createInitialAttendance(
  students: Student[] = SEED_STUDENTS,
  holidays: Holiday[] = SEED_HOLIDAYS,
): DailyAttendance[] {
  const todayISO = getTodayISO();
  const pastWorkingDates = getPastWorkingDates(12, holidays, todayISO);
  const result: DailyAttendance[] = [];

  for (let cIdx = 0; cIdx < CLASS_NAMES.length; cIdx += 1) {
    const className = CLASS_NAMES[cIdx];
    const classStudents = students.filter((s) => s.className === className);
    const teacherName = findTeacherNameForClass(className);

    for (let dIdx = 0; dIdx < pastWorkingDates.length; dIdx += 1) {
      const date = pastWorkingDates[dIdx];
      const records: Record<string, AttendanceStatus> = {};
      for (const student of classStudents) {
        records[student.id] = deterministicStatus(student.id, dIdx, cIdx);
      }

      result.push({
        date,
        className,
        records,
        isLocked: true,
        markedBy: teacherName,
        lastEditedBy: teacherName,
        lastEditedAt: `${date}T09:15:00`,
      });
    }

    if (TODAY_MARKED_CLASSES.includes(className)) {
      const records: Record<string, AttendanceStatus> = {};
      for (const student of classStudents) {
        records[student.id] = deterministicStatus(student.id, 13, cIdx);
      }
      result.push({
        date: todayISO,
        className,
        records,
        isLocked: true,
        markedBy: teacherName,
        lastEditedBy: teacherName,
        lastEditedAt: `${todayISO}T09:05:00`,
      });
    }
  }

  return result;
}
