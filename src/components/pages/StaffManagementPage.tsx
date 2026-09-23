import React, { useState, useEffect, useMemo } from 'react';
import { 
  Users, 
  UserPlus, 
  Shield, 
  ShieldCheck, 
  CheckCircle2, 
  XCircle, 
  Edit3, 
  Trash2, 
  Search, 
  RefreshCw, 
  Phone, 
  Mail, 
  Calendar, 
  Check, 
  X, 
  AlertTriangle,
  Eye,
  EyeOff,
  Power,
  Key,
  Filter,
  Activity,
  Globe,
  Lock,
  UserCheck,
  UserX,
  Radio,
  SlidersHorizontal,
  RotateCcw,
  Clock,
  Sparkles
} from 'lucide-react';
import { 
  AdminUserRecord, 
  AdminRole, 
  PermissionModule, 
  PermissionAction, 
  StaffPermissions,
  ModulePermissions 
} from '../../types';
import { useAuth } from '../../context/AuthContext';
import { 
  ALL_PERMISSION_MODULES, 
  MODULE_DISPLAY_NAMES, 
  SUPER_ADMIN_EMAIL, 
  getDefaultPermissionsForRole, 
  isUserSuperAdmin 
} from '../../utils/permissionUtils';
import { parseAnyDate, formatRelativeTime as formatRelativeTimeUtil } from '../../utils/dateUtils';
import { 
  fetchAdminUsersFromFirestore,
  subscribeToAdminUsers,
  updateAdminHeartbeat 
} from '../../services/adminManagementService';
import {
  createStaffAccountViaBackend,
  updateStaffStatusViaBackend,
  updateStaffProfileViaBackend,
  deleteStaffAccountViaBackend
} from '../../services/adminApiService';
import { AccessDeniedGuard } from '../common/AccessDeniedGuard';
import { StaffDetailsModal } from '../common/StaffDetailsModal';

const ROLE_OPTIONS: { role: AdminRole; label: string; description: string; badgeColor: string }[] = [
  {
    role: 'SUPER_ADMIN',
    label: 'Super Admin',
    description: 'Unrestricted master access across all modules, settings, and staff controls.',
    badgeColor: 'bg-rose-500/10 text-rose-400 border-rose-500/20'
  },
  {
    role: 'MANAGER',
    label: 'Manager',
    description: 'Operational control over Orders, Technicians, Products, Inventory Hub, and Reports.',
    badgeColor: 'bg-blue-500/10 text-blue-400 border-blue-500/20'
  },
  {
    role: 'SALES',
    label: 'Sales',
    description: 'Access to Dashboard, Customer Directory, and Orders booking creation/editing.',
    badgeColor: 'bg-amber-500/10 text-amber-400 border-amber-500/20'
  },
  {
    role: 'AUDIT',
    label: 'Audit',
    description: 'View-only inspection of Audit Logs, Orders, and Payments. No edit or delete capabilities.',
    badgeColor: 'bg-teal-500/10 text-teal-400 border-teal-500/20'
  },
  {
    role: 'FINANCE',
    label: 'Finance',
    description: 'Comprehensive financial oversight: Payments, Customer Ledger, and Expenses & P&L.',
    badgeColor: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
  },
  {
    role: 'OPERATIONS_MANAGER',
    label: 'Operations Manager',
    description: 'Manages orders, services, complaints, technicians, customers, payments, and reporting.',
    badgeColor: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'
  },
  {
    role: 'CATALOG_LEAD',
    label: 'Catalog Lead',
    description: 'Full management of products, services rate-cards, categories, and brands.',
    badgeColor: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20'
  },
  {
    role: 'SUPPORT_STAFF',
    label: 'Support & Dispatch',
    description: 'Front-desk operations for customer support, dispatching technicians, and order lookups.',
    badgeColor: 'bg-purple-500/10 text-purple-400 border-purple-500/20'
  },
  {
    role: 'CUSTOM',
    label: 'Custom Role',
    description: 'Tailored granular permissions assigned individually per administrative module.',
    badgeColor: 'bg-slate-500/10 text-slate-300 border-slate-500/20'
  }
];

