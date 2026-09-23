import React, { useState, useEffect } from 'react';
import { 
  X, 
  User, 
  Mail, 
  Phone, 
  Shield, 
  ShieldCheck, 
  CheckCircle2, 
  XCircle, 
  Calendar, 
  Clock, 
  Activity, 
  Lock, 
  Key, 
  Check, 
  Edit3, 
  Power, 
  Trash2, 
  RefreshCw, 
  AlertCircle, 
  Eye, 
  EyeOff,
  FileText,
  Radio,
  ExternalLink,
  Info,
  Sparkles,
  Send,
  Copy
} from 'lucide-react';
import { 
  AdminUserRecord, 
  AdminRole, 
  PermissionModule, 
  PermissionAction, 
  AuditLog, 
  AdminActivityLog,
  ModulePermissions
} from '../../types';
import { 
  ALL_PERMISSION_MODULES, 
  MODULE_DISPLAY_NAMES, 
  SUPER_ADMIN_EMAIL 
} from '../../utils/permissionUtils';
import { formatAnyDateTime } from '../../utils/dateUtils';
import { fetchStaffActivityAndAuditLogs } from '../../services/adminManagementService';
import { 
  resetStaffPasswordViaBackend, 
  sendStaffPasswordResetLinkViaBackend 
} from '../../services/adminApiService';

interface StaffDetailsModalProps {
  user: AdminUserRecord;
  isOnline: boolean;
  onClose: () => void;
  onEdit: (user: AdminUserRecord) => void;
  onToggleStatus: (user: AdminUserRecord) => void;
  onDelete: (user: AdminUserRecord) => void;
  initialTab?: 'profile' | 'permissions' | 'activity';
}

