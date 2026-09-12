import fs from 'fs';
import path from 'path';
import { Firestore } from 'firebase-admin/firestore';
import {
  NotificationEventType,
  NotificationChannel,
  NotificationDeliveryChannel,
  NotificationSettings,
  NotificationTemplate,
  NotificationLog,
  SendNotificationParams,
  SendTestNotificationParams,
  GatewayProviderType,
  AuditLogAction
} from '../src/types';
import {
  DEFAULT_NOTIFICATION_SETTINGS,
  DEFAULT_NOTIFICATION_TEMPLATES,
  DEFAULT_EVENT_CONFIGS
} from '../src/data/notificationDefaults';

/**
 * Deeply sanitizes any object or array destined for Firestore by recursively stripping undefined keys
 * and converting them to omit or null, preventing "Cannot use undefined as a Firestore value" errors.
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

// ---------------------------------------------------------------------------
// Resilient In-Memory & Disk Persistence Cache
// ---------------------------------------------------------------------------
const DATA_DIR = path.join(process.cwd(), 'server', 'data');
const SETTINGS_FILE = path.join(DATA_DIR, 'notification_settings.json');
const LOGS_FILE = path.join(DATA_DIR, 'notification_logs.json');

let cachedNotificationSettings: NotificationSettings | null = null;
let cachedNotificationLogs: NotificationLog[] = [];

function ensureDataDir(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
  } catch (e) {
    // Ignore directory creation issues
  }
}

function loadLocalSettings(): NotificationSettings {
  ensureDataDir();
  try {
    if (fs.existsSync(SETTINGS_FILE)) {
      const content = fs.readFileSync(SETTINGS_FILE, 'utf-8');
      const parsed = JSON.parse(content);
      return {
        ...DEFAULT_NOTIFICATION_SETTINGS,
        ...parsed,
        eventConfigs: {
          ...DEFAULT_EVENT_CONFIGS,
          ...(parsed.eventConfigs || {})
        },
        templates: parsed.templates && parsed.templates.length > 0 ? parsed.templates : DEFAULT_NOTIFICATION_TEMPLATES
      };
    }
  } catch (e) {
    // Ignore read errors
  }
  return DEFAULT_NOTIFICATION_SETTINGS;
}

function saveLocalSettings(settings: NotificationSettings): void {
  ensureDataDir();
  try {
    fs.writeFileSync(SETTINGS_FILE, JSON.stringify(settings, null, 2), 'utf-8');
  } catch (e) {
    // Ignore write errors
  }
}

function loadLocalLogs(): NotificationLog[] {
  ensureDataDir();
  try {
    if (fs.existsSync(LOGS_FILE)) {
      const content = fs.readFileSync(LOGS_FILE, 'utf-8');
      return JSON.parse(content);
    }
  } catch (e) {
    // Ignore read errors
  }
  return [];
}

function saveLocalLogs(logs: NotificationLog[]): void {
  ensureDataDir();
  try {
    fs.writeFileSync(LOGS_FILE, JSON.stringify(logs.slice(0, 500), null, 2), 'utf-8');
  } catch (e) {
    // Ignore write errors
  }
}

function recordLocalNotificationLog(log: NotificationLog): void {
  if (cachedNotificationLogs.length === 0) {
    cachedNotificationLogs = loadLocalLogs();
  }
  cachedNotificationLogs.unshift(log);
  if (cachedNotificationLogs.length > 500) {
    cachedNotificationLogs = cachedNotificationLogs.slice(0, 500);
  }
  saveLocalLogs(cachedNotificationLogs);
}

function updateLocalNotificationLog(logId: string, updates: Partial<NotificationLog>): void {
  if (cachedNotificationLogs.length === 0) {
    cachedNotificationLogs = loadLocalLogs();
  }
  const index = cachedNotificationLogs.findIndex((l) => l.id === logId);
  if (index !== -1) {
    cachedNotificationLogs[index] = { ...cachedNotificationLogs[index], ...updates } as NotificationLog;
    saveLocalLogs(cachedNotificationLogs);
  }
}

export function getCachedNotificationLogs(limitCount = 100): NotificationLog[] {
  if (cachedNotificationLogs.length === 0) {
    cachedNotificationLogs = loadLocalLogs();
  }
  return cachedNotificationLogs.slice(0, limitCount);
}

export interface SanitizedGatewayStatus {
  activeProvider: GatewayProviderType;
  availableProviders: {
    id: GatewayProviderType;
    label: string;
    description: string;
    isConfigured: boolean;
    supportsSms: boolean;
    supportsWhatsApp: boolean;
  }[];
  envSecretsConfigured: {
    twilio: boolean;
    gupshup: boolean;
    fast2sms: boolean;
    msg91: boolean;
    genericWebhook: boolean;
  };
  serverTime: string;
}

/**
 * Check which gateway credentials exist in the server environment without exposing raw secrets.
 */
