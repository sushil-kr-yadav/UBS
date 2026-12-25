import { useMemo, useState, type FormEvent } from 'react';
import { AdminDirectoryTabs } from '../components/AdminDirectoryTabs';
import { Modal } from '../components/Modal';
import { useAttendance } from '../context/AttendanceContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  CLASS_NAMES,
  type ClassName,
  type PageId,
  type Student,
} from '../types';
import {
  canManageStudents,
  getAccessibleClasses,
} from '../utils/permissions';
import styles from './Management.module.css';

interface StudentManagementProps {
  onNavigate?: (page: PageId) => void;
  externalSearch?: string;
}

interface StudentFormState {
  name: string;
  rollNumber: string;
  className: ClassName;
  parentPhone: string;
}

export function StudentManagement({
  onNavigate,
  externalSearch = '',
}: StudentManagementProps) {
  const { currentUser } = useAuth();
  const { students, addStudent, updateStudent, deleteStudent } =
    useAttendance();
  const { showToast } = useToast();

  const isAdmin = canManageStudents(currentUser);
  const accessibleClasses = useMemo(
    () => getAccessibleClasses(currentUser),
    [currentUser],
  );

  const [classFilter, setClassFilter] = useState<'ALL' | ClassName>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [form, setForm] = useState<StudentFormState>({
    name: '',
    rollNumber: '1',
    className: accessibleClasses[0] ?? 'Class 1',
    parentPhone: '+91 ',
  });

  const filteredStudents = useMemo(() => {
    const q = (searchQuery || externalSearch).trim().toLowerCase();
    return students
      .filter((s) => accessibleClasses.includes(s.className))
      .filter((s) =>
        classFilter === 'ALL' ? true : s.className === classFilter,
      )
      .filter((s) => {
        if (!q) return true;
        return (
          s.name.toLowerCase().includes(q) ||
          String(s.rollNumber).includes(q) ||
          s.parentPhone.toLowerCase().includes(q)
        );
      })
      .sort((a, b) =>
        a.className === b.className
          ? a.rollNumber - b.rollNumber
          : CLASS_NAMES.indexOf(a.className) - CLASS_NAMES.indexOf(b.className),
      );
  }, [students, accessibleClasses, classFilter, searchQuery, externalSearch]);

  const suggestNextRoll = (className: ClassName): number => {
    const rolls = students
      .filter((s) => s.className === className)
      .map((s) => s.rollNumber);
    return rolls.length > 0 ? Math.max(...rolls) + 1 : 1;
  };

  const openAddModal = () => {
    const targetClass =
      classFilter !== 'ALL' ? classFilter : (accessibleClasses[0] ?? 'Class 1');
    setEditingStudent(null);
    setFormError(null);
    setForm({
      name: '',
      rollNumber: String(suggestNextRoll(targetClass)),
      className: targetClass,
      parentPhone: '+91 ',
    });
    setModalOpen(true);
  };

  const openEditModal = (student: Student) => {
    setEditingStudent(student);
    setFormError(null);
    setForm({
      name: student.name,
      rollNumber: String(student.rollNumber),
      className: student.className,
      parentPhone: student.parentPhone,
    });
    setModalOpen(true);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const rollNumber = Number(form.rollNumber);
    const result = editingStudent
      ? updateStudent({
          id: editingStudent.id,
          name: form.name,
          rollNumber,
          className: form.className,
          parentPhone: form.parentPhone,
        })
      : addStudent({
          name: form.name,
          rollNumber,
          className: form.className,
          parentPhone: form.parentPhone,
        });

    if (!result.ok) {
      setFormError(result.error ?? 'Could not save student.');
      return;
    }

    setModalOpen(false);
    showToast(
      editingStudent ? 'Student updated successfully.' : 'Student added.',
      'success',
    );
  };

  const handleDelete = (student: Student) => {
    if (!window.confirm(`Remove ${student.name} from ${student.className}?`)) {
      return;
    }
    const result = deleteStudent(student.id);
    if (!result.ok) {
      showToast(result.error ?? 'Could not remove student.', 'error');
      return;
    }
    showToast(`${student.name} removed from roster.`, 'success');
  };

  return (
    <div className={styles.page}>
      <div className={styles.headerRow}>
        <div>
          <h2 className={styles.title}>
            {isAdmin ? 'School Directory & Calendar' : 'Assigned Class Roster'}
          </h2>
          <p className={styles.subtitle}>
            {isAdmin
              ? 'Add, edit, transfer, or remove students (duplicate roll numbers prevented per class).'
              : `Read-only roster for ${accessibleClasses.join(', ')}. Contact Admin for roster edits.`}
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            className={styles.btnPrimary}
            onClick={openAddModal}
          >
            + Add Student
          </button>
        )}
      </div>

      {isAdmin && onNavigate && (
        <AdminDirectoryTabs activePage="students" onNavigate={onNavigate} />
      )}

      {!isAdmin && (
        <div className={styles.infoBanner}>
          Teachers have read-only access to student records in their assigned
          class(es).
        </div>
      )}

      <div className={styles.controls}>
        <div className={styles.field}>
          <label htmlFor="student-class-filter" className={styles.label}>
            Class Filter
          </label>
          <select
            id="student-class-filter"
            className={styles.input}
            value={classFilter}
            onChange={(event) =>
              setClassFilter(event.target.value as 'ALL' | ClassName)
            }
          >
            <option value="ALL">All Accessible Classes</option>
            {accessibleClasses.map((cls) => (
              <option key={cls} value={cls}>
                {cls}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.field} style={{ flex: 1 }}>
          <label htmlFor="student-search" className={styles.label}>
            Search
          </label>
          <input
            id="student-search"
            type="search"
            className={styles.input}
            placeholder="Search by name, roll number, or phone..."
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
          />
        </div>
      </div>

      <section className={styles.panel}>
        <div className={styles.panelHeader}>
          <h3 className={styles.panelTitle}>Student Directory</h3>
          <span className={styles.panelMeta}>
            {filteredStudents.length} student
            {filteredStudents.length === 1 ? '' : 's'}
          </span>
        </div>

        {filteredStudents.length === 0 ? (
          <p className={styles.emptyState}>No matching students found.</p>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Roll No.</th>
                  <th>Name</th>
                  <th>Class</th>
                  <th>Parent Phone (Ref)</th>
                  {isAdmin && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {filteredStudents.map((student) => (
                  <tr key={student.id}>
                    <td className={styles.numCell}>
                      {String(student.rollNumber).padStart(2, '0')}
                    </td>
                    <td className={styles.primaryText}>{student.name}</td>
                    <td>{student.className}</td>
                    <td className={styles.numCell}>{student.parentPhone}</td>
                    {isAdmin && (
                      <td>
                        <div className={styles.actionsCell}>
                          <button
                            type="button"
                            className={styles.btnSecondary}
                            onClick={() => openEditModal(student)}
                          >
                            Edit / Transfer
                          </button>
                          <button
                            type="button"
                            className={styles.btnDanger}
                            onClick={() => handleDelete(student)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {isAdmin && (
        <Modal
          isOpen={modalOpen}
          title={editingStudent ? 'Edit / Transfer Student' : 'Add New Student'}
          onClose={() => setModalOpen(false)}
          footer={
            <>
              <button
                type="button"
                className={styles.btnSecondary}
                onClick={() => setModalOpen(false)}
              >
                Cancel
              </button>
              <button
                type="submit"
                form="student-form"
                className={styles.btnPrimary}
              >
                {editingStudent ? 'Save Changes' : 'Add Student'}
              </button>
            </>
          }
        >
          <form
            id="student-form"
            className={styles.formGrid}
            onSubmit={handleSubmit}
          >
            <div className={styles.field}>
              <label htmlFor="sf-name" className={styles.label}>
                Full Name
              </label>
              <input
                id="sf-name"
                type="text"
                className={styles.input}
                value={form.name}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, name: event.target.value }))
                }
                required
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="sf-class" className={styles.label}>
                Class
              </label>
              <select
                id="sf-class"
                className={styles.input}
                value={form.className}
                onChange={(event) => {
                  const nextClass = event.target.value as ClassName;
                  setForm((prev) => ({
                    ...prev,
                    className: nextClass,
                    rollNumber: editingStudent
                      ? prev.rollNumber
                      : String(suggestNextRoll(nextClass)),
                  }));
                }}
              >
                {CLASS_NAMES.map((cls) => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.field}>
              <label htmlFor="sf-roll" className={styles.label}>
                Roll Number
              </label>
              <input
                id="sf-roll"
                type="number"
                min={1}
                className={styles.input}
                value={form.rollNumber}
                onChange={(event) =>
                  setForm((prev) => ({
                    ...prev,
                    rollNumber: event.target.value,
                  }))
                }
                required
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="sf-phone" className={styles.label}>
                Parent Phone
              </label>
              <input
                id="sf-phone"
                type="tel"
                className={styles.input}
                value={form.parentPhone}
                onChange={(event) =>
                  setForm((prev) => ({
                    ...prev,
                    parentPhone: event.target.value,
                  }))
                }
                placeholder="+91 98XXXXXXXX"
                required
              />
            </div>

            {formError && <p className={styles.errorText}>{formError}</p>}
          </form>
        </Modal>
      )}
    </div>
  );
}
