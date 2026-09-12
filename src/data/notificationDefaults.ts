import {
  NotificationEventType,
  NotificationTemplate,
  NotificationSettings,
  EventNotificationConfig
} from '../types';

export const DEFAULT_NOTIFICATION_TEMPLATES: NotificationTemplate[] = [
  // 1. ORDER_PLACED
  {
    id: 'tmpl-order-placed-sms',
    name: 'Order Placed (SMS Default)',
    eventType: 'ORDER_PLACED',
    channel: 'SMS',
    body: 'Dear {{customerName}}, your HOMOTOZ booking #{{orderId}} for {{serviceName}} is confirmed. Total: Rs.{{amount}}, Advance: Rs.{{advancePaid}}. Slot: {{scheduledDate}} {{scheduledSlot}}. - HOMOTOZ',
    variables: ['customerName', 'orderId', 'serviceName', 'amount', 'advancePaid', 'scheduledDate', 'scheduledSlot'],
    dltTemplateId: 'DLT_HOMOTOZ_ORD_01',
    isActive: true
  },
  {
    id: 'tmpl-order-placed-wa',
    name: 'Order Placed (WhatsApp Default)',
    eventType: 'ORDER_PLACED',
    channel: 'WHATSAPP',
    body: `🎉 *HOMOTOZ Order Confirmed!*

Hello *{{customerName}}*,
Thank you for booking with HOMOTOZ Smart Home Security & Automation.

📋 *Order ID:* #{{orderId}}
🛠 *Service / Product:* {{serviceName}}
💰 *Total Amount:* ₹{{amount}}
💳 *Advance Paid:* ₹{{advancePaid}}
💵 *Balance Due:* ₹{{balanceDue}}
📍 *Installation Address:* {{serviceAddress}}
📅 *Scheduled Date:* {{scheduledDate}} ({{scheduledSlot}})

Our dispatch team is assigning a certified security technician.
Need support? Call us at {{supportPhone}}.`,
    variables: ['customerName', 'orderId', 'serviceName', 'amount', 'advancePaid', 'balanceDue', 'serviceAddress', 'scheduledDate', 'scheduledSlot', 'supportPhone'],
    whatsappTemplateName: 'order_confirmation_v1',
    isActive: true
  },

  // 2. TECHNICIAN_ASSIGNED
  {
    id: 'tmpl-tech-assigned-sms',
    name: 'Technician Assigned (SMS Default)',
    eventType: 'TECHNICIAN_ASSIGNED',
    channel: 'SMS',
    body: 'Dear {{customerName}}, HOMOTOZ Technician {{technicianName}} (Ph: {{technicianPhone}}) has been assigned to your booking #{{orderId}}. Service: {{serviceName}}. - HOMOTOZ',
    variables: ['customerName', 'technicianName', 'technicianPhone', 'orderId', 'serviceName'],
    dltTemplateId: 'DLT_HOMOTOZ_TECH_01',
    isActive: true
  },
  {
    id: 'tmpl-tech-assigned-wa',
    name: 'Technician Assigned (WhatsApp Default)',
    eventType: 'TECHNICIAN_ASSIGNED',
    channel: 'WHATSAPP',
    body: `👷 *Technician Assigned & Dispatched!*

Hello *{{customerName}}*,
A certified HOMOTOZ engineer has been assigned to your service request:

📋 *Order ID:* #{{orderId}}
🛠 *Service:* {{serviceName}}
👷 *Technician Name:* *{{technicianName}}*
📞 *Contact Phone:* {{technicianPhone}}
⏰ *Arrival Slot:* {{scheduledDate}} ({{scheduledSlot}})
📍 *Location:* {{serviceAddress}}

Our engineer will arrive in uniform with standard verification. You may contact them directly for landmark guidance.`,
    variables: ['customerName', 'orderId', 'serviceName', 'technicianName', 'technicianPhone', 'scheduledDate', 'scheduledSlot', 'serviceAddress'],
    whatsappTemplateName: 'technician_assigned_v1',
    isActive: true
  },

  // 3. VISIT_SCHEDULED
  {
    id: 'tmpl-visit-sched-sms',
    name: 'Visit Scheduled (SMS Default)',
    eventType: 'VISIT_SCHEDULED',
    channel: 'SMS',
    body: 'Dear {{customerName}}, your HOMOTOZ service visit #{{orderId}} is scheduled for {{scheduledDate}} ({{scheduledSlot}}) with {{technicianName}}. - HOMOTOZ',
    variables: ['customerName', 'orderId', 'scheduledDate', 'scheduledSlot', 'technicianName'],
    dltTemplateId: 'DLT_HOMOTOZ_VISIT_01',
    isActive: true
  },
  {
    id: 'tmpl-visit-sched-wa',
    name: 'Visit Scheduled (WhatsApp Default)',
    eventType: 'VISIT_SCHEDULED',
    channel: 'WHATSAPP',
    body: `📅 *Service Visit Scheduled!*

Hello *{{customerName}}*,
Your upcoming smart home security inspection has been locked in our schedule:

📋 *Reference:* #{{orderId}}
🔧 *Service:* {{serviceName}}
📅 *Scheduled Date:* {{scheduledDate}}
⏰ *Time Slot:* {{scheduledSlot}}
👷 *Assigned Engineer:* {{technicianName}} ({{technicianPhone}})
📍 *Address:* {{serviceAddress}}

Need to reschedule? Reply here or contact customer support at {{supportPhone}}.`,
    variables: ['customerName', 'orderId', 'serviceName', 'scheduledDate', 'scheduledSlot', 'technicianName', 'technicianPhone', 'serviceAddress', 'supportPhone'],
    whatsappTemplateName: 'visit_scheduled_v1',
    isActive: true
  },

  // 4. PAYMENT_RECEIVED
  {
    id: 'tmpl-payment-rcvd-sms',
    name: 'Payment Received (SMS Default)',
    eventType: 'PAYMENT_RECEIVED',
    channel: 'SMS',
    body: 'Dear {{customerName}}, payment of Rs.{{amount}} received for #{{orderId}} via {{paymentMethod}}. Ref: {{referenceNumber}}. Remaining balance: Rs.{{balanceDue}}. - HOMOTOZ',
    variables: ['customerName', 'amount', 'orderId', 'paymentMethod', 'referenceNumber', 'balanceDue'],
    dltTemplateId: 'DLT_HOMOTOZ_PAY_01',
    isActive: true
  },
  {
    id: 'tmpl-payment-rcvd-wa',
    name: 'Payment Received (WhatsApp Default)',
    eventType: 'PAYMENT_RECEIVED',
    channel: 'WHATSAPP',
    body: `✅ *Payment Confirmation Receipt*

Hello *{{customerName}}*,
Thank you! We have successfully credited your payment:

💵 *Amount Received:* ₹{{amount}}
📋 *Order / Invoice:* #{{orderId}}
💳 *Payment Mode:* {{paymentMethod}}
🔢 *Transaction Ref:* {{referenceNumber}}
📊 *Outstanding Balance:* ₹{{balanceDue}}
🗓 *Date:* {{paymentDate}}

Your customer ledger has been updated. Official GST invoice receipt is available upon request.`,
    variables: ['customerName', 'amount', 'orderId', 'paymentMethod', 'referenceNumber', 'balanceDue', 'paymentDate'],
    whatsappTemplateName: 'payment_received_v1',
    isActive: true
  },

  // 5. PAYMENT_DUE
  {
    id: 'tmpl-payment-due-sms',
    name: 'Payment Due Reminder (SMS Default)',
    eventType: 'PAYMENT_DUE',
    channel: 'SMS',
    body: 'Dear {{customerName}}, gentle reminder: balance payment of Rs.{{balanceDue}} is due for HOMOTOZ order #{{orderId}}. Please pay via UPI or online. Helpline: {{supportPhone}}. - HOMOTOZ',
    variables: ['customerName', 'balanceDue', 'orderId', 'supportPhone'],
    dltTemplateId: 'DLT_HOMOTOZ_DUE_01',
    isActive: true
  },
  {
    id: 'tmpl-payment-due-wa',
    name: 'Payment Due Reminder (WhatsApp Default)',
    eventType: 'PAYMENT_DUE',
    channel: 'WHATSAPP',
    body: `🔔 *Pending Balance Payment Reminder*

Hello *{{customerName}}*,
This is a courteous reminder regarding your pending balance for HOMOTOZ services:

📋 *Order / Invoice:* #{{orderId}}
🛠 *Service Description:* {{serviceName}}
💰 *Pending Balance:* *₹{{balanceDue}}*
🗓 *Service Completion:* {{completionDate}}

Please complete payment via UPI, Net Banking, or cash on technician departure to maintain active warranty coverage. For assistance, contact {{supportPhone}}.`,
    variables: ['customerName', 'orderId', 'serviceName', 'balanceDue', 'completionDate', 'supportPhone'],
    whatsappTemplateName: 'payment_due_reminder_v1',
    isActive: true
  },

  // 6. AMC_SERVICE_DUE
  {
    id: 'tmpl-amc-service-sms',
    name: 'AMC Service Due (SMS Default)',
    eventType: 'AMC_SERVICE_DUE',
    channel: 'SMS',
    body: 'Dear {{customerName}}, your routine preventive AMC service for {{planName}} (#{{amcId}}) is due on {{scheduledDate}}. Technician will contact you. - HOMOTOZ',
    variables: ['customerName', 'planName', 'amcId', 'scheduledDate'],
    dltTemplateId: 'DLT_HOMOTOZ_AMC_01',
    isActive: true
  },
  {
    id: 'tmpl-amc-service-wa',
    name: 'AMC Service Due (WhatsApp Default)',
    eventType: 'AMC_SERVICE_DUE',
    channel: 'WHATSAPP',
    body: `🛡 *Routine AMC Preventive Care Due!*

Hello *{{customerName}}*,
Your scheduled quarterly checkup under *{{planName}}* is due:

📜 *Contract ID:* #{{amcId}}
📅 *Due Date:* {{scheduledDate}}
📊 *Visit Quota:* {{visitsUsed}} of {{totalVisits}} completed
👷 *Designated Technician:* {{technicianName}} ({{technicianPhone}})
📍 *Premises:* {{serviceAddress}}

Our team will perform complete CCTV camera alignment, lens cleaning, DVR/NVR HDD health diagnostics, and connector testing.`,
    variables: ['customerName', 'planName', 'amcId', 'scheduledDate', 'visitsUsed', 'totalVisits', 'technicianName', 'technicianPhone', 'serviceAddress'],
    whatsappTemplateName: 'amc_service_due_v1',
    isActive: true
  },

  // 7. AMC_RENEWAL_DUE
  {
    id: 'tmpl-amc-renew-sms',
    name: 'AMC Renewal Due (SMS Default)',
    eventType: 'AMC_RENEWAL_DUE',
    channel: 'SMS',
    body: 'Dear {{customerName}}, your HOMOTOZ Annual AMC {{planName}} (#{{amcId}}) expires on {{amcExpiryDate}}. Renew at Rs.{{renewalAmount}} for uninterrupted care. Ph: {{supportPhone}}. - HOMOTOZ',
    variables: ['customerName', 'planName', 'amcId', 'amcExpiryDate', 'renewalAmount', 'supportPhone'],
    dltTemplateId: 'DLT_HOMOTOZ_RENEW_01',
    isActive: true
  },
  {
    id: 'tmpl-amc-renew-wa',
    name: 'AMC Renewal Due (WhatsApp Default)',
    eventType: 'AMC_RENEWAL_DUE',
    channel: 'WHATSAPP',
    body: `⚠️ *HOMOTOZ AMC Contract Renewal Notice*

Hello *{{customerName}}*,
Your Smart Home Security Annual Care contract is approaching expiry:

🛡 *Contract Plan:* {{planName}}
📜 *Subscription ID:* #{{amcId}}
⏳ *Expiration Date:* *{{amcExpiryDate}}*
💎 *Renewal Rate:* *₹{{renewalAmount}}* (Incl. GST)

*Renew today to maintain:*
• Priority 4-Hour emergency breakdown attendance
• Zero labor charges for camera & sensor re-alignments
• 15% VIP discount on replacement spares
• Comprehensive cloud & DVR health checks

To renew instantly, reply "RENEW" or call support at {{supportPhone}}.`,
    variables: ['customerName', 'planName', 'amcId', 'amcExpiryDate', 'renewalAmount', 'supportPhone'],
    whatsappTemplateName: 'amc_renewal_due_v1',
    isActive: true
  },

  // 8. COMPLAINT_STATUS_UPDATED
  {
    id: 'tmpl-complaint-status-sms',
    name: 'Complaint Status Update (SMS Default)',
    eventType: 'COMPLAINT_STATUS_UPDATED',
    channel: 'SMS',
    body: 'Dear {{customerName}}, complaint #{{complaintId}} ({{serviceName}}) status is now: {{status}}. Technician: {{technicianName}}. Helpline: {{supportPhone}}. - HOMOTOZ',
    variables: ['customerName', 'complaintId', 'serviceName', 'status', 'technicianName', 'supportPhone'],
    dltTemplateId: 'DLT_HOMOTOZ_CMP_01',
    isActive: true
  },
  {
    id: 'tmpl-complaint-status-wa',
    name: 'Complaint Status Update (WhatsApp Default)',
    eventType: 'COMPLAINT_STATUS_UPDATED',
    channel: 'WHATSAPP',
    body: `📋 *Complaint Ticket Status Update*

Hello *{{customerName}}*,
There is a progress update on your service issue ticket:

🎫 *Ticket ID:* #{{complaintId}}
🔍 *Reported Issue:* {{issueDescription}}
🛠 *Category:* {{category}}
⚡ *New Status:* *{{status}}*
👷 *Assigned Engineer:* {{technicianName}} ({{technicianPhone}})
💬 *Notes / Remarks:* {{technicianRemarks}}

We are monitoring this ticket until full resolution. Contact support at {{supportPhone}} if you have any questions.`,
    variables: ['customerName', 'complaintId', 'issueDescription', 'category', 'status', 'technicianName', 'technicianPhone', 'technicianRemarks', 'supportPhone'],
    whatsappTemplateName: 'complaint_status_v1',
    isActive: true
  }
];

