import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { auth, db, googleProvider } from '../firebase';
import {
  fetchProviderProfile,
  fetchStudentProfile,
  fetchUserAccount,
  normalizeUsername,
  type FSProviderProfile,
  type FSStudentProfile,
  type FSUserAccount,
} from '../services/firestoreService';
import type { UserRole } from '../types/gigst';
import { getInitials } from '../utils/matching';

interface RegisterParams {
  email: string;
  password: string;
  name: string;
  role: UserRole;
  username?: string;
  brandName?: string;
}

interface AuthContextValue {
  user: User | null;
  account: FSUserAccount | null;
  studentProfile: FSStudentProfile | null;
  providerProfile: FSProviderProfile | null;
  authReady: boolean;
  authBusy: boolean;
  loginWithEmail: (email: string, password: string) => Promise<FSUserAccount>;
  registerWithEmail: (params: RegisterParams) => Promise<FSUserAccount>;
  loginWithGoogle: (preferredRole?: UserRole) => Promise<{ account: FSUserAccount; isNew: boolean }>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function mapAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  switch (code) {
    case 'auth/email-already-in-use':
      return 'That email is already registered. Try logging in instead.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters.';
    case 'auth/invalid-email':
      return 'Enter a valid email address.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before completing.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not enabled yet in Firebase Console → Authentication → Sign-in method.';
    case 'auth/unauthorized-domain': {
      const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
      return `This domain (${host}) is not authorized in Firebase yet. Add it in Firebase Console → Authentication → Settings → Authorized domains.`;
    }
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    default:
      return err instanceof Error ? err.message : 'Authentication failed. Please try again.';
  }
}

