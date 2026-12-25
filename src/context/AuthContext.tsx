import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { SEED_USERS } from '../data/seedData';
import { localStorageRepository } from '../services/storageRepository';
import type { ActionResult, ClassName, User } from '../types';

interface AuthContextValue {
  users: User[];
  currentUser: User | null;
  login: (username: string, password: string) => ActionResult;
  quickLogin: (username: string) => ActionResult;
  logout: () => void;
  syncTeacherUser: (payload: {
    userId: string;
    username: string;
    password?: string;
    name: string;
    assignedClasses: ClassName[];
  }) => void;
  deleteTeacherUser: (userId: string) => void;
  resetUsers: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [users, setUsers] = useState<User[]>(() =>
    localStorageRepository.loadUsers(SEED_USERS),
  );
  const [sessionUserId, setSessionUserId] = useState<string | null>(() =>
    localStorageRepository.loadSessionUserId(),
  );

  useEffect(() => {
    localStorageRepository.saveUsers(users);
  }, [users]);

  useEffect(() => {
    localStorageRepository.saveSessionUserId(sessionUserId);
  }, [sessionUserId]);

  const currentUser = useMemo<User | null>(() => {
    if (!sessionUserId) return null;
    return users.find((user) => user.id === sessionUserId) ?? null;
  }, [users, sessionUserId]);

  const login = useCallback(
    (username: string, password: string): ActionResult => {
      const normalized = username.trim().toLowerCase();
      if (!normalized || !password) {
        return { ok: false, error: 'Please enter both username and password.' };
      }
      const match = users.find(
        (user) =>
          user.username.toLowerCase() === normalized &&
          user.password === password,
      );
      if (!match) {
        return { ok: false, error: 'Invalid username or password.' };
      }
      setSessionUserId(match.id);
      return { ok: true };
    },
    [users],
  );

  const quickLogin = useCallback(
    (username: string): ActionResult => {
      const match = users.find(
        (user) => user.username.toLowerCase() === username.trim().toLowerCase(),
      );
      if (!match) {
        return { ok: false, error: `Demo user "${username}" was not found.` };
      }
      setSessionUserId(match.id);
      return { ok: true };
    },
    [users],
  );

  const logout = useCallback(() => {
    setSessionUserId(null);
  }, []);

  const syncTeacherUser = useCallback(
    (payload: {
      userId: string;
      username: string;
      password?: string;
      name: string;
      assignedClasses: ClassName[];
    }) => {
      setUsers((prev) => {
        const index = prev.findIndex((user) => user.id === payload.userId);
        if (index === -1) {
          return [
            ...prev,
            {
              id: payload.userId,
              username: payload.username,
              password: payload.password || 'teach123',
              name: payload.name,
              role: 'teacher',
              assignedClasses: [...payload.assignedClasses],
            },
          ];
        }
        const existing = prev[index];
        const next = [...prev];
        next[index] = {
          ...existing,
          username: payload.username,
          password: payload.password ? payload.password : existing.password,
          name: payload.name,
          assignedClasses: [...payload.assignedClasses],
        };
        return next;
      });
    },
    [],
  );

  const deleteTeacherUser = useCallback((userId: string) => {
    setUsers((prev) => prev.filter((user) => user.id !== userId));
    setSessionUserId((prev) => (prev === userId ? null : prev));
  }, []);

  const resetUsers = useCallback(() => {
    setUsers(SEED_USERS);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      users,
      currentUser,
      login,
      quickLogin,
      logout,
      syncTeacherUser,
      deleteTeacherUser,
      resetUsers,
    }),
    [
      users,
      currentUser,
      login,
      quickLogin,
      logout,
      syncTeacherUser,
      deleteTeacherUser,
      resetUsers,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
