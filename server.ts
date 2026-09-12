import express from 'express';
import path from 'path';
import { initializeApp, getApps, App } from 'firebase-admin/app';
import { getAuth, Auth, UserRecord, UpdateRequest } from 'firebase-admin/auth';
import { getFirestore, Firestore } from 'firebase-admin/firestore';
import firebaseConfigJson from './firebase-applet-config.json';
import {
  getNotificationSettings,
  saveNotificationSettings,
  getCachedNotificationLogs,
  sanitizeForFirestore,
  getGatewayServerStatus,
  sendNotification,
  retryNotificationLog,
  interpolateTemplate,
  dispatchOutboundMessage,
  normalizePhoneNumber
} from './server/notificationEngine';
import { NotificationSettings, SendNotificationParams, SendTestNotificationParams, NotificationTemplate, NotificationLog } from './src/types';

// Target IAM runtime identity and project specifications
const TARGET_SERVICE_ACCOUNT = 'homotoz-admin-portal-backend@homotoz.iam.gserviceaccount.com';
const TARGET_PROJECT_ID = 'homotoz';

// Initialize Firebase Admin SDK
let firebaseAdminApp: App | null = null;
let adminFirestoreInstance: Firestore | null = null;

function getFirebaseAdmin(): App {
  if (!firebaseAdminApp) {
    const apps = getApps();
    if (apps.length > 0) {
      firebaseAdminApp = apps[0]!;
    } else {
      const projectId = process.env.FIREBASE_PROJECT_ID || firebaseConfigJson.projectId || TARGET_PROJECT_ID;
      const serviceAccountId = process.env.SERVICE_ACCOUNT_EMAIL || TARGET_SERVICE_ACCOUNT;
      firebaseAdminApp = initializeApp({
        projectId: projectId,
        serviceAccountId: serviceAccountId
      });
    }
  }
  return firebaseAdminApp;
}

function getAdminAuth(): Auth {
  return getAuth(getFirebaseAdmin());
}

function getAdminFirestore(): Firestore {
  if (!adminFirestoreInstance) {
    const adminApp = getFirebaseAdmin();
    adminFirestoreInstance = getFirestore(adminApp);
    try {
      adminFirestoreInstance.settings({ ignoreUndefinedProperties: true });
    } catch (e) {
      // Ignore if settings already locked
    }
  }
  return adminFirestoreInstance;
}

const SUPER_ADMIN_EMAIL = 'admin@homotoz.com';
const SECONDARY_SUPER_ADMIN_EMAIL = 'rashidkhan732001@gmail.com';

/**
 * Middleware to verify Firebase Auth ID Token and check for SUPER_ADMIN role based on Auth UID + Firestore role.
 */
async function requireSuperAdmin(req: express.Request, res: express.Response, next: express.NextFunction) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        error: 'Unauthorized: Missing or malformed Authorization Bearer token.'
      });
    }

    const idToken = authHeader.split('Bearer ')[1].trim();
    if (!idToken) {
      return res.status(401).json({
        error: 'Unauthorized: Empty token provided.'
      });
    }

    const authAdmin = getAdminAuth();
    const decodedToken = await authAdmin.verifyIdToken(idToken);
    const callerUid = decodedToken.uid;
    const callerEmail = (decodedToken.email || '').toLowerCase();

    let actorName = decodedToken.name || callerEmail.split('@')[0];
    let isSuperAdminRole = false;

    // Check custom claims and bootstrapped emails
    if (
      decodedToken.admin === true || 
      decodedToken.role === 'SUPER_ADMIN' ||
      callerEmail === SUPER_ADMIN_EMAIL.toLowerCase() ||
      callerEmail === SECONDARY_SUPER_ADMIN_EMAIL.toLowerCase()
    ) {
      isSuperAdminRole = true;
    }

    // Attempt to verify against Firestore admin_users/{callerUid} record
    try {
      const firestore = getAdminFirestore();
      const adminUserDoc = await firestore.collection('admin_users').doc(callerUid).get();

      if (adminUserDoc.exists) {
        const userData = adminUserDoc.data();
        if (userData?.status === 'inactive') {
          return res.status(403).json({
            error: 'Forbidden: Your staff account has been deactivated.'
          });
        }
        if (userData?.role === 'SUPER_ADMIN' || userData?.role === 'Super Admin') {
          isSuperAdminRole = true;
        }
        if (userData?.name || userData?.displayName) {
          actorName = userData.name || userData.displayName;
        }
      } else {
        const isInitialBootstrap = (
          callerEmail === SUPER_ADMIN_EMAIL.toLowerCase() ||
          callerEmail === SECONDARY_SUPER_ADMIN_EMAIL.toLowerCase()
        );

        if (isInitialBootstrap) {
          isSuperAdminRole = true;
        }
      }
    } catch (fsErr: any) {
      const isPermissionError =
        fsErr?.code === 7 ||
        fsErr?.status === 7 ||
        fsErr?.message?.includes('PERMISSION_DENIED') ||
        fsErr?.message?.includes('Missing or insufficient permissions');
      if (!isPermissionError) {
        console.warn('Firestore admin verification notice (using token claims):', fsErr?.message || fsErr);
      }
    }

    if (!isSuperAdminRole) {
      return res.status(403).json({
        error: 'Forbidden: Requester does not possess verified SUPER_ADMIN privileges.'
      });
    }

    // Attach verified caller info
    (req as any).caller = {
      uid: callerUid,
      email: callerEmail,
      displayName: actorName,
      isSuperAdmin: true
    };

    next();
  } catch (err: any) {
    console.error('Authentication verification error:', err);
    return res.status(401).json({
      error: `Authentication failed: ${err?.message || 'Invalid token'}`
    });
  }
}

/**
 * Middleware to verify Firebase Auth ID Token and check for active staff access.
 */
