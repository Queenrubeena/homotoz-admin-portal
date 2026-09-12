import { auth } from '../lib/firebase';
import {
  NotificationSettings,
  NotificationLog,
  SendNotificationParams,
  SendTestNotificationParams,
  Order,
  Customer,
  Technician,
  Payment,
  AMCSubscription,
  AMCVisit,
  ServiceComplaintRequest
} from '../types';

export interface GatewayStatusResponse {
  activeProvider: string;
  availableProviders: {
    id: string;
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
 * Retrieves the current user's Firebase Auth ID token.
 */
async function getAuthHeader(): Promise<HeadersInit> {
  if (!auth.currentUser) {
    throw new Error('You must be signed in as staff or admin to perform notification operations.');
  }
  const token = await auth.currentUser.getIdToken();
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  };
}

/**
 * Fetch global notification settings & sanitized gateway configuration from backend.
 */
export async function fetchNotificationSettings(): Promise<{
  success: boolean;
  settings: NotificationSettings;
  gatewayStatus: GatewayStatusResponse;
}> {
  const headers = await getAuthHeader();
  const response = await fetch('/api/notifications/settings', {
    method: 'GET',
    headers
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.error || `Failed to fetch notification settings (HTTP ${response.status})`);
  }

  return data;
}

/**
 * Update global notification settings, event configurations, or message templates.
 */
export async function updateNotificationSettings(
  settings: Partial<NotificationSettings>
): Promise<{
  success: boolean;
  message: string;
  settings: NotificationSettings;
  gatewayStatus: GatewayStatusResponse;
}> {
  const headers = await getAuthHeader();
  const response = await fetch('/api/notifications/settings', {
    method: 'POST',
    headers,
    body: JSON.stringify(settings)
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.error || `Failed to save notification settings (HTTP ${response.status})`);
  }

  return data;
}

/**
 * Dispatch an automated or manual notification through the backend engine.
 */
export async function sendNotificationViaBackend(
  params: SendNotificationParams
): Promise<{
  success: boolean;
  skipped?: boolean;
  reason?: string;
  logs: NotificationLog[];
}> {
  const headers = await getAuthHeader();
  const response = await fetch('/api/notifications/send', {
    method: 'POST',
    headers,
    body: JSON.stringify(params)
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.error || `Failed to dispatch notification (HTTP ${response.status})`);
  }

  return data;
}

/**
 * Send an interactive test notification via SMS or WhatsApp.
 */
export async function sendTestNotificationViaBackend(
  params: SendTestNotificationParams
): Promise<{
  success: boolean;
  status: string;
  providerMessageId?: string;
  error?: string;
  message: string;
  log: NotificationLog;
}> {
  const headers = await getAuthHeader();
  const response = await fetch('/api/notifications/test', {
    method: 'POST',
    headers,
    body: JSON.stringify(params)
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.error || `Failed to send test message (HTTP ${response.status})`);
  }

  return data;
}

/**
 * Retry a failed notification delivery.
 */
export async function retryNotificationViaBackend(
  logId: string
): Promise<{
  success: boolean;
  log?: NotificationLog;
  error?: string;
}> {
  const headers = await getAuthHeader();
  const response = await fetch('/api/notifications/retry', {
    method: 'POST',
    headers,
    body: JSON.stringify({ logId })
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.error || `Failed to retry notification (HTTP ${response.status})`);
  }

  return data;
}

/**
 * Fetch recent delivery logs from the backend.
 */
export async function fetchNotificationLogs(limitCount = 100): Promise<NotificationLog[]> {
  const headers = await getAuthHeader();
  const response = await fetch(`/api/notifications/logs?limit=${limitCount}`, {
    method: 'GET',
    headers
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.error || `Failed to fetch logs (HTTP ${response.status})`);
  }

  return data.logs || [];
}

// ----------------------------------------------------------------------
// CONVENIENCE AUTOMATION HELPERS FOR CORE HOMOTOZ WORKFLOWS
// ----------------------------------------------------------------------

/**
 * 1. Trigger Order Placed Notification
 */
export async function triggerOrderPlacedNotification(order: Order, customer?: Customer | null) {
  const phone = order.customerPhone || customer?.phone || '';
  if (!phone) return null;

  return sendNotificationViaBackend({
    eventType: 'ORDER_PLACED',
    eventId: `ORDER_PLACED_${order.id}`,
    recipientPhone: phone,
    recipientName: order.customerName || customer?.name || 'Valued Customer',
    customerId: order.customerId || customer?.id,
    customerPreferences: customer?.notificationPreferences,
    relatedEntityId: order.id,
    variables: {
      orderId: order.id,
      serviceName: order.itemSummary || order.category || 'Security System Installation',
      category: order.category || 'Smart Security',
      amount: order.totalAmount?.toLocaleString('en-IN') || '0',
      advancePaid: order.advancePaid?.toLocaleString('en-IN') || '0',
      balanceDue: order.balanceAmount?.toLocaleString('en-IN') || '0',
      serviceAddress: order.serviceAddress || customer?.address || '',
      scheduledDate: order.bookingDate || new Date().toISOString().split('T')[0],
      scheduledSlot: order.preferredSlot || 'Morning (10 AM - 1 PM)'
    }
  });
}

/**
 * 2. Trigger Technician Assigned Notification
 */
export async function triggerTechnicianAssignedNotification(
  order: Order,
  technician: Technician,
  customer?: Customer | null
) {
  const phone = order.customerPhone || customer?.phone || '';
  if (!phone) return null;

  return sendNotificationViaBackend({
    eventType: 'TECHNICIAN_ASSIGNED',
    eventId: `TECH_ASSIGN_${order.id}_${technician.id}`,
    recipientPhone: phone,
    recipientName: order.customerName || customer?.name || 'Valued Customer',
    customerId: order.customerId || customer?.id,
    customerPreferences: customer?.notificationPreferences,
    relatedEntityId: order.id,
    variables: {
      orderId: order.id,
      serviceName: order.itemSummary || order.category || 'Smart Security Service',
      technicianName: technician.name,
      technicianPhone: technician.phone || '+91 98765 12345',
      scheduledDate: order.bookingDate || new Date().toISOString().split('T')[0],
      scheduledSlot: order.preferredSlot || 'Standard Slot',
      serviceAddress: order.serviceAddress || customer?.address || ''
    }
  });
}

/**
 * 3. Trigger Service Visit Scheduled Notification
 */
export async function triggerVisitScheduledNotification(
  visit: AMCVisit,
  customer?: Customer | null
) {
  const phone = visit.customerPhone || customer?.phone || '';
  if (!phone) return null;

  return sendNotificationViaBackend({
    eventType: 'VISIT_SCHEDULED',
    eventId: `VISIT_SCHED_${visit.id}_${visit.scheduledDate}`,
    recipientPhone: phone,
    recipientName: visit.customerName || customer?.name || 'Valued Customer',
    customerId: visit.customerId || customer?.id,
    customerPreferences: customer?.notificationPreferences,
    relatedEntityId: visit.id,
    variables: {
      orderId: visit.id,
      serviceName: visit.planName || `${visit.visitType} (${visit.category || 'Security'})`,
      scheduledDate: visit.scheduledDate,
      scheduledSlot: visit.scheduledTimeSlot || '10:00 AM - 01:00 PM',
      technicianName: visit.technicianName || 'Certified Engineer',
      technicianPhone: visit.technicianPhone || '+91 98765 12345',
      serviceAddress: visit.serviceAddress || customer?.address || ''
    }
  });
}

/**
 * 4. Trigger Payment Received Notification
 */
export async function triggerPaymentReceivedNotification(
  payment: Payment,
  order?: Order | null,
  customer?: Customer | null
) {
  const phone = payment.customerPhone || order?.customerPhone || customer?.phone || '';
  if (!phone) return null;

  return sendNotificationViaBackend({
    eventType: 'PAYMENT_RECEIVED',
    eventId: `PAYMENT_REC_${payment.id}`,
    recipientPhone: phone,
    recipientName: payment.customerName || order?.customerName || customer?.name || 'Valued Customer',
    customerId: payment.customerId || customer?.id,
    customerPreferences: customer?.notificationPreferences,
    relatedEntityId: payment.id,
    variables: {
      orderId: payment.orderId || order?.id || 'BILL-' + payment.id.slice(-4),
      amount: payment.amount?.toLocaleString('en-IN') || payment.amountPaid?.toLocaleString('en-IN') || '0',
      paymentMethod: payment.paymentMethod || payment.paymentMode || 'Online Payment',
      referenceNumber: payment.transactionRef || payment.referenceNumber || 'TXN-' + Date.now().toString().slice(-6),
      balanceDue: payment.balance?.toLocaleString('en-IN') || order?.balanceAmount?.toLocaleString('en-IN') || '0',
      paymentDate: payment.paymentDate || new Date().toISOString().split('T')[0]
    }
  });
}

/**
 * 5. Trigger Payment Due Reminder Notification
 */
export async function triggerPaymentDueNotification(
  order: Order,
  customer?: Customer | null
) {
  const phone = order.customerPhone || customer?.phone || '';
  if (!phone) return null;

  return sendNotificationViaBackend({
    eventType: 'PAYMENT_DUE',
    eventId: `PAYMENT_DUE_${order.id}_${Date.now()}`,
    recipientPhone: phone,
    recipientName: order.customerName || customer?.name || 'Valued Customer',
    customerId: order.customerId || customer?.id,
    customerPreferences: customer?.notificationPreferences,
    relatedEntityId: order.id,
    forceSend: true, // Manual or scheduled reminder trigger
    variables: {
      orderId: order.id,
      serviceName: order.itemSummary || order.category || 'Security Installation',
      balanceDue: order.balanceAmount?.toLocaleString('en-IN') || '0',
      completionDate: order.bookingDate || new Date().toISOString().split('T')[0]
    }
  });
}

/**
 * 6. Trigger AMC Service Due Notification
 */
export async function triggerAmcServiceDueNotification(
  subscription: AMCSubscription,
  visit?: AMCVisit | null,
  customer?: Customer | null
) {
  const phone = subscription.customerPhone || customer?.phone || '';
  if (!phone) return null;

  return sendNotificationViaBackend({
    eventType: 'AMC_SERVICE_DUE',
    eventId: `AMC_SERVICE_DUE_${subscription.id}_${subscription.nextServiceDue || new Date().toISOString().split('T')[0]}`,
    recipientPhone: phone,
    recipientName: subscription.customerName || customer?.name || 'Valued Customer',
    customerId: subscription.customerId || customer?.id,
    customerPreferences: customer?.notificationPreferences,
    relatedEntityId: subscription.id,
    variables: {
      planName: subscription.planName || 'Comprehensive Annual Security Care',
      amcId: subscription.id,
      scheduledDate: subscription.nextServiceDue || visit?.scheduledDate || new Date().toISOString().split('T')[0],
      visitsUsed: String(subscription.visitsUsed || 0),
      totalVisits: String(subscription.totalVisits || 4),
      technicianName: visit?.technicianName || subscription.assignedTechnicianName || 'Assigned Security Specialist',
      technicianPhone: visit?.technicianPhone || '+91 98765 12345',
      serviceAddress: subscription.serviceAddress || customer?.address || ''
    }
  });
}

/**
 * 7. Trigger AMC Renewal Due Notification
 */
export async function triggerAmcRenewalDueNotification(
  subscription: AMCSubscription,
  customer?: Customer | null
) {
  const phone = subscription.customerPhone || customer?.phone || '';
  if (!phone) return null;

  return sendNotificationViaBackend({
    eventType: 'AMC_RENEWAL_DUE',
    eventId: `AMC_RENEWAL_DUE_${subscription.id}_${subscription.expiryDate}`,
    recipientPhone: phone,
    recipientName: subscription.customerName || customer?.name || 'Valued Customer',
    customerId: subscription.customerId || customer?.id,
    customerPreferences: customer?.notificationPreferences,
    relatedEntityId: subscription.id,
    variables: {
      planName: subscription.planName || 'Comprehensive Annual Security Care',
      amcId: subscription.id,
      amcExpiryDate: subscription.expiryDate,
      renewalAmount: subscription.totalAmount?.toLocaleString('en-IN') || '4,999'
    }
  });
}

/**
 * 8. Trigger Complaint Status Update Notification
 */
export async function triggerComplaintStatusNotification(
  complaint: ServiceComplaintRequest,
  customer?: Customer | null
) {
  const phone = complaint.customerPhone || customer?.phone || '';
  if (!phone) return null;

  return sendNotificationViaBackend({
    eventType: 'COMPLAINT_STATUS_UPDATED',
    eventId: `COMPLAINT_UPDATE_${complaint.id}_${complaint.status.replace(/\s+/g, '_')}`,
    recipientPhone: phone,
    recipientName: complaint.customerName || customer?.name || 'Valued Customer',
    customerId: customer?.id,
    customerPreferences: customer?.notificationPreferences,
    relatedEntityId: complaint.id,
    variables: {
      complaintId: complaint.id,
      serviceName: complaint.serviceName || 'Security Diagnosis',
      issueDescription: complaint.issueDescription || 'Service ticket',
      category: complaint.category || 'Smart Security',
      status: complaint.status,
      technicianName: complaint.technicianName || 'Homotoz Dispatch Engineer',
      technicianPhone: '+91 98765 12345',
      technicianRemarks: `Ticket transitioned to ${complaint.status}`
    }
  });
}
