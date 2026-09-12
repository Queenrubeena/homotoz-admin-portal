import { 
  initializeApp, 
  deleteApp 
} from 'firebase/app';
import { 
  getAuth, 
  createUserWithEmailAndPassword, 
  updateProfile, 
  signOut, 
  sendPasswordResetEmail 
} from 'firebase/auth';
import { 
  doc, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  getDoc,
  collection,
  query,
  where,
  getDocs
} from 'firebase/firestore';
import { auth, db, firebaseConfig } from '../lib/firebase';
import { 
  AdminRole, 
  StaffPermissions, 
  AdminUserRecord 
} from '../types';
import { 
  getDefaultPermissionsForRole, 
  SUPER_ADMIN_EMAIL, 
  SECONDARY_SUPER_ADMIN_EMAIL 
} from '../utils/permissionUtils';
import { 
  ADMIN_COLLECTIONS, 
  sanitizeForFirestore, 
  logAuditEvent 
} from './adminManagementService';

export interface CreateStaffPayload {
  displayName: string;
  email: string;
  phone?: string;
  role: AdminRole;
  status: 'active' | 'inactive';
  permissions: StaffPermissions;
  customPermissions: boolean;
  password: string;
}

export interface UpdateStaffPayload {
  targetUid: string;
  displayName?: string;
  phone?: string;
  role?: AdminRole;
  status?: 'active' | 'inactive';
  permissions?: StaffPermissions;
  customPermissions?: boolean;
  newPassword?: string;
}

/**
 * Creates a new Staff account with Firebase Auth credentials and a Firestore admin_users document.
 * Uses an isolated secondary Firebase App instance so the current Super Admin is NOT logged out.
 */
