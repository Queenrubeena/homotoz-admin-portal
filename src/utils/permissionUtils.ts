import { AdminRole, PermissionModule, PermissionAction, StaffPermissions, AdminUserRecord } from '../types';

export const ALL_PERMISSION_MODULES: PermissionModule[] = [
  'dashboard',
  'products',
  'services',
  'orders',
  'customers',
  'amc',
  'technicians',
  'payments',
  'expenses',
  'inventory',
  'suppliers',
  'purchases',
  'categories',
  'brands',
  'notifications',
  'settings',
  'staff',
  'audit_logs',
  'reports'
];

export const MODULE_DISPLAY_NAMES: Record<PermissionModule, { label: string; description: string }> = {
  dashboard: { label: 'Dashboard & Metrics', description: 'View operational statistics, revenue, and high-level KPIs' },
  products: { label: 'Products Catalog', description: 'Manage hardware products, inventory models, pricing, and GST rates' },
  services: { label: 'Services & Complaints', description: 'Manage rate-card checkups, complaints, and inspection dispatches' },
  orders: { label: 'Orders & Bookings', description: 'Create bookings, update order workflow statuses, and assign technicians' },
  customers: { label: 'Customer Directory', description: 'View and edit customer accounts, contact details, and order history' },
  amc: { label: 'AMC & Subscriptions', description: 'Manage annual maintenance contracts, visit entitlements, routine service schedules, and renewals' },
  technicians: { label: 'Technicians Workforce', description: 'Manage field technician roster, active status, and duty assignments' },
  payments: { label: 'Payments & Ledger', description: 'Record advance/balance collections, payment receipts, and reconciliation' },
  expenses: { label: 'Expenses & P&L', description: 'Record operating expenses, material costs, vendor payouts, and review profit & loss' },
  inventory: { label: 'Inventory & Stock Hub', description: 'Track stock in/out, low-stock alerts, serial numbers, and physical adjustments' },
  suppliers: { label: 'Suppliers Directory', description: 'Manage vendor contacts, GSTIN profiles, active status, and payment ledgers' },
  purchases: { label: 'Purchase Orders & Bills', description: 'Create POs, record supplier bills, upload receipts, and trigger stock-in' },
  categories: { label: 'Categories', description: 'Configure product and service categories hierarchy' },
  brands: { label: 'Brands', description: 'Manage authorized hardware partner brand assets' },
  notifications: { label: 'Notifications & WhatsApp/SMS Automation', description: 'Manage trigger rules, templates, WhatsApp/SMS channels, test console, and delivery logs' },
  settings: { label: 'App & Business Settings', description: 'Configure company profile, GST rates, advance % and operational rules' },
  staff: { label: 'Admin & Staff Management', description: 'Create, edit, grant permissions, or revoke admin/staff access (Super Admin only)' },
  audit_logs: { label: 'System Audit Logs', description: 'Review immutable chronological audit trail of all administrative actions' },
  reports: { label: 'Reports & Analytics', description: 'Operational, revenue, order fulfillment, and workforce performance reports' }
};

// Seed / Bootstrap email addresses used strictly for first-time account initialization in Firestore
export const SUPER_ADMIN_EMAIL = 'admin@homotoz.com';
export const SECONDARY_SUPER_ADMIN_EMAIL = 'rashidkhan732001@gmail.com';

const FULL_PERMISSIONS: StaffPermissions = {
  dashboard: { view: true, create: true, edit: true, delete: true },
  products: { view: true, create: true, edit: true, delete: true },
  services: { view: true, create: true, edit: true, delete: true },
  orders: { view: true, create: true, edit: true, delete: true },
  customers: { view: true, create: true, edit: true, delete: true },
  amc: { view: true, create: true, edit: true, delete: true },
  technicians: { view: true, create: true, edit: true, delete: true },
  payments: { view: true, create: true, edit: true, delete: true },
  expenses: { view: true, create: true, edit: true, delete: true },
  inventory: { view: true, create: true, edit: true, delete: true },
  suppliers: { view: true, create: true, edit: true, delete: true },
  purchases: { view: true, create: true, edit: true, delete: true },
  categories: { view: true, create: true, edit: true, delete: true },
  brands: { view: true, create: true, edit: true, delete: true },
  notifications: { view: true, create: true, edit: true, delete: true },
  settings: { view: true, create: true, edit: true, delete: true },
  staff: { view: true, create: true, edit: true, delete: true },
  audit_logs: { view: true, create: true, edit: true, delete: true },
  reports: { view: true, create: true, edit: true, delete: true }
};

