import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testConnection,
} from '@/src/lib/firebase';
import { sanitizeText, VALIDATION_LIMITS } from '@/src/lib/validation';
import type { ThemePreference, UserProfile } from '@/src/types/finance';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  authLoading: boolean;
  authError: string | null;
  theme: ThemePreference;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  toggleTheme: () => Promise<void>;
  markProfileSeeded: () => void;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const THEME_STORAGE_KEY = 'kasku-theme';

function getInitialTheme(): ThemePreference {
  if (typeof window === 'undefined') return 'light';
  const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
  return stored === 'dark' ? 'dark' : 'light';
}

function applyThemeClass(theme: ThemePreference): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // ignore storage quota errors
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [theme, setTheme] = useState<ThemePreference>(() => {
    const initial = getInitialTheme();
    applyThemeClass(initial);
    return initial;
  });

  useEffect(() => {
    applyThemeClass(theme);
  }, [theme]);

  useEffect(() => {
    void testConnection();
  }, []);

  const ensureUserRecords = useCallback(async (firebaseUser: User) => {
    const uid = firebaseUser.uid;
    const profileRef = doc(db, 'users', uid);
    const privateRef = doc(db, 'users', uid, 'private', 'info');

    try {
      const snap = await getDoc(profileRef);
      if (snap.exists()) {
        const existing = snap.data() as UserProfile;
        setProfile(existing);
        setTheme(existing.theme === 'dark' ? 'dark' : 'light');
      } else {
        const displayName =
          sanitizeText(firebaseUser.displayName || 'Pengguna Hustle Lab', VALIDATION_LIMITS.displayNameMax) ||
          'Pengguna Hustle Lab';
        const currentTheme = getInitialTheme();
        const newProfileData = {
          uid,
          displayName,
          currency: 'IDR' as const,
          theme: currentTheme,
          defaultSeeded: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        await setDoc(profileRef, newProfileData);
        const nowTs = Timestamp.now();
        setProfile({
          ...newProfileData,
          createdAt: nowTs,
          updatedAt: nowTs,
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
    }

    if (firebaseUser.email) {
      try {
        const privateSnap = await getDoc(privateRef);
        const cleanEmail = firebaseUser.email.trim().slice(0, VALIDATION_LIMITS.emailMax);
        if (!privateSnap.exists()) {
          await setDoc(privateRef, {
            uid,
            email: cleanEmail,
            updatedAt: serverTimestamp(),
          });
        } else if (privateSnap.data().email !== cleanEmail) {
          await updateDoc(privateRef, {
            email: cleanEmail,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `users/${uid}/private/info`);
      }
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        try {
          await ensureUserRecords(nextUser);
        } catch (err) {
          setAuthError(
            err instanceof Error
              ? err.message
              : 'Gagal menyiapkan profil akun Anda.'
          );
        }
      } else {
        setProfile(null);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, [ensureUserRecords]);

  const loginWithGoogle = useCallback(async () => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error: unknown) {
      const code = (error as { code?: string })?.code;
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        // User dismissed popup cleanly
      } else if (code === 'auth/popup-blocked') {
        setAuthError('Jendela login diblokir oleh browser. Izinkan pop-up lalu coba kembali.');
      } else {
        setAuthError('Tidak dapat masuk dengan Google saat ini. Silakan coba lagi.');
      }
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    setAuthError(null);
    await signOut(auth);
    setProfile(null);
  }, []);

  const toggleTheme = useCallback(async () => {
    const next: ThemePreference = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    if (user && profile) {
      const profileRef = doc(db, 'users', user.uid);
      try {
        await updateDoc(profileRef, {
          theme: next,
          updatedAt: serverTimestamp(),
        });
        setProfile((prev) => (prev ? { ...prev, theme: next } : prev));
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
      }
    }
  }, [theme, user, profile]);

  const markProfileSeeded = useCallback(() => {
    setProfile((prev) => (prev ? { ...prev, defaultSeeded: true } : prev));
  }, []);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        authReady,
        authLoading,
        authError,
        theme,
        loginWithGoogle,
        logout,
        toggleTheme,
        markProfileSeeded,
        clearAuthError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
