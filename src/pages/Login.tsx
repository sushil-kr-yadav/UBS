import { useState, type FormEvent } from 'react';
import { SchoolLogo } from '../components/SchoolLogo';
import { ThemeToggle } from '../components/ThemeToggle';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getAcademicSession } from '../utils/dateUtils';
import styles from './Login.module.css';

const DEMO_ACCOUNTS = [
  { username: 'admin', label: 'Admin' },
  { username: 'teacher1', label: 'Teacher Class 1' },
  { username: 'teacher5', label: 'Teacher Class 5' },
];

export function Login() {
  const { login, quickLogin } = useAuth();
  const { showToast } = useToast();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorTick, setErrorTick] = useState(0);
  const academicSession = getAcademicSession();

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = login(username, password);
    if (!result.ok) {
      setError(result.error ?? 'Unable to sign in.');
      setErrorTick((tick) => tick + 1);
      return;
    }
    setError(null);
    showToast('Signed in successfully.', 'success');
  };

  const handleQuickLogin = (demoUsername: string) => {
    const result = quickLogin(demoUsername);
    if (!result.ok) {
      setError(result.error ?? 'Demo login failed.');
      return;
    }
    setError(null);
    showToast(`Signed in as ${demoUsername}.`, 'info');
  };

  return (
    <div className={styles.page}>
      <ThemeToggle className={styles.floatingToggle} />
      <main className={styles.portalShell}>
        {/* Left Gentle Sky Blue Institutional Panel */}
        <section aria-label="School Identity" className={styles.identityPanel}>
          <div className={styles.sessionRow}>
            <span className={styles.sessionPill}>
              Academic Session {academicSession}
            </span>
          </div>

          <div className={styles.brandCenter}>
            <div className={styles.logoFrame}>
              <SchoolLogo className={styles.logo} />
            </div>
            <div className={styles.brandCopy}>
              <h1 className={styles.schoolTitle}>UNIQUE PUBLIC SCHOOL</h1>
              <p className={styles.schoolSub}>Attendance Management System</p>
            </div>
            <p className={styles.tagline}>Smart Attendance, Better Education!</p>
          </div>

          <div className={styles.identityFooter}>
            <p className={styles.identityMetaStrong}>
              Nursery to Class 8th · Staff Portal
            </p>
            <p className={styles.identityMeta}>
              Authorized Staff Access Only (Admin &amp; Class Teachers)
            </p>
          </div>
        </section>

        {/* Right Warm White Login Form Panel */}
        <section aria-labelledby="login-heading" className={styles.formPanel}>
          <header className={styles.formHeader}>
            <div>
              <h2 id="login-heading" className={styles.cardTitle}>
                Staff Sign In
              </h2>
              <p className={styles.cardSubtitle}>
                Sign in with your school staff credentials
              </p>
            </div>
            <span className={styles.staffBadge}>Staff Only</span>
          </header>

          <form className={styles.form} onSubmit={handleSubmit} noValidate>
            <div className={styles.field}>
              <label htmlFor="login-username" className={styles.label}>
                Staff Username
              </label>
              <input
                id="login-username"
                name="username"
                type="text"
                className={styles.input}
                autoComplete="username"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder="Enter staff username"
                required
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="login-password" className={styles.label}>
                Password
              </label>
              <div className={styles.passwordWrap}>
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  className={`${styles.input} ${styles.passwordInput}`}
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter password"
                  required
                />
                <button
                  type="button"
                  className={styles.toggleBtn}
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.9"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                      <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  ) : (
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.9"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                  <span>{showPassword ? 'Hide' : 'Show'}</span>
                </button>
              </div>
            </div>

            {error && (
              <div key={errorTick} className={styles.errorBox} role="alert">
                {error}
              </div>
            )}

            <button type="submit" className={styles.submitBtn}>
              Sign In to Staff Portal
            </button>
          </form>

          <div className={styles.demoSection}>
            <p className={styles.demoTitle}>Quick Demo Role Switch</p>
            <div className={styles.roleSwitchGrid}>
              {DEMO_ACCOUNTS.map((account, index) => (
                <button
                  key={account.username}
                  type="button"
                  className={`${styles.roleSwitchBtn} ${
                    index === 0 ? styles.roleSwitchPrimary : ''
                  }`}
                  onClick={() => handleQuickLogin(account.username)}
                >
                  {account.label}
                </button>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