async function provisionNewAccountDocs(params: {
  uid: string;
  email: string;
  name: string;
  role: UserRole;
  username?: string;
  brandName?: string;
  photoURL?: string | null;
}): Promise<FSUserAccount> {
  const { uid, email, name, role, username, brandName, photoURL } = params;
  const cleanName = name.trim() || 'GigST User';
  const initials = getInitials(cleanName);

  const accountDoc: FSUserAccount = {
    uid,
    email,
    displayName: cleanName,
    role,
    onboardingCompleted: false,
  };

  await setDoc(doc(db, 'users', uid), {
    ...accountDoc,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  if (role === 'student') {
    const handle = normalizeUsername(username || cleanName.split(' ')[0] + '_' + uid.slice(0, 5));
    await setDoc(doc(db, 'studentProfiles', uid), {
      uid,
      username: handle,
      name: cleanName,
      initials,
      avatarUrl: photoURL || '',
      avatarStoragePath: '',
      college: '',
      course: '',
      year: '',
      city: '',
      bio: '',
      onboardingCompleted: false,
      onboardingSkipped: false,
      interests: [],
      tools: [],
      skills: [],
      portfolioLinks: [],
      availability: { hoursPerWeek: '4–6 hrs', workMode: 'Remote', preferredCategories: [] },
      completedGigsCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } else {
    const orgName = (brandName || cleanName).trim();
    await setDoc(doc(db, 'providerProfiles', uid), {
      uid,
      name: cleanName,
      brandName: orgName,
      providerType: 'Startup',
      websiteUrl: '',
      description: '',
      avatarUrl: photoURL || '',
      avatarStoragePath: '',
      initials,
      city: '',
      verified: false,
      verificationStatus: 'Unverified',
      onboardingCompleted: false,
      responseTime: 'Typically responds within 24 hrs',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  return accountDoc;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [account, setAccount] = useState<FSUserAccount | null>(null);
  const [studentProfile, setStudentProfile] = useState<FSStudentProfile | null>(null);
  const [providerProfile, setProviderProfile] = useState<FSProviderProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);

  const loadAccountAndProfile = useCallback(async (uid: string) => {
    const acc = await fetchUserAccount(uid);
    setAccount(acc);
    if (acc?.role === 'student') {
      const sp = await fetchStudentProfile(uid);
      setStudentProfile(sp);
      setProviderProfile(null);
    } else if (acc?.role === 'provider') {
      const pp = await fetchProviderProfile(uid);
      setProviderProfile(pp);
      setStudentProfile(null);
    } else {
      setStudentProfile(null);
      setProviderProfile(null);
    }
    return acc;
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        try {
          await loadAccountAndProfile(nextUser.uid);
        } catch (err) {
          console.warn('Could not load Firestore account doc:', err);
        }
      } else {
        setAccount(null);
        setStudentProfile(null);
        setProviderProfile(null);
      }
      setAuthReady(true);
    });
    return unsub;
  }, [loadAccountAndProfile]);

  const refreshProfile = useCallback(async () => {
    if (!auth.currentUser) return;
    await loadAccountAndProfile(auth.currentUser.uid);
  }, [loadAccountAndProfile]);

  const loginWithEmail = useCallback(
    async (email: string, password: string): Promise<FSUserAccount> => {
      setAuthBusy(true);
      try {
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
        const acc = await loadAccountAndProfile(cred.user.uid);
        if (!acc) {
          const fallback = await provisionNewAccountDocs({
            uid: cred.user.uid,
            email: cred.user.email || email.trim(),
            name: cred.user.displayName || 'GigST User',
            role: 'student',
            photoURL: cred.user.photoURL,
          });
          await loadAccountAndProfile(cred.user.uid);
          return fallback;
        }
        return acc;
      } catch (err) {
        throw new Error(mapAuthError(err));
      } finally {
        setAuthBusy(false);
      }
    },
    [loadAccountAndProfile],
  );

  const registerWithEmail = useCallback(
    async (params: RegisterParams): Promise<FSUserAccount> => {
      setAuthBusy(true);
      try {
        const cred = await createUserWithEmailAndPassword(
          auth,
          params.email.trim(),
          params.password,
        );
        await updateProfile(cred.user, { displayName: params.name.trim() });
        const acc = await provisionNewAccountDocs({
          uid: cred.user.uid,
          email: params.email.trim(),
          name: params.name.trim(),
          role: params.role,
          username: params.username,
          brandName: params.brandName,
        });
        await loadAccountAndProfile(cred.user.uid);
        return acc;
      } catch (err) {
        throw new Error(mapAuthError(err));
      } finally {
        setAuthBusy(false);
      }
    },
    [loadAccountAndProfile],
  );

  const loginWithGoogle = useCallback(
    async (preferredRole: UserRole = 'student'): Promise<{ account: FSUserAccount; isNew: boolean }> => {
      setAuthBusy(true);
      try {
        const cred = await signInWithPopup(auth, googleProvider);
        const existing = await fetchUserAccount(cred.user.uid);
        if (existing) {
          await loadAccountAndProfile(cred.user.uid);
          return { account: existing, isNew: false };
        }
        const created = await provisionNewAccountDocs({
          uid: cred.user.uid,
          email: cred.user.email || '',
          name: cred.user.displayName || 'GigST User',
          role: preferredRole,
          photoURL: cred.user.photoURL,
        });
        await loadAccountAndProfile(cred.user.uid);
        return { account: created, isNew: true };
      } catch (err) {
        throw new Error(mapAuthError(err));
      } finally {
        setAuthBusy(false);
      }
    },
    [loadAccountAndProfile],
  );

  const resetPassword = useCallback(async (email: string): Promise<void> => {
    setAuthBusy(true);
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (err) {
      throw new Error(mapAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    setAuthBusy(true);
    try {
      await signOut(auth);
      setUser(null);
      setAccount(null);
      setStudentProfile(null);
      setProviderProfile(null);
      // Clear any user-specific temporary session keys
      sessionStorage.clear();
    } finally {
      setAuthBusy(false);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        account,
        studentProfile,
        providerProfile,
        authReady,
        authBusy,
        loginWithEmail,
        registerWithEmail,
        loginWithGoogle,
        resetPassword,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
