import { useCallback, useState } from 'react';
import { Header } from './components/Header';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Sidebar } from './components/Sidebar';
import { ToastContainer } from './components/Toast';
import { AttendanceProvider } from './context/AttendanceContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ThemeProvider } from './context/ThemeContext';
import { AdminDashboard } from './pages/AdminDashboard';
import { HolidayCalendar } from './pages/HolidayCalendar';
import { Login } from './pages/Login';
import { MarkAttendance } from './pages/MarkAttendance';
import { Reports } from './pages/Reports';
import { StudentManagement } from './pages/StudentManagement';
import { TeacherDashboard } from './pages/TeacherDashboard';
import { TeacherManagement } from './pages/TeacherManagement';
import type { ClassName, PageId, User } from './types';
import { canAccessPage, getDefaultPageForRole } from './utils/permissions';
import styles from './App.module.css';

interface NavigationOptions {
  className?: ClassName;
  date?: string;
}

function AuthenticatedShell({ currentUser }: { currentUser: User }) {
  const [activePage, setActivePage] = useState<PageId>(() =>
    getDefaultPageForRole(currentUser.role),
  );
  const [markContext, setMarkContext] = useState<NavigationOptions>({});
  const [headerSearch, setHeaderSearch] = useState('');

  const effectivePage = canAccessPage(currentUser, activePage)
    ? activePage
    : getDefaultPageForRole(currentUser.role);

  const handleNavigate = useCallback(
    (page: PageId, options?: NavigationOptions) => {
      if (options) {
        setMarkContext(options);
      } else if (page !== 'mark-attendance') {
        setMarkContext({});
      }
      setActivePage(page);
    },
    [],
  );

  const renderPage = () => {
    switch (effectivePage) {
      case 'admin-dashboard':
        return (
          <AdminDashboard
            onNavigate={handleNavigate}
            searchQuery={headerSearch}
          />
        );
      case 'teacher-dashboard':
        return <TeacherDashboard onNavigate={handleNavigate} />;
      case 'mark-attendance':
        return (
          <MarkAttendance
            key={`${markContext.className ?? 'default'}-${markContext.date ?? 'today'}`}
            initialClass={markContext.className}
            initialDate={markContext.date}
          />
        );
      case 'reports':
        return <Reports />;
      case 'students':
        return (
          <StudentManagement
            onNavigate={handleNavigate}
            externalSearch={headerSearch}
          />
        );
      case 'teachers':
        return <TeacherManagement onNavigate={handleNavigate} />;
      case 'holidays':
        return <HolidayCalendar onNavigate={handleNavigate} />;
    }
  };

  return (
    <div className={styles.outerFrame}>
      <div className={styles.shell}>
        <Header searchQuery={headerSearch} onSearchChange={setHeaderSearch} />
        <div className={styles.workspace}>
          <Sidebar activePage={effectivePage} onNavigate={handleNavigate} />
          <main className={styles.main}>
            <ProtectedRoute page={effectivePage} onRedirect={handleNavigate}>
              <div key={effectivePage} className={styles.pageStage}>
                {renderPage()}
              </div>
            </ProtectedRoute>
          </main>
        </div>
      </div>
    </div>
  );
}

function AppRouter() {
  const { currentUser } = useAuth();
  if (!currentUser) {
    return <Login />;
  }
  return <AuthenticatedShell key={currentUser.id} currentUser={currentUser} />;
}

export function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <AttendanceProvider>
            <AppRouter />
            <ToastContainer />
          </AttendanceProvider>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;