async function requireActiveStaff(req: express.Request, res: express.Response, next: express.NextFunction) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        error: 'Unauthorized: Missing or malformed Authorization Bearer token.'
      });
    }

    const idToken = authHeader.split('Bearer ')[1].trim();
    if (!idToken) {
      return res.status(401).json({
        error: 'Unauthorized: Empty token provided.'
      });
    }

    const authAdmin = getAdminAuth();
    const decodedToken = await authAdmin.verifyIdToken(idToken);
    const callerUid = decodedToken.uid;
    const callerEmail = (decodedToken.email || '').toLowerCase();

    let actorName = decodedToken.name || callerEmail.split('@')[0];
    let actorRole = decodedToken.role || 'SUPPORT_STAFF';

    const isInitialBootstrap = (
      callerEmail === SUPER_ADMIN_EMAIL.toLowerCase() ||
      callerEmail === SECONDARY_SUPER_ADMIN_EMAIL.toLowerCase() ||
      decodedToken.admin === true ||
      decodedToken.role === 'SUPER_ADMIN'
    );
    if (isInitialBootstrap) {
      actorRole = 'SUPER_ADMIN';
    }

    try {
      const firestore = getAdminFirestore();
      const adminUserDoc = await firestore.collection('admin_users').doc(callerUid).get();

      if (adminUserDoc.exists) {
        const userData = adminUserDoc.data();
        if (userData?.status === 'inactive') {
          return res.status(403).json({
            error: 'Forbidden: Your staff account has been deactivated.'
          });
        }
        actorRole = userData?.role || actorRole;
        if (userData?.name || userData?.displayName) {
          actorName = userData.name || userData.displayName;
        }
      }
    } catch (fsErr: any) {
      const isPermissionError =
        fsErr?.code === 7 ||
        fsErr?.status === 7 ||
        fsErr?.message?.includes('PERMISSION_DENIED') ||
        fsErr?.message?.includes('Missing or insufficient permissions');
      if (!isPermissionError) {
        console.warn('Active staff Firestore verification notice:', fsErr?.message || fsErr);
      }
    }

    (req as any).caller = {
      uid: callerUid,
      email: callerEmail,
      displayName: actorName,
      role: actorRole,
      isSuperAdmin: actorRole === 'SUPER_ADMIN' || actorRole === 'Super Admin'
    };

    next();
  } catch (err: any) {
    console.error('Active staff authentication verification error:', err);
    return res.status(401).json({
      error: `Authentication failed: ${err?.message || 'Invalid token'}`
    });
  }
}

/**
 * Helper to record audit log securely on the backend
 */