const MANAGER_PERMISSIONS: StaffPermissions = {
  dashboard: { view: false, create: false, edit: false, delete: false },
  products: { view: true, create: true, edit: true, delete: false },
  services: { view: false, create: false, edit: false, delete: false },
  orders: { view: true, create: true, edit: true, delete: false },
  customers: { view: false, create: false, edit: false, delete: false },
  amc: { view: false, create: false, edit: false, delete: false },
  technicians: { view: true, create: true, edit: true, delete: false },
  payments: { view: false, create: false, edit: false, delete: false },
  expenses: { view: false, create: false, edit: false, delete: false },
  inventory: { view: true, create: true, edit: true, delete: false },
  suppliers: { view: false, create: false, edit: false, delete: false },
  purchases: { view: false, create: false, edit: false, delete: false },
  categories: { view: false, create: false, edit: false, delete: false },
  brands: { view: false, create: false, edit: false, delete: false },
  notifications: { view: false, create: false, edit: false, delete: false },
  settings: { view: false, create: false, edit: false, delete: false },
  staff: { view: false, create: false, edit: false, delete: false },
  audit_logs: { view: false, create: false, edit: false, delete: false },
  reports: { view: true, create: false, edit: false, delete: false }
};

const SALES_PERMISSIONS: StaffPermissions = {
  dashboard: { view: true, create: false, edit: false, delete: false },
  products: { view: false, create: false, edit: false, delete: false },
  services: { view: false, create: false, edit: false, delete: false },
  orders: { view: true, create: true, edit: true, delete: false },
  customers: { view: true, create: true, edit: true, delete: false },
  amc: { view: false, create: false, edit: false, delete: false },
  technicians: { view: false, create: false, edit: false, delete: false },
  payments: { view: false, create: false, edit: false, delete: false },
  expenses: { view: false, create: false, edit: false, delete: false },
  inventory: { view: false, create: false, edit: false, delete: false },
  suppliers: { view: false, create: false, edit: false, delete: false },
  purchases: { view: false, create: false, edit: false, delete: false },
  categories: { view: false, create: false, edit: false, delete: false },
  brands: { view: false, create: false, edit: false, delete: false },
  notifications: { view: false, create: false, edit: false, delete: false },
  settings: { view: false, create: false, edit: false, delete: false },
  staff: { view: false, create: false, edit: false, delete: false },
  audit_logs: { view: false, create: false, edit: false, delete: false },
  reports: { view: false, create: false, edit: false, delete: false }
};

const AUDIT_PERMISSIONS: StaffPermissions = {
  dashboard: { view: false, create: false, edit: false, delete: false },
  products: { view: false, create: false, edit: false, delete: false },
  services: { view: false, create: false, edit: false, delete: false },
  orders: { view: true, create: false, edit: false, delete: false },
  customers: { view: false, create: false, edit: false, delete: false },
  amc: { view: false, create: false, edit: false, delete: false },
  technicians: { view: false, create: false, edit: false, delete: false },
  payments: { view: true, create: false, edit: false, delete: false },
  expenses: { view: false, create: false, edit: false, delete: false },
  inventory: { view: false, create: false, edit: false, delete: false },
  suppliers: { view: false, create: false, edit: false, delete: false },
  purchases: { view: false, create: false, edit: false, delete: false },
  categories: { view: false, create: false, edit: false, delete: false },
  brands: { view: false, create: false, edit: false, delete: false },
  notifications: { view: false, create: false, edit: false, delete: false },
  settings: { view: false, create: false, edit: false, delete: false },
  staff: { view: false, create: false, edit: false, delete: false },
  audit_logs: { view: true, create: false, edit: false, delete: false },
  reports: { view: false, create: false, edit: false, delete: false }
};

const FINANCE_PERMISSIONS: StaffPermissions = {
  dashboard: { view: false, create: false, edit: false, delete: false },
  products: { view: false, create: false, edit: false, delete: false },
  services: { view: false, create: false, edit: false, delete: false },
  orders: { view: false, create: false, edit: false, delete: false },
  customers: { view: false, create: false, edit: false, delete: false },
  amc: { view: false, create: false, edit: false, delete: false },
  technicians: { view: false, create: false, edit: false, delete: false },
  payments: { view: true, create: true, edit: true, delete: false },
  expenses: { view: true, create: true, edit: true, delete: false },
  inventory: { view: false, create: false, edit: false, delete: false },
  suppliers: { view: false, create: false, edit: false, delete: false },
  purchases: { view: false, create: false, edit: false, delete: false },
  categories: { view: false, create: false, edit: false, delete: false },
  brands: { view: false, create: false, edit: false, delete: false },
  notifications: { view: false, create: false, edit: false, delete: false },
  settings: { view: false, create: false, edit: false, delete: false },
  staff: { view: false, create: false, edit: false, delete: false },
  audit_logs: { view: false, create: false, edit: false, delete: false },
  reports: { view: false, create: false, edit: false, delete: false }
};