export const StaffDetailsModal: React.FC<StaffDetailsModalProps> = ({
  user,
  isOnline,
  onClose,
  onEdit,
  onToggleStatus,
  onDelete,
  initialTab = 'profile'
}) => {
  const [activeTab, setActiveTab] = useState<'profile' | 'permissions' | 'activity'>(initialTab);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [activityLogs, setActivityLogs] = useState<AdminActivityLog[]>([]);
  const [loadingLogs, setLoadingLogs] = useState<boolean>(false);
  const [logsError, setLogsError] = useState<string | null>(null);

  // Password Reset States
  const [newDirectPassword, setNewDirectPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [resetLoading, setResetLoading] = useState<boolean>(false);
  const [resetSuccessMessage, setResetSuccessMessage] = useState<string | null>(null);
  const [resetErrorMessage, setResetErrorMessage] = useState<string | null>(null);
  const [generatedResetLink, setGeneratedResetLink] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);

  const isSuper = user.role === 'SUPER_ADMIN' || user.email.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase();

  useEffect(() => {
    if (activeTab === 'activity') {
      loadLogs();
    }
  }, [activeTab, user.uid, user.email]);

  const loadLogs = async () => {
    setLoadingLogs(true);
    setLogsError(null);
    try {
      const data = await fetchStaffActivityAndAuditLogs(user.uid || user.id, user.email);
      setAuditLogs(data.auditLogs || []);
      setActivityLogs(data.activityLogs || []);
    } catch (err: any) {
      console.warn('Error loading staff audit logs:', err);
      setLogsError('Could not load staff audit history.');
    } finally {
      setLoadingLogs(false);
    }
  };

  const generateRandomPassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%&*';
    let result = '';
    for (let i = 0; i < 10; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setNewDirectPassword(result);
    setShowPassword(true);
    setResetSuccessMessage(null);
    setResetErrorMessage(null);
  };

  const handleDirectPasswordReset = async () => {
    if (!newDirectPassword || newDirectPassword.length < 6) {
      setResetErrorMessage('Password must be at least 6 characters long.');
      return;
    }

    setResetLoading(true);
    setResetSuccessMessage(null);
    setResetErrorMessage(null);
    setGeneratedResetLink(null);

    try {
      const res = await resetStaffPasswordViaBackend({
        targetUid: user.uid,
        newPassword: newDirectPassword
      });
      setResetSuccessMessage(res.message || `Password updated successfully in Firebase Auth for ${user.email}.`);
      setNewDirectPassword('');
      if (activeTab === 'activity') loadLogs();
    } catch (err: any) {
      setResetErrorMessage(err?.message || 'Failed to update staff password.');
    } finally {
      setResetLoading(false);
    }
  };

  const handleSendPasswordResetLink = async () => {
    setResetLoading(true);
    setResetSuccessMessage(null);
    setResetErrorMessage(null);
    setGeneratedResetLink(null);

    try {
      const res = await sendStaffPasswordResetLinkViaBackend({
        email: user.email
      });
      if (res.resetLink) {
        setGeneratedResetLink(res.resetLink);
        setResetSuccessMessage('Password reset link generated securely via Firebase Admin SDK.');
      } else {
        setResetSuccessMessage(res.message || 'Password reset request dispatched successfully.');
      }
      if (activeTab === 'activity') loadLogs();
    } catch (err: any) {
      setResetErrorMessage(err?.message || 'Failed to generate password reset link.');
    } finally {
      setResetLoading(false);
    }
  };

  const handleCopyLink = () => {
    if (generatedResetLink) {
      navigator.clipboard.writeText(generatedResetLink);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 3000);
    }
  };

  const calculateGrantedModulesCount = (): number => {
    if (isSuper) return ALL_PERMISSION_MODULES.length;
    if (!user.permissions) return 0;
    return (Object.values(user.permissions) as ModulePermissions[]).filter(
      (p) => p && (p.view || p.create || p.edit || p.delete)
    ).length;
  };

  const grantedCount = calculateGrantedModulesCount();

  const formatDateTime = (dateStr?: any) => {
    return formatAnyDateTime(dateStr, 'Never / Not Available');
  };

  const getActionBadgeColor = (actionType: string) => {
    switch (actionType) {
      case 'LOGIN':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      case 'LOGOUT':
        return 'bg-slate-700/40 text-slate-400 border-slate-700';
      case 'CREATE':
        return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      case 'UPDATE':
      case 'PERMISSION_CHANGE':
      case 'PASSWORD_RESET':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      case 'STATUS_CHANGE':
        return 'bg-purple-500/10 text-purple-400 border-purple-500/20';
      case 'DELETE':
        return 'bg-rose-500/10 text-rose-400 border-rose-500/20';
      default:
        return 'bg-slate-800 text-slate-300 border-slate-700';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-sm overflow-hidden animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/80 shrink-0">
          <div className="flex items-center gap-3.5">
            <div className={`relative w-11 h-11 rounded-2xl flex items-center justify-center font-bold text-sm uppercase ${
              isSuper 
                ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30 ring-2 ring-rose-500/20' 
                : 'bg-slate-800 text-slate-200 border border-slate-700'
            }`}>
              {user.displayName?.charAt(0) || user.email?.charAt(0) || 'U'}
              {isOnline && (
                <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-slate-950 flex items-center justify-center">
                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                </span>
              )}
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
                  {user.displayName}
                </h2>
                {isSuper ? (
                  <span className="text-[10px] bg-rose-500/20 text-rose-300 border border-rose-500/40 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">
                    Super Admin
                  </span>
                ) : (
                  <span className="text-[10px] bg-slate-800 text-slate-300 border border-slate-700 px-2 py-0.5 rounded-full font-medium">
                    {user.role.replace(/_/g, ' ')}
                  </span>
                )}
                <span className={`inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full font-medium ${
                  isOnline 
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                    : 'bg-slate-800/80 text-slate-400 border border-slate-700'
                }`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${isOnline ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'}`} />
                  {isOnline ? 'Online Now' : 'Offline'}
                </span>
              </div>
              <p className="text-xs text-slate-400 flex items-center gap-2 mt-0.5">
                <span>{user.email}</span>
                {user.phone && <span>• {user.phone}</span>}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                onClose();
                onEdit(user);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white text-xs font-semibold border border-slate-700 transition-colors"
              title="Edit Staff Information & Permissions"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Edit Staff</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-2 px-6 pt-3 pb-0 border-b border-slate-800 bg-slate-950/40 shrink-0">
          <button
            onClick={() => setActiveTab('profile')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
              activeTab === 'profile'
                ? 'border-rose-500 text-rose-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <User className="w-4 h-4" />
            Profile & Account
          </button>

          <button
            onClick={() => setActiveTab('permissions')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
              activeTab === 'permissions'
                ? 'border-rose-500 text-rose-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Shield className="w-4 h-4" />
            Portal Permissions ({grantedCount}/{ALL_PERMISSION_MODULES.length} Modules)
          </button>

          <button
            onClick={() => setActiveTab('activity')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
              activeTab === 'activity'
                ? 'border-rose-500 text-rose-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Activity className="w-4 h-4" />
            Activity & Audit Trail
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">

          {/* TAB 1: PROFILE & ACCOUNT */}
          {activeTab === 'profile' && (
            <div className="space-y-6">
              {/* Quick Summary Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="p-4 rounded-xl bg-slate-950/50 border border-slate-800">
                  <div className="text-[11px] font-medium text-slate-400 uppercase tracking-wider mb-1">Account Status</div>
                  <div className="flex items-center gap-2">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${
                      user.status === 'active' 
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                        : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                    }`}>
                      {user.status === 'active' ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Active
                        </>
                      ) : (
                        <>
                          <XCircle className="w-3.5 h-3.5" />
                          Inactive / Suspended
                        </>
                      )}
                    </span>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-950/50 border border-slate-800">
                  <div className="text-[11px] font-medium text-slate-400 uppercase tracking-wider mb-1">Assigned Role</div>
                  <div className="text-sm font-bold text-white">
                    {user.role.replace(/_/g, ' ')}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    {user.customPermissions ? 'Custom permissions' : 'Preset permissions'}
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-950/50 border border-slate-800">
                  <div className="text-[11px] font-medium text-slate-400 uppercase tracking-wider mb-1">Portal Access Scope</div>
                  <div className="text-sm font-bold text-rose-400">
                    {isSuper ? 'Full System Access' : `${grantedCount} of ${ALL_PERMISSION_MODULES.length} Modules`}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    {user.status === 'active' ? 'Authorized to operate' : 'Access blocked'}
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-950/50 border border-slate-800">
                  <div className="text-[11px] font-medium text-slate-400 uppercase tracking-wider mb-1">Live Connection</div>
                  <div className="flex items-center gap-2">
                    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${isOnline ? 'text-emerald-400' : 'text-slate-400'}`}>
                      <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-400 animate-pulse' : 'bg-slate-600'}`} />
                      {isOnline ? 'Active Online' : 'Currently Offline'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Detailed Information Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Staff Identity */}
                <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-5 space-y-3.5">
                  <div className="flex items-center gap-2 pb-2 border-b border-slate-800">
                    <User className="w-4 h-4 text-blue-400" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                      Identity & Contact Info
                    </h3>
                  </div>

                  <div className="space-y-2.5 text-xs">
                    <div className="flex justify-between py-1 border-b border-slate-800/60">
                      <span className="text-slate-400">Full Name</span>
                      <span className="text-white font-medium">{user.displayName}</span>
                    </div>

                    <div className="flex justify-between py-1 border-b border-slate-800/60">
                      <span className="text-slate-400">Firebase Email</span>
                      <span className="text-white font-medium">{user.email}</span>
                    </div>

                    <div className="flex justify-between py-1 border-b border-slate-800/60">
                      <span className="text-slate-400">Contact Phone</span>
                      <span className="text-white font-medium">{user.phone || 'Not configured'}</span>
                    </div>

                    <div className="flex justify-between py-1 border-b border-slate-800/60">
                      <span className="text-slate-400">Firestore Record UID</span>
                      <span className="text-slate-300 font-mono text-[11px]">{user.uid}</span>
                    </div>

                    <div className="flex justify-between py-1">
                      <span className="text-slate-400">Account Creator</span>
                      <span className="text-slate-300">{user.createdBy || 'Super Admin'}</span>
                    </div>
                  </div>
                </div>

                {/* Session Timestamps */}
                <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-5 space-y-3.5">
                  <div className="flex items-center gap-2 pb-2 border-b border-slate-800">
                    <Clock className="w-4 h-4 text-amber-400" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                      Session & Activity Timestamps
                    </h3>
                  </div>

                  <div className="space-y-2.5 text-xs">
                    <div className="flex justify-between py-1 border-b border-slate-800/60">
                      <span className="text-slate-400">Created Date</span>
                      <span className="text-white font-medium">{formatDateTime(user.createdAt)}</span>
                    </div>

                    <div className="flex justify-between py-1 border-b border-slate-800/60">
                      <span className="text-slate-400">Last Login Event</span>
                      <span className="text-white font-medium">{formatDateTime(user.lastLoginAt)}</span>
                    </div>

                    <div className="flex justify-between py-1 border-b border-slate-800/60">
                      <span className="text-slate-400">Last Active Timestamp</span>
                      <span className="text-white font-medium">{formatDateTime(user.lastActiveAt)}</span>
                    </div>

                    <div className="flex justify-between py-1">
                      <span className="text-slate-400">Last Profile Update</span>
                      <span className="text-white font-medium">{formatDateTime(user.updatedAt)}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Password & Security Management (Super Admin controls for staff) */}
              <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-5 space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                  <div className="flex items-center gap-2">
                    <Key className="w-4 h-4 text-amber-400" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                      Authentication & Password Management
                    </h3>
                  </div>
                  <span className="text-[11px] text-slate-400">Firebase Admin SDK</span>
                </div>

                {resetSuccessMessage && (
                  <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-xs text-emerald-400 flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <div className="flex-1 leading-relaxed">{resetSuccessMessage}</div>
                  </div>
                )}

                {resetErrorMessage && (
                  <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-xs text-rose-400 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <div className="flex-1 leading-relaxed">{resetErrorMessage}</div>
                  </div>
                )}

                {generatedResetLink && (
                  <div className="p-3.5 bg-slate-900 border border-slate-800 rounded-xl space-y-2">
                    <div className="flex items-center justify-between text-xs text-slate-300 font-semibold">
                      <span>Password Reset Link (Copy & share with staff member):</span>
                      <button
                        type="button"
                        onClick={handleCopyLink}
                        className="inline-flex items-center gap-1 text-[11px] text-blue-400 hover:text-blue-300 font-medium px-2 py-0.5 rounded bg-blue-500/10 hover:bg-blue-500/20 transition-colors"
                      >
                        {copiedLink ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedLink ? 'Copied to Clipboard!' : 'Copy Link'}</span>
                      </button>
                    </div>
                    <div className="p-2 bg-slate-950 rounded-lg text-[11px] font-mono text-slate-400 break-all select-all border border-slate-800">
                      {generatedResetLink}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Option 1: Direct Set Password */}
                  <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5 text-blue-400" />
                        Direct Password Reset
                      </span>
                      <button
                        type="button"
                        onClick={generateRandomPassword}
                        className="inline-flex items-center gap-1 text-[10px] text-blue-400 hover:text-blue-300 px-1.5 py-0.5 rounded bg-blue-500/10"
                      >
                        <Sparkles className="w-3 h-3" />
                        Generate
                      </button>
                    </div>

                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Enter new temporary password (min 6)"
                        value={newDirectPassword}
                        onChange={(e) => setNewDirectPassword(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-3 pr-9 py-2 text-xs text-white placeholder-slate-500 font-mono focus:outline-none focus:border-rose-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                      >
                        {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={handleDirectPasswordReset}
                      disabled={resetLoading || !newDirectPassword}
                      className="w-full py-2 px-3 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors shadow-sm"
                    >
                      {resetLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Key className="w-3.5 h-3.5" />}
                      <span>Set New Password Now</span>
                    </button>
                  </div>

                  {/* Option 2: Send Password Reset Link */}
                  <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 flex flex-col justify-between space-y-3">
                    <div>
                      <span className="text-xs font-bold text-white flex items-center gap-1.5 mb-1.5">
                        <Send className="w-3.5 h-3.5 text-emerald-400" />
                        Send Password Reset Link
                      </span>
                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        Generates an official Firebase password reset URL for <strong className="text-slate-300">{user.email}</strong> allowing staff to configure their own secret password.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={handleSendPasswordResetLink}
                      disabled={resetLoading}
                      className="w-full py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-200 hover:text-white text-xs font-semibold flex items-center justify-center gap-1.5 border border-slate-700 transition-colors"
                    >
                      {resetLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                      <span>Generate Reset Link</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Management Controls */}
              <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="text-xs text-slate-400">
                  <span className="font-semibold text-slate-200">Security Control:</span> Changes to staff status or roles are immediately enforced and logged in the immutable audit trail.
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                  {!isSuper && (
                    <>
                      <button
                        onClick={() => onToggleStatus(user)}
                        className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors flex items-center gap-1.5 ${
                          user.status === 'active'
                            ? 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border-rose-500/20'
                            : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border-emerald-500/20'
                        }`}
                      >
                        <Power className="w-3.5 h-3.5" />
                        {user.status === 'active' ? 'Deactivate Staff' : 'Activate Staff'}
                      </button>

                      <button
                        onClick={() => onDelete(user)}
                        className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-rose-500/10 hover:text-rose-400 hover:border-rose-500/30 text-slate-300 text-xs font-semibold border border-slate-700 transition-colors flex items-center gap-1.5"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Revoke Access
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: PERMISSIONS BREAKDOWN */}
          {activeTab === 'permissions' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-4 rounded-xl bg-slate-950/60 border border-slate-800">
                <div>
                  <div className="text-xs font-bold text-white flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    Role Template: <span className="text-rose-400">{user.role.replace(/_/g, ' ')}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {isSuper 
                      ? 'Super Admin retains unrestricted master control across all 12 modules.' 
                      : `Accessible modules: ${grantedCount} of 12 modules configured.`}
                  </p>
                </div>

                <button
                  onClick={() => {
                    onClose();
                    onEdit(user);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-colors shadow-sm"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Edit Permissions Matrix
                </button>
              </div>

              {/* 12-Module Permissions Matrix Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {ALL_PERMISSION_MODULES.map((modKey) => {
                  const modInfo = MODULE_DISPLAY_NAMES[modKey];
                  const perms = isSuper
                    ? { view: true, create: true, edit: true, delete: true }
                    : (user.permissions?.[modKey] || { view: false, create: false, edit: false, delete: false });
                  
                  const hasAny = perms.view || perms.create || perms.edit || perms.delete;
                  const hasAll = perms.view && perms.create && perms.edit && perms.delete;

                  return (
                    <div
                      key={modKey}
                      className={`p-4 rounded-xl border transition-all ${
                        hasAny
                          ? 'bg-slate-950/50 border-slate-800 shadow-sm'
                          : 'bg-slate-950/20 border-slate-900 opacity-60'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="font-semibold text-xs text-white flex items-center gap-2">
                          <span>{modInfo.label}</span>
                          {hasAll && (
                            <span className="text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-1.5 py-0.2 rounded">
                              Full
                            </span>
                          )}
                          {!hasAny && (
                            <span className="text-[10px] bg-slate-800 text-slate-500 border border-slate-800 px-1.5 py-0.2 rounded">
                              No Access
                            </span>
                          )}
                        </div>
                      </div>

                      <p className="text-[11px] text-slate-400 mb-3 leading-snug">
                        {modInfo.description}
                      </p>

                      {/* Action Badges */}
                      <div className="grid grid-cols-4 gap-1.5">
                        {(['view', 'create', 'edit', 'delete'] as PermissionAction[]).map((act) => {
                          const isAllowed = !!perms[act];
                          return (
                            <div
                              key={act}
                              className={`flex items-center justify-center gap-1 py-1 rounded-lg text-[10px] font-semibold uppercase tracking-wider border ${
                                isAllowed
                                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                  : 'bg-slate-900 text-slate-600 border-slate-800/80'
                              }`}
                            >
                              {isAllowed ? (
                                <Check className="w-2.5 h-2.5 stroke-[3]" />
                              ) : (
                                <X className="w-2.5 h-2.5 text-slate-600" />
                              )}
                              <span>{act}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: ACTIVITY & AUDIT TRAIL */}
          {activeTab === 'activity' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 rounded-xl bg-slate-950/60 border border-slate-800">
                <div>
                  <div className="text-xs font-bold text-white flex items-center gap-2">
                    <Activity className="w-4 h-4 text-rose-400" />
                    Live Activity Stream for {user.displayName}
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Real Firestore audit logs and login records associated with {user.email}.
                  </p>
                </div>

                <button
                  onClick={loadLogs}
                  disabled={loadingLogs}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 transition-colors"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingLogs ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
              </div>

              {loadingLogs ? (
                <div className="p-12 text-center text-slate-400 flex items-center justify-center gap-3">
                  <RefreshCw className="w-5 h-5 animate-spin text-rose-500" />
                  Loading Firestore audit events for {user.displayName}...
                </div>
              ) : logsError ? (
                <div className="p-8 text-center text-rose-400 text-xs bg-rose-500/10 border border-rose-500/20 rounded-xl">
                  {logsError}
                </div>
              ) : auditLogs.length === 0 && activityLogs.length === 0 ? (
                <div className="p-12 text-center text-slate-400 bg-slate-950/30 rounded-2xl border border-slate-800">
                  <FileText className="w-10 h-10 text-slate-600 mx-auto mb-2" />
                  <div className="text-white font-medium text-xs">No audit records found yet</div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Activity will automatically appear when this staff member performs operations or signs in.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {/* Unified Activity List */}
                  {auditLogs.map((log) => (
                    <div
                      key={log.id}
                      className="p-3.5 rounded-xl bg-slate-950/50 border border-slate-800 hover:border-slate-700 transition-colors space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${getActionBadgeColor(log.actionType)}`}>
                            {log.actionType}
                          </span>
                          <span className="text-xs font-semibold text-white">
                            {log.module.toUpperCase()}
                          </span>
                        </div>

                        <span className="text-[11px] text-slate-400 font-mono">
                          {formatDateTime(log.timestamp)}
                        </span>
                      </div>

                      <p className="text-xs text-slate-300 leading-relaxed">
                        {log.description}
                      </p>

                      <div className="flex items-center gap-3 text-[10px] text-slate-500 pt-1 border-t border-slate-900">
                        <span>Actor: {log.actorName} ({log.actorEmail})</span>
                        {log.targetName && <span>Target: {log.targetName}</span>}
                        {log.metadata?.userAgent && <span className="hidden sm:inline truncate max-w-xs">{log.metadata.userAgent}</span>}
                      </div>
                    </div>
                  ))}

                  {/* Activity session logs */}
                  {activityLogs.map((act) => (
                    <div
                      key={act.id}
                      className="p-3 rounded-xl bg-slate-950/30 border border-slate-800/80 text-xs flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2">
                        <span className="p-1 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20">
                          <Activity className="w-3.5 h-3.5" />
                        </span>
                        <div>
                          <span className="font-semibold text-slate-200">Session {act.eventType}</span>
                          <span className="text-slate-400 ml-2">by {act.displayName || act.email}</span>
                        </div>
                      </div>
                      <span className="text-[11px] text-slate-400 font-mono">
                        {formatDateTime(act.timestamp)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-slate-800 bg-slate-950/80 shrink-0">
          <div className="text-[11px] text-slate-500">
            HOMOTOZ RBAC & Firestore Security Policy Active
          </div>

          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
