import { useState, type FormEvent } from 'react';
import { AdminDirectoryTabs } from '../components/AdminDirectoryTabs';
import { Modal } from '../components/Modal';
import { useAttendance } from '../context/AttendanceContext';
import { useToast } from '../context/ToastContext';
import {
  CLASS_NAMES,
  type ClassName,
  type PageId,
  type Teacher,
} from '../types';
import styles from './Management.module.css';

interface TeacherManagementProps {
  onNavigate?: (page: PageId) => void;
}

interface TeacherFormState {
  name: string;
  username: string;
  password: string;
  phone: string;
  assignedClasses: ClassName[];
}

export function TeacherManagement({ onNavigate }: TeacherManagementProps) {
  const { teachers, addTeacher, updateTeacher, deleteTeacher } =
    useAttendance();
  const { showToast } = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [form, setForm] = useState<TeacherFormState>({
    name: '',
    username: '',
    password: '',
    phone: '+91 ',
    assignedClasses: [],
  });

  const openAddModal = () => {
    setEditingTeacher(null);
    setFormError(null);
    setForm({
      name: '',
      username: '',
      password: '',
      phone: '+91 ',
      assignedClasses: ['Class 1'],
    });
    setModalOpen(true);
  };

  const openEditModal = (teacher: Teacher) => {
    setEditingTeacher(teacher);
    setFormError(null);
    setForm({
      name: teacher.name,
      username: teacher.username,
      password: '',
      phone: teacher.phone,
      assignedClasses: [...teacher.assignedClasses],
    });
    setModalOpen(true);
  };

  const toggleClass = (className: ClassName) => {
    setForm((prev) => {
      const has = prev.assignedClasses.includes(className);
      return {
        ...prev,
        assignedClasses: has
          ? prev.assignedClasses.filter((c) => c !== className)
          : [...prev.assignedClasses, className],
      };
    });
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = editingTeacher
      ? updateTeacher({
          id: editingTeacher.id,
          name: form.name,
          username: form.username,
          password: form.password || undefined,
          phone: form.phone,
          assignedClasses: form.assignedClasses,
        })
      : addTeacher({
          name: form.name,
          username: form.username,
          password: form.password,
          phone: form.phone,
          assignedClasses: form.assignedClasses,
        });

    if (!result.ok) {
      setFormError(result.error ?? 'Could not save teacher.');
      return;
    }

    setModalOpen(false);
    showToast(
      editingTeacher ? 'Teacher updated successfully.' : 'Teacher added.',
      'success',
    );
  };

  const handleDelete = (teacher: Teacher) => {
    if (
      !window.confirm(
        `Remove ${teacher.name} and revoke their login (${teacher.username})?`,
      )
    ) {
      return;
    }
    const result = deleteTeacher(teacher.id);
    if (!result.ok) {
      showToast(result.error ?? 'Could not remove teacher.', 'error');
      return;
    }
    showToast(`${teacher.name} removed.`, 'success');
  };

  return (
    <div className={styles.page}>
      <div className={styles.headerRow}>
        <div>
          <h2 className={styles.title}>School Directory &amp; Calendar</h2>
          <p className={styles.subtitle}>
            Assign teachers to classes and manage login credentials.
          </p>
        </div>
        <button
          type="button"
          className={styles.btnPrimary}
          onClick={openAddModal}
        >
          + Add Teacher
        </button>
      </div>

      {onNavigate && (
        <AdminDirectoryTabs activePage="teachers" onNavigate={onNavigate} />
      )}

      <section className={styles.panel}>
        <div className={styles.panelHeader}>
          <h3 className={styles.panelTitle}>Faculty &amp; Class Assignments</h3>
          <span className={styles.panelMeta}>
            {teachers.length} teacher{teachers.length === 1 ? '' : 's'}
          </span>
        </div>

        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Teacher Name</th>
                <th>Username</th>
                <th>Phone</th>
                <th>Assigned Classes</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {teachers.map((teacher) => (
                <tr key={teacher.id}>
                  <td className={styles.primaryText}>{teacher.name}</td>
                  <td className={styles.numCell}>{teacher.username}</td>
                  <td className={styles.numCell}>{teacher.phone}</td>
                  <td>
                    {teacher.assignedClasses.map((cls) => (
                      <span key={cls} className={styles.tag}>
                        {cls}
                      </span>
                    ))}
                  </td>
                  <td>
                    <div className={styles.actionsCell}>
                      <button
                        type="button"
                        className={styles.btnSecondary}
                        onClick={() => openEditModal(teacher)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className={styles.btnDanger}
                        onClick={() => handleDelete(teacher)}
                      >
                        Remove
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <Modal
        isOpen={modalOpen}
        title={editingTeacher ? 'Edit Teacher' : 'Add New Teacher'}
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
              form="teacher-form"
              className={styles.btnPrimary}
            >
              {editingTeacher ? 'Save Changes' : 'Create Teacher'}
            </button>
          </>
        }
      >
        <form
          id="teacher-form"
          className={styles.formGrid}
          onSubmit={handleSubmit}
        >
          <div className={styles.field}>
            <label htmlFor="tf-name" className={styles.label}>
              Full Name
            </label>
            <input
              id="tf-name"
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
            <label htmlFor="tf-username" className={styles.label}>
              Login Username
            </label>
            <input
              id="tf-username"
              type="text"
              className={styles.input}
              value={form.username}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, username: event.target.value }))
              }
              required
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="tf-password" className={styles.label}>
              {editingTeacher
                ? 'New Password (leave blank to keep current)'
                : 'Password'}
            </label>
            <input
              id="tf-password"
              type="password"
              className={styles.input}
              value={form.password}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, password: event.target.value }))
              }
              required={!editingTeacher}
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="tf-phone" className={styles.label}>
              Phone Number
            </label>
            <input
              id="tf-phone"
              type="tel"
              className={styles.input}
              value={form.phone}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, phone: event.target.value }))
              }
            />
          </div>

          <div className={styles.field}>
            <span className={styles.label}>Assigned Classes</span>
            <div className={styles.checkboxGrid}>
              {CLASS_NAMES.map((cls) => (
                <label key={cls} className={styles.checkboxItem}>
                  <input
                    type="checkbox"
                    checked={form.assignedClasses.includes(cls)}
                    onChange={() => toggleClass(cls)}
                  />
                  <span>{cls}</span>
                </label>
              ))}
            </div>
          </div>

          {formError && <p className={styles.errorText}>{formError}</p>}
        </form>
      </Modal>
    </div>
  );
}