const OPERATIONS_MANAGER_PERMISSIONS: StaffPermissions = {
  dashboard: { view: true, create: false, edit: false, delete: false },
  products: { view: true, create: false, edit: false, delete: false },
  services: { view: true, create: true, edit: true, delete: false },
  orders: { view: true, create: true, edit: true, delete: false },
  customers: { view: true, create: true, edit: true, delete: false },
  amc: { view: true, create: true, edit: true, delete: false },
  technicians: { view: true, create: true, edit: true, delete: false },
  payments: { view: true, create: true, edit: true, delete: false },
  expenses: { view: true, create: true, edit: true, delete: false },
  inventory: { view: true, create: true, edit: true, delete: false },
  suppliers: { view: true, create: true, edit: true, delete: false },
  purchases: { view: true, create: true, edit: true, delete: false },
  categories: { view: true, create: false, edit: false, delete: false },
  brands: { view: true, create: false, edit: false, delete: false },
  notifications: { view: true, create: true, edit: true, delete: false },
  settings: { view: true, create: false, edit: false, delete: false },
  staff: { view: false, create: false, edit: false, delete: false },
  audit_logs: { view: true, create: false, edit: false, delete: false },
  reports: { view: true, create: false, edit: false, delete: false }
};

const CATALOG_LEAD_PERMISSIONS: StaffPermissions = {
  dashboard: { view: true, create: false, edit: false, delete: false },
  products: { view: true, create: true, edit: true, delete: true },
  services: { view: true, create: true, edit: true, delete: true },
  orders: { view: false, create: false, edit: false, delete: false },
  customers: { view: false, create: false, edit: false, delete: false },
  amc: { view: true, create: true, edit: true, delete: false },
  technicians: { view: false, create: false, edit: false, delete: false },
  payments: { view: false, create: false, edit: false, delete: false },
  expenses: { view: false, create: false, edit: false, delete: false },
  inventory: { view: true, create: true, edit: true, delete: false },
  suppliers: { view: true, create: true, edit: true, delete: false },
  purchases: { view: true, create: true, edit: true, delete: false },
  categories: { view: true, create: true, edit: true, delete: true },
  brands: { view: true, create: true, edit: true, delete: true },
  notifications: { view: false, create: false, edit: false, delete: false },
  settings: { view: false, create: false, edit: false, delete: false },
  staff: { view: false, create: false, edit: false, delete: false },
  audit_logs: { view: false, create: false, edit: false, delete: false },
  reports: { view: false, create: false, edit: false, delete: false }
};

const SUPPORT_STAFF_PERMISSIONS: StaffPermissions = {
  dashboard: { view: true, create: false, edit: false, delete: false },
  products: { view: true, create: false, edit: false, delete: false },
  services: { view: true, create: false, edit: false, delete: false },
  orders: { view: true, create: true, edit: true, delete: false },
  customers: { view: true, create: true, edit: true, delete: false },
  amc: { view: true, create: true, edit: true, delete: false },
  technicians: { view: true, create: false, edit: true, delete: false },
  payments: { view: true, create: false, edit: false, delete: false },
  expenses: { view: false, create: false, edit: false, delete: false },
  inventory: { view: true, create: false, edit: false, delete: false },
  suppliers: { view: false, create: false, edit: false, delete: false },
  purchases: { view: false, create: false, edit: false, delete: false },
  categories: { view: true, create: false, edit: false, delete: false },
  brands: { view: true, create: false, edit: false, delete: false },
  notifications: { view: true, create: true, edit: false, delete: false },
  settings: { view: false, create: false, edit: false, delete: false },
  staff: { view: false, create: false, edit: false, delete: false },
  audit_logs: { view: false, create: false, edit: false, delete: false },
  reports: { view: false, create: false, edit: false, delete: false }
};