export const StaffManagementPage: React.FC = () => {
  const { currentUser, isSuperAdmin } = useAuth();
  const [users, setUsers] = useState<AdminUserRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  
  // Search and Filters
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [onlineFilter, setOnlineFilter] = useState<string>('ALL');
  const [accessFilter, setAccessFilter] = useState<string>('ALL');

  // Modal states
  const [isAddEditModalOpen, setIsAddEditModalOpen] = useState<boolean>(false);
  const [editingUser, setEditingUser] = useState<AdminUserRecord | null>(null);
  const [selectedUserForDetails, setSelectedUserForDetails] = useState<AdminUserRecord | null>(null);
  const [detailsInitialTab, setDetailsInitialTab] = useState<'profile' | 'permissions' | 'activity'>('profile');
  const [deleteConfirmUser, setDeleteConfirmUser] = useState<AdminUserRecord | null>(null);
  
  // Form submission states
  const [saveLoading, setSaveLoading] = useState<boolean>(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ displayName?: string; email?: string; phone?: string; role?: string; password?: string }>({});
  const [statusActionLoading, setStatusActionLoading] = useState<string | null>(null);
  const [showCustomPermissionsOverride, setShowCustomPermissionsOverride] = useState<boolean>(false);
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [showNewPassword, setShowNewPassword] = useState<boolean>(false);

  // Form State for Add / Edit
  const [formData, setFormData] = useState<{
    uid?: string;
    displayName: string;
    email: string;
    phone: string;
    role: AdminRole;
    status: 'active' | 'inactive';
    permissions: StaffPermissions;
    customPermissions: boolean;
    password: string;
    newPassword: string;
  }>({
    displayName: '',
    email: '',
    phone: '',
    role: 'SUPPORT_STAFF',
    status: 'active',
    permissions: getDefaultPermissionsForRole('SUPPORT_STAFF'),
    customPermissions: false,
    password: '',
    newPassword: ''
  });

  // Random Password Generator Helper
  const generateSecurePassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%&*';
    let result = '';
    for (let i = 0; i < 10; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setFormData((prev) => ({ ...prev, password: result, newPassword: result }));
    setShowPassword(true);
    setShowNewPassword(true);
    setFieldErrors((prev) => ({ ...prev, password: undefined }));
  };

  // Heartbeat active status update
  useEffect(() => {
    if (currentUser?.uid) {
      updateAdminHeartbeat(currentUser.uid);
      const interval = setInterval(() => {
        updateAdminHeartbeat(currentUser.uid);
      }, 3 * 60 * 1000); // every 3 minutes
      return () => clearInterval(interval);
    }
  }, [currentUser?.uid]);

  // Real-time listener for admin users from Firestore
  useEffect(() => {
    const unsub = subscribeToAdminUsers(
      (data) => {
        // Guarantee SUPER_ADMIN is at top if present
        const sorted = [...data].sort((a, b) => {
          if (a.email.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase()) return -1;
          if (b.email.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase()) return 1;
          return a.displayName.localeCompare(b.displayName);
        });
        setUsers(sorted);
        setLoading(false);
      },
      (err) => {
        console.warn('Realtime listener notice, falling back to one-time fetch:', err);
        fetchAdminUsersFromFirestore()
          .then((res) => {
            setUsers(res);
            setLoading(false);
          })
          .catch((fetchErr) => {
            console.warn('Fallback admin users fetch notice:', fetchErr);
            setLoading(false);
          });
      }
    );

    return () => unsub();
  }, []);

  // Helper to determine if a staff member is online
  const isStaffOnline = (user: AdminUserRecord): boolean => {
    if (user.status !== 'active') return false;
    // Current user is online
    if (currentUser && (currentUser.uid === user.uid || currentUser.email.toLowerCase() === user.email.toLowerCase())) {
      return true;
    }
    // Check lastActiveAt within past 15 minutes
    if (user.lastActiveAt) {
      const diff = Date.now() - new Date(user.lastActiveAt).getTime();
      if (diff >= 0 && diff < 15 * 60 * 1000) return true;
    }
    // Check lastLoginAt within past 15 minutes
    if (user.lastLoginAt) {
      const diff = Date.now() - new Date(user.lastLoginAt).getTime();
      if (diff >= 0 && diff < 15 * 60 * 1000) return true;
    }
    return false;
  };

  // Helper to calculate module count
  const getAccessibleModulesCount = (user: AdminUserRecord): number => {
    if (user.role === 'SUPER_ADMIN' || user.email.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase()) {
      return ALL_PERMISSION_MODULES.length;
    }
    if (!user.permissions) return 0;
    return (Object.values(user.permissions) as ModulePermissions[]).filter(
      (p) => p && (p.view || p.create || p.edit || p.delete)
    ).length;
  };

  // Helper to format timestamps
  const formatDateTime = (dateStr?: any): { date: string; time: string } | null => {
    if (!dateStr) return null;
    try {
      const d = parseAnyDate(dateStr);
      if (!d) return typeof dateStr === 'string' ? { date: dateStr, time: '' } : null;
      return {
        date: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }),
        time: d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
      };
    } catch {
      return null;
    }
  };

  // Helper for relative time (e.g. 5m ago, 2h ago, Yesterday)
  const formatRelativeTime = (dateStr?: any) => {
    return formatRelativeTimeUtil(dateStr, 'Never');
  };

  // Summary Metrics computed from real Firestore data
  const summaryMetrics = useMemo(() => {
    const total = users.length;
    const active = users.filter((u) => u.status === 'active').length;
    const inactive = users.filter((u) => u.status === 'inactive').length;
    const online = users.filter((u) => isStaffOnline(u)).length;
    const withPortalAccess = users.filter((u) => u.status === 'active' && getAccessibleModulesCount(u) > 0).length;

    return {
      total,
      active,
      inactive,
      online,
      withPortalAccess
    };
  }, [users, currentUser]);

  // Filtered Users List
  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      // Search
      const search = searchQuery.toLowerCase().trim();
      const matchesSearch = 
        !search ||
        (u.displayName || '').toLowerCase().includes(search) ||
        (u.email || '').toLowerCase().includes(search) ||
        (u.phone && u.phone.includes(search));

      // Role Filter
      const matchesRole = roleFilter === 'ALL' || u.role === roleFilter;

      // Status Filter
      const matchesStatus = statusFilter === 'ALL' || u.status === statusFilter;

      // Online/Offline Filter
      const isOnline = isStaffOnline(u);
      const matchesOnline = 
        onlineFilter === 'ALL' ||
        (onlineFilter === 'ONLINE' && isOnline) ||
        (onlineFilter === 'OFFLINE' && !isOnline);

      // Access Filter
      const modCount = getAccessibleModulesCount(u);
      const matchesAccess = 
        accessFilter === 'ALL' ||
        (accessFilter === 'FULL' && (modCount === 12 || u.role === 'SUPER_ADMIN')) ||
        (accessFilter === 'PARTIAL' && modCount > 0 && modCount < 12 && u.role !== 'SUPER_ADMIN') ||
        (accessFilter === 'NONE' && modCount === 0);

      return matchesSearch && matchesRole && matchesStatus && matchesOnline && matchesAccess;
    });
  }, [users, searchQuery, roleFilter, statusFilter, onlineFilter, accessFilter, currentUser]);

  const hasActiveFilters = searchQuery || roleFilter !== 'ALL' || statusFilter !== 'ALL' || onlineFilter !== 'ALL' || accessFilter !== 'ALL';

  const handleResetFilters = () => {
    setSearchQuery('');
    setRoleFilter('ALL');
    setStatusFilter('ALL');
    setOnlineFilter('ALL');
    setAccessFilter('ALL');
  };

  if (!isSuperAdmin) {
    return <AccessDeniedGuard module="staff" />;
  }

  // Open Add Modal
  const handleOpenAddModal = () => {
    setEditingUser(null);
    setModalError(null);
    setFieldErrors({});
    setShowPassword(false);
    setShowNewPassword(false);
    setShowCustomPermissionsOverride(false);
    setFormData({
      displayName: '',
      email: '',
      phone: '',
      role: 'MANAGER',
      status: 'active',
      permissions: getDefaultPermissionsForRole('MANAGER'),
      customPermissions: false,
      password: '',
      newPassword: ''
    });
    setIsAddEditModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEditModal = (user: AdminUserRecord) => {
    setEditingUser(user);
    setModalError(null);
    setFieldErrors({});
    setShowPassword(false);
    setShowNewPassword(false);
    setShowCustomPermissionsOverride(user.role === 'CUSTOM' || !!user.customPermissions);
    setFormData({
      uid: user.uid,
      displayName: user.displayName,
      email: user.email,
      phone: user.phone || '',
      role: user.role,
      status: user.status,
      permissions: user.permissions || getDefaultPermissionsForRole(user.role),
      customPermissions: user.customPermissions || user.role === 'CUSTOM',
      password: '',
      newPassword: ''
    });
    setIsAddEditModalOpen(true);
  };

  // Open Details Modal
  const handleOpenDetails = (user: AdminUserRecord, tab: 'profile' | 'permissions' | 'activity' = 'profile') => {
    setSelectedUserForDetails(user);
    setDetailsInitialTab(tab);
  };

  // Role Selection Change
  const handleRoleChange = (newRole: AdminRole) => {
    const defaultPerms = getDefaultPermissionsForRole(newRole);
    setFieldErrors((prev) => ({ ...prev, role: undefined }));
    setFormData((prev) => ({
      ...prev,
      role: newRole,
      permissions: newRole === 'CUSTOM' ? prev.permissions : defaultPerms,
      customPermissions: newRole === 'CUSTOM'
    }));
    if (newRole === 'CUSTOM') {
      setShowCustomPermissionsOverride(true);
    }
  };

  // Toggle single permission action
  const handlePermissionToggle = (module: PermissionModule, action: PermissionAction) => {
    setFormData((prev) => {
      const currentMod = prev.permissions[module] || { view: false, create: false, edit: false, delete: false };
      const updated = {
        ...prev.permissions,
        [module]: {
          ...currentMod,
          [action]: !currentMod[action]
        }
      };
      return {
        ...prev,
        role: prev.role === 'SUPER_ADMIN' ? 'SUPER_ADMIN' : 'CUSTOM',
        customPermissions: true,
        permissions: updated
      };
    });
  };

  // Toggle all actions for a module
  const handleToggleAllForModule = (module: PermissionModule, grantAll: boolean) => {
    setFormData((prev) => {
      const updated = {
        ...prev.permissions,
        [module]: {
          view: grantAll,
          create: grantAll,
          edit: grantAll,
          delete: grantAll
        }
      };
      return {
        ...prev,
        role: prev.role === 'SUPER_ADMIN' ? 'SUPER_ADMIN' : 'CUSTOM',
        customPermissions: true,
        permissions: updated
      };
    });
  };

  // Validate form fields
  const validateForm = (): boolean => {
    const errors: { displayName?: string; email?: string; phone?: string; role?: string; password?: string } = {};
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!formData.displayName || !formData.displayName.trim()) {
      errors.displayName = 'Full Name is required.';
    } else if (formData.displayName.trim().length < 2) {
      errors.displayName = 'Full Name must be at least 2 characters.';
    }

    if (!formData.email || !formData.email.trim()) {
      errors.email = 'Email Address is required.';
    } else if (!emailRegex.test(formData.email.trim())) {
      errors.email = 'Please enter a valid email address (e.g. name@homotoz.com).';
    }

    if (!formData.role) {
      errors.role = 'Please select an administrative role.';
    }

    // Password validation for new staff creation
    if (!editingUser) {
      if (!formData.password || !formData.password.trim()) {
        errors.password = 'Temporary password is required for immediate login provisioning.';
      } else if (formData.password.length < 6) {
        errors.password = 'Password must be at least 6 characters long.';
      }
    } else {
      // If editing and optional new password is provided
      if (formData.newPassword && formData.newPassword.length < 6) {
        errors.password = 'New password must be at least 6 characters long.';
      }
    }

    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      setModalError('Please correct the highlighted fields in the Staff Information section.');
      return false;
    }

    return true;
  };

  // Save Staff Record
  const handleSaveStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);

    if (!validateForm()) {
      return;
    }

    setSaveLoading(true);
    try {
      if (editingUser) {
        // Update existing staff profile & permissions via secure backend
        await updateStaffProfileViaBackend({
          targetUid: editingUser.uid,
          displayName: formData.displayName.trim(),
          phone: formData.phone.trim(),
          role: formData.role,
          status: formData.status,
          permissions: formData.permissions,
          customPermissions: formData.customPermissions,
          newPassword: formData.newPassword ? formData.newPassword : undefined
        });
      } else {
        // Create new Firebase Auth user and Firestore admin_users/{authUid} record via secure backend
        await createStaffAccountViaBackend({
          displayName: formData.displayName.trim(),
          email: formData.email.trim().toLowerCase(),
          phone: formData.phone.trim(),
          role: formData.role,
          status: formData.status,
          permissions: formData.permissions,
          customPermissions: formData.customPermissions,
          password: formData.password
        });
      }

      setIsAddEditModalOpen(false);
      setEditingUser(null);
    } catch (err: any) {
      console.error('Error saving staff:', err);
      setModalError(err?.message || 'Failed to save staff record.');
    } finally {
      setSaveLoading(false);
    }
  };

  // Toggle Active / Inactive Status
  const handleToggleStatus = async (user: AdminUserRecord) => {
    if ((user.email || '').toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase()) {
      return;
    }
    const nextStatus = user.status === 'active' ? 'inactive' : 'active';
    setStatusActionLoading(user.uid);
    try {
      await updateStaffStatusViaBackend(user.uid, nextStatus);
      // If modal was open for this user, refresh selected
      if (selectedUserForDetails?.uid === user.uid) {
        setSelectedUserForDetails({ ...selectedUserForDetails, status: nextStatus });
      }
    } catch (err: any) {
      console.error('Error updating status:', err);
      alert(err?.message || 'Failed to update staff status.');
    } finally {
      setStatusActionLoading(null);
    }
  };

  // Delete Staff Member
  const handleDeleteStaff = async () => {
    if (!deleteConfirmUser) return;
    setStatusActionLoading(deleteConfirmUser.uid);
    try {
      await deleteStaffAccountViaBackend(deleteConfirmUser.uid);
      if (selectedUserForDetails?.uid === deleteConfirmUser.uid) {
        setSelectedUserForDetails(null);
      }
      setDeleteConfirmUser(null);
    } catch (err: any) {
      console.error('Error deleting staff:', err);
      alert(err?.message || 'Could not delete staff member.');
    } finally {
      setStatusActionLoading(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900/60 p-6 rounded-2xl border border-slate-800">
        <div>
          <div className="flex items-center gap-2.5 mb-1.5">
            <span className="p-2 rounded-xl bg-rose-500/10 text-rose-400 border border-rose-500/20">
              <ShieldCheck className="w-5 h-5" />
            </span>
            <h1 className="text-2xl font-bold text-white tracking-tight">Staff Management & Directory</h1>
          </div>
          <p className="text-slate-400 text-sm">
            Manage administrative personnel, configure role-based access control (RBAC), and monitor real-time staff activity.
          </p>
        </div>

        <button
          onClick={handleOpenAddModal}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-rose-700 hover:from-rose-500 hover:to-rose-600 text-white font-semibold text-sm transition-all shadow-lg shadow-rose-900/20 border border-rose-500/30 active:scale-95 cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          Add Staff Member
        </button>
      </div>

      {/* 5 Real Firestore SUMMARY CARDS */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {/* Total Staff */}
        <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Staff</span>
            <Users className="w-4 h-4 text-slate-500" />
          </div>
          <div>
            <div className="text-2xl font-bold text-white">{summaryMetrics.total}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">Configured profiles</div>
          </div>
        </div>

        {/* Active Staff */}
        <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800 flex flex-col justify-between">
          <div className="flex items-center justify-between text-emerald-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Active Staff</span>
            <UserCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <div>
            <div className="text-2xl font-bold text-emerald-400">{summaryMetrics.active}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">Authorized for login</div>
          </div>
        </div>

        {/* Inactive Staff */}
        <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800 flex flex-col justify-between">
          <div className="flex items-center justify-between text-rose-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Inactive Staff</span>
            <UserX className="w-4 h-4 text-rose-400" />
          </div>
          <div>
            <div className="text-2xl font-bold text-rose-400">{summaryMetrics.inactive}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">Suspended accounts</div>
          </div>
        </div>

        {/* Online Now */}
        <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800 flex flex-col justify-between">
          <div className="flex items-center justify-between text-cyan-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Online Now</span>
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-cyan-500"></span>
            </span>
          </div>
          <div>
            <div className="text-2xl font-bold text-cyan-400">{summaryMetrics.online}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">Live portal sessions</div>
          </div>
        </div>

        {/* Staff With Portal Access */}
        <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800 flex flex-col justify-between col-span-2 sm:col-span-1">
          <div className="flex items-center justify-between text-amber-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Portal Access</span>
            <Lock className="w-4 h-4 text-amber-400" />
          </div>
          <div>
            <div className="text-2xl font-bold text-amber-400">{summaryMetrics.withPortalAccess}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">Active module grants</div>
          </div>
        </div>
      </div>

      {/* SEARCH AND FILTERS BAR */}
      <div className="flex flex-col gap-3 bg-slate-900/40 p-4 rounded-2xl border border-slate-800">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search staff directory by name, email, or phone number..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-950/70 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-rose-500 transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Quick Filters */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Role Filter */}
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="bg-slate-950/70 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-300 focus:outline-none focus:border-rose-500 transition-colors"
            >
              <option value="ALL">All Roles</option>
              <option value="SUPER_ADMIN">Super Admin</option>
              <option value="OPERATIONS_MANAGER">Operations Manager</option>
              <option value="CATALOG_LEAD">Catalog Lead</option>
              <option value="SUPPORT_STAFF">Support & Dispatch</option>
              <option value="CUSTOM">Custom Role</option>
            </select>

            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-slate-950/70 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-300 focus:outline-none focus:border-rose-500 transition-colors"
            >
              <option value="ALL">All Status</option>
              <option value="active">Active Only</option>
              <option value="inactive">Inactive Only</option>
            </select>

            {/* Online Status Filter */}
            <select
              value={onlineFilter}
              onChange={(e) => setOnlineFilter(e.target.value)}
              className="bg-slate-950/70 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-300 focus:outline-none focus:border-rose-500 transition-colors"
            >
              <option value="ALL">Online Status: All</option>
              <option value="ONLINE">Online Now</option>
              <option value="OFFLINE">Offline</option>
            </select>

            {/* Portal Access Filter */}
            <select
              value={accessFilter}
              onChange={(e) => setAccessFilter(e.target.value)}
              className="bg-slate-950/70 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-300 focus:outline-none focus:border-rose-500 transition-colors"
            >
              <option value="ALL">Access: All</option>
              <option value="FULL">Full Access (12/12)</option>
              <option value="PARTIAL">Partial Access</option>
              <option value="NONE">No Access (0)</option>
            </select>

            {/* Reset Filters */}
            {hasActiveFilters && (
              <button
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors"
                title="Clear all filters"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Filter Results Counter */}
        <div className="flex items-center justify-between text-xs text-slate-400 px-1">
          <span>
            Showing <strong className="text-white">{filteredUsers.length}</strong> of {users.length} staff members
          </span>
          {hasActiveFilters && (
            <span className="text-rose-400 font-medium text-[11px]">
              Filters active
            </span>
          )}
        </div>
      </div>

      {/* 1. PROFESSIONAL STAFF DIRECTORY TABLE */}
      <div className="bg-slate-900/50 rounded-2xl border border-slate-800 overflow-hidden shadow-xl">
        {loading ? (
          <div className="p-16 text-center text-slate-400 flex flex-col items-center justify-center gap-3">
            <RefreshCw className="w-6 h-6 animate-spin text-rose-500" />
            <span className="text-sm font-medium text-slate-300">Loading live staff directory from Firestore...</span>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="p-16 text-center text-slate-400">
            <Users className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <div className="text-white font-medium mb-1">No staff members found</div>
            <p className="text-xs text-slate-500 max-w-sm mx-auto mb-4">
              {hasActiveFilters 
                ? 'No staff members match the active filters or search terms.' 
                : 'Click "Add Staff Member" above to onboard your first administrator.'}
            </p>
            {hasActiveFilters && (
              <button
                onClick={handleResetFilters}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold"
              >
                Clear Filters
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-300">
              <thead className="bg-slate-950/80 text-xs uppercase text-slate-400 font-semibold border-b border-slate-800 tracking-wider">
                <tr>
                  <th className="px-5 py-4">Staff Member</th>
                  <th className="px-4 py-4">Contact</th>
                  <th className="px-4 py-4">Role</th>
                  <th className="px-4 py-4">Portal Access</th>
                  <th className="px-4 py-4">Status</th>
                  <th className="px-4 py-4">Live Status</th>
                  <th className="px-4 py-4">Last Login</th>
                  <th className="px-4 py-4">Last Active</th>
                  <th className="px-4 py-4">Created</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredUsers.map((user) => {
                  const isPrimarySuper = (user.email || '').toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase();
                  const roleDef = ROLE_OPTIONS.find((r) => r.role === user.role) || {
                    label: user.role,
                    badgeColor: 'bg-slate-800 text-slate-300 border-slate-700'
                  };
                  const isOnline = isStaffOnline(user);
                  const accessibleCount = getAccessibleModulesCount(user);
                  const loginTime = formatDateTime(user.lastLoginAt);
                  const createdTime = formatDateTime(user.createdAt);

                  return (
                    <tr 
                      key={user.uid} 
                      className="hover:bg-slate-800/40 transition-colors group"
                    >
                      {/* 1. Staff Name */}
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="relative">
                            <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs uppercase ${
                              isPrimarySuper 
                                ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' 
                                : 'bg-slate-800 text-slate-300 border border-slate-700'
                            }`}>
                              {user.displayName?.charAt(0) || user.email?.charAt(0) || 'U'}
                            </div>
                            <span 
                              className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-slate-900 ${
                                isOnline ? 'bg-emerald-500' : 'bg-slate-600'
                              }`} 
                              title={isOnline ? 'Online Now' : 'Offline'}
                            />
                          </div>

                          <div>
                            <div className="font-semibold text-white flex items-center gap-1.5">
                              <span>{user.displayName}</span>
                              {isPrimarySuper && (
                                <span className="text-[10px] bg-rose-500/20 text-rose-300 border border-rose-500/40 px-1.5 py-0.2 rounded font-bold uppercase tracking-wider">
                                  Owner
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500 font-mono">
                              UID: {(user.uid || user.id || '').length > 14 ? `${(user.uid || user.id || '').slice(0, 12)}...` : (user.uid || user.id || '—')}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* 2. Email & Phone */}
                      <td className="px-4 py-3.5 text-xs">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-1.5 text-slate-300">
                            <Mail className="w-3 h-3 text-slate-500 shrink-0" />
                            <span className="truncate max-w-[170px]" title={user.email}>{user.email}</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-slate-400">
                            <Phone className="w-3 h-3 text-slate-500 shrink-0" />
                            <span>{user.phone || '—'}</span>
                          </div>
                        </div>
                      </td>

                      {/* 3. Role */}
                      <td className="px-4 py-3.5">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${roleDef.badgeColor}`}>
                          <Shield className="w-3 h-3" />
                          {isPrimarySuper ? 'Super Admin' : roleDef.label}
                        </span>
                      </td>

                      {/* 4. Portal Access / Accessible Modules */}
                      <td className="px-4 py-3.5">
                        <div className="text-xs">
                          {isPrimarySuper || user.role === 'SUPER_ADMIN' ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20">
                              Full Access (12/12)
                            </span>
                          ) : (
                            <div className="flex items-center gap-1.5">
                              <span className="font-semibold text-white">{accessibleCount} of 12</span>
                              <span className="text-slate-400 text-[11px]">modules</span>
                              {user.customPermissions && (
                                <span className="text-[10px] bg-amber-500/10 text-amber-400 border border-amber-500/20 px-1 py-0.2 rounded font-medium">
                                  Custom
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </td>

                      {/* 5. Account Status (Active/Inactive) */}
                      <td className="px-4 py-3.5">
                        {isPrimarySuper ? (
                          <span className="inline-flex items-center gap-1 text-xs text-emerald-400 font-semibold">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Permanent Active
                          </span>
                        ) : (
                          <button
                            onClick={() => handleToggleStatus(user)}
                            disabled={statusActionLoading === user.uid}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                              user.status === 'active'
                                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20'
                                : 'bg-rose-500/10 text-rose-400 border-rose-500/20 hover:bg-rose-500/20'
                            }`}
                            title={user.status === 'active' ? 'Click to Deactivate' : 'Click to Activate'}
                          >
                            {statusActionLoading === user.uid ? (
                              <RefreshCw className="w-3 h-3 animate-spin" />
                            ) : user.status === 'active' ? (
                              <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                            ) : (
                              <XCircle className="w-3 h-3 text-rose-400" />
                            )}
                            <span>{user.status === 'active' ? 'Active' : 'Inactive'}</span>
                          </button>
                        )}
                      </td>

                      {/* 6. Online/Offline Live Status */}
                      <td className="px-4 py-3.5">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                          isOnline 
                            ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20' 
                            : 'bg-slate-800/80 text-slate-400 border border-slate-700'
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${isOnline ? 'bg-cyan-400 animate-pulse' : 'bg-slate-500'}`} />
                          {isOnline ? 'Online' : 'Offline'}
                        </span>
                      </td>

                      {/* 7. Last Login */}
                      <td className="px-4 py-3.5 text-xs text-slate-400">
                        {loginTime ? (
                          <div>
                            <div className="text-slate-300 font-medium">{loginTime.date}</div>
                            <div className="text-slate-500 text-[11px]">{loginTime.time}</div>
                          </div>
                        ) : (
                          <span className="text-slate-600 italic">Never signed in</span>
                        )}
                      </td>

                      {/* 8. Last Active */}
                      <td className="px-4 py-3.5 text-xs">
                        <div className="text-slate-300 font-medium">
                          {formatRelativeTime(user.lastActiveAt || user.lastLoginAt)}
                        </div>
                        {user.lastActiveAt && formatDateTime(user.lastActiveAt)?.time && (
                          <div className="text-slate-500 text-[11px]">
                            {formatDateTime(user.lastActiveAt)?.time}
                          </div>
                        )}
                      </td>

                      {/* 9. Created Date */}
                      <td className="px-4 py-3.5 text-xs text-slate-400">
                        {createdTime ? (
                          <span>{createdTime.date}</span>
                        ) : (
                          <span className="text-slate-600">—</span>
                        )}
                      </td>

                      {/* 10. Actions */}
                      <td className="px-5 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {/* View Details */}
                          <button
                            onClick={() => handleOpenDetails(user, 'profile')}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                            title="View Staff Details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          {/* Edit Profile & Role */}
                          <button
                            onClick={() => handleOpenEditModal(user)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-blue-400 hover:bg-blue-500/10 transition-colors"
                            title="Edit Staff Member & Permissions"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>

                          {/* View Activity */}
                          <button
                            onClick={() => handleOpenDetails(user, 'activity')}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                            title="View Audit Trail & Login History"
                          >
                            <Activity className="w-4 h-4" />
                          </button>

                          {/* Delete / Revoke Access (Disabled for Owner) */}
                          {!isPrimarySuper && (
                            <button
                              onClick={() => setDeleteConfirmUser(user)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                              title="Revoke & Delete Staff Account"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* STAFF DETAILS MODAL */}
      {selectedUserForDetails && (
        <StaffDetailsModal
          user={selectedUserForDetails}
          isOnline={isStaffOnline(selectedUserForDetails)}
          initialTab={detailsInitialTab}
          onClose={() => setSelectedUserForDetails(null)}
          onEdit={(user) => {
            setSelectedUserForDetails(null);
            handleOpenEditModal(user);
          }}
          onToggleStatus={(user) => handleToggleStatus(user)}
          onDelete={(user) => {
            setSelectedUserForDetails(null);
            setDeleteConfirmUser(user);
          }}
        />
      )}

      {/* ADD / EDIT STAFF MODAL */}
      {isAddEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-sm overflow-hidden animate-in fade-in duration-200">
          <div className="relative w-full max-w-3xl max-h-[92vh] flex flex-col bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/80 shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-rose-500/10 text-rose-400 border border-rose-500/20">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
                    {editingUser ? 'Edit Staff Member & Permissions' : 'Add New Staff Member'}
                  </h2>
                  <p className="text-xs text-slate-400">
                    Configure staff profile identity, assign operational role template, and set permissions.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsAddEditModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Form Body */}
            <form onSubmit={handleSaveStaff} noValidate className="flex flex-col flex-1 overflow-hidden">
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {/* Global Error Banner */}
                {modalError && (
                  <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center gap-2.5 shadow-sm">
                    <AlertTriangle className="w-4 h-4 flex-shrink-0 text-rose-400" />
                    <span className="font-medium">{modalError}</span>
                  </div>
                )}

                {/* 1. STAFF INFORMATION SECTION (Always prominent at top) */}
                <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-5 space-y-4">
                  <div className="flex items-center gap-2.5 pb-2 border-b border-slate-800/80">
                    <div className="w-6 h-6 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center font-bold text-xs">
                      1
                    </div>
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                        Staff Information
                      </h3>
                      <p className="text-[11px] text-slate-400">
                        Primary identification and Firebase portal authentication credentials
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Full Name */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-200 mb-1.5 flex items-center justify-between">
                        <span>Full Name <span className="text-rose-400 font-bold">*</span></span>
                        {fieldErrors.displayName && (
                          <span className="text-[10px] text-rose-400 font-medium">{fieldErrors.displayName}</span>
                        )}
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Ramesh Sharma"
                        value={formData.displayName}
                        onChange={(e) => {
                          setFormData({ ...formData, displayName: e.target.value });
                          if (fieldErrors.displayName) setFieldErrors({ ...fieldErrors, displayName: undefined });
                        }}
                        className={`w-full bg-slate-900 border rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none transition-colors ${
                          fieldErrors.displayName 
                            ? 'border-rose-500 focus:border-rose-400 focus:ring-1 focus:ring-rose-500/30' 
                            : 'border-slate-800 focus:border-rose-500'
                        }`}
                      />
                    </div>

                    {/* Email Address */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-200 mb-1.5 flex items-center justify-between">
                        <span>Email Address (Firebase Login) <span className="text-rose-400 font-bold">*</span></span>
                        {fieldErrors.email && (
                          <span className="text-[10px] text-rose-400 font-medium">{fieldErrors.email}</span>
                        )}
                      </label>
                      <input
                        type="email"
                        disabled={(editingUser?.email || '').toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase()}
                        placeholder="e.g. support@homotoz.com"
                        value={formData.email}
                        onChange={(e) => {
                          setFormData({ ...formData, email: e.target.value });
                          if (fieldErrors.email) setFieldErrors({ ...fieldErrors, email: undefined });
                        }}
                        className={`w-full bg-slate-900 border rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none transition-colors disabled:opacity-60 ${
                          fieldErrors.email 
                            ? 'border-rose-500 focus:border-rose-400 focus:ring-1 focus:ring-rose-500/30' 
                            : 'border-slate-800 focus:border-rose-500'
                        }`}
                      />
                      <p className="text-[10px] text-slate-500 mt-1">Used to authenticate at the Homotoz Admin portal.</p>
                    </div>

                    {/* Contact Phone */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                        Contact Phone <span className="text-slate-500 font-normal">(Optional)</span>
                      </label>
                      <input
                        type="tel"
                        placeholder="e.g. +91 98765 43210"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-rose-500 transition-colors"
                      />
                    </div>

                    {/* Account Status */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                        Account Status <span className="text-rose-400 font-bold">*</span>
                      </label>
                      <select
                        disabled={(editingUser?.email || '').toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase()}
                        value={formData.status}
                        onChange={(e) => setFormData({ ...formData, status: e.target.value as 'active' | 'inactive' })}
                        className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-rose-500 transition-colors disabled:opacity-60"
                      >
                        <option value="active">Active (Access Allowed)</option>
                        <option value="inactive">Inactive (Access Suspended)</option>
                      </select>
                      <p className="text-[10px] text-slate-500 mt-1">
                        {formData.status === 'active' ? 'Staff member can log in.' : 'Staff login is blocked immediately.'}
                      </p>
                    </div>

                    {/* Temporary Password / Login Credential Provisioning */}
                    <div className="sm:col-span-2 pt-2 border-t border-slate-800/80">
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="block text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                          <Key className="w-3.5 h-3.5 text-amber-400" />
                          <span>
                            {editingUser ? 'Reset / Update Password (Optional)' : 'Temporary Password (Firebase Auth)'}
                            {!editingUser && <span className="text-rose-400 font-bold ml-1">*</span>}
                          </span>
                        </label>
                        <button
                          type="button"
                          onClick={generateSecurePassword}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-400 hover:text-blue-300 transition-colors px-2 py-0.5 rounded bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/20"
                        >
                          <Sparkles className="w-3 h-3" />
                          <span>Generate Strong Password</span>
                        </button>
                      </div>

                      <div className="relative">
                        <input
                          type={editingUser ? (showNewPassword ? 'text' : 'password') : (showPassword ? 'text' : 'password')}
                          placeholder={editingUser ? 'Enter new password to reset, or leave blank to keep unchanged' : 'Min 6 characters for immediate staff login'}
                          value={editingUser ? formData.newPassword : formData.password}
                          onChange={(e) => {
                            if (editingUser) {
                              setFormData({ ...formData, newPassword: e.target.value });
                            } else {
                              setFormData({ ...formData, password: e.target.value });
                            }
                            if (fieldErrors.password) setFieldErrors({ ...fieldErrors, password: undefined });
                          }}
                          className={`w-full bg-slate-900 border rounded-xl pl-3.5 pr-10 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none transition-colors font-mono ${
                            fieldErrors.password 
                              ? 'border-rose-500 focus:border-rose-400 focus:ring-1 focus:ring-rose-500/30' 
                              : 'border-slate-800 focus:border-rose-500'
                          }`}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (editingUser) {
                              setShowNewPassword(!showNewPassword);
                            } else {
                              setShowPassword(!showPassword);
                            }
                          }}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 p-1"
                          title={showPassword ? 'Hide password' : 'Show password'}
                        >
                          {(editingUser ? showNewPassword : showPassword) ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>

                      {fieldErrors.password && (
                        <p className="text-[10px] text-rose-400 font-medium mt-1">{fieldErrors.password}</p>
                      )}

                      <div className="mt-2 p-2.5 rounded-lg bg-slate-900/60 border border-slate-800/80 flex items-start gap-2">
                        <Lock className="w-3.5 h-3.5 text-slate-400 flex-shrink-0 mt-0.5" />
                        <p className="text-[11px] text-slate-400 leading-relaxed">
                          {editingUser
                            ? 'Updating password securely changes the staff member’s Firebase Authentication credentials.'
                            : 'This creates an immediate Firebase Authentication account. The staff member can log into the Homotoz Admin portal immediately. Passwords are never saved in plain-text Firestore documents or audit logs.'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 2. ROLE PRESET SELECTION */}
                <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-5 space-y-3">
                  <div className="flex items-center gap-2.5 pb-2 border-b border-slate-800/80">
                    <div className="w-6 h-6 rounded-lg bg-rose-500/10 text-rose-400 flex items-center justify-center font-bold text-xs">
                      2
                    </div>
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                        Administrative Role Preset <span className="text-rose-400 font-bold">*</span>
                      </h3>
                      <p className="text-[11px] text-slate-400">
                        Choose an operational role template with predefined permission sets
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-1">
                    {ROLE_OPTIONS.map((opt) => {
                      const isSelected = formData.role === opt.role;

                      return (
                        <button
                          key={opt.role}
                          type="button"
                          onClick={() => handleRoleChange(opt.role)}
                          className={`p-3 rounded-xl text-left border transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-rose-500/10 border-rose-500 shadow-sm ring-1 ring-rose-500/40'
                              : 'bg-slate-900/80 border-slate-800 hover:border-slate-700 hover:bg-slate-900'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className={`text-xs font-bold ${isSelected ? 'text-rose-400' : 'text-slate-200'}`}>
                              {opt.label}
                            </span>
                            {isSelected && (
                              <span className="w-4 h-4 rounded-full bg-rose-500 flex items-center justify-center text-white">
                                <Check className="w-2.5 h-2.5 stroke-[3]" />
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-400 leading-snug">
                            {opt.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  {/* Preset Info Callout */}
                  {formData.role !== 'CUSTOM' && formData.role !== 'SUPER_ADMIN' && (
                    <div className="mt-2 p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2 text-slate-300">
                        <Shield className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span>Preset permissions active. Standard rights assigned automatically.</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setShowCustomPermissionsOverride(!showCustomPermissionsOverride);
                        }}
                        className="text-xs text-rose-400 hover:text-rose-300 font-semibold underline shrink-0 ml-3"
                      >
                        {showCustomPermissionsOverride ? 'Hide Granular Matrix' : 'Customize Permissions'}
                      </button>
                    </div>
                  )}
                </div>

                {/* 3. GRANULAR PERMISSIONS MATRIX */}
                {(formData.role === 'CUSTOM' || showCustomPermissionsOverride) && (
                  <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-5 space-y-3">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-800/80">
                      <div className="flex items-center gap-2.5">
                        <div className="w-6 h-6 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center font-bold text-xs">
                          3
                        </div>
                        <div>
                          <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                            Granular Module Permissions
                          </h3>
                          <p className="text-[11px] text-slate-400">
                            Fine-tune individual View, Create, Edit, and Delete actions across all 12 modules
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="divide-y divide-slate-800/80 max-h-72 overflow-y-auto pr-1">
                      {ALL_PERMISSION_MODULES.map((modKey) => {
                        const modInfo = MODULE_DISPLAY_NAMES[modKey];
                        const currentPerm = formData.permissions[modKey] || { view: false, create: false, edit: false, delete: false };
                        const isSuper = formData.role === 'SUPER_ADMIN';
                        const allChecked = currentPerm.view && currentPerm.create && currentPerm.edit && currentPerm.delete;

                        return (
                          <div key={modKey} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div className="min-w-[180px]">
                              <div className="text-xs font-semibold text-slate-200">{modInfo.label}</div>
                              <div className="text-[10px] text-slate-500">{modInfo.description}</div>
                            </div>

                            <div className="flex items-center gap-4 text-xs">
                              {(['view', 'create', 'edit', 'delete'] as PermissionAction[]).map((act) => (
                                <label
                                  key={act}
                                  className={`flex items-center gap-1.5 text-[11px] capitalize cursor-pointer select-none ${
                                    isSuper ? 'opacity-50 cursor-not-allowed text-slate-500' : 'text-slate-300'
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    disabled={isSuper}
                                    checked={isSuper ? true : !!currentPerm[act]}
                                    onChange={() => handlePermissionToggle(modKey, act)}
                                    className="rounded bg-slate-900 border-slate-700 text-rose-600 focus:ring-rose-500/20"
                                  />
                                  {act}
                                </label>
                              ))}

                              {!isSuper && (
                                <button
                                  type="button"
                                  onClick={() => handleToggleAllForModule(modKey, !allChecked)}
                                  className="text-[10px] text-rose-400 hover:text-rose-300 underline ml-2"
                                >
                                  {allChecked ? 'Clear' : 'All'}
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-between px-6 py-4 border-t border-slate-800 bg-slate-950/80 shrink-0">
                <p className="text-[11px] text-slate-400 hidden sm:block">
                  All staff changes are automatically logged in the immutable audit trail.
                </p>
                <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
                  <button
                    type="button"
                    onClick={() => setIsAddEditModalOpen(false)}
                    className="px-4 py-2.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 text-xs font-semibold transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saveLoading}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-rose-700 hover:from-rose-500 hover:to-rose-600 text-white text-xs font-bold transition-all shadow-lg shadow-rose-900/20 disabled:opacity-50 cursor-pointer"
                  >
                    {saveLoading && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                    {editingUser ? 'Save Permissions & Changes' : 'Create Staff Member'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deleteConfirmUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div>
              <h3 className="text-base font-bold text-white mb-1">Revoke Staff Access?</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Are you sure you want to delete and revoke administrative access for{' '}
                <span className="font-semibold text-white">{deleteConfirmUser.displayName}</span> ({deleteConfirmUser.email})?
                This action is permanently logged to the system audit trail. Historical audit events will remain preserved.
              </p>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setDeleteConfirmUser(null)}
                className="px-4 py-2 rounded-xl text-slate-400 hover:text-white text-xs font-medium"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteStaff}
                disabled={statusActionLoading === deleteConfirmUser.uid}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-colors shadow-lg shadow-rose-900/20"
              >
                {statusActionLoading === deleteConfirmUser.uid ? 'Revoking...' : 'Revoke Access'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