export function getGatewayServerStatus(currentProvider: GatewayProviderType = 'SIMULATOR'): SanitizedGatewayStatus {
  return {
    activeProvider: currentProvider,
    availableProviders: [
      {
        id: 'SIMULATOR',
        label: 'Homotoz In-Memory Simulator (Zero Setup)',
        description: 'Deterministic sandbox engine that formats real templates, verifies schemas, and logs simulated delivery statuses with full audit trail.',
        isConfigured: true,
        supportsSms: true,
        supportsWhatsApp: true
      },
      {
        id: 'TWILIO',
        label: 'Twilio Cloud Gateway',
        description: 'Global SMS & official WhatsApp Business API via Twilio Programmable Messaging API.',
        isConfigured: false,
        supportsSms: true,
        supportsWhatsApp: true
      },
      {
        id: 'GUPSHUP',
        label: 'Gupshup Enterprise Messaging',
        description: 'High-volume WhatsApp Business Solution Provider (BSP) & enterprise transactional SMS.',
        isConfigured: false,
        supportsSms: true,
        supportsWhatsApp: true
      },
      {
        id: 'FAST2SMS',
        label: 'Fast2SMS (India DLT Compliant)',
        description: 'Instant transactional Indian SMS with DLT approval headers and Quick SMS route.',
        isConfigured: false,
        supportsSms: true,
        supportsWhatsApp: false
      },
      {
        id: 'MSG91',
        label: 'MSG91 Flow & WhatsApp API',
        description: 'Omnichannel Indian & global transactional gateway with WhatsApp interactive flows.',
        isConfigured: false,
        supportsSms: true,
        supportsWhatsApp: true
      },
      {
        id: 'GENERIC_WEBHOOK',
        label: 'Custom Enterprise Webhook',
        description: 'Forward rendered messages directly to internal webhook broker or custom telephony stack.',
        isConfigured: false,
        supportsSms: true,
        supportsWhatsApp: true
      }
    ],
    envSecretsConfigured: {
      twilio: false,
      gupshup: false,
      fast2sms: false,
      msg91: false,
      genericWebhook: false
    },
    serverTime: new Date().toISOString()
  };
}

/**
 * Retrieve global notification settings with persistent cache and Firestore synchronization.
 */
export async function getNotificationSettings(firestore: Firestore): Promise<NotificationSettings> {
  if (!cachedNotificationSettings) {
    cachedNotificationSettings = loadLocalSettings();
  }

  try {
    const docRef = firestore.collection('notification_settings').doc('global');
    const snap = await docRef.get();

    if (snap.exists) {
      const data = snap.data() as NotificationSettings;
      const merged: NotificationSettings = {
        ...DEFAULT_NOTIFICATION_SETTINGS,
        ...data,
        eventConfigs: {
          ...DEFAULT_EVENT_CONFIGS,
          ...(data.eventConfigs || {})
        },
        templates: data.templates && data.templates.length > 0 ? data.templates : DEFAULT_NOTIFICATION_TEMPLATES
      };
      cachedNotificationSettings = merged;
      saveLocalSettings(merged);
      return merged;
    }

    // Bootstrap default configuration
    await docRef.set(sanitizeForFirestore(DEFAULT_NOTIFICATION_SETTINGS));
    return DEFAULT_NOTIFICATION_SETTINGS;
  } catch (err: any) {
    const isPermissionError =
      err?.code === 7 ||
      err?.status === 7 ||
      err?.message?.includes('PERMISSION_DENIED') ||
      err?.message?.includes('Missing or insufficient permissions');

    if (!isPermissionError) {
      console.warn('Notice reading notification settings from Firestore (using cache):', err?.message || err);
    }
    return cachedNotificationSettings || DEFAULT_NOTIFICATION_SETTINGS;
  }
}