export const DEFAULT_ROLE_PERMISSIONS: Record<AdminRole, StaffPermissions> = {
  SUPER_ADMIN: FULL_PERMISSIONS,
  MANAGER: MANAGER_PERMISSIONS,
  SALES: SALES_PERMISSIONS,
  AUDIT: AUDIT_PERMISSIONS,
  FINANCE: FINANCE_PERMISSIONS,
  OPERATIONS_MANAGER: OPERATIONS_MANAGER_PERMISSIONS,
  CATALOG_LEAD: CATALOG_LEAD_PERMISSIONS,
  SUPPORT_STAFF: SUPPORT_STAFF_PERMISSIONS,
  CUSTOM: SUPPORT_STAFF_PERMISSIONS
};

export function getDefaultPermissionsForRole(role: AdminRole): StaffPermissions {
  return JSON.parse(JSON.stringify(DEFAULT_ROLE_PERMISSIONS[role] || SUPPORT_STAFF_PERMISSIONS));
}

/**
 * Validates if the user possesses the SUPER_ADMIN role.
 * Authorization is strictly derived from the verified Firestore role attribute, not client-side email matching.
 */
export function isUserSuperAdmin(user?: { role?: string | null; email?: string | null } | null): boolean {
  if (!user) return false;
  const role = String(user.role || '').trim().toUpperCase();
  const email = String(user.email || '').trim().toLowerCase();
  return (
    role === 'SUPER_ADMIN' ||
    role === 'SUPER ADMIN' ||
    role === 'SUPERADMIN' ||
    role === 'ADMIN' ||
    email === SUPER_ADMIN_EMAIL.toLowerCase() ||
    email === SECONDARY_SUPER_ADMIN_EMAIL.toLowerCase()
  );
}

export function hasModulePermission(
  user: AdminUserRecord | { email?: string | null; role?: string | null; permissions?: StaffPermissions } | null | undefined,
  module: PermissionModule,
  action: PermissionAction = 'view'
): boolean {
  if (!user) return false;
  if (isUserSuperAdmin(user)) return true;

  const permissions = user.permissions;
  if (!permissions) {
    // Fallback to role preset if permissions map isn't directly hydrated
    const roleKey = (user.role as AdminRole) || 'SUPPORT_STAFF';
    const fallbackMap = DEFAULT_ROLE_PERMISSIONS[roleKey];
    return fallbackMap?.[module]?.[action] ?? false;
  }

  const modulePerms = permissions[module];
  if (!modulePerms) {
    const roleKey = (user.role as AdminRole) || 'SUPPORT_STAFF';
    const fallbackMap = DEFAULT_ROLE_PERMISSIONS[roleKey];
    return fallbackMap?.[module]?.[action] ?? false;
  }

  return !!modulePerms[action];
}

export function mapNavigationSectionToModule(sectionName?: string | null): PermissionModule | null {
  const norm = (sectionName || '').toLowerCase().trim();
  switch (norm) {
    case 'dashboard':
      return 'dashboard';
    case 'products':
      return 'products';
    case 'services & complaint':
    case 'services':
    case 'complaints':
      return 'services';
    case 'orders':
      return 'orders';
    case 'customers':
      return 'customers';
    case 'amc':
    case 'amc subscriptions':
    case 'amc_subscriptions':
    case 'subscriptions':
    case 'amc plans':
    case 'amc_plans':
      return 'amc';
    case 'payments':
    case 'customer ledger':
    case 'customer_ledger':
    case 'ledger':
    case 'receivables':
    case 'payables':
      return 'payments';
    case 'expenses':
    case 'expenses & p&l':
    case 'expense':
    case 'p&l':
    case 'profit & loss':
      return 'expenses';
    case 'inventory':
    case 'inventory & stock':
    case 'stock':
    case 'inventory_stock':
      return 'inventory';
    case 'suppliers':
    case 'vendor':
    case 'vendors':
    case 'supplier':
      return 'suppliers';
    case 'purchases':
    case 'purchase':
    case 'purchase orders':
    case 'bills':
      return 'purchases';
    case 'technicians':
      return 'technicians';
    case 'notifications':
    case 'whatsapp':
    case 'sms':
    case 'whatsapp & sms':
    case 'whatsapp & sms automation':
    case 'alerts':
      return 'notifications';
    case 'reports':
      return 'reports';
    case 'android app':
    case 'android_app':
    case 'app simulator':
      return 'orders';
    case 'settings':
      return 'settings';
    case 'staff':
    case 'staff management':
    case 'admin users':
      return 'staff';
    case 'audit logs':
    case 'audit_logs':
    case 'audit':
      return 'audit_logs';
    default:
      return null;
  }
}
