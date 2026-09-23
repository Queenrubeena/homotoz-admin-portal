import { 
  collection, 
  doc, 
  getDocs, 
  getDoc, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  orderBy, 
  limit, 
  where,
  onSnapshot, 
  Unsubscribe 
} from 'firebase/firestore';
import { db, auth, isFirebaseConfigured } from '../lib/firebase';
import { 
  AdminUserRecord, 
  AdminRole, 
  AuditLog, 
  AuditLogAction, 
  AdminActivityLog, 
  PermissionModule 
} from '../types';
import { 
  SUPER_ADMIN_EMAIL, 
  SECONDARY_SUPER_ADMIN_EMAIL,
  getDefaultPermissionsForRole, 
  isUserSuperAdmin 
} from '../utils/permissionUtils';
import { sanitizeFirestoreTimestamps } from '../utils/dateUtils';

export const ADMIN_COLLECTIONS = {
  ADMIN_USERS: 'admin_users',
  AUDIT_LOGS: 'audit_logs',
  ADMIN_ACTIVITY_LOGS: 'admin_activity_logs'
};

/**
 * Recursively strips undefined properties from an object so Firestore setDoc/updateDoc never fails.
 */
export function sanitizeForFirestore<T>(data: T): T {
  if (data === null || data === undefined) {
    return null as any;
  }
  if (Array.isArray(data)) {
    return data.map(sanitizeForFirestore) as any;
  }
  if (typeof data === 'object' && !(data instanceof Date)) {
    const cleaned: Record<string, any> = {};
    for (const [key, value] of Object.entries(data)) {
      if (value !== undefined) {
        cleaned[key] = sanitizeForFirestore(value);
      }
    }
    return cleaned as T;
  }
  return data;
}

/**
 * Ensures the admin/staff profile exists in Firestore and is properly synced.
 * - If document already exists, strictly preserves stored role, permissions, and active/inactive status from Firestore.
 * - If document does not exist, bootstraps profile using seed credentials if applicable.
 */