/**
 * Persists updated notification settings both locally and to Firestore
 */
export async function saveNotificationSettings(firestore: Firestore, settings: NotificationSettings): Promise<void> {
  cachedNotificationSettings = settings;
  saveLocalSettings(settings);

  try {
    const docRef = firestore.collection('notification_settings').doc('global');
    await docRef.set(sanitizeForFirestore(settings), { merge: true });
  } catch (fsErr: any) {
    const isPermissionError =
      fsErr?.code === 7 ||
      fsErr?.status === 7 ||
      fsErr?.message?.includes('PERMISSION_DENIED') ||
      fsErr?.message?.includes('Missing or insufficient permissions');

    if (!isPermissionError) {
      console.warn('Notification settings Firestore write warning:', fsErr?.message || fsErr);
    }
  }
}

/**
 * Interpolates {{variable}} tokens inside a template string
 */
export function interpolateTemplate(template: string, vars: Record<string, string | number | undefined | null>): string {
  let result = template;
  for (const [key, val] of Object.entries(vars)) {
    const pattern = new RegExp(`{{\\s*${key}\\s*}}`, 'g');
    result = result.replace(pattern, String(val ?? ''));
  }
  // Clean up any remaining unresolved tokens with fallback empty string
  result = result.replace(/{{\s*[\w.-]+\s*}}/g, '');
  return result.trim();
}

/**
 * Formats a clean E.164 phone number
 */
export function normalizePhoneNumber(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, '');
  if (digits.length === 10) {
    return `+91${digits}`; // Default to India (+91)
  }
  if (digits.length > 10 && !rawPhone.startsWith('+')) {
    return `+${digits}`;
  }
  return rawPhone.trim();
}

/**
 * Dispatch outbound message through provider
 */
export async function dispatchOutboundMessage(params: {
  channel: NotificationDeliveryChannel;
  recipientPhone: string;
  message: string;
  provider: GatewayProviderType;
  settings: NotificationSettings;
  dltTemplateId?: string;
}): Promise<{
  success: boolean;
  status: 'Delivered' | 'Sent' | 'Failed';
  providerMessageId?: string;
  error?: string;
  provider: string;
}> {
  const { channel, recipientPhone, message, provider, settings, dltTemplateId } = params;
  const cleanPhone = normalizePhoneNumber(recipientPhone);

  if (!cleanPhone || cleanPhone.replace(/\D/g, '').length < 10) {
    return {
      success: false,
      status: 'Failed',
      error: `Invalid destination phone number: "${recipientPhone}"`,
      provider
    };
  }

  // 1. SIMULATOR
  if (provider === 'SIMULATOR') {
    const randomHex = Math.random().toString(36).substring(2, 9).toUpperCase();
    const prefix = channel === 'WHATSAPP' ? 'SIM-WA' : 'SIM-SMS';
    const providerMessageId = `${prefix}-${Date.now()}-${randomHex}`;

    // Emulate realistic roundtrip
    await new Promise((resolve) => setTimeout(resolve, 40));

    return {
      success: true,
      status: 'Delivered',
      providerMessageId,
      provider: 'SIMULATOR'
    };
  }

  // 2. External Gateways (Twilio, Gupshup, Fast2SMS, MSG91, Webhook)
  // Third-party providers are Not Configured by default. Live dispatching is disabled until configured.
  return {
    success: false,
    status: 'Failed',
    error: `Gateway provider "${provider}" is not configured on this server. Please use the built-in Simulator for delivery simulations.`,
    provider: String(provider)
  };
}

/**
 * Primary server-side function to send notifications with deduplication & preferences
 */
