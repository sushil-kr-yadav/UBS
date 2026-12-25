import type { ReactNode } from 'react';
import { useAuth } from '../context/AuthContext';
import type { PageId } from '../types';
import { canAccessPage, getDefaultPageForRole } from '../utils/permissions';
import styles from './ProtectedRoute.module.css';

interface ProtectedRouteProps {
  page: PageId;
  onRedirect: (page: PageId) => void;
  children: ReactNode;
}

export function ProtectedRoute({
  page,
  onRedirect,
  children,
}: ProtectedRouteProps) {
  const { currentUser } = useAuth();

  if (!currentUser) {
    return null;
  }

  if (!canAccessPage(currentUser, page)) {
    const fallbackPage = getDefaultPageForRole(currentUser.role);
    return (
      <section className={styles.denied} role="alert">
        <h2 className={styles.title}>Access Denied</h2>
        <p className={styles.message}>
          Your role ({currentUser.role}) does not have permission to open this
          section. Navigation and data actions are strictly isolated by role.
        </p>
        <button
          type="button"
          className={styles.button}
          onClick={() => onRedirect(fallbackPage)}
        >
          Return to Dashboard
        </button>
      </section>
    );
  }

  return <>{children}</>;
}