export async function syncSuperAdminRecord(firebaseUid: string, email: string, displayName?: string): Promise<AdminUserRecord> {
  const cleanEmail = (email || '').trim().toLowerCase();
  const isBootstrapSuper = (
    cleanEmail === SUPER_ADMIN_EMAIL.toLowerCase() ||
    cleanEmail === SECONDARY_SUPER_ADMIN_EMAIL.toLowerCase()
  );
  const now = new Date().toISOString();
  const docRef = doc(db, ADMIN_COLLECTIONS.ADMIN_USERS, firebaseUid);

  try {
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      const existing = snap.data() as any;
      const storedRole = existing.role || 'SUPPORT_STAFF';
      const storedStatus = existing.status || 'active';
      const storedPermissions = existing.permissions || getDefaultPermissionsForRole(storedRole);

      const updated: AdminUserRecord = {
        ...existing,
        uid: firebaseUid,
        email: cleanEmail || existing.email,
        name: displayName || existing.name || existing.displayName || (storedRole === 'SUPER_ADMIN' ? 'Homotoz Super Admin' : cleanEmail.split('@')[0]),
        displayName: displayName || existing.displayName || existing.name || (storedRole === 'SUPER_ADMIN' ? 'Homotoz Super Admin' : cleanEmail.split('@')[0]),
        role: storedRole,
        permissions: storedPermissions,
        status: storedStatus,
        lastLoginAt: now,
        lastActiveAt: now,
        updatedAt: now
      };
      await setDoc(docRef, sanitizeForFirestore(updated), { merge: true });
      return updated;
    } else {
      // Check if a staff record was pre-created in Firestore with matching email
      const colRef = collection(db, ADMIN_COLLECTIONS.ADMIN_USERS);
      const emailQuery = query(colRef, where('email', '==', cleanEmail));
      const querySnap = await getDocs(emailQuery);

      if (!querySnap.empty) {
        const existingDoc = querySnap.docs[0];
        const existing = existingDoc.data() as any;
        const storedRole = existing.role || 'SUPPORT_STAFF';
        const storedStatus = existing.status || 'active';
        const storedPermissions = existing.permissions || getDefaultPermissionsForRole(storedRole);

        const updated: AdminUserRecord = {
          ...existing,
          uid: firebaseUid,
          email: cleanEmail || existing.email,
          name: displayName || existing.name || existing.displayName || cleanEmail.split('@')[0],
          displayName: displayName || existing.displayName || existing.name || cleanEmail.split('@')[0],
          role: storedRole,
          permissions: storedPermissions,
          status: storedStatus,
          lastLoginAt: now,
          lastActiveAt: now,
          updatedAt: now
        };

        // Save to document keyed by firebaseUid
        await setDoc(docRef, sanitizeForFirestore(updated), { merge: true });
        await setDoc(doc(db, 'staff', firebaseUid), sanitizeForFirestore(updated), { merge: true }).catch(() => {});

        // If the old doc ID was different, clean it up
        if (existingDoc.id !== firebaseUid) {
          try {
            await deleteDoc(doc(db, ADMIN_COLLECTIONS.ADMIN_USERS, existingDoc.id));
            await deleteDoc(doc(db, 'staff', existingDoc.id)).catch(() => {});
          } catch (delErr) {
            console.warn('Old staff document cleanup notice:', delErr);
          }
        }
        return updated;
      }

      // Check if a staff record was pre-created in 'staff' collection with matching email
      try {
        const staffColRef = collection(db, 'staff');
        const staffEmailQuery = query(staffColRef, where('email', '==', cleanEmail));
        const staffQuerySnap = await getDocs(staffEmailQuery);

        if (!staffQuerySnap.empty) {
          const staffExistingDoc = staffQuerySnap.docs[0];
          const existing = staffExistingDoc.data() as any;
          const storedRole = existing.role || 'SUPPORT_STAFF';
          const storedStatus = existing.status || 'active';
          const storedPermissions = existing.permissions || getDefaultPermissionsForRole(storedRole);

          const updated: AdminUserRecord = {
            ...existing,
            uid: firebaseUid,
            email: cleanEmail || existing.email,
            name: displayName || existing.name || existing.displayName || cleanEmail.split('@')[0],
            displayName: displayName || existing.displayName || existing.name || cleanEmail.split('@')[0],
            role: storedRole,
            permissions: storedPermissions,
            status: storedStatus,
            lastLoginAt: now,
            lastActiveAt: now,
            updatedAt: now
          };

          await setDoc(docRef, sanitizeForFirestore(updated), { merge: true });
          await setDoc(doc(db, 'staff', firebaseUid), sanitizeForFirestore(updated), { merge: true }).catch(() => {});
          return updated;
        }
      } catch (staffLookupErr) {
        console.warn('Staff collection lookup notice:', staffLookupErr);
      }

      // No record found, bootstrap profile
      const assignedRole = isBootstrapSuper ? 'SUPER_ADMIN' : 'SUPPORT_STAFF';
      const newAdmin: AdminUserRecord = {
        uid: firebaseUid,
        email: cleanEmail || SUPER_ADMIN_EMAIL,
        name: displayName || (assignedRole === 'SUPER_ADMIN' ? 'Homotoz Super Admin' : cleanEmail.split('@')[0]),
        displayName: displayName || (assignedRole === 'SUPER_ADMIN' ? 'Homotoz Super Admin' : cleanEmail.split('@')[0]),
        role: assignedRole,
        status: 'active',
        permissions: getDefaultPermissionsForRole(assignedRole),
        customPermissions: false,
        lastLoginAt: now,
        lastActiveAt: now,
        createdAt: now,
        createdBy: isBootstrapSuper ? 'SYSTEM_BOOTSTRAP' : 'SUPER_ADMIN',
        updatedAt: now
      };
      await setDoc(docRef, sanitizeForFirestore(newAdmin), { merge: true });
      return newAdmin;
    }
  } catch (err) {
    console.warn('Error syncing admin record in Firestore:', err);
    const assignedRole = isBootstrapSuper ? 'SUPER_ADMIN' : 'SUPPORT_STAFF';
    return {
      uid: firebaseUid,
      email: cleanEmail || SUPER_ADMIN_EMAIL,
      name: displayName || (assignedRole === 'SUPER_ADMIN' ? 'Homotoz Super Admin' : cleanEmail.split('@')[0]),
      displayName: displayName || (assignedRole === 'SUPER_ADMIN' ? 'Homotoz Super Admin' : cleanEmail.split('@')[0]),
      role: assignedRole,
      status: 'active',
      permissions: getDefaultPermissionsForRole(assignedRole),
      createdAt: now
    };
  }
}