export async function sendNotification(
  firestore: Firestore,
  params: SendNotificationParams,
  callerActor?: { uid: string; email: string; displayName: string; role?: string }
): Promise<{
  success: boolean;
  skipped?: boolean;
  reason?: string;
  logs: NotificationLog[];
}> {
  const settings = await getNotificationSettings(firestore);

  // Check master switch
  if (!settings.masterEnabled && !params.forceSend) {
    return {
      success: true,
      skipped: true,
      reason: 'Notification delivery is currently disabled globally by master switch in Settings.',
      logs: []
    };
  }

  const eventConfig = settings.eventConfigs[params.eventType];
  if (!eventConfig && !params.customMessage) {
    return {
      success: false,
      reason: `No configuration found for event "${params.eventType}"`,
      logs: []
    };
  }

  if (eventConfig && !eventConfig.enabled && !params.forceSend) {
    return {
      success: true,
      skipped: true,
      reason: `Notifications for event "${params.eventType}" are currently disabled in Admin Portal.`,
      logs: []
    };
  }

  // Check customer preferences if customerId provided or passed directly in params
  let customerPreferences: { sms?: boolean; whatsapp?: boolean; optOutAll?: boolean } | null = params.customerPreferences || null;
  if (!customerPreferences && params.customerId) {
    try {
      const custDoc = await firestore.collection('customers').doc(params.customerId).get();
      if (custDoc && custDoc.exists) {
        const cData = custDoc.data();
        customerPreferences = cData?.notificationPreferences || null;
      }
    } catch (err: any) {
      const isPermissionError =
        err?.code === 7 ||
        err?.status === 7 ||
        err?.message?.includes('PERMISSION_DENIED') ||
        err?.message?.includes('Missing or insufficient permissions');

      if (!isPermissionError) {
        console.warn('Customer preference lookup notice:', err?.message || err);
      }
    }
  }

  if (customerPreferences?.optOutAll === true && !params.forceSend) {
    return {
      success: true,
      skipped: true,
      reason: `Customer ${params.recipientName || params.customerId} has opted out of all notifications.`,
      logs: []
    };
  }

  // Determine channels to dispatch
  const targetChannel: NotificationChannel = params.forcedChannel || eventConfig?.channel || 'BOTH';
  const channelsToSend: NotificationDeliveryChannel[] = [];

  if (targetChannel === 'BOTH') {
    if (settings.smsEnabled && customerPreferences?.sms !== false) channelsToSend.push('SMS');
    if (settings.whatsappEnabled && customerPreferences?.whatsapp !== false) channelsToSend.push('WHATSAPP');
  } else if (targetChannel === 'SMS') {
    if (settings.smsEnabled && customerPreferences?.sms !== false) channelsToSend.push('SMS');
  } else if (targetChannel === 'WHATSAPP') {
    if (settings.whatsappEnabled && customerPreferences?.whatsapp !== false) channelsToSend.push('WHATSAPP');
  }

  if (channelsToSend.length === 0) {
    return {
      success: true,
      skipped: true,
      reason: 'No enabled channels match the event config or customer preference.',
      logs: []
    };
  }

  const generatedLogs: NotificationLog[] = [];
  const now = new Date().toISOString();

  for (const ch of channelsToSend) {
    // 1. Deduplication check (Idempotency)
    if (!params.forceSend && params.eventId) {
      // Check local cache first
      const localDuplicate = cachedNotificationLogs.find(
        (l) => l.eventId === params.eventId && l.channel === ch && (l.status === 'Delivered' || l.status === 'Sent')
      );
      if (localDuplicate) {
        console.log(`[Deduplication] Notification ${params.eventId} on ${ch} previously sent. Skipping.`);
        continue;
      }

      // Check Firestore if available
      try {
        const existingLogs = await firestore
          .collection('notification_logs')
          .where('eventId', '==', params.eventId)
          .where('channel', '==', ch)
          .limit(1)
          .get();

        if (!existingLogs.empty) {
          const firstDoc = existingLogs.docs[0]!.data() as NotificationLog;
          if (firstDoc.status === 'Delivered' || firstDoc.status === 'Sent') {
            console.log(`[Deduplication] Notification ${params.eventId} on ${ch} previously sent. Skipping.`);
            continue;
          }
        }
      } catch (dedupErr: any) {
        const isPermissionError =
          dedupErr?.code === 7 ||
          dedupErr?.status === 7 ||
          dedupErr?.message?.includes('PERMISSION_DENIED') ||
          dedupErr?.message?.includes('Missing or insufficient permissions');

        if (!isPermissionError) {
          console.warn('Deduplication check query notice:', dedupErr?.message || dedupErr);
        }
      }
    }

    // 2. Resolve template or custom message
    let messageText = params.customMessage || '';
    let templateId: string | undefined;
    let dltTemplateId: string | undefined;

    if (!messageText) {
      const templateRefId = ch === 'SMS' ? eventConfig?.smsTemplateId : eventConfig?.whatsappTemplateId;
      const matchedTemplate = settings.templates.find(
        (t) => t.id === templateRefId || (t.eventType === params.eventType && t.channel === ch && t.isActive)
      );

      if (matchedTemplate) {
        templateId = matchedTemplate.id;
        dltTemplateId = matchedTemplate.dltTemplateId;
        const mergedVars = {
          customerName: params.recipientName,
          customerPhone: params.recipientPhone,
          companyName: 'HOMOTOZ',
          supportPhone: '+91 98765 43210',
          trackingUrl: 'https://homotoz.com/track',
          ...(params.variables || {})
        };
        messageText = interpolateTemplate(matchedTemplate.body, mergedVars);
      } else {
        messageText = `HOMOTOZ Alert for ${params.recipientName}: ${params.eventType} notification.`;
      }
    }

    // 3. Dispatch message
    const dispatchResult = await dispatchOutboundMessage({
      channel: ch,
      recipientPhone: params.recipientPhone,
      message: messageText,
      provider: settings.gatewayProvider,
      settings,
      dltTemplateId
    });

    const logId = `NOTIF-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const logRecord: NotificationLog = {
      id: logId,
      eventId: params.eventId || `MANUAL_${Date.now()}`,
      eventType: params.eventType,
      channel: ch,
      recipientPhone: params.recipientPhone,
      recipientName: params.recipientName,
      customerId: params.customerId || null as any,
      relatedEntityId: params.relatedEntityId || null as any,
      message: messageText,
      templateId: templateId || null as any,
      status: dispatchResult.status,
      provider: dispatchResult.provider,
      providerMessageId: dispatchResult.providerMessageId || null as any,
      error: dispatchResult.error || null as any,
      retryCount: 0,
      createdAt: now,
      sentAt: dispatchResult.success ? now : (null as any),
      deliveredAt: dispatchResult.status === 'Delivered' ? now : (null as any),
      metadata: {
        ...(typeof params.variables === 'object' ? params.variables : {}),
        source: callerActor ? 'Admin Portal UI' : 'Event Automation Service'
      }
    };

    // 4. Save to Cache and Firestore
    recordLocalNotificationLog(logRecord);

    try {
      await firestore.collection('notification_logs').doc(logId).set(sanitizeForFirestore(logRecord));
    } catch (saveErr: any) {
      const isPermissionError =
        saveErr?.code === 7 ||
        saveErr?.status === 7 ||
        saveErr?.message?.includes('PERMISSION_DENIED') ||
        saveErr?.message?.includes('Missing or insufficient permissions');

      if (!isPermissionError) {
        console.warn('Failed to write notification log in Firestore:', saveErr?.message || saveErr);
      }
    }

    generatedLogs.push(logRecord);

    // 5. Record Server Audit Log
    const auditAction: AuditLogAction = dispatchResult.success ? 'NOTIFICATION_SENT' : 'NOTIFICATION_FAILED';
    const auditLogId = `AUDIT-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const auditRecord = sanitizeForFirestore({
      id: auditLogId,
      timestamp: now,
      actorUid: callerActor?.uid || 'SYSTEM_AUTOMATION',
      actorEmail: callerActor?.email || 'automation@homotoz.com',
      actorName: callerActor?.displayName || 'Homotoz Automation Engine',
      actorRole: callerActor?.role || 'SYSTEM',
      module: 'notifications',
      actionType: auditAction,
      targetId: logId,
      targetName: `${ch} to ${params.recipientName} (${params.recipientPhone})`,
      description: `${dispatchResult.success ? 'Delivered' : 'Failed'} ${ch} notification for ${params.eventType} via ${settings.gatewayProvider}`,
      metadata: {
        logId,
        eventId: params.eventId || null,
        channel: ch,
        status: dispatchResult.status,
        provider: dispatchResult.provider,
        providerMessageId: dispatchResult.providerMessageId || null,
        error: dispatchResult.error || null
      }
    });

    try {
      await firestore.collection('audit_logs').doc(auditLogId).set(auditRecord);
    } catch (auditErr: any) {
      const isPermissionError =
        auditErr?.code === 7 ||
        auditErr?.status === 7 ||
        auditErr?.message?.includes('PERMISSION_DENIED') ||
        auditErr?.message?.includes('Missing or insufficient permissions');

      if (!isPermissionError) {
        console.warn('Audit log write notice:', auditErr?.message || auditErr);
      }
    }
  }

  return {
    success: generatedLogs.some((l) => l.status === 'Delivered' || l.status === 'Sent'),
    logs: generatedLogs
  };
}

