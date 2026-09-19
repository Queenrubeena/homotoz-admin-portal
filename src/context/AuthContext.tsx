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

interface UnifiedAuthState {
  firebaseUser: FirebaseUser | null;
  currentUser: AdminUser | null;
  adminProfile: AdminUserRecord | null;
  isAuthReady: boolean;
  isAuthLoading: boolean;
  authError: string | null;
}

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // Synchronously initialize with existing Firebase Auth credentials if present
  const [authState, setAuthState] = useState<UnifiedAuthState>(() => {
    const existingUser = auth?.currentUser || null;
    const existingEmail = (existingUser?.email || '').trim().toLowerCase();
    const isSuper = existingUser ? isUserSuperAdmin({ email: existingEmail, role: undefined }) : false;
    
    const initialAdminUser: AdminUser | null = existingUser ? {
      uid: existingUser.uid,
      email: existingEmail || SUPER_ADMIN_EMAIL,
      displayName: existingUser.displayName || (isSuper ? 'Homotoz Super Admin' : existingEmail.split('@')[0] || 'Staff Member'),
      role: isSuper ? 'SUPER_ADMIN' : 'SUPPORT_STAFF',
      photoURL: existingUser.photoURL,
      status: 'active'
    } : null;

    const initialProfile: AdminUserRecord | null = existingUser ? {
      uid: existingUser.uid,
      email: existingEmail || SUPER_ADMIN_EMAIL,
      name: existingUser.displayName || (isSuper ? 'Homotoz Super Admin' : existingEmail.split('@')[0] || 'Staff Member'),
      displayName: existingUser.displayName || (isSuper ? 'Homotoz Super Admin' : existingEmail.split('@')[0] || 'Staff Member'),
      role: isSuper ? 'SUPER_ADMIN' : 'SUPPORT_STAFF',
      status: 'active',
      permissions: getDefaultPermissionsForRole(isSuper ? 'SUPER_ADMIN' : 'SUPPORT_STAFF'),
      createdAt: new Date().toISOString()
    } : null;

    const initialReady = !!existingUser;
    const initialLoading = !existingUser;

    console.log(`[Auth Transition: Init] initialUser=${existingEmail || 'null'}, isAuthReady=${initialReady}, isAuthLoading=${initialLoading}`);

    return {
      firebaseUser: existingUser,
      currentUser: initialAdminUser,
      adminProfile: initialProfile,
      isAuthReady: initialReady,
      isAuthLoading: initialLoading,
      authError: null
    };
  });

  const syncProfile = async (user: FirebaseUser): Promise<AdminUserRecord | null> => {
    try {
      const email = (user.email || '').trim().toLowerCase();
      const profile = await syncSuperAdminRecord(user.uid, email, user.displayName || undefined);
      const isSuper = isUserSuperAdmin({ email, role: profile.role });

      // If user is not super admin and account is inactive/disabled, block portal access
      if (!isSuper && profile.status === 'inactive') {
        await firebaseSignOut(auth);
        setAuthState({
          firebaseUser: null,
          currentUser: null,
          adminProfile: null,
          isAuthReady: true,
          isAuthLoading: false,
          authError: 'This staff account is deactivated. Please contact your Super Admin for portal access.'
        });
        throw new Error('This staff account is deactivated. Please contact your Super Admin for portal access.');
      }
      return profile;
    } catch (e: any) {
      if (e?.message?.includes('deactivated')) throw e;
      console.warn('[AuthContext] syncProfile warning (using active fallback):', e);
      const email = (user.email || '').trim().toLowerCase();
      const isSuper = isUserSuperAdmin({ email, role: undefined });
      return {
        uid: user.uid,
        email: email || SUPER_ADMIN_EMAIL,
        name: user.displayName || (isSuper ? 'Homotoz Super Admin' : email.split('@')[0] || 'Staff Member'),
        displayName: user.displayName || (isSuper ? 'Homotoz Super Admin' : email.split('@')[0] || 'Staff Member'),
        role: isSuper ? 'SUPER_ADMIN' : 'SUPPORT_STAFF',
        status: 'active',
        permissions: getDefaultPermissionsForRole(isSuper ? 'SUPER_ADMIN' : 'SUPPORT_STAFF'),
        createdAt: new Date().toISOString()
      };
    }
  };

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      console.log('[Auth Transition: Skip] Firebase not configured');
      setAuthState(prev => ({ ...prev, isAuthReady: true, isAuthLoading: false }));
      return;
    }

    setPersistence(auth, browserLocalPersistence).catch((persErr) => {
      console.warn('[AuthContext] browserLocalPersistence notice:', persErr);
    });

    console.log('[Auth Transition: Observer] Registering onAuthStateChanged observer...');
    const unsubscribe = onAuthStateChanged(
      auth,
      (user) => {
        console.log(`[Auth Transition: Callback] onAuthStateChanged resolved: user=${user ? `${user.email} (${user.uid})` : 'null'}`);
        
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

          const immediateAdminUser: AdminUser = {
            uid: user.uid,
            email: email || SUPER_ADMIN_EMAIL,
            displayName: immediateProfile.displayName,
            role: immediateProfile.role,
            photoURL: user.photoURL,
            status: 'active'
          };

          console.log(`[Auth Transition: State Update] Immediately applying state: isAuthReady=true, isAuthLoading=false, firebaseUser=${user.email}`);

          setAuthState({
            firebaseUser: user,
            currentUser: immediateAdminUser,
            adminProfile: immediateProfile,
            isAuthReady: true,
            isAuthLoading: false,
            authError: null
          });

          try {
            window.localStorage.setItem('homotoz_staff_email', user.email || '');
            window.localStorage.setItem('homotoz_staff_uid', user.uid);
          } catch (e) {
            // ignore
          }

          // Asynchronously perform background profile sync without delaying readiness
          syncProfile(user)
            .then((syncedProfile) => {
              if (syncedProfile) {
                setAuthState(prev => ({
                  ...prev,
                  adminProfile: syncedProfile,
                  currentUser: {
                    uid: user.uid,
                    email: syncedProfile.email,
                    displayName: syncedProfile.displayName || syncedProfile.name || user.displayName || email.split('@')[0],
                    role: syncedProfile.role,
                    photoURL: user.photoURL,
                    status: syncedProfile.status
                  }
                }));
                console.log(`[Auth Transition: Profile Synced] Profile confirmed: role=${syncedProfile.role}, status=${syncedProfile.status}`);
              }
            })
            .catch((syncErr) => {
              console.warn('[Auth Transition: Profile Sync Warning]', syncErr);
            });
        } else {
          console.log('[Auth Transition: State Update] Immediately applying state: user=null, isAuthReady=true, isAuthLoading=false');
          setAuthState({
            firebaseUser: null,
            currentUser: null,
            adminProfile: null,
            isAuthReady: true,
            isAuthLoading: false,
            authError: null
          });
          try {
            window.localStorage.removeItem('homotoz_staff_email');
            window.localStorage.removeItem('homotoz_staff_uid');
          } catch (e) {
            // ignore
          }
        }
      },
      (error) => {
        console.error('[Auth Transition: Error]', error);
        setAuthState(prev => ({
          ...prev,
          isAuthReady: true,
          isAuthLoading: false
        }));
      }
    );

    return () => unsubscribe();
  }, []);

  const loginWithEmail = async (email: string, password: string) => {
    setAuthState(prev => ({ ...prev, isAuthLoading: true, authError: null }));
    try {
      if (!auth) {
        throw new Error('Firebase Auth is not initialized');
      }

      const res = await signInWithEmailAndPassword(auth, email.trim(), password);
      console.log(`[Auth Transition: Login Email] Successful: ${res.user.email}`);
      const cleanEmail = (res.user.email || email).trim().toLowerCase();
      const isSuper = isUserSuperAdmin({ email: cleanEmail, role: undefined });
      const profile: AdminUserRecord = {
        uid: res.user.uid,
        email: cleanEmail,
        name: res.user.displayName || (isSuper ? 'Homotoz Super Admin' : cleanEmail.split('@')[0]),
        displayName: res.user.displayName || (isSuper ? 'Homotoz Super Admin' : cleanEmail.split('@')[0]),
        role: isSuper ? 'SUPER_ADMIN' : 'SUPPORT_STAFF',
        status: 'active',
        permissions: getDefaultPermissionsForRole(isSuper ? 'SUPER_ADMIN' : 'SUPPORT_STAFF'),
        createdAt: new Date().toISOString()
      };
      setAuthState({
        firebaseUser: res.user,
        currentUser: {
          uid: res.user.uid,
          email: cleanEmail,
          displayName: profile.displayName,
          role: profile.role,
          photoURL: res.user.photoURL,
          status: 'active'
        },
        adminProfile: profile,
        isAuthReady: true,
        isAuthLoading: false,
        authError: null
      });

      recordAdminLoginActivity(
        res.user.uid,
        res.user.email || email.trim(),
        res.user.displayName || email.split('@')[0],
        'LOGIN'
      ).catch(() => {});
      syncProfile(res.user).catch(() => {});
    } catch (err: any) {
      console.warn('Firebase Auth Login notice:', err?.code || err?.message || err);
      const friendlyMsg = mapAuthError(err);
      setAuthState(prev => ({ ...prev, isAuthLoading: false, authError: friendlyMsg }));
      throw new Error(friendlyMsg);
    }
  };

  const loginWithGoogle = async () => {
    setAuthState(prev => ({ ...prev, isAuthLoading: true, authError: null }));
    try {
      if (!auth) {
        throw new Error('Firebase Auth is not initialized');
      }
      const provider = new GoogleAuthProvider();
      const res = await signInWithPopup(auth, provider);
      console.log(`[Auth Transition: Login Google] Successful: ${res.user.email}`);
      const cleanEmail = (res.user.email || SUPER_ADMIN_EMAIL).trim().toLowerCase();
      const isSuper = isUserSuperAdmin({ email: cleanEmail, role: undefined });
      const profile: AdminUserRecord = {
        uid: res.user.uid,
        email: cleanEmail,
        name: res.user.displayName || 'Google Admin',
        displayName: res.user.displayName || 'Google Admin',
        role: isSuper ? 'SUPER_ADMIN' : 'SUPPORT_STAFF',
        status: 'active',
        permissions: getDefaultPermissionsForRole(isSuper ? 'SUPER_ADMIN' : 'SUPPORT_STAFF'),
        createdAt: new Date().toISOString()
      };
      setAuthState({
        firebaseUser: res.user,
        currentUser: {
          uid: res.user.uid,
          email: cleanEmail,
          displayName: profile.displayName,
          role: profile.role,
          photoURL: res.user.photoURL,
          status: 'active'
        },
        adminProfile: profile,
        isAuthReady: true,
        isAuthLoading: false,
        authError: null
      });

      recordAdminLoginActivity(
        res.user.uid,
        res.user.email || SUPER_ADMIN_EMAIL,
        res.user.displayName || 'Google Admin',
        'LOGIN'
      ).catch(() => {});
      syncProfile(res.user).catch(() => {});
    } catch (err: any) {
      console.warn('Google Sign-In notice:', err?.code || err?.message || err);
      const friendlyMsg = mapAuthError(err);
      setAuthState(prev => ({ ...prev, isAuthLoading: false, authError: friendlyMsg }));
      throw new Error(friendlyMsg);
    }
  };

  const logout = async () => {
    try {
      if (authState.currentUser) {
        await recordAdminLoginActivity(
          authState.currentUser.uid,
          authState.currentUser.email,
          authState.currentUser.displayName,
          'LOGOUT'
        ).catch(() => {});
      }
      if (auth) {
        await firebaseSignOut(auth);
      }
    } catch (e) {
      console.warn('Sign out error:', e);
    } finally {
      console.log('[Auth Transition: Logout] Logged out');
      setAuthState({
        firebaseUser: null,
        currentUser: null,
        adminProfile: null,
        isAuthReady: true,
        isAuthLoading: false,
        authError: null
      });
    }
  };

  const clearAuthError = () => {
    setAuthState(prev => ({ ...prev, authError: null }));
  };

  const refreshAdminProfile = async () => {
    if (authState.firebaseUser) {
      const synced = await syncProfile(authState.firebaseUser);
      if (synced) {
        setAuthState(prev => ({ ...prev, adminProfile: synced }));
      }
    }
  };

  const isSuper = isUserSuperAdmin(
    authState.currentUser || 
    authState.adminProfile || 
    (authState.firebaseUser?.email ? { email: authState.firebaseUser.email, role: 'SUPER_ADMIN' } : null)
  );

  const hasPermissionCheck = (module: PermissionModule, action: PermissionAction = 'view'): boolean => {
    if (isSuper) return true;
    if (authState.adminProfile) {
      return hasModulePermission(authState.adminProfile, module, action);
    }
    if (authState.currentUser) {
      return hasModulePermission(authState.currentUser, module, action);
    }
    return false;
  };

  const providerValue: AuthContextType = {
    user: authState.currentUser,
    currentUser: authState.currentUser,
    adminProfile: authState.adminProfile,
    firebaseUser: authState.firebaseUser,
    isLoading: authState.isAuthLoading,
    isAuthLoading: authState.isAuthLoading,
    isAuthReady: authState.isAuthReady,
    loginWithEmail,
    loginWithGoogle,
    logout,
    isAuthenticated: !!authState.currentUser,
    isSuperAdmin: isSuper,
    hasPermission: hasPermissionCheck,
    authError: authState.authError,
    clearAuthError,
    refreshAdminProfile
  };

  console.log(`[Auth Transition: Provider Value] isAuthReady=${providerValue.isAuthReady}, isAuthLoading=${providerValue.isAuthLoading}, firebaseUser=${providerValue.firebaseUser?.email || 'null'}, isAuthenticated=${providerValue.isAuthenticated}`);

  return (
    <AuthContext.Provider value={providerValue}>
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