export const DEFAULT_EVENT_CONFIGS: Record<NotificationEventType, EventNotificationConfig> = {
  ORDER_PLACED: {
    enabled: true,
    channel: 'BOTH',
    smsTemplateId: 'tmpl-order-placed-sms',
    whatsappTemplateId: 'tmpl-order-placed-wa',
    autoTrigger: true,
    description: 'Triggered when a new order or security installation booking is placed.'
  },
  TECHNICIAN_ASSIGNED: {
    enabled: true,
    channel: 'BOTH',
    smsTemplateId: 'tmpl-tech-assigned-sms',
    whatsappTemplateId: 'tmpl-tech-assigned-wa',
    autoTrigger: true,
    description: 'Triggered when a field technician is assigned to an order or inspection.'
  },
  VISIT_SCHEDULED: {
    enabled: true,
    channel: 'BOTH',
    smsTemplateId: 'tmpl-visit-sched-sms',
    whatsappTemplateId: 'tmpl-visit-sched-wa',
    autoTrigger: true,
    description: 'Triggered when a service date and appointment window is scheduled.'
  },
  PAYMENT_RECEIVED: {
    enabled: true,
    channel: 'BOTH',
    smsTemplateId: 'tmpl-payment-rcvd-sms',
    whatsappTemplateId: 'tmpl-payment-rcvd-wa',
    autoTrigger: true,
    description: 'Triggered upon recording an advance or balance payment in the ledger.'
  },
  PAYMENT_DUE: {
    enabled: true,
    channel: 'WHATSAPP',
    smsTemplateId: 'tmpl-payment-due-sms',
    whatsappTemplateId: 'tmpl-payment-due-wa',
    autoTrigger: false,
    description: 'Triggered to remind customer of outstanding invoice balance receivables.'
  },
  AMC_SERVICE_DUE: {
    enabled: true,
    channel: 'BOTH',
    smsTemplateId: 'tmpl-amc-service-sms',
    whatsappTemplateId: 'tmpl-amc-service-wa',
    autoTrigger: true,
    description: 'Triggered when an AMC quarterly or routine inspection date is reached.'
  },
  AMC_RENEWAL_DUE: {
    enabled: true,
    channel: 'BOTH',
    smsTemplateId: 'tmpl-amc-renew-sms',
    whatsappTemplateId: 'tmpl-amc-renew-wa',
    autoTrigger: true,
    description: 'Triggered 30 days before annual maintenance contract expiration.'
  },
  COMPLAINT_STATUS_UPDATED: {
    enabled: true,
    channel: 'BOTH',
    smsTemplateId: 'tmpl-complaint-status-sms',
    whatsappTemplateId: 'tmpl-complaint-status-wa',
    autoTrigger: true,
    description: 'Triggered when diagnosis or complaint status changes (e.g. In Progress, Resolved).'
  }
};