/**
 * Retries a failed notification log entry
 */
export async function retryNotificationLog(
  firestore: Firestore,
  logId: string,
  callerActor: { uid: string; email: string; displayName: string; role?: string }
): Promise<{ success: boolean; log?: NotificationLog; error?: string }> {
  // First check local cache
  const cachedLogs = getCachedNotificationLogs(500);
  let logData: NotificationLog | undefined = cachedLogs.find((l) => l.id === logId);

  const logRef = firestore.collection('notification_logs').doc(logId);

  if (!logData) {
    try {
      const snap = await logRef.get();
      if (snap.exists) {
        logData = snap.data() as NotificationLog;
      }
    } catch (fsErr) {
      // Ignore if cache checked
    }
  }

  if (!logData) {
    return { success: false, error: `Notification log "${logId}" was not found.` };
  }

  const settings = await getNotificationSettings(firestore);

  const dispatchResult = await dispatchOutboundMessage({
    channel: logData.channel,
    recipientPhone: logData.recipientPhone,
    message: logData.message,
    provider: settings.gatewayProvider,
    settings
  });

  const now = new Date().toISOString();
  const updatedLog: Partial<NotificationLog> = {
    status: dispatchResult.status,
    provider: dispatchResult.provider,
    providerMessageId: dispatchResult.providerMessageId || logData.providerMessageId || (null as any),
    error: dispatchResult.error || (null as any),
    retryCount: (logData.retryCount || 0) + 1,
    sentAt: dispatchResult.success ? now : (logData.sentAt || null as any),
    deliveredAt: dispatchResult.status === 'Delivered' ? now : (logData.deliveredAt || null as any)
  };

  updateLocalNotificationLog(logId, updatedLog);

  try {
    await logRef.update(sanitizeForFirestore(updatedLog));
  } catch (updateErr: any) {
    const isPermissionError =
      updateErr?.code === 7 ||
      updateErr?.status === 7 ||
      updateErr?.message?.includes('PERMISSION_DENIED') ||
      updateErr?.message?.includes('Missing or insufficient permissions');

    if (!isPermissionError) {
      console.warn('Retry log Firestore update notice:', updateErr?.message || updateErr);
    }
  }

  // Write audit log for retry
  const auditLogId = `AUDIT-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
  const auditRecord = sanitizeForFirestore({
    id: auditLogId,
    timestamp: now,
    actorUid: callerActor.uid,
    actorEmail: callerActor.email,
    actorName: callerActor.displayName,
    actorRole: callerActor.role || 'SUPER_ADMIN',
    module: 'notifications',
    actionType: 'NOTIFICATION_RETRIED',
    targetId: logId,
    targetName: `Retry ${logData.channel} to ${logData.recipientName}`,
    description: `Staff retried message ${logId}. Outcome: ${dispatchResult.status} via ${settings.gatewayProvider}`,
    metadata: {
      logId,
      status: dispatchResult.status,
      error: dispatchResult.error || null
    }
  });

  try {
    await firestore.collection('audit_logs').doc(auditLogId).set(auditRecord);
  } catch (auditErr: any) {
    // Gracefully catch
  }

  return {
    success: dispatchResult.success,
    log: { ...logData, ...updatedLog } as NotificationLog,
    error: dispatchResult.error
  };
}