export async function createStaffAccountViaBackend(payload: CreateStaffPayload): Promise<{
  success: boolean;
  message: string;
  staff: AdminUserRecord;
}> {
  const cleanEmail = payload.email.trim().toLowerCase();
  const cleanName = payload.displayName.trim();
  const cleanPhone = (payload.phone || '').trim();
  const now = new Date().toISOString();

  let targetUid = '';

  // Step 1: Attempt to create user in Firebase Auth via temporary secondary instance
  try {
    const tempAppName = `staff_creator_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const tempApp = initializeApp(firebaseConfig, tempAppName);
    const tempAuth = getAuth(tempApp);

    const cred = await createUserWithEmailAndPassword(tempAuth, cleanEmail, payload.password);
    targetUid = cred.user.uid;

    if (cleanName) {
      await updateProfile(cred.user, { displayName: cleanName });
    }

    await signOut(tempAuth);
    await deleteApp(tempApp);
  } catch (authErr: any) {
    if (authErr?.code === 'auth/email-already-in-use') {
      // If user already exists in Firebase Auth, check if they already have an admin_users doc
      const colRef = collection(db, ADMIN_COLLECTIONS.ADMIN_USERS);
      const q = query(colRef, where('email', '==', cleanEmail));
      const existingSnap = await getDocs(q);

      if (!existingSnap.empty) {
        targetUid = existingSnap.docs[0].id;
      } else {
        targetUid = `staff_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      }
    } else {
      console.error('Error creating staff auth user:', authErr);
      throw new Error(authErr?.message || 'Failed to create staff authentication user.');
    }
  }

  if (!targetUid) {
    targetUid = `staff_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  }

  const isSuper = (
    cleanEmail === SUPER_ADMIN_EMAIL.toLowerCase() ||
    cleanEmail === SECONDARY_SUPER_ADMIN_EMAIL.toLowerCase()
  );

  const staffRecord: AdminUserRecord = {
    uid: targetUid,
    name: cleanName,
    displayName: cleanName,
    email: cleanEmail,
    phone: cleanPhone,
    role: isSuper ? 'SUPER_ADMIN' : payload.role,
    status: isSuper ? 'active' : payload.status,
    permissions: payload.permissions || getDefaultPermissionsForRole(payload.role),
    customPermissions: Boolean(payload.customPermissions),
    createdAt: now,
    createdBy: auth.currentUser?.email || SUPER_ADMIN_EMAIL,
    updatedAt: now
  };

  // Step 2: Save to Firestore
  const docRef = doc(db, ADMIN_COLLECTIONS.ADMIN_USERS, targetUid);
  await setDoc(docRef, sanitizeForFirestore(staffRecord), { merge: true });

  // Step 3: Log to Immutable Audit Trail
  await logAuditEvent({
    actorUid: auth.currentUser?.uid || 'SUPER_ADMIN',
    actorEmail: auth.currentUser?.email || SUPER_ADMIN_EMAIL,
    actorName: auth.currentUser?.displayName || 'Super Admin',
    actorRole: 'SUPER_ADMIN',
    module: 'staff',
    actionType: 'CREATE',
    targetId: targetUid,
    targetName: cleanName,
    description: `Created staff account for ${cleanEmail} with role ${staffRecord.role}`,
    afterState: { email: cleanEmail, role: staffRecord.role, status: staffRecord.status }
  });

  return {
    success: true,
    message: 'Staff account successfully created and authorized.',
    staff: staffRecord
  };
}

/**
 * Toggles staff active / inactive authorization status.
 */
export async function updateStaffStatusViaBackend(
  targetUid: string,
  status: 'active' | 'inactive'
): Promise<{ success: boolean; message: string; targetUid: string; status: 'active' | 'inactive' }> {
  const docRef = doc(db, ADMIN_COLLECTIONS.ADMIN_USERS, targetUid);
  const now = new Date().toISOString();

  await updateDoc(docRef, {
    status,
    updatedAt: now
  });

  await logAuditEvent({
    actorUid: auth.currentUser?.uid || 'SUPER_ADMIN',
    actorEmail: auth.currentUser?.email || SUPER_ADMIN_EMAIL,
    actorName: auth.currentUser?.displayName || 'Super Admin',
    actorRole: 'SUPER_ADMIN',
    module: 'staff',
    actionType: 'STATUS_CHANGE',
    targetId: targetUid,
    description: `Changed staff status for UID ${targetUid} to ${status.toUpperCase()}`,
    afterState: { status }
  });

  return {
    success: true,
    message: `Staff account status updated to ${status}.`,
    targetUid,
    status
  };
}

/**
 * Updates staff profile, role, and granular permission modules.
 */
export async function updateStaffProfileViaBackend(payload: UpdateStaffPayload): Promise<{
  success: boolean;
  message: string;
  staff: Partial<AdminUserRecord>;
}> {
  const docRef = doc(db, ADMIN_COLLECTIONS.ADMIN_USERS, payload.targetUid);
  const now = new Date().toISOString();

  const updateData: Record<string, any> = {
    updatedAt: now
  };

  if (payload.displayName) {
    const cleanName = payload.displayName.trim();
    updateData.displayName = cleanName;
    updateData.name = cleanName;
  }

  if (payload.phone !== undefined) {
    updateData.phone = payload.phone.trim();
  }

  if (payload.role) {
    updateData.role = payload.role;
  }

  if (payload.status) {
    updateData.status = payload.status;
  }

  if (payload.permissions) {
    updateData.permissions = payload.permissions;
  }

  if (payload.customPermissions !== undefined) {
    updateData.customPermissions = Boolean(payload.customPermissions);
  }

  await updateDoc(docRef, sanitizeForFirestore(updateData));

  // If new password requested, send password reset link to staff email
  if (payload.newPassword && payload.newPassword.length >= 6) {
    try {
      const snap = await getDoc(docRef);
      if (snap.exists() && snap.data()?.email) {
        await sendPasswordResetEmail(auth, snap.data().email);
      }
    } catch (pwErr) {
      console.warn('Password reset notification notice:', pwErr);
    }
  }

  await logAuditEvent({
    actorUid: auth.currentUser?.uid || 'SUPER_ADMIN',
    actorEmail: auth.currentUser?.email || SUPER_ADMIN_EMAIL,
    actorName: auth.currentUser?.displayName || 'Super Admin',
    actorRole: 'SUPER_ADMIN',
    module: 'staff',
    actionType: 'UPDATE',
    targetId: payload.targetUid,
    targetName: payload.displayName,
    description: `Updated staff permissions and profile details for UID ${payload.targetUid}`,
    afterState: updateData
  });

  return {
    success: true,
    message: 'Staff profile and permissions updated successfully.',
    staff: updateData
  };
}

/**
 * Deletes / revokes a staff account document from Firestore.
 */
export async function deleteStaffAccountViaBackend(targetUid: string): Promise<{ success: boolean; message: string }> {
  const docRef = doc(db, ADMIN_COLLECTIONS.ADMIN_USERS, targetUid);
  
  let targetEmail = '';
  try {
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      targetEmail = snap.data()?.email || '';
    }
  } catch (e) {
    // continue
  }

  await deleteDoc(docRef);

  await logAuditEvent({
    actorUid: auth.currentUser?.uid || 'SUPER_ADMIN',
    actorEmail: auth.currentUser?.email || SUPER_ADMIN_EMAIL,
    actorName: auth.currentUser?.displayName || 'Super Admin',
    actorRole: 'SUPER_ADMIN',
    module: 'staff',
    actionType: 'DELETE',
    targetId: targetUid,
    targetName: targetEmail,
    description: `Revoked access and deleted staff record for ${targetEmail || targetUid}`
  });

  return {
    success: true,
    message: 'Staff account successfully removed from directory.'
  };
}

/**
 * Directly resets a staff member's password by sending an official Firebase Auth reset email.
 */
export async function resetStaffPasswordViaBackend(payload: {
  targetUid: string;
  newPassword: string;
}): Promise<{ success: boolean; message: string }> {
  const docRef = doc(db, ADMIN_COLLECTIONS.ADMIN_USERS, payload.targetUid);
  const snap = await getDoc(docRef);
  
  if (!snap.exists()) {
    throw new Error('Staff record not found.');
  }

  const staffEmail = snap.data()?.email;
  if (!staffEmail) {
    throw new Error('Staff account does not have a valid registered email address.');
  }

  await sendPasswordResetEmail(auth, staffEmail);

  await logAuditEvent({
    actorUid: auth.currentUser?.uid || 'SUPER_ADMIN',
    actorEmail: auth.currentUser?.email || SUPER_ADMIN_EMAIL,
    actorName: auth.currentUser?.displayName || 'Super Admin',
    actorRole: 'SUPER_ADMIN',
    module: 'staff',
    actionType: 'PASSWORD_RESET',
    targetId: payload.targetUid,
    targetName: staffEmail,
    description: `Triggered password reset email for staff ${staffEmail}`
  });

  return {
    success: true,
    message: `Password reset instructions have been sent to ${staffEmail}.`
  };
}

/**
 * Sends a password reset link to the staff member's email.
 */
export async function sendStaffPasswordResetLinkViaBackend(payload: {
  email: string;
}): Promise<{ success: boolean; message: string; resetLink: string }> {
  const cleanEmail = payload.email.trim().toLowerCase();
  await sendPasswordResetEmail(auth, cleanEmail);

  await logAuditEvent({
    actorUid: auth.currentUser?.uid || 'SUPER_ADMIN',
    actorEmail: auth.currentUser?.email || SUPER_ADMIN_EMAIL,
    actorName: auth.currentUser?.displayName || 'Super Admin',
    actorRole: 'SUPER_ADMIN',
    module: 'staff',
    actionType: 'PASSWORD_RESET',
    targetName: cleanEmail,
    description: `Dispatched password reset email to ${cleanEmail}`
  });

  return {
    success: true,
    message: `Password reset email sent to ${cleanEmail}. The staff member can use the link in the email to choose a new password.`,
    resetLink: ''
  };
}