/**
 * Fetch all admin and staff users from Firestore.
 */
export async function fetchAdminUsersFromFirestore(): Promise<AdminUserRecord[]> {
  try {
    const colRef = collection(db, ADMIN_COLLECTIONS.ADMIN_USERS);
    const snap = await getDocs(colRef);
    if (snap.empty) {
      return [];
    }
    return snap.docs.map((d) => sanitizeFirestoreTimestamps<AdminUserRecord>({ ...(d.data() as AdminUserRecord), uid: d.id }));
  } catch (err) {
    console.error('Error fetching admin users from Firestore:', err);
    return [];
  }
}

/**
 * Subscribe to real-time updates of admin/staff users.
 */
export function subscribeToAdminUsers(
  onData: (users: AdminUserRecord[]) => void,
  onError?: (err: any) => void
): Unsubscribe {
  const colRef = collection(db, ADMIN_COLLECTIONS.ADMIN_USERS);
  return onSnapshot(
    colRef,
    (snapshot) => {
      const list = snapshot.docs.map((d) => sanitizeFirestoreTimestamps<AdminUserRecord>({ ...(d.data() as AdminUserRecord), uid: d.id }));
      onData(list);
    },
    (err) => {
      console.warn('Admin users onSnapshot notice:', err?.message || err);
      if (onError) onError(err);
    }
  );
}

/**
 * Create or save an admin/staff user record in Firestore.
 */