export const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
  id: 'global',
  masterEnabled: true,
  smsEnabled: true,
  whatsappEnabled: true,
  gatewayProvider: 'SIMULATOR',
  senderId: 'HOMTOZ',
  whatsappNumber: '+919876543210',
  eventConfigs: DEFAULT_EVENT_CONFIGS,
  templates: DEFAULT_NOTIFICATION_TEMPLATES,
  updatedAt: new Date().toISOString(),
  updatedBy: 'System Bootstrap'
};

export interface EventMetadata {
  label: string;
  icon: string;
  description: string;
  variables: string[];
}

export const EVENT_METADATA: Record<NotificationEventType, EventMetadata> = {
  ORDER_PLACED: {
    label: 'Order Placed',
    icon: '📦',
    description: 'Triggered immediately when a new booking or hardware order is confirmed.',
    variables: ['customerName', 'orderId', 'serviceName', 'amount', 'advancePaid', 'balanceDue', 'serviceAddress', 'scheduledDate', 'scheduledSlot', 'supportPhone']
  },
  TECHNICIAN_ASSIGNED: {
    label: 'Technician Assigned',
    icon: '👷',
    description: 'Triggered when a field engineer is dispatched to an installation or service.',
    variables: ['customerName', 'orderId', 'serviceName', 'technicianName', 'technicianPhone', 'scheduledDate', 'scheduledSlot', 'serviceAddress']
  },
  VISIT_SCHEDULED: {
    label: 'Visit Scheduled',
    icon: '📅',
    description: 'Triggered when a routine checkup, inspection, or installation date/slot is locked.',
    variables: ['customerName', 'orderId', 'serviceName', 'scheduledDate', 'scheduledSlot', 'technicianName', 'technicianPhone', 'serviceAddress', 'supportPhone']
  },
  PAYMENT_RECEIVED: {
    label: 'Payment Received',
    icon: '💳',
    description: 'Triggered when advance deposit or balance payment is recorded.',
    variables: ['customerName', 'amount', 'orderId', 'paymentMethod', 'referenceNumber', 'balanceDue', 'paymentDate']
  },
  PAYMENT_DUE: {
    label: 'Payment Due',
    icon: '⚠️',
    description: 'Triggered when an outstanding receivable or balance payment is due.',
    variables: ['customerName', 'orderId', 'serviceName', 'balanceDue', 'completionDate', 'supportPhone']
  },
  AMC_SERVICE_DUE: {
    label: 'AMC Service Due',
    icon: '🛡️',
    description: 'Triggered when an upcoming preventive maintenance visit is due for an active AMC.',
    variables: ['customerName', 'planName', 'amcId', 'scheduledDate', 'visitsUsed', 'totalVisits', 'technicianName', 'technicianPhone', 'serviceAddress']
  },
  AMC_RENEWAL_DUE: {
    label: 'AMC Renewal Due',
    icon: '🔄',
    description: 'Triggered when an AMC subscription is approaching expiration (e.g. 30 days).',
    variables: ['customerName', 'planName', 'amcId', 'amcExpiryDate', 'renewalAmount', 'supportPhone']
  },
  COMPLAINT_STATUS_UPDATED: {
    label: 'Complaint Status Updated',
    icon: '🎫',
    description: 'Triggered when diagnosis or repair ticket status transitions.',
    variables: ['customerName', 'complaintId', 'serviceName', 'issueDescription', 'category', 'status', 'technicianName', 'technicianPhone', 'technicianRemarks', 'supportPhone']
  }
};

