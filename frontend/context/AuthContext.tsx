import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User as FirebaseUser,
} from 'firebase/auth';
import { auth, googleProvider } from '../services/firebase';
import {
  ensureUserProfile,
  seedDemoEventsIfEmpty,
  updateUserFullName,
} from '../services/firestoreService';
import type { UserProfile, UserRole } from '../../shared/types';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../../shared/constants';

interface AuthContextValue {
  firebaseUser: FirebaseUser | null;
  profile: UserProfile | null;
  authReady: boolean;
  effectiveRole: UserRole;
  previewRole: UserRole | null;
  setPreviewRole: (role: UserRole | null) => void;
  signInWithGoogle: () => Promise<UserProfile>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (fullName: string, email: string, password: string) => Promise<void>;
  refreshProfileName: (fullName: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [previewRole, setPreviewRole] = useState<UserRole | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user && user.email) {
        try {
          if (!user.emailVerified) {
            setProfile({
              uid: user.uid,
              fullName: user.displayName || user.email.split('@')[0],
              email: user.email,
              role: 'customer',
              createdAt: null,
            });
            setAuthReady(true);
            return;
          }

          const prof = await ensureUserProfile({
            uid: user.uid,
            email: user.email,
            fullName: user.displayName || user.email.split('@')[0],
          });
          setProfile(prof);

          // Automatically seed the 3 demo events when an admin signs in for the first time
          if (
            prof.role === 'admin' ||
            user.email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()
          ) {
            seedDemoEventsIfEmpty(user.uid).catch((e) =>
              console.warn('Demo seed skipped:', e)
            );
          }
        } catch (err) {
          console.error('Failed loading user profile:', err);
        }
      } else {
        setProfile(null);
        setPreviewRole(null);
      }
      setAuthReady(true);
    });

    return () => unsub();
  }, []);

  const signInWithGoogle = async () => {
    const cred = await signInWithPopup(auth, googleProvider);
    const prof = await ensureUserProfile({
      uid: cred.user.uid,
      email: cred.user.email || '',
      fullName: cred.user.displayName || cred.user.email?.split('@')[0] || 'User',
    });
    setProfile(prof);
    if (prof.role === 'admin') {
      await seedDemoEventsIfEmpty(cred.user.uid).catch(() => null);
    }
    return prof;
  };

  const loginWithEmail = async (email: string, password: string) => {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    if (!cred.user.emailVerified) {
      await sendEmailVerification(cred.user).catch(() => null);
      throw new Error(
        'Please verify your email address via the link sent to your inbox before accessing protected actions, or sign in with Google.'
      );
    }
  };

  const registerWithEmail = async (
    fullName: string,
    email: string,
    password: string
  ) => {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    await updateProfile(cred.user, { displayName: fullName.trim() });
    await sendEmailVerification(cred.user).catch(() => null);
  };

  const refreshProfileName = async (fullName: string) => {
    if (!firebaseUser) return;
    await updateUserFullName(firebaseUser.uid, fullName);
    setProfile((prev) => (prev ? { ...prev, fullName: fullName.trim() } : prev));
  };

  const logout = async () => {
    setPreviewRole(null);
    await signOut(auth);
  };

  const baseRole: UserRole = profile?.role || 'customer';
  const effectiveRole: UserRole =
    baseRole === 'admin' && previewRole ? previewRole : baseRole;

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        authReady,
        effectiveRole,
        previewRole,
        setPreviewRole,
        signInWithGoogle,
        loginWithEmail,
        registerWithEmail,
        refreshProfileName,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