export async function saveAdminUserToFirestore(
  adminData: Partial<AdminUserRecord>,
  creatorUser?: { email?: string; uid?: string }
): Promise<AdminUserRecord> {
  const uid = adminData.uid || `staff_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const now = new Date().toISOString();
  const isSuper = adminData.email?.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase();

  const record: AdminUserRecord = {
    uid,
    name: adminData.name || adminData.displayName || 'Staff Member',
    displayName: adminData.displayName || adminData.name || 'Staff Member',
    email: adminData.email || '',
    phone: adminData.phone || '',
    role: isSuper ? 'SUPER_ADMIN' : (adminData.role || 'SUPPORT_STAFF'),
    status: isSuper ? 'active' : (adminData.status || 'active'),
    permissions: adminData.permissions || getDefaultPermissionsForRole(adminData.role || 'SUPPORT_STAFF'),
    customPermissions: adminData.customPermissions ?? false,
    createdAt: adminData.createdAt || now,
    createdBy: adminData.createdBy || creatorUser?.email || 'admin@homotoz.com',
    updatedAt: now
  };

  if (adminData.lastLoginAt) {
    record.lastLoginAt = adminData.lastLoginAt;
  }
  if (adminData.lastActiveAt) {
    record.lastActiveAt = adminData.lastActiveAt;
  }

  const docRef = doc(db, ADMIN_COLLECTIONS.ADMIN_USERS, uid);
  await setDoc(docRef, sanitizeForFirestore(record), { merge: true });
  await setDoc(doc(db, 'staff', uid), sanitizeForFirestore(record), { merge: true }).catch(() => {});

  // Log to Audit Trail
  await logAuditEvent({
    actorUid: creatorUser?.uid || 'SUPER_ADMIN',
    actorEmail: creatorUser?.email || SUPER_ADMIN_EMAIL,
    actorName: 'Super Admin',
    actorRole: 'SUPER_ADMIN',
    module: 'staff',
    actionType: adminData.createdAt ? 'UPDATE' : 'CREATE',
    targetId: uid,
    targetName: record.displayName,
    description: adminData.createdAt
      ? `Updated staff permissions and profile for ${record.email} (${record.role})`
      : `Created new staff account for ${record.email} with role ${record.role}`,
    afterState: { email: record.email, role: record.role, status: record.status }
  });

  return record;
}

/**
 * Toggle staff active/inactive status.
 */
export async function updateStaffStatusInFirestore(
  uid: string,
  newStatus: 'active' | 'inactive',
  actorUser?: { email?: string; uid?: string }
): Promise<void> {
  const docRef = doc(db, ADMIN_COLLECTIONS.ADMIN_USERS, uid);
  await updateDoc(docRef, {
    status: newStatus,
    updatedAt: new Date().toISOString()
  });
  await updateDoc(doc(db, 'staff', uid), {
    status: newStatus,
    updatedAt: new Date().toISOString()
  }).catch(() => {});

  await logAuditEvent({
    actorUid: actorUser?.uid || 'SUPER_ADMIN',
    actorEmail: actorUser?.email || SUPER_ADMIN_EMAIL,
    actorName: 'Super Admin',
    actorRole: 'SUPER_ADMIN',
    module: 'staff',
    actionType: 'STATUS_CHANGE',
    targetId: uid,
    description: `Changed staff status for UID ${uid} to ${newStatus.toUpperCase()}`
  });
}

/**
 * Delete / revoke staff access.
 */
export async function deleteStaffUserFromFirestore(
  uid: string,
  staffEmail: string,
  actorUser?: { email?: string; uid?: string }
): Promise<void> {
  if ((staffEmail || '').toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase()) {
    throw new Error('The primary SUPER_ADMIN account cannot be deleted or revoked.');
  }

  const docRef = doc(db, ADMIN_COLLECTIONS.ADMIN_USERS, uid);
  await deleteDoc(docRef);
  await deleteDoc(doc(db, 'staff', uid)).catch(() => {});

  await logAuditEvent({
    actorUid: actorUser?.uid || 'SUPER_ADMIN',
    actorEmail: actorUser?.email || SUPER_ADMIN_EMAIL,
    actorName: 'Super Admin',
    actorRole: 'SUPER_ADMIN',
    module: 'staff',
    actionType: 'DELETE',
    targetId: uid,
    targetName: staffEmail,
    description: `Revoked and deleted staff account for ${staffEmail}`
  });
}

// ----------------------------------------------------
// AUDIT LOGGING ENGINE
// ----------------------------------------------------

export interface LogAuditParams {
  actorUid?: string;
  actorEmail?: string;
  actorName?: string;
  actorRole?: AdminRole | string;
  module: PermissionModule | string;
  actionType: AuditLogAction;
  targetId?: string;
  targetName?: string;
  description: string;
  beforeState?: Record<string, any> | string;
  afterState?: Record<string, any> | string;
  metadata?: Record<string, any>;
}

export async function logAuditEvent(params: LogAuditParams): Promise<void> {
  // ZERO direct Firestore writes from frontend to audit_logs / auditLogs.
  // Auditing is strictly executed server-side via firebase-admin.
  // For client-invoked actions, dispatch directly to trusted backend audit endpoint.
  try {
    const user = auth?.currentUser;
    const token = user ? await user.getIdToken() : null;
    if (token) {
      await fetch('/api/admin/audit/log', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(params)
      });
    }
  } catch {
    // Suppress dispatch failures silently; never perform any direct client fallback write
  }
}

/**
 * Fetch recent audit logs from Firestore.
 */
export async function fetchAuditLogsFromFirestore(maxRecords: number = 100): Promise<AuditLog[]> {
  try {
    const colRef = collection(db, ADMIN_COLLECTIONS.AUDIT_LOGS);
    const q = query(colRef, orderBy('timestamp', 'desc'), limit(maxRecords));
    const snap = await getDocs(q);
    return snap.docs.map((d) => sanitizeFirestoreTimestamps<AuditLog>({ ...(d.data() as AuditLog), id: d.id }));
  } catch (err) {
    console.error('Error fetching audit logs from Firestore:', err);
    return [];
  }
}

/**
 * Subscribe to real-time audit logs stream.
 */
export function subscribeToAuditLogs(
  onData: (logs: AuditLog[]) => void,
  maxRecords: number = 100,
  onError?: (err: any) => void
): Unsubscribe {
  const colRef = collection(db, ADMIN_COLLECTIONS.AUDIT_LOGS);
  const q = query(colRef, orderBy('timestamp', 'desc'), limit(maxRecords));
  return onSnapshot(
    q,
    (snapshot) => {
      const logs = snapshot.docs.map((d) => sanitizeFirestoreTimestamps<AuditLog>({ ...(d.data() as AuditLog), id: d.id }));
      onData(logs);
    },
    (err) => {
      console.warn('Audit logs onSnapshot notice:', err?.message || err);
      if (onError) onError(err);
    }
  );
}

// ----------------------------------------------------
// LOGIN ACTIVITY & SESSION RECORDING
// ----------------------------------------------------

export async function recordAdminLoginActivity(
  uid: string,
  email: string,
  displayName?: string,
  eventType: 'LOGIN' | 'LOGOUT' | 'SESSION_REFRESH' = 'LOGIN'
): Promise<void> {
  const actId = `ACT-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
  const now = new Date().toISOString();

  const activityData: AdminActivityLog = {
    id: actId,
    timestamp: now,
    uid,
    email,
    displayName: displayName || email.split('@')[0],
    eventType,
    userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'Web Portal'
  };

  try {
    const actRef = doc(db, ADMIN_COLLECTIONS.ADMIN_ACTIVITY_LOGS, actId);
    await setDoc(actRef, sanitizeForFirestore(activityData));
  } catch (err) {
    console.warn('Direct Firestore activity record notice:', err);
    try {
      const user = auth?.currentUser;
      const token = user ? await user.getIdToken() : null;
      if (token) {
        await fetch('/api/admin/activity/record', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ eventType })
        });
      }
    } catch (e) {
      // ignore
    }
  }
}