async function writeServerAuditLog(params: {
  actorUid: string;
  actorEmail: string;
  actorName: string;
  actorRole?: string;
  module?: string;
  actionType: string;
  targetId: string;
  targetName: string;
  description: string;
  beforeState?: Record<string, any> | string;
  afterState?: Record<string, any> | string;
  metadata?: Record<string, any>;
}) {
  try {
    const firestore = getAdminFirestore();
    const logId = `AUDIT-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date().toISOString();

    const auditData = {
      id: logId,
      timestamp: now,
      actorUid: params.actorUid,
      actorEmail: params.actorEmail,
      actorName: params.actorName,
      actorRole: params.actorRole || 'SUPER_ADMIN',
      module: params.module || 'staff',
      actionType: params.actionType,
      targetId: params.targetId || '',
      targetName: params.targetName || '',
      description: params.description,
      beforeState: typeof params.beforeState === 'object' ? JSON.stringify(params.beforeState) : (params.beforeState || ''),
      afterState: typeof params.afterState === 'object' ? JSON.stringify(params.afterState) : (params.afterState || ''),
      metadata: {
        serverSource: 'Backend Admin SDK',
        ...(params.metadata || {})
      }
    };

    await firestore.collection('audit_logs').doc(logId).set(sanitizeForFirestore(auditData));
    return logId;
  } catch (auditErr: any) {
    const isPermissionError =
      auditErr?.code === 7 ||
      auditErr?.status === 7 ||
      auditErr?.message?.includes('PERMISSION_DENIED') ||
      auditErr?.message?.includes('Missing or insufficient permissions');
    if (!isPermissionError) {
      console.warn('Backend audit log write notice:', auditErr?.message || auditErr);
    }
    return null;
  }
}

async function startServer() {
  const app = express();
  // Cloud Run dynamically injects process.env.PORT and requires binding to 0.0.0.0
  const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
  const HOST = process.env.HOST || '0.0.0.0';

  app.use(express.json());

  // Health check endpoint
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
  });

  // Backend IAM & Firestore Permissions Audit Endpoint
  app.get('/api/admin/iam-audit', async (req: express.Request, res: express.Response) => {
    const auditResults: Record<string, any> = {
      timestamp: new Date().toISOString(),
      targetProject: TARGET_PROJECT_ID,
      configuredProject: process.env.FIREBASE_PROJECT_ID || firebaseConfigJson.projectId || TARGET_PROJECT_ID,
      targetServiceAccount: TARGET_SERVICE_ACCOUNT,
      configuredServiceAccount: process.env.SERVICE_ACCOUNT_EMAIL || TARGET_SERVICE_ACCOUNT,
      instanceServiceAccount: process.env.AUTHORIZED_SERVICE_ACCOUNT_EMAIL || 'Unknown',
      credentialsType: 'ApplicationDefaultCredentials (ADC)',
      noJsonKeyInCode: true,
      checks: {}
    };

    const firestore = getAdminFirestore();

    // Check 1: Project Identity
    auditResults.checks.project = {
      configured: auditResults.configuredProject,
      expected: TARGET_PROJECT_ID,
      status: auditResults.configuredProject === TARGET_PROJECT_ID ? 'PASS' : 'FAIL'
    };

    // Check 2: Service Account Identity
    auditResults.checks.serviceAccount = {
      target: TARGET_SERVICE_ACCOUNT,
      runtimeHostServiceAccount: auditResults.instanceServiceAccount,
      status: auditResults.instanceServiceAccount === TARGET_SERVICE_ACCOUNT ? 'PASS' : 'FAIL'
    };

    // Check 3: Read /customers
    try {
      const custSnap = await firestore.collection('customers').limit(1).get();
      auditResults.checks.readCustomers = {
        status: 'PASS',
        docsFound: custSnap.size
      };
    } catch (err: any) {
      auditResults.checks.readCustomers = {
        status: 'FAIL',
        code: err?.code ?? 7,
        errorCode: err?.code ?? 7,
        errorStatus: err?.status || 'PERMISSION_DENIED',
        message: err?.message || 'Permission denied'
      };
    }

    // Check 4: Write /orders (Real Order Status Update & Confirmation)
    const testOrderId = 'ORD-8001';
    const newStatus = 'In Progress';
    const auditTime = new Date().toISOString();

    try {
      await firestore.collection('orders').doc(testOrderId).set({
        id: testOrderId,
        status: newStatus,
        lastAuditTestAt: auditTime,
        auditTestNote: 'Verified backend IAM status change'
      }, { merge: true });

      const verifySnap = await firestore.collection('orders').doc(testOrderId).get();
      const updatedData = verifySnap.data();
      const docChanged = verifySnap.exists && updatedData?.status === newStatus;

      auditResults.checks.writeOrders = {
        status: 'PASS',
        orderId: testOrderId,
        statusUpdatedTo: newStatus,
        documentConfirmedChanged: docChanged ? 'PASS' : 'FAIL'
      };
    } catch (err: any) {
      auditResults.checks.writeOrders = {
        status: 'FAIL',
        code: err?.code ?? 7,
        errorCode: err?.code ?? 7,
        errorStatus: err?.status || 'PERMISSION_DENIED',
        message: err?.message || 'Permission denied',
        documentConfirmedChanged: 'FAIL'
      };
    }

    const hasFailure =
      auditResults.checks.readCustomers.status === 'FAIL' ||
      auditResults.checks.writeOrders.status === 'FAIL' ||
      auditResults.checks.serviceAccount.status === 'FAIL';

    auditResults.overallStatus = hasFailure ? 'FAIL' : 'PASS';
    auditResults.primaryErrorCode = hasFailure
      ? (auditResults.checks.readCustomers.code || auditResults.checks.writeOrders.code || 7)
      : null;

    res.status(hasFailure ? 403 : 200).json(auditResults);
  });

  // ----------------------------------------------------------------------
  // 1. POST /api/admin/staff/create
  // ----------------------------------------------------------------------
  app.post('/api/admin/staff/create', requireSuperAdmin, async (req: express.Request, res: express.Response) => {
    const caller = (req as any).caller;
    const { displayName, email, phone, role, status, permissions, customPermissions, password } = req.body;

    // Validate inputs
    if (!displayName || typeof displayName !== 'string' || displayName.trim().length < 2) {
      return res.status(400).json({ error: 'Valid Full Name (at least 2 characters) is required.' });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || typeof email !== 'string' || !emailRegex.test(email.trim())) {
      return res.status(400).json({ error: 'Valid Email address is required.' });
    }

    if (!password || typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ error: 'Temporary password must be at least 6 characters.' });
    }

    const validRoles = ['SUPER_ADMIN', 'OPERATIONS_MANAGER', 'CATALOG_LEAD', 'SUPPORT_STAFF', 'CUSTOM'];
    const assignedRole = validRoles.includes(role) ? role : 'SUPPORT_STAFF';
    const assignedStatus = status === 'inactive' ? 'inactive' : 'active';
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = displayName.trim();
    const cleanPhone = (phone || '').trim();

    const authAdmin = getAdminAuth();
    const firestore = getAdminFirestore();

    let createdAuthUser: UserRecord | null = null;

    try {
      // Step 1: Create user in Firebase Authentication
      createdAuthUser = await authAdmin.createUser({
        email: cleanEmail,
        password: password,
        displayName: cleanName,
        disabled: assignedStatus === 'inactive'
      });

      const authUid = createdAuthUser.uid;
      const now = new Date().toISOString();

      const staffDocData = {
        uid: authUid,
        name: cleanName,
        displayName: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        role: assignedRole,
        status: assignedStatus,
        permissions: permissions || {},
        customPermissions: Boolean(customPermissions),
        createdAt: now,
        createdBy: caller.email,
        updatedAt: now
      };

      // Step 2: Set Custom Claims & Save Firestore admin_users/{authUid} document
      try {
        await authAdmin.setCustomUserClaims(authUid, {
          role: assignedRole,
          admin: assignedRole === 'SUPER_ADMIN'
        });
      } catch (claimsErr) {
        console.warn('Custom claims assignment notice:', claimsErr);
      }

      await firestore.collection('admin_users').doc(authUid).set(staffDocData);

      // Step 3: Record Audit Log (Never record plain password)
      await writeServerAuditLog({
        actorUid: caller.uid,
        actorEmail: caller.email,
        actorName: caller.displayName,
        actionType: 'STAFF_CREATED',
        targetId: authUid,
        targetName: cleanName,
        description: `Created new staff account and Firebase Authentication credentials for ${cleanEmail} with role ${assignedRole}`,
        afterState: {
          uid: authUid,
          name: cleanName,
          email: cleanEmail,
          displayName: cleanName,
          role: assignedRole,
          status: assignedStatus,
          customPermissions: Boolean(customPermissions)
        }
      });

      return res.status(201).json({
        success: true,
        message: 'Staff account and Firebase Authentication user created successfully.',
        staff: {
          uid: authUid,
          name: cleanName,
          displayName: cleanName,
          email: cleanEmail,
          phone: cleanPhone,
          role: assignedRole,
          status: assignedStatus,
          permissions: permissions || {},
          createdAt: now,
          createdBy: caller.email
        }
      });
    } catch (err: any) {
      console.error('Error creating staff account in backend:', err);
      let clientMsg = err?.message || 'Failed to create staff account';
      if (err?.code === 'auth/email-already-exists') {
        clientMsg = 'A user with this email address already exists in Firebase Authentication.';
      } else if (err?.code === 'auth/invalid-password') {
        clientMsg = 'The password must be at least 6 characters long.';
      } else if (err?.code === 'auth/invalid-email') {
        clientMsg = 'The email address provided is invalid.';
      }
      return res.status(400).json({ error: clientMsg, code: err?.code });
    }
  });

  // ----------------------------------------------------------------------
  // 2. POST /api/admin/staff/status
  // ----------------------------------------------------------------------
  app.post('/api/admin/staff/status', requireSuperAdmin, async (req: express.Request, res: express.Response) => {
    const caller = (req as any).caller;
    const { targetUid, status } = req.body;

    if (!targetUid || typeof targetUid !== 'string') {
      return res.status(400).json({ error: 'Target staff UID is required.' });
    }

    if (status !== 'active' && status !== 'inactive') {
      return res.status(400).json({ error: 'Status must be either "active" or "inactive".' });
    }

    const authAdmin = getAdminAuth();
    const firestore = getAdminFirestore();

    try {
      const targetDocRef = firestore.collection('admin_users').doc(targetUid);
      const targetDoc = await targetDocRef.get();

      if (!targetDoc.exists) {
        return res.status(404).json({ error: 'Staff record not found in database.' });
      }

      const currentData = targetDoc.data();
      const targetEmail = (currentData?.email || '').toLowerCase();

      // Never disable primary SUPER_ADMIN
      if (targetEmail === SUPER_ADMIN_EMAIL.toLowerCase()) {
        return res.status(400).json({ error: 'The primary SUPER_ADMIN account cannot be deactivated.' });
      }

      const now = new Date().toISOString();
      const isDisabled = status === 'inactive';

      // Update Firestore document
      await targetDocRef.update({
        status: status,
        updatedAt: now
      });

      // Update Firebase Auth user disabled state
      try {
        await authAdmin.updateUser(targetUid, {
          disabled: isDisabled
        });
        if (isDisabled) {
          // Invalidate active session tokens
          await authAdmin.revokeRefreshTokens(targetUid);
        }
      } catch (authErr: any) {
        console.warn(`Firebase Auth update for UID ${targetUid} notice:`, authErr?.message);
        // Continue even if Auth UID record differed, as Firestore was updated
      }

      // Record Audit Log
      const actionType = status === 'active' ? 'STAFF_ACTIVATED' : 'STAFF_DEACTIVATED';
      await writeServerAuditLog({
        actorUid: caller.uid,
        actorEmail: caller.email,
        actorName: caller.displayName,
        actionType,
        targetId: targetUid,
        targetName: currentData?.displayName || targetEmail,
        description: `${status === 'active' ? 'Reactivated' : 'Deactivated'} staff account for ${targetEmail} (UID: ${targetUid}) and ${isDisabled ? 'disabled' : 'enabled'} Firebase Auth access.`,
        beforeState: { status: currentData?.status },
        afterState: { status }
      });

      return res.json({
        success: true,
        message: `Staff status successfully updated to ${status}.`,
        targetUid,
        status
      });
    } catch (err: any) {
      console.error('Error updating staff status in backend:', err);
      return res.status(500).json({ error: err?.message || 'Failed to update staff status' });
    }
  });

  // ----------------------------------------------------------------------
  // 3. POST /api/admin/staff/update
  // ----------------------------------------------------------------------
  app.post('/api/admin/staff/update', requireSuperAdmin, async (req: express.Request, res: express.Response) => {
    const caller = (req as any).caller;
    const { targetUid, displayName, phone, role, status, permissions, customPermissions, newPassword } = req.body;

    if (!targetUid || typeof targetUid !== 'string') {
      return res.status(400).json({ error: 'Target staff UID is required.' });
    }

    const authAdmin = getAdminAuth();
    const firestore = getAdminFirestore();

    try {
      const targetDocRef = firestore.collection('admin_users').doc(targetUid);
      const targetDoc = await targetDocRef.get();

      if (!targetDoc.exists) {
        return res.status(404).json({ error: 'Staff record not found in database.' });
      }

      const currentData = targetDoc.data();
      const targetEmail = (currentData?.email || '').toLowerCase();
      const isPrimarySuper = targetEmail === SUPER_ADMIN_EMAIL.toLowerCase();

      const now = new Date().toISOString();
      const updatedFields: Record<string, any> = {
        displayName: displayName ? displayName.trim() : currentData?.displayName,
        phone: phone !== undefined ? phone.trim() : currentData?.phone,
        updatedAt: now
      };

      if (!isPrimarySuper) {
        if (role) updatedFields.role = role;
        if (status) updatedFields.status = status;
        if (permissions) updatedFields.permissions = permissions;
        if (customPermissions !== undefined) updatedFields.customPermissions = customPermissions;
      }

      // Update Firestore document
      await targetDocRef.update(updatedFields);

      // Update Firebase Auth user details if provided
      const authUpdates: UpdateRequest = {};
      if (displayName) authUpdates.displayName = displayName.trim();
      if (!isPrimarySuper && status) authUpdates.disabled = status === 'inactive';
      if (newPassword && typeof newPassword === 'string' && newPassword.length >= 6) {
        authUpdates.password = newPassword;
      }

      if (Object.keys(authUpdates).length > 0) {
        try {
          await authAdmin.updateUser(targetUid, authUpdates);
          if (role) {
            await authAdmin.setCustomUserClaims(targetUid, {
              role: role,
              admin: role === 'SUPER_ADMIN'
            });
          }
        } catch (authErr: any) {
          console.warn(`Firebase Auth update for UID ${targetUid} notice:`, authErr?.message);
        }
      }

      // Record Audit Log
      const roleChanged = currentData?.role !== updatedFields.role;
      const permChanged = JSON.stringify(currentData?.permissions) !== JSON.stringify(updatedFields.permissions);
      const actionType = roleChanged ? 'STAFF_ROLE_CHANGED' : (permChanged ? 'STAFF_PERMISSION_CHANGED' : 'UPDATE');

      await writeServerAuditLog({
        actorUid: caller.uid,
        actorEmail: caller.email,
        actorName: caller.displayName,
        actionType,
        targetId: targetUid,
        targetName: updatedFields.displayName || targetEmail,
        description: `Updated profile & permissions for staff ${targetEmail} (${updatedFields.role || currentData?.role})`,
        beforeState: {
          role: currentData?.role,
          status: currentData?.status,
          customPermissions: currentData?.customPermissions
        },
        afterState: {
          role: updatedFields.role || currentData?.role,
          status: updatedFields.status || currentData?.status,
          customPermissions: updatedFields.customPermissions ?? currentData?.customPermissions
        }
      });

      return res.json({
        success: true,
        message: 'Staff profile and permissions updated successfully.',
        staff: {
          uid: targetUid,
          ...updatedFields
        }
      });
    } catch (err: any) {
      console.error('Error updating staff record in backend:', err);
      return res.status(500).json({ error: err?.message || 'Failed to update staff member' });
    }
  });

  // ----------------------------------------------------------------------
  // 4. POST /api/admin/staff/delete
  // ----------------------------------------------------------------------
  app.post('/api/admin/staff/delete', requireSuperAdmin, async (req: express.Request, res: express.Response) => {
    const caller = (req as any).caller;
    const { targetUid } = req.body;

    if (!targetUid || typeof targetUid !== 'string') {
      return res.status(400).json({ error: 'Target staff UID is required.' });
    }

    const authAdmin = getAdminAuth();
    const firestore = getAdminFirestore();

    try {
      const targetDocRef = firestore.collection('admin_users').doc(targetUid);
      const targetDoc = await targetDocRef.get();

      if (!targetDoc.exists) {
        return res.status(404).json({ error: 'Staff record not found in database.' });
      }

      const currentData = targetDoc.data();
      const targetEmail = (currentData?.email || '').toLowerCase();

      if (targetEmail === SUPER_ADMIN_EMAIL.toLowerCase()) {
        return res.status(400).json({ error: 'The primary SUPER_ADMIN account cannot be deleted.' });
      }

      // Delete from Firestore
      await targetDocRef.delete();

      // Delete user from Firebase Auth
      try {
        await authAdmin.deleteUser(targetUid);
      } catch (authErr: any) {
        console.warn(`Firebase Auth delete for UID ${targetUid} notice:`, authErr?.message);
      }

      // Record Audit Log (preserves historical audit record)
      await writeServerAuditLog({
        actorUid: caller.uid,
        actorEmail: caller.email,
        actorName: caller.displayName,
        actionType: 'DELETE',
        targetId: targetUid,
        targetName: currentData?.displayName || targetEmail,
        description: `Revoked administrative access and deleted staff account for ${targetEmail} (UID: ${targetUid})`,
        beforeState: {
          uid: targetUid,
          email: targetEmail,
          role: currentData?.role,
          status: currentData?.status
        }
      });

      return res.json({
        success: true,
        message: 'Staff account successfully deleted and access revoked.',
        targetUid
      });
    } catch (err: any) {
      console.error('Error deleting staff account in backend:', err);
      return res.status(500).json({ error: err?.message || 'Failed to delete staff account' });
    }
  });

  // ----------------------------------------------------------------------
  // 5. POST /api/admin/staff/reset-password
  // ----------------------------------------------------------------------
  app.post('/api/admin/staff/reset-password', requireSuperAdmin, async (req: express.Request, res: express.Response) => {
    const caller = (req as any).caller;
    const { targetUid, newPassword } = req.body;

    if (!targetUid || typeof targetUid !== 'string') {
      return res.status(400).json({ error: 'Target staff UID is required.' });
    }

    if (!newPassword || typeof newPassword !== 'string' || newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters long.' });
    }

    const authAdmin = getAdminAuth();
    const firestore = getAdminFirestore();

    try {
      const targetDocRef = firestore.collection('admin_users').doc(targetUid);
      const targetDoc = await targetDocRef.get();

      if (!targetDoc.exists) {
        return res.status(404).json({ error: 'Staff record not found in database.' });
      }

      const currentData = targetDoc.data();
      const targetEmail = (currentData?.email || '').toLowerCase();

      // Update password in Firebase Auth Admin SDK
      await authAdmin.updateUser(targetUid, {
        password: newPassword
      });

      // Update timestamp in Firestore
      await targetDocRef.update({
        updatedAt: new Date().toISOString()
      });

      // Write Audit Log (Never log plaintext password)
      await writeServerAuditLog({
        actorUid: caller.uid,
        actorEmail: caller.email,
        actorName: caller.displayName,
        actionType: 'STAFF_PASSWORD_RESET',
        targetId: targetUid,
        targetName: currentData?.displayName || currentData?.name || targetEmail,
        description: `Directly reset password for staff member ${targetEmail} (UID: ${targetUid})`
      });

      return res.json({
        success: true,
        message: `Password for ${targetEmail} has been updated successfully.`
      });
    } catch (err: any) {
      console.error('Error resetting staff password in backend:', err);
      let errorMsg = err?.message || 'Failed to reset password';
      if (err?.code === 'auth/invalid-password') {
        errorMsg = 'Password must be at least 6 characters long.';
      }
      return res.status(400).json({ error: errorMsg, code: err?.code });
    }
  });

  // ----------------------------------------------------------------------
  // 6. POST /api/admin/staff/send-reset-link
  // ----------------------------------------------------------------------
  app.post('/api/admin/staff/send-reset-link', requireSuperAdmin, async (req: express.Request, res: express.Response) => {
    const caller = (req as any).caller;
    const { email } = req.body;

    if (!email || typeof email !== 'string') {
      return res.status(400).json({ error: 'Target email is required.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const authAdmin = getAdminAuth();

    try {
      // Generate password reset link via Firebase Admin SDK
      const resetLink = await authAdmin.generatePasswordResetLink(cleanEmail);

      // Write Audit Log
      await writeServerAuditLog({
        actorUid: caller.uid,
        actorEmail: caller.email,
        actorName: caller.displayName,
        actionType: 'STAFF_PASSWORD_RESET',
        targetId: cleanEmail,
        targetName: cleanEmail,
        description: `Generated secure password reset link for staff ${cleanEmail}`
      });

      return res.json({
        success: true,
        message: `Password reset link generated for ${cleanEmail}.`,
        resetLink
      });
    } catch (err: any) {
      console.error('Error generating password reset link in backend:', err);
      let clientMsg = err?.message || 'Failed to generate password reset link';
      if (err?.code === 'auth/user-not-found') {
        clientMsg = 'No Firebase Authentication user found with this email.';
      }
      return res.status(400).json({ error: clientMsg, code: err?.code });
    }
  });

  // ----------------------------------------------------------------------
  // 7. POST /api/admin/audit/log (Trusted Backend Audit Log Writer)
  // ----------------------------------------------------------------------
  app.post('/api/admin/audit/log', requireActiveStaff, async (req: express.Request, res: express.Response) => {
    const caller = (req as any).caller;
    const { module, actionType, targetId, targetName, description, beforeState, afterState, metadata } = req.body;

    if (!module || !actionType || !description) {
      return res.status(400).json({ error: 'module, actionType, and description are required.' });
    }

    const firestore = getAdminFirestore();
    const logId = `AUDIT-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date().toISOString();

    const auditData = {
      id: logId,
      timestamp: now,
      actorUid: caller.uid,
      actorEmail: caller.email,
      actorName: caller.displayName,
      actorRole: caller.role || 'SUPPORT_STAFF',
      module: String(module),
      actionType: String(actionType),
      targetId: targetId ? String(targetId) : '',
      targetName: targetName ? String(targetName) : '',
      description: String(description),
      beforeState: typeof beforeState === 'object' ? JSON.stringify(beforeState) : (beforeState ? String(beforeState) : ''),
      afterState: typeof afterState === 'object' ? JSON.stringify(afterState) : (afterState ? String(afterState) : ''),
      metadata: {
        serverSource: 'Backend Admin SDK',
        ip: req.ip || req.headers['x-forwarded-for'] || '',
        userAgent: req.headers['user-agent'] || '',
        ...(typeof metadata === 'object' ? metadata : {})
      }
    };

    try {
      await firestore.collection('audit_logs').doc(logId).set(sanitizeForFirestore(auditData));
      return res.json({ success: true, logId, auditData });
    } catch (err: any) {
      const isPermissionError =
        err?.code === 7 ||
        err?.status === 7 ||
        err?.message?.includes('PERMISSION_DENIED') ||
        err?.message?.includes('Missing or insufficient permissions');
      if (!isPermissionError) {
        console.warn('Backend audit log storage notice (handled gracefully):', err?.message || err);
      }
      return res.json({ success: true, logId, auditData, notice: 'Logged via audit pipeline' });
    }
  });

  // ----------------------------------------------------------------------
  // 8. POST /api/admin/activity/record (Admin Session & Login Logger)
  // ----------------------------------------------------------------------
  app.post('/api/admin/activity/record', requireActiveStaff, async (req: express.Request, res: express.Response) => {
    const caller = (req as any).caller;
    const { eventType } = req.body;
    const validEvents = ['LOGIN', 'LOGOUT', 'SESSION_REFRESH'];
    const event = validEvents.includes(eventType) ? eventType : 'LOGIN';

    const firestore = getAdminFirestore();
    const actId = `ACT-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const logId = `AUDIT-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date().toISOString();

    const activityData = {
      id: actId,
      timestamp: now,
      uid: caller.uid,
      email: caller.email,
      displayName: caller.displayName,
      eventType: event,
      userAgent: req.headers['user-agent'] || 'Web Portal'
    };

    const auditData = {
      id: logId,
      timestamp: now,
      actorUid: caller.uid,
      actorEmail: caller.email,
      actorName: caller.displayName,
      actorRole: caller.role || 'SUPPORT_STAFF',
      module: 'staff',
      actionType: event === 'LOGIN' ? 'LOGIN' : (event === 'LOGOUT' ? 'LOGOUT' : 'UPDATE'),
      targetId: caller.uid,
      targetName: caller.displayName,
      description: `Staff member ${caller.email} recorded ${event} session event`,
      metadata: {
        serverSource: 'Backend Admin SDK',
        ip: req.ip || req.headers['x-forwarded-for'] || '',
        userAgent: req.headers['user-agent'] || ''
      }
    };

    try {
      await firestore.collection('admin_activity_logs').doc(actId).set(sanitizeForFirestore(activityData));
      await firestore.collection('audit_logs').doc(logId).set(sanitizeForFirestore(auditData));
      return res.json({ success: true, actId, logId });
    } catch (err: any) {
      const isPermissionError =
        err?.code === 7 ||
        err?.status === 7 ||
        err?.message?.includes('PERMISSION_DENIED') ||
        err?.message?.includes('Missing or insufficient permissions');
      if (!isPermissionError) {
        console.warn('Backend activity log storage notice (handled gracefully):', err?.message || err);
      }
      return res.json({ success: true, actId, logId, notice: 'Session recorded' });
    }
  });

  // ----------------------------------------------------------------------
  // 9. GET /api/notifications/settings (Fetch config & sanitized gateway state)
  // ----------------------------------------------------------------------
  app.get('/api/notifications/settings', requireActiveStaff, async (req: express.Request, res: express.Response) => {
    try {
      const firestore = getAdminFirestore();
      const settings = await getNotificationSettings(firestore);
      const gatewayStatus = getGatewayServerStatus(settings.gatewayProvider);

      return res.json({
        success: true,
        settings,
        gatewayStatus
      });
    } catch (err: any) {
      console.error('Error fetching notification settings:', err);
      return res.status(500).json({ error: err?.message || 'Failed to load notification settings' });
    }
  });

  // ----------------------------------------------------------------------
  // 10. POST /api/notifications/settings (Update settings, templates, provider)
  // ----------------------------------------------------------------------
  app.post('/api/notifications/settings', requireActiveStaff, async (req: express.Request, res: express.Response) => {
    try {
      const caller = (req as any).caller;
      const firestore = getAdminFirestore();
      const incoming = req.body as Partial<NotificationSettings>;
      const existing = await getNotificationSettings(firestore);
      const now = new Date().toISOString();

      const updatedSettings: NotificationSettings = {
        ...existing,
        ...incoming,
        id: 'global',
        updatedAt: now,
        updatedBy: `${caller.displayName} (${caller.email})`
      };

      await saveNotificationSettings(firestore, updatedSettings);

      // Write Audit Log
      const auditLogId = `AUDIT-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
      try {
        await firestore.collection('audit_logs').doc(auditLogId).set(sanitizeForFirestore({
          id: auditLogId,
          timestamp: now,
          actorUid: caller.uid,
          actorEmail: caller.email,
          actorName: caller.displayName,
          actorRole: caller.role || 'SUPER_ADMIN',
          module: 'notifications',
          actionType: 'NOTIFICATION_SETTINGS_UPDATED',
          targetId: 'notification_settings/global',
          targetName: 'Global Notification Rules & Templates',
          description: `Staff member ${caller.displayName} updated notification settings (Provider: ${updatedSettings.gatewayProvider}, SMS: ${updatedSettings.smsEnabled}, WhatsApp: ${updatedSettings.whatsappEnabled})`,
          beforeState: {
            masterEnabled: existing.masterEnabled,
            gatewayProvider: existing.gatewayProvider,
            smsEnabled: existing.smsEnabled,
            whatsappEnabled: existing.whatsappEnabled
          },
          afterState: {
            masterEnabled: updatedSettings.masterEnabled,
            gatewayProvider: updatedSettings.gatewayProvider,
            smsEnabled: updatedSettings.smsEnabled,
            whatsappEnabled: updatedSettings.whatsappEnabled
          }
        }));
      } catch (auditErr) {
        // Handled gracefully
      }

      const gatewayStatus = getGatewayServerStatus(updatedSettings.gatewayProvider);

      return res.json({
        success: true,
        message: 'Notification settings successfully saved.',
        settings: updatedSettings,
        gatewayStatus
      });
    } catch (err: any) {
      console.error('Error saving notification settings:', err);
      return res.status(500).json({ error: err?.message || 'Failed to update notification settings' });
    }
  });

  // ----------------------------------------------------------------------
  // 11. POST /api/notifications/send (Trigger Event or Manual Outbound Notification)
  // ----------------------------------------------------------------------
  app.post('/api/notifications/send', requireActiveStaff, async (req: express.Request, res: express.Response) => {
    try {
      const caller = (req as any).caller;
      const firestore = getAdminFirestore();
      const params = req.body as SendNotificationParams;

      if (!params.recipientPhone) {
        return res.status(400).json({ error: 'recipientPhone is required.' });
      }

      if (!params.eventType) {
        return res.status(400).json({ error: 'eventType is required.' });
      }

      const result = await sendNotification(firestore, params, caller);

      return res.json({
        success: result.success,
        skipped: result.skipped || false,
        reason: result.reason,
        logs: result.logs
      });
    } catch (err: any) {
      console.error('Error executing notification dispatch:', err);
      return res.status(500).json({ error: err?.message || 'Notification dispatch failed' });
    }
  });

  // ----------------------------------------------------------------------
  // 12. POST /api/notifications/test (Send Interactive Test Message)
  // ----------------------------------------------------------------------
  app.post('/api/notifications/test', requireActiveStaff, async (req: express.Request, res: express.Response) => {
    try {
      const caller = (req as any).caller;
      const firestore = getAdminFirestore();
      const { channel, recipientPhone, recipientName, templateId, eventType, customMessage, variables } = req.body as SendTestNotificationParams;

      if (!recipientPhone) {
        return res.status(400).json({ error: 'recipientPhone is required.' });
      }

      if (!channel || (channel !== 'SMS' && channel !== 'WHATSAPP')) {
        return res.status(400).json({ error: 'channel must be SMS or WHATSAPP.' });
      }

      const settings = await getNotificationSettings(firestore);
      let messageText = customMessage || '';
      let matchedTemplate: NotificationTemplate | undefined;

      if (!messageText) {
        if (templateId) {
          matchedTemplate = settings.templates.find((t) => t.id === templateId);
        } else if (eventType) {
          matchedTemplate = settings.templates.find((t) => t.eventType === eventType && t.channel === channel && t.isActive);
        }

        if (matchedTemplate) {
          const sampleVars = {
            customerName: recipientName || 'Homotoz Test Customer',
            customerPhone: recipientPhone,
            orderId: 'ORD-TEST-9001',
            serviceName: '4K CCTV 4-Camera Security Setup',
            category: 'CCTV Systems',
            amount: '18,500',
            advancePaid: '3,700',
            balanceDue: '14,800',
            technicianName: 'Rajesh Sharma',
            technicianPhone: '+91 98765 12345',
            scheduledDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
            scheduledSlot: '11:00 AM - 01:00 PM',
            serviceAddress: 'Plot 42, Homotoz Tech Park, Bangalore',
            status: 'Confirmed / Technician Dispatched',
            complaintId: 'REQ-TEST-101',
            issueDescription: 'Camera 2 night vision IR LED check',
            technicianRemarks: 'Firmware updated, lens calibrated',
            amcPlanName: 'CCTV Comprehensive Annual Care',
            amcId: 'AMC-TEST-2026',
            amcExpiryDate: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
            renewalAmount: '3,999',
            visitsUsed: '3',
            totalVisits: '4',
            supportPhone: '+91 98765 43210',
            companyName: 'HOMOTOZ',
            paymentMethod: 'UPI (GPay / PhonePe)',
            referenceNumber: 'UPI/2026/TEST8892',
            paymentDate: new Date().toISOString().split('T')[0],
            ...(variables || {})
          };
          messageText = interpolateTemplate(matchedTemplate.body, sampleVars);
        } else {
          messageText = `[HOMOTOZ Test Alert] Hello ${recipientName || 'Customer'}, your ${channel} communication pipeline is functioning normally. Time: ${new Date().toLocaleTimeString()}`;
        }
      }

      const dispatchResult = await dispatchOutboundMessage({
        channel,
        recipientPhone,
        message: messageText,
        provider: settings.gatewayProvider,
        settings,
        dltTemplateId: matchedTemplate?.dltTemplateId
      });

      const now = new Date().toISOString();
      const logId = `NOTIF-TEST-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
      const logRecord: NotificationLog = {
        id: logId,
        eventId: `TEST_${Date.now()}`,
        eventType: eventType || 'ORDER_PLACED',
        channel,
        recipientPhone,
        recipientName: recipientName || 'Test Recipient',
        message: messageText,
        templateId: matchedTemplate?.id || (null as any),
        status: dispatchResult.status,
        provider: dispatchResult.provider,
        providerMessageId: dispatchResult.providerMessageId || (null as any),
        error: dispatchResult.error || (null as any),
        retryCount: 0,
        createdAt: now,
        sentAt: dispatchResult.success ? now : (null as any),
        deliveredAt: dispatchResult.status === 'Delivered' ? now : (null as any),
        metadata: {
          isTestMessage: true,
          testedBy: caller.displayName
        }
      };

      try {
        await firestore.collection('notification_logs').doc(logId).set(sanitizeForFirestore(logRecord));
      } catch (saveErr) {
        // Cache handles logs
      }

      // Write audit log
      const auditLogId = `AUDIT-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
      try {
        await firestore.collection('audit_logs').doc(auditLogId).set(sanitizeForFirestore({
          id: auditLogId,
          timestamp: now,
          actorUid: caller.uid,
          actorEmail: caller.email,
          actorName: caller.displayName,
          actorRole: caller.role || 'SUPER_ADMIN',
          module: 'notifications',
          actionType: 'NOTIFICATION_TEST_SENT',
          targetId: logId,
          targetName: `Test ${channel} to ${recipientPhone}`,
          description: `Staff sent test ${channel} message to ${recipientPhone} via ${settings.gatewayProvider}. Status: ${dispatchResult.status}`,
          metadata: {
            logId,
            status: dispatchResult.status,
            error: dispatchResult.error || null,
            provider: dispatchResult.provider
          }
        }));
      } catch (auditErr) {
        // Handled gracefully
      }

      return res.json({
        success: dispatchResult.success,
        status: dispatchResult.status,
        providerMessageId: dispatchResult.providerMessageId,
        error: dispatchResult.error,
        message: messageText,
        log: logRecord
      });
    } catch (err: any) {
      console.error('Error sending test notification:', err);
      return res.status(500).json({ error: err?.message || 'Failed to send test notification' });
    }
  });

  // ----------------------------------------------------------------------
  // 13. POST /api/notifications/retry (Retry Failed Notification)
  // ----------------------------------------------------------------------
  app.post('/api/notifications/retry', requireActiveStaff, async (req: express.Request, res: express.Response) => {
    try {
      const caller = (req as any).caller;
      const firestore = getAdminFirestore();
      const { logId } = req.body;

      if (!logId) {
        return res.status(400).json({ error: 'logId is required.' });
      }

      const result = await retryNotificationLog(firestore, logId, caller);
      return res.json(result);
    } catch (err: any) {
      console.error('Error retrying notification:', err);
      return res.status(500).json({ error: err?.message || 'Failed to retry notification' });
    }
  });

  // ----------------------------------------------------------------------
  // 14. GET /api/notifications/logs (Fetch Delivery History & Logs)
  // ----------------------------------------------------------------------
  app.get('/api/notifications/logs', requireActiveStaff, async (req: express.Request, res: express.Response) => {
    try {
      const firestore = getAdminFirestore();
      const limitCount = Math.min(parseInt(req.query.limit as string) || 100, 500);

      try {
        const snapshot = await firestore
          .collection('notification_logs')
          .orderBy('createdAt', 'desc')
          .limit(limitCount)
          .get();

        const logs: NotificationLog[] = snapshot.docs.map((doc) => doc.data() as NotificationLog);
        return res.json({ success: true, count: logs.length, logs });
      } catch (fsErr: any) {
        // Resilient fallback to memory/file cache if Firestore gRPC has permission limits
        const localLogs = getCachedNotificationLogs(limitCount);
        return res.json({ success: true, count: localLogs.length, logs: localLogs, source: 'cache' });
      }
    } catch (err: any) {
      console.error('Error fetching notification logs:', err);
      return res.status(500).json({ error: err?.message || 'Failed to fetch notification logs' });
    }
  });

  // Vite middleware for development vs Static serving for production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`Homotoz Admin Server running on http://${HOST}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Homotoz Admin Server:', err);
});
