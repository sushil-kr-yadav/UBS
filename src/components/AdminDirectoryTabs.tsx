import type { PageId } from '../types';
import styles from '../pages/Management.module.css';

interface AdminDirectoryTabsProps {
  activePage: 'students' | 'teachers' | 'holidays';
  onNavigate: (page: PageId) => void;
}

const DIRECTORY_TABS: Array<{
  id: 'students' | 'teachers' | 'holidays';
  label: string;
}> = [
  { id: 'students', label: 'Students' },
  { id: 'teachers', label: 'Teachers' },
  { id: 'holidays', label: 'Holiday Calendar' },
];

export function AdminDirectoryTabs({
  activePage,
  onNavigate,
}: AdminDirectoryTabsProps) {
  return (
    <div className={styles.tabBar} role="tablist" aria-label="School directory sections">
      {DIRECTORY_TABS.map((tab) => {
        const isActive = tab.id === activePage;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            className={`${styles.tab} ${isActive ? styles.tabActive : ''}`}
            onClick={() => onNavigate(tab.id)}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