/**
 * Fetch combined audit logs and activity logs for a specific staff member.
 */
export async function fetchStaffActivityAndAuditLogs(
  staffUid: string,
  staffEmail: string
): Promise<{ auditLogs: AuditLog[]; activityLogs: AdminActivityLog[] }> {
  try {
    const allAudit = await fetchAuditLogsFromFirestore(200);
    const lowerEmail = (staffEmail || '').toLowerCase();

    const filteredAudit = allAudit.filter((log) => {
      const actorEmail = (log.actorEmail || '').toLowerCase();
      const targetName = (log.targetName || '').toLowerCase();
      return (
        log.actorUid === staffUid ||
        actorEmail === lowerEmail ||
        log.targetId === staffUid ||
        targetName.includes(lowerEmail)
      );
    });

    let activityLogs: AdminActivityLog[] = [];
    try {
      const actCol = collection(db, ADMIN_COLLECTIONS.ADMIN_ACTIVITY_LOGS);
      const q = query(actCol, orderBy('timestamp', 'desc'), limit(100));
      const snap = await getDocs(q);
      const allActs = snap.docs.map((d) => sanitizeFirestoreTimestamps<AdminActivityLog>({ ...(d.data() as AdminActivityLog), id: d.id }));
      activityLogs = allActs.filter((a) => a.uid === staffUid || (a.email && a.email.toLowerCase() === lowerEmail));
    } catch (e) {
      console.warn('Error fetching admin activity logs:', e);
    }

    return {
      auditLogs: filteredAudit,
      activityLogs
    };
  } catch (err) {
    console.error('Error fetching staff logs:', err);
    return { auditLogs: [], activityLogs: [] };
  }
}

/**
 * Update staff heartbeat lastActiveAt timestamp in Firestore.
 */
export async function updateAdminHeartbeat(uid: string): Promise<void> {
  if (!isFirebaseConfigured || !uid) return;
  try {
    const docRef = doc(db, ADMIN_COLLECTIONS.ADMIN_USERS, uid);
    await updateDoc(docRef, {
      lastActiveAt: new Date().toISOString()
    });
  } catch (err) {
    // Ignore heartbeat silent errors
  }
}