export interface TemplateVariableInfo {
  token: string;
  label: string;
  description: string;
  sample: string;
}

export const AVAILABLE_TEMPLATE_VARIABLES: TemplateVariableInfo[] = [
  { token: 'customerName', label: 'Customer Name', description: 'Full name of the customer', sample: 'Rajesh Sharma' },
  { token: 'orderId', label: 'Order ID', description: 'Unique order or booking reference', sample: 'ORD-89214' },
  { token: 'serviceName', label: 'Service / Product', description: 'Name of the service or product', sample: 'Smart Video Doorbell Pro' },
  { token: 'amount', label: 'Total Amount', description: 'Total booking or service value in INR', sample: '14,999' },
  { token: 'advancePaid', label: 'Advance Paid', description: 'Advance amount paid in INR', sample: '5,000' },
  { token: 'balanceDue', label: 'Balance Due', description: 'Pending balance receivable in INR', sample: '9,999' },
  { token: 'scheduledDate', label: 'Scheduled Date', description: 'Confirmed appointment or service date', sample: '12 Sep 2026' },
  { token: 'scheduledSlot', label: 'Time Slot', description: 'Time window for service visit', sample: '10:00 AM - 12:00 PM' },
  { token: 'technicianName', label: 'Technician Name', description: 'Assigned certified engineer name', sample: 'Amit Kumar' },
  { token: 'technicianPhone', label: 'Technician Phone', description: 'Contact phone number of technician', sample: '+91 98765 43210' },
  { token: 'serviceAddress', label: 'Service Address', description: 'Installation or customer site address', sample: 'B-402, Sunrise Greens, Sector 45' },
  { token: 'paymentMethod', label: 'Payment Method', description: 'Mode of payment (UPI, Card, Cash)', sample: 'UPI / Razorpay' },
  { token: 'referenceNumber', label: 'Transaction Ref', description: 'Bank or gateway reference number', sample: 'TXN-90823471' },
  { token: 'paymentDate', label: 'Payment Date', description: 'Timestamp when payment was recorded', sample: '12 Sep 2026, 11:30 AM' },
  { token: 'completionDate', label: 'Completion Date', description: 'Date when installation was completed', sample: '11 Sep 2026' },
  { token: 'amcId', label: 'AMC ID', description: 'Annual maintenance contract ID', sample: 'AMC-2026-441' },
  { token: 'planName', label: 'AMC Plan Name', description: 'Title of the AMC coverage package', sample: 'Gold Comprehensive Security AMC' },
  { token: 'amcExpiryDate', label: 'AMC Expiry Date', description: 'Expiration date of the AMC contract', sample: '30 Sep 2026' },
  { token: 'renewalAmount', label: 'Renewal Amount', description: 'Fee to renew the AMC contract', sample: '4,499' },
  { token: 'visitsUsed', label: 'Visits Used', description: 'Number of maintenance visits completed', sample: '3' },
  { token: 'totalVisits', label: 'Total Visits', description: 'Total visits allocated in contract', sample: '4' },
  { token: 'complaintId', label: 'Complaint Ticket ID', description: 'Grievance or service ticket ID', sample: 'TKT-5521' },
  { token: 'issueDescription', label: 'Issue Description', description: 'Summary of customer grievance', sample: 'Camera #2 Night Vision flickers' },
  { token: 'category', label: 'Complaint Category', description: 'Category of grievance', sample: 'CCTV Hardware Failure' },
  { token: 'status', label: 'Ticket Status', description: 'Current status of repair ticket', sample: 'In Progress' },
  { token: 'technicianRemarks', label: 'Technician Remarks', description: 'Field engineer inspection notes', sample: 'Replaced DC power adapter, testing feeds' },
  { token: 'supportPhone', label: 'Support Helpline', description: 'HOMOTOZ official customer helpline', sample: '+91 1800-419-8800' }
];

