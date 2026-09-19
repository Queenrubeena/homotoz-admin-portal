import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { 
  User as FirebaseUser, 
  signInWithEmailAndPassword, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut as firebaseSignOut, 
  onAuthStateChanged,
  setPersistence,
  browserLocalPersistence
} from 'firebase/auth';
import { auth, isFirebaseConfigured } from '../lib/firebase';
import { AdminUserRecord, AdminRole, PermissionModule, PermissionAction } from '../types';
import { 
  SUPER_ADMIN_EMAIL, 
  hasModulePermission, 
  isUserSuperAdmin, 
  getDefaultPermissionsForRole 
} from '../utils/permissionUtils';
import { 
  syncSuperAdminRecord, 
  recordAdminLoginActivity 
} from '../services/adminManagementService';

export interface AdminUser {
  uid: string;
  email: string;
  displayName: string;
  role: AdminRole | string;
  photoURL?: string | null;
  status?: 'active' | 'inactive';
}

interface AuthContextType {
  user: AdminUser | null;
  currentUser: AdminUser | null;
  adminProfile: AdminUserRecord | null;
  firebaseUser: FirebaseUser | null;
  isLoading: boolean;
  isAuthLoading: boolean;
  isAuthReady: boolean;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  isAuthenticated: boolean;
  isSuperAdmin: boolean;
  hasPermission: (module: PermissionModule, action?: PermissionAction) => boolean;
  authError: string | null;
  clearAuthError: () => void;
  refreshAdminProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function mapAuthError(err: any): string {
  const code = err?.code || '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password. Please check your credentials.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/user-disabled':
      return 'This admin account has been disabled in Firebase Authentication.';
    case 'auth/too-many-requests':
      return 'Too many failed login attempts. Please wait a moment and try again.';
    case 'auth/network-request-failed':
      return 'Network connection error. Please check your internet connection.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not enabled in Firebase Console (Authentication > Sign-in method) or the Web API key in config needs to match project "homotoz".';
    case 'auth/popup-closed-by-user':
      return 'Sign-in popup was closed before completing.';
    default:
      return err?.message || 'Authentication failed. Please check your admin credentials.';
  }
}

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [currentUser, setCurrentUser] = useState<AdminUser | null>(null);
  const [adminProfile, setAdminProfile] = useState<AdminUserRecord | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isAuthLoading, setIsAuthLoading] = useState<boolean>(true);
  const [isAuthReady, setIsAuthReady] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const syncProfile = async (user: FirebaseUser) => {
    try {
      const email = (user.email || '').trim().toLowerCase();
      const profile = await syncSuperAdminRecord(user.uid, email, user.displayName || undefined);

      const isSuper = isUserSuperAdmin({ email, role: profile.role });

      // If user is not super admin and account is inactive/disabled, block portal access
      if (!isSuper && profile.status === 'inactive') {
        await firebaseSignOut(auth);
        setCurrentUser(null);
        setAdminProfile(null);
        setFirebaseUser(null);
        const disabledMsg = 'This staff account is deactivated. Please contact your Super Admin for portal access.';
        setAuthError(disabledMsg);
        throw new Error(disabledMsg);
      }

      setAdminProfile(profile);

      const adminData: AdminUser = {
        uid: user.uid,
        email: email || profile.email,
        displayName: profile.displayName || profile.name || user.displayName || email.split('@')[0],
        role: isSuper ? 'SUPER_ADMIN' : profile.role,
        photoURL: user.photoURL,
        status: profile.status
      };
      setCurrentUser(adminData);
    } catch (e: any) {
      if (e?.message?.includes('deactivated')) {
        throw e;
      }
      console.warn('Error syncing profile:', e);
      const email = (user.email || '').trim().toLowerCase();
      const isSuper = isUserSuperAdmin({ email, role: undefined });
      const fallbackProfile: AdminUserRecord = {
        uid: user.uid,
        email: email || SUPER_ADMIN_EMAIL,
        name: user.displayName || (isSuper ? 'Homotoz Super Admin' : email.split('@')[0] || 'Staff Member'),
        displayName: user.displayName || (isSuper ? 'Homotoz Super Admin' : email.split('@')[0] || 'Staff Member'),
        role: isSuper ? 'SUPER_ADMIN' : 'SUPPORT_STAFF',
        status: 'active',
        permissions: getDefaultPermissionsForRole(isSuper ? 'SUPER_ADMIN' : 'SUPPORT_STAFF'),
        createdAt: new Date().toISOString()
      };
      setAdminProfile(fallbackProfile);
      setCurrentUser({
        uid: user.uid,
        email: email || SUPER_ADMIN_EMAIL,
        displayName: fallbackProfile.displayName,
        role: fallbackProfile.role,
        photoURL: user.photoURL,
        status: fallbackProfile.status
      });
    }
  };

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setIsLoading(false);
      setIsAuthReady(true);
      return;
    }

    // Configure browser local persistence to restore staff session reliably across reloads
    setPersistence(auth, browserLocalPersistence)
      .then(() => {
        console.log('[AuthContext] Firebase Auth browserLocalPersistence active.');
      })
      .catch((persErr) => {
        console.warn('[AuthContext] browserLocalPersistence warning:', persErr);
      });

    console.log('[AuthContext] Initializing onAuthStateChanged observer to restore staff session...');
    const unsubscribe = onAuthStateChanged(
      auth,
      async (user) => {
        console.log(`[AuthContext] onAuthStateChanged resolved: user=${user ? `${user.email} (${user.uid})` : 'null'}`);
        // CRITICAL REQUIREMENT: after first onAuthStateChanged callback:
        // setFirebaseUser(user)
        // setIsAuthReady(true)
        // setIsAuthLoading(false)
        setFirebaseUser(user);
        setIsAuthReady(true);
        setIsAuthLoading(false);
        setIsLoading(false);

        try {
          if (user) {
            const email = (user.email || '').trim().toLowerCase();
            const isSuper = isUserSuperAdmin({ email, role: undefined });
            const immediateProfile: AdminUserRecord = {
              uid: user.uid,
              email: email || SUPER_ADMIN_EMAIL,
              name: user.displayName || (isSuper ? 'Homotoz Super Admin' : email.split('@')[0] || 'Staff Member'),
              displayName: user.displayName || (isSuper ? 'Homotoz Super Admin' : email.split('@')[0] || 'Staff Member'),
              role: isSuper ? 'SUPER_ADMIN' : 'SUPPORT_STAFF',
              status: 'active',
              permissions: getDefaultPermissionsForRole(isSuper ? 'SUPER_ADMIN' : 'SUPPORT_STAFF'),
              createdAt: new Date().toISOString()
            };
            setAdminProfile((prev) => prev || immediateProfile);
            setCurrentUser((prev) => prev || {
              uid: user.uid,
              email: email || SUPER_ADMIN_EMAIL,
              displayName: immediateProfile.displayName,
              role: immediateProfile.role,
              photoURL: user.photoURL,
              status: 'active'
            });

            await syncProfile(user);
            try {
              window.localStorage.setItem('homotoz_staff_email', user.email || '');
              window.localStorage.setItem('homotoz_staff_uid', user.uid);
            } catch (e) {
              // ignore
            }
          } else {
            setCurrentUser(null);
            setAdminProfile(null);
            try {
              window.localStorage.removeItem('homotoz_staff_email');
              window.localStorage.removeItem('homotoz_staff_uid');
            } catch (e) {
              // ignore
            }
          }
        } catch (authErr) {
          console.warn('[AuthContext] Error in onAuthStateChanged handler:', authErr);
        } finally {
          // CRITICAL: ensure these states update in finally block even if staff profile fetch fails
          setFirebaseUser(user);
          setIsAuthReady(true);
          setIsAuthLoading(false);
          setIsLoading(false);
        }
      },
      (error) => {
        console.error('[AuthContext] Firebase Auth State listener error:', error);
        setIsAuthLoading(false);
        setIsLoading(false);
        setIsAuthReady(true);
      }
    );

    return () => unsubscribe();
  }, []);

  const loginWithEmail = async (email: string, password: string) => {
    setAuthError(null);
    setIsLoading(true);
    try {
      if (!auth) {
        throw new Error('Firebase Auth is not initialized');
      }

      const res = await signInWithEmailAndPassword(auth, email.trim(), password);
      setFirebaseUser(res.user);
      await syncProfile(res.user);
      
      // Record login audit event
      await recordAdminLoginActivity(
        res.user.uid,
        res.user.email || email.trim(),
        res.user.displayName || email.split('@')[0],
        'LOGIN'
      );
    } catch (err: any) {
      console.warn('Firebase Auth Login notice:', err?.code || err?.message || err);
      const friendlyMsg = mapAuthError(err);
      setAuthError(friendlyMsg);
      throw new Error(friendlyMsg);
    } finally {
      setIsLoading(false);
    }
  };

  const loginWithGoogle = async () => {
    setAuthError(null);
    setIsLoading(true);
    try {
      if (!auth) {
        throw new Error('Firebase Auth is not initialized');
      }
      const provider = new GoogleAuthProvider();
      const res = await signInWithPopup(auth, provider);
      setFirebaseUser(res.user);
      await syncProfile(res.user);

      // Record login audit event
      await recordAdminLoginActivity(
        res.user.uid,
        res.user.email || SUPER_ADMIN_EMAIL,
        res.user.displayName || 'Google Admin',
        'LOGIN'
      );
    } catch (err: any) {
      console.warn('Google Sign-In notice:', err?.code || err?.message || err);
      const friendlyMsg = mapAuthError(err);
      setAuthError(friendlyMsg);
      throw new Error(friendlyMsg);
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    try {
      if (currentUser) {
        await recordAdminLoginActivity(
          currentUser.uid,
          currentUser.email,
          currentUser.displayName,
          'LOGOUT'
        );
      }
      if (auth) {
        await firebaseSignOut(auth);
      }
    } catch (e) {
      console.warn('Sign out error:', e);
    } finally {
      setCurrentUser(null);
      setAdminProfile(null);
      setFirebaseUser(null);
    }
  };

  const clearAuthError = () => setAuthError(null);

  const refreshAdminProfile = async () => {
    if (firebaseUser) {
      await syncProfile(firebaseUser);
    }
  };

  const isSuper = isUserSuperAdmin(
    currentUser || 
    adminProfile || 
    (firebaseUser?.email ? { email: firebaseUser.email, role: 'SUPER_ADMIN' } : null)
  );

  const hasPermissionCheck = (module: PermissionModule, action: PermissionAction = 'view'): boolean => {
    if (isSuper) return true;
    if (adminProfile) {
      return hasModulePermission(adminProfile, module, action);
    }
    if (currentUser) {
      return hasModulePermission(currentUser, module, action);
    }
    return false;
  };

  return (
    <AuthContext.Provider
      value={{
        user: currentUser,
        currentUser,
        adminProfile,
        firebaseUser,
        isLoading,
        isAuthLoading,
        isAuthReady,
        loginWithEmail,
        loginWithGoogle,
        logout,
        isAuthenticated: !!currentUser,
        isSuperAdmin: isSuper,
        hasPermission: hasPermissionCheck,
        authError,
        clearAuthError,
        refreshAdminProfile
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};


