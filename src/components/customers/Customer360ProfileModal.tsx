import React, { useState, useMemo } from 'react';
import { Customer, Order, Payment, ServiceComplaintRequest, CustomerActivity, CustomerAccountStatus, AMCSubscription, AMCVisit } from '../../types';
import { useAdminData } from '../../context/AdminDataContext';
import { Badge } from '../common/Badge';
import { formatAnyDateTime, formatAnyDate } from '../../utils/dateUtils';
import { CustomerLedgerModal } from '../ledger/CustomerLedgerModal';
import { RecordPaymentModal } from '../ledger/RecordPaymentModal';
import { CreateAMCSubscriptionModal } from '../amc/CreateAMCSubscriptionModal';
import { RenewAMCSubscriptionModal } from '../amc/RenewAMCSubscriptionModal';
import { ScheduleAMCVisitModal } from '../amc/ScheduleAMCVisitModal';
import { CompleteAMCVisitModal } from '../amc/CompleteAMCVisitModal';
import {
  X,
  User,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Clock,
  ShieldCheck,
  Smartphone,
  Copy,
  Check,
  ShoppingBag,
  CreditCard,
  AlertCircle,
  Activity,
  FileText,
  MessageSquare,
  ExternalLink,
  Save,
  CheckCircle2,
  Lock,
  ChevronRight,
  Info,
  FileSpreadsheet,
  Plus,
  RefreshCw,
  CalendarPlus,
  Wrench
} from 'lucide-react';

interface Customer360ProfileModalProps {
  customer: Customer | null;
  isOpen: boolean;
  onClose: () => void;
  orders: Order[];
  payments: Payment[];
  serviceComplaints: ServiceComplaintRequest[];
  customerActivities: CustomerActivity[];
  onUpdateStatus: (customerId: string, status: CustomerAccountStatus) => Promise<void>;
  onUpdateNotes: (customerId: string, notes: string) => Promise<void>;
  onOpenOrder: (orderId: string) => void;
}

export const Customer360ProfileModal: React.FC<Customer360ProfileModalProps> = ({
  customer,
  isOpen,
  onClose,
  orders,
  payments,
  serviceComplaints,
  customerActivities,
  onUpdateStatus,
  onUpdateNotes,
  onOpenOrder
}) => {
  const { 
    amcSubscriptions = [], 
    amcVisits = [], 
    amcPlans = [], 
    technicians = [],
    createAMCSubscription,
    renewAMCSubscription,
    scheduleAMCVisit,
    completeAMCVisit,
    cancelAMCSubscription,
    activateAMCSubscription
  } = useAdminData();

  const [activeTab, setActiveTab] = useState<'overview' | 'orders' | 'payments' | 'amc' | 'complaints' | 'activity'>('overview');
  const [copiedUid, setCopiedUid] = useState(false);
  const [copiedPhone, setCopiedPhone] = useState(false);
  const [adminNotes, setAdminNotes] = useState('');
  const [isSavingNotes, setIsSavingNotes] = useState(false);
  const [statusDropdownOpen, setStatusDropdownOpen] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [isLedgerModalOpen, setIsLedgerModalOpen] = useState(false);
  const [isRecordPaymentOpen, setIsRecordPaymentOpen] = useState(false);

  // AMC Modal States inside Customer 360
  const [isCreateAMCOpen, setIsCreateAMCOpen] = useState(false);
  const [isRenewAMCOpen, setIsRenewAMCOpen] = useState(false);
  const [selectedAMCForRenew, setSelectedAMCForRenew] = useState<AMCSubscription | null>(null);
  const [isScheduleAMCOpen, setIsScheduleAMCOpen] = useState(false);
  const [selectedAMCForSchedule, setSelectedAMCForSchedule] = useState<AMCSubscription | null>(null);
  const [isCompleteAMCOpen, setIsCompleteAMCOpen] = useState(false);
  const [selectedVisitForComplete, setSelectedVisitForComplete] = useState<AMCVisit | null>(null);

  // Sync admin notes when customer changes
  React.useEffect(() => {
    if (customer) {
      setAdminNotes(customer.notes || '');
      setStatusDropdownOpen(false);
    }
  }, [customer]);

  if (!isOpen || !customer) return null;

  const canonicalUid = customer.uid || customer.userId || customer.id;
  const canonicalPhone = customer.phoneNumber || customer.phone || '';
  const canonicalName = customer.fullName || customer.name || 'Customer';

  // Normalize phone for comparison
  const cleanPhone = canonicalPhone.replace(/\D/g, '').slice(-10);

  // Filter real matching orders
  const customerOrders = orders.filter((o) => {
    if (o.customerId && (o.customerId === canonicalUid || o.customerId === customer.id)) return true;
    if (cleanPhone && o.customerPhone && o.customerPhone.replace(/\D/g, '').endsWith(cleanPhone)) return true;
    if (customer.fullName && o.customerName && o.customerName.toLowerCase() === customer.fullName.toLowerCase()) return true;
    return false;
  }).sort((a, b) => new Date(b.bookingDate).getTime() - new Date(a.bookingDate).getTime());

  // Filter matching payments
  const customerPayments = payments.filter((p) => {
    const isMatchingOrder = customerOrders.some((o) => o.id === p.orderId);
    if (isMatchingOrder) return true;
    if (cleanPhone && p.customerPhone && p.customerPhone.replace(/\D/g, '').endsWith(cleanPhone)) return true;
    if (customer.fullName && p.customerName && p.customerName.toLowerCase() === customer.fullName.toLowerCase()) return true;
    return false;
  }).sort((a, b) => new Date(b.paymentDate).getTime() - new Date(a.paymentDate).getTime());

  // Filter matching complaints
  const customerComplaints = serviceComplaints.filter((c) => {
    if (c.customerId && (c.customerId === canonicalUid || c.customerId === customer.id)) return true;
    if (cleanPhone && c.customerPhone && c.customerPhone.replace(/\D/g, '').endsWith(cleanPhone)) return true;
    if (customer.fullName && c.customerName && c.customerName.toLowerCase() === customer.fullName.toLowerCase()) return true;
    return false;
  }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  // Filter matching activity
  const customerActivityList = customerActivities.filter((act) => {
    if (act.customerId && (act.customerId === canonicalUid || act.customerId === customer.id)) return true;
    if (cleanPhone && act.customerPhone && act.customerPhone.replace(/\D/g, '').endsWith(cleanPhone)) return true;
    return false;
  }).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  // Filter matching AMC Subscriptions
  const customerAMCs = amcSubscriptions.filter((sub) => {
    if (sub.customerId && (sub.customerId === canonicalUid || sub.customerId === customer.id)) return true;
    if (cleanPhone && sub.customerPhone && sub.customerPhone.replace(/\D/g, '').endsWith(cleanPhone)) return true;
    if (customer.fullName && sub.customerName && sub.customerName.toLowerCase() === customer.fullName.toLowerCase()) return true;
    return false;
  }).sort((a, b) => new Date(b.startDate || '').getTime() - new Date(a.startDate || '').getTime());

  // Filter matching AMC visits
  const customerAMCVisits = amcVisits.filter((v) => {
    if (customerAMCs.some((c) => c.id === v.subscriptionId || c.subscriptionNumber === v.subscriptionNumber)) return true;
    if (v.customerId && (v.customerId === canonicalUid || v.customerId === customer.id)) return true;
    if (cleanPhone && v.customerPhone && v.customerPhone.replace(/\D/g, '').endsWith(cleanPhone)) return true;
    return false;
  }).sort((a, b) => new Date(b.scheduledDate || '').getTime() - new Date(a.scheduledDate || '').getTime());

  // Financial calculations
  const totalOrderValue = customerOrders.reduce((sum, o) => sum + (o.finalAmount || o.totalAmount || 0), 0);
  const totalPaid = customerOrders.reduce((sum, o) => sum + (o.advancePaid || o.totalReceived || 0), 0);
  const balanceDue = Math.max(0, totalOrderValue - totalPaid);

  const completedOrders = customerOrders.filter((o) => o.status === 'Completed').length;
  const inProgressOrders = customerOrders.filter(
    (o) => o.status === 'In Progress' || o.status === 'Technician Assigned' || o.status === 'Confirmed'
  ).length;

  const handleCopyUid = () => {
    navigator.clipboard.writeText(canonicalUid);
    setCopiedUid(true);
    setTimeout(() => setCopiedUid(false), 2000);
  };

  const handleCopyPhone = () => {
    navigator.clipboard.writeText(canonicalPhone);
    setCopiedPhone(true);
    setTimeout(() => setCopiedPhone(false), 2000);
  };

  const handleSaveNotes = async () => {
    setIsSavingNotes(true);
    try {
      await onUpdateNotes(canonicalUid, adminNotes);
    } finally {
      setIsSavingNotes(false);
    }
  };

  const handleChangeStatus = async (newStatus: CustomerAccountStatus) => {
    setIsUpdatingStatus(true);
    setStatusDropdownOpen(false);
    try {
      await onUpdateStatus(canonicalUid, newStatus);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const formatTimestamp = (dateStr?: any) => {
    return formatAnyDateTime(dateStr, 'Not recorded');
  };

  const currentStatus = customer.accountStatus || customer.status || 'Active';

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 animate-in fade-in duration-150">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div
        className="relative w-full max-w-5xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden z-10 my-4 flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* MODAL HEADER */}
        <div className="bg-slate-900 text-white px-6 py-5 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white text-xl font-bold shadow-md ring-2 ring-white/10 shrink-0">
              {canonicalName ? canonicalName.charAt(0).toUpperCase() : <User className="w-7 h-7" />}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-bold text-white tracking-tight">{canonicalName}</h2>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Firebase OTP Auth
                </span>
                {/* Status Dropdown */}
                <div className="relative">
                  <button
                    onClick={() => setStatusDropdownOpen(!statusDropdownOpen)}
                    disabled={isUpdatingStatus}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                      currentStatus === 'Active'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/30'
                        : currentStatus === 'Blocked'
                        ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40 hover:bg-rose-500/30'
                        : 'bg-slate-500/20 text-slate-300 border border-slate-500/40 hover:bg-slate-500/30'
                    }`}
                  >
                    <span>Status: {currentStatus}</span>
                    <span className="text-[10px]">▼</span>
                  </button>

                  {statusDropdownOpen && (
                    <div className="absolute left-0 mt-1.5 w-44 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-50 text-slate-800 animate-in fade-in slide-in-from-top-1">
                      <div className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        Set Account Status
                      </div>
                      <button
                        onClick={() => handleChangeStatus('Active')}
                        className="w-full text-left px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 flex items-center gap-2"
                      >
                        <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                        Active
                      </button>
                      <button
                        onClick={() => handleChangeStatus('Inactive')}
                        className="w-full text-left px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 flex items-center gap-2"
                      >
                        <span className="w-2 h-2 rounded-full bg-slate-400"></span>
                        Inactive
                      </button>
                      <button
                        onClick={() => handleChangeStatus('Blocked')}
                        className="w-full text-left px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 flex items-center gap-2 border-t border-slate-100"
                      >
                        <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                        Blocked
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* UID & Contacts Subline */}
              <div className="flex flex-wrap items-center gap-y-1 gap-x-4 mt-1 text-xs text-slate-300">
                <div className="flex items-center gap-1">
                  <span className="text-slate-400">UID:</span>
                  <span className="font-mono text-slate-200">{canonicalUid}</span>
                  <button
                    onClick={handleCopyUid}
                    title="Copy Firebase UID"
                    className="p-1 hover:bg-white/10 rounded text-slate-400 hover:text-white transition-colors"
                  >
                    {copiedUid ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>

                {canonicalPhone && (
                  <div className="flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-blue-400" />
                    <span className="font-medium text-slate-200">{canonicalPhone}</span>
                    <button
                      onClick={handleCopyPhone}
                      title="Copy Phone"
                      className="p-1 hover:bg-white/10 rounded text-slate-400 hover:text-white transition-colors"
                    >
                      {copiedPhone ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                    <a
                      href={`https://wa.me/${cleanPhone}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-600/30 text-emerald-300 hover:bg-emerald-600/50 text-[10px] font-medium"
                    >
                      WhatsApp
                    </a>
                  </div>
                )}

                {customer.email && (
                  <div className="flex items-center gap-1 text-slate-300">
                    <Mail className="w-3.5 h-3.5 text-slate-400" />
                    <span>{customer.email}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-center">
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition-colors"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* METADATA STRIP */}
        <div className="bg-slate-50 px-6 py-3 border-b border-slate-200 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 text-xs">
          <div>
            <span className="text-slate-400 font-medium block">Joined Date</span>
            <span className="text-slate-800 font-semibold">{formatTimestamp(customer.createdAt || customer.registeredDate)}</span>
          </div>
          <div>
            <span className="text-slate-400 font-medium block">Last Login</span>
            <span className="text-slate-800 font-semibold">{formatTimestamp(customer.lastLoginAt)}</span>
          </div>
          <div>
            <span className="text-slate-400 font-medium block">Last Active</span>
            <span className="text-slate-800 font-semibold">{formatTimestamp(customer.lastActiveAt)}</span>
          </div>
          <div>
            <span className="text-slate-400 font-medium block">Device Platform</span>
            <span className="text-slate-800 font-semibold inline-flex items-center gap-1">
              <Smartphone className="w-3.5 h-3.5 text-slate-500" />
              {customer.devicePlatform || 'Android'}
            </span>
          </div>
          <div>
            <span className="text-slate-400 font-medium block">App Version</span>
            <span className="text-slate-800 font-semibold">{customer.appVersion || 'v1.0.0'}</span>
          </div>
          <div>
            <span className="text-slate-400 font-medium block">Login Region</span>
            <span className="text-slate-800 font-semibold truncate block" title={customer.loginRegion || customer.city || 'Location not available'}>
              {customer.loginRegion || customer.city || 'Location not available'}
            </span>
          </div>
        </div>

        {/* TOP KPI ROW */}
        <div className="px-6 py-4 grid grid-cols-2 sm:grid-cols-5 gap-3 border-b border-slate-100 bg-white">
          <div className="p-3 rounded-xl bg-blue-50/60 border border-blue-100">
            <span className="text-[11px] font-semibold text-blue-700 uppercase tracking-wider block">Total Orders</span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-xl font-bold text-blue-900">{customerOrders.length}</span>
              <span className="text-[11px] text-blue-600 font-medium">
                ({completedOrders} done{inProgressOrders > 0 ? `, ${inProgressOrders} active` : ''})
              </span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-100">
            <span className="text-[11px] font-semibold text-emerald-700 uppercase tracking-wider block">Order Value</span>
            <span className="text-xl font-bold text-emerald-900 mt-1 block">₹{Number(totalOrderValue || 0).toLocaleString('en-IN')}</span>
          </div>

          <div className="p-3 rounded-xl bg-indigo-50/60 border border-indigo-100">
            <span className="text-[11px] font-semibold text-indigo-700 uppercase tracking-wider block">Total Paid</span>
            <span className="text-xl font-bold text-indigo-900 mt-1 block">₹{Number(totalPaid || 0).toLocaleString('en-IN')}</span>
          </div>

          <div className="p-3 rounded-xl bg-amber-50/60 border border-amber-100">
            <span className="text-[11px] font-semibold text-amber-700 uppercase tracking-wider block">Balance Due</span>
            <span className={`text-xl font-bold mt-1 block ${Number(balanceDue || 0) > 0 ? 'text-amber-900' : 'text-slate-500'}`}>
              ₹{Number(balanceDue || 0).toLocaleString('en-IN')}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-purple-50/60 border border-purple-100 col-span-2 sm:col-span-1">
            <span className="text-[11px] font-semibold text-purple-700 uppercase tracking-wider block">Complaints</span>
            <span className="text-xl font-bold text-purple-900 mt-1 block">{customerComplaints.length}</span>
          </div>
        </div>

        {/* TABS NAVIGATION */}
        <div className="flex items-center gap-1 px-6 border-b border-slate-200 bg-slate-50/70 overflow-x-auto text-xs font-semibold">
          <button
            onClick={() => setActiveTab('overview')}
            className={`py-3 px-4 border-b-2 transition-colors whitespace-nowrap flex items-center gap-2 ${
              activeTab === 'overview'
                ? 'border-blue-600 text-blue-600 bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
            }`}
          >
            <User className="w-4 h-4" />
            Overview
          </button>

          <button
            onClick={() => setActiveTab('orders')}
            className={`py-3 px-4 border-b-2 transition-colors whitespace-nowrap flex items-center gap-2 ${
              activeTab === 'orders'
                ? 'border-blue-600 text-blue-600 bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            Orders ({customerOrders.length})
          </button>

          <button
            onClick={() => setActiveTab('payments')}
            className={`py-3 px-4 border-b-2 transition-colors whitespace-nowrap flex items-center gap-2 ${
              activeTab === 'payments'
                ? 'border-blue-600 text-blue-600 bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
            }`}
          >
            <CreditCard className="w-4 h-4" />
            Payments & Ledger ({customerPayments.length})
          </button>

          <button
            id="tab-customer-360-amc"
            onClick={() => setActiveTab('amc')}
            className={`py-3 px-4 border-b-2 transition-colors whitespace-nowrap flex items-center gap-2 ${
              activeTab === 'amc'
                ? 'border-blue-600 text-blue-600 bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            AMC Contracts ({customerAMCs.length})
          </button>

          <button
            onClick={() => setActiveTab('complaints')}
            className={`py-3 px-4 border-b-2 transition-colors whitespace-nowrap flex items-center gap-2 ${
              activeTab === 'complaints'
                ? 'border-blue-600 text-blue-600 bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
            }`}
          >
            <AlertCircle className="w-4 h-4" />
            Complaints ({customerComplaints.length})
          </button>

          <button
            onClick={() => setActiveTab('activity')}
            className={`py-3 px-4 border-b-2 transition-colors whitespace-nowrap flex items-center gap-2 ${
              activeTab === 'activity'
                ? 'border-blue-600 text-blue-600 bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
            }`}
          >
            <Activity className="w-4 h-4" />
            Activity Timeline ({customerActivityList.length})
          </button>
        </div>

        {/* TAB CONTENTS (Scrollable body) */}
        <div className="p-6 overflow-y-auto flex-1 bg-slate-50/40">
          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Contact & Profile Card */}
                <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs">
                  <h3 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
                    <User className="w-4 h-4 text-blue-600" />
                    Customer Details
                  </h3>
                  <dl className="grid grid-cols-2 gap-4 text-xs">
                    <div>
                      <dt className="text-slate-400 font-medium">Full Name</dt>
                      <dd className="font-semibold text-slate-900 mt-0.5">{canonicalName}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-400 font-medium">Auth Provider</dt>
                      <dd className="font-semibold text-emerald-700 mt-0.5 flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Firebase Phone OTP
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-400 font-medium">Phone Number</dt>
                      <dd className="font-semibold text-slate-900 mt-0.5">{canonicalPhone || '—'}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-400 font-medium">Email Address</dt>
                      <dd className="font-semibold text-slate-900 mt-0.5">{customer.email || 'No email attached'}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-400 font-medium">City / State</dt>
                      <dd className="font-semibold text-slate-900 mt-0.5">
                        {customer.city || customer.state ? `${customer.city || ''}, ${customer.state || ''}` : 'Not provided'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-400 font-medium">Postal Pincode</dt>
                      <dd className="font-semibold text-slate-900 mt-0.5">{customer.pincode || '—'}</dd>
                    </div>
                  </dl>
                </div>

                {/* Address Book */}
                <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs">
                  <h3 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-indigo-600" />
                    Saved Addresses ({customer.addresses?.length || (customer.address ? 1 : 0)})
                  </h3>
                  {customer.addresses && customer.addresses.length > 0 ? (
                    <div className="space-y-3">
                      {customer.addresses.map((addr, idx) => (
                        <div key={addr.id || idx} className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-bold text-slate-800">{addr.type || 'Primary Address'}</span>
                            {addr.isDefault && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-700">
                                Default
                              </span>
                            )}
                          </div>
                          <p className="text-slate-600">
                            {addr.address || addr.addressLine || 'Address details'}
                          </p>
                          {(addr.city || addr.pincode) && (
                            <p className="text-slate-500 mt-1">
                              {[addr.city, addr.state, addr.pincode].filter(Boolean).join(', ')}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : customer.address ? (
                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                      <span className="font-bold text-slate-800 block mb-1">Primary Service Address</span>
                      <p className="text-slate-600">{customer.address}</p>
                      <p className="text-slate-500 mt-1">{[customer.city, customer.state, customer.pincode].filter(Boolean).join(', ')}</p>
                    </div>
                  ) : (
                    <div className="py-6 text-center text-slate-400 text-xs">
                      No saved addresses found. Addresses will be captured when customer books a service.
                    </div>
                  )}
                </div>
              </div>

              {/* Admin Notes Box */}
              <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-amber-600" />
                    Admin Internal Notes
                  </h3>
                  <button
                    onClick={handleSaveNotes}
                    disabled={isSavingNotes}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs disabled:opacity-50 transition-colors"
                  >
                    <Save className="w-3.5 h-3.5" />
                    {isSavingNotes ? 'Saving...' : 'Save Notes'}
                  </button>
                </div>
                <textarea
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Add internal customer remarks, preferences, special instructions, or dispute history..."
                  rows={3}
                  className="w-full text-xs p-3 rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors text-slate-800"
                />
              </div>

              {/* Quick Activity Snippet */}
              {customerActivityList.length > 0 && (
                <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs">
                  <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
                    <Activity className="w-4 h-4 text-purple-600" />
                    Recent Activity
                  </h3>
                  <div className="divide-y divide-slate-100 text-xs">
                    {customerActivityList.slice(0, 4).map((act) => (
                      <div key={act.id} className="py-2.5 flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                          <span className="font-semibold text-slate-800">{act.eventType || act.activityType}</span>
                          <span className="text-slate-500">{act.description}</span>
                        </div>
                        <span className="text-slate-400">{formatTimestamp(act.timestamp)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: ORDERS */}
          {activeTab === 'orders' && (
            <div>
              {customerOrders.length === 0 ? (
                <div className="bg-white rounded-xl p-10 border border-slate-200 text-center">
                  <ShoppingBag className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                  <h4 className="text-sm font-bold text-slate-700">No Orders Placed Yet</h4>
                  <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                    When this customer books a Smart Home CCTV, Door Lock, or security service from the app, orders will appear here in real-time.
                  </p>
                </div>
              ) : (
                <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                        <tr>
                          <th className="px-4 py-3">Order ID</th>
                          <th className="px-4 py-3">Service / Category</th>
                          <th className="px-4 py-3">Booking Date</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3">Amount</th>
                          <th className="px-4 py-3">Paid / Due</th>
                          <th className="px-4 py-3">Technician</th>
                          <th className="px-4 py-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-700">
                        {customerOrders.map((order) => {
                          const itemsSummary = order.items && order.items.length > 0
                            ? order.items.map((i) => `${i.productName || i.name} (x${i.quantity || 1})`).join(', ')
                            : 'Service Booking';

                          return (
                            <tr key={order.id} className="hover:bg-slate-50/70 transition-colors">
                              <td className="px-4 py-3 font-semibold text-blue-600">{order.id}</td>
                              <td className="px-4 py-3">
                                <span className="font-medium text-slate-900 block">{order.category || 'Security'}</span>
                                <span className="text-[11px] text-slate-500 line-clamp-1">{itemsSummary}</span>
                              </td>
                              <td className="px-4 py-3 text-slate-600">{order.bookingDate || '—'}</td>
                              <td className="px-4 py-3">
                                <Badge status={order.status} />
                              </td>
                              <td className="px-4 py-3 font-bold text-slate-900">
                                ₹{(order.finalAmount || order.totalAmount || 0).toLocaleString('en-IN')}
                              </td>
                              <td className="px-4 py-3">
                                <div className="text-[11px]">
                                  <span className="text-emerald-700 font-semibold">₹{Number(order.advancePaid || order.totalReceived || 0).toLocaleString('en-IN')}</span>
                                  {Number(order.balanceAmount || 0) > 0 ? (
                                    <span className="text-amber-700 font-semibold block">Due: ₹{Number(order.balanceAmount || 0).toLocaleString('en-IN')}</span>
                                  ) : null}
                                </div>
                              </td>
                              <td className="px-4 py-3 text-slate-600">
                                {order.technicianName || 'Unassigned'}
                              </td>
                              <td className="px-4 py-3 text-right">
                                <button
                                  onClick={() => {
                                    onClose();
                                    onOpenOrder(order.id);
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-blue-50 text-blue-700 hover:bg-blue-100 font-semibold transition-colors"
                                >
                                  <span>View Order</span>
                                  <ExternalLink className="w-3 h-3" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: PAYMENTS & FINANCIAL LEDGER */}
          {activeTab === 'payments' && (
            <div className="space-y-4">
              {/* Financial Ledger Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-white p-4 rounded-xl border border-slate-200">
                <div className="p-3 bg-slate-50 rounded-lg">
                  <span className="text-slate-500 text-xs block font-medium">Total Billed Across Orders</span>
                  <span className="text-lg font-bold text-slate-900 mt-1 block">₹{Number(totalOrderValue || 0).toLocaleString('en-IN')}</span>
                </div>
                <div className="p-3 bg-emerald-50 rounded-lg">
                  <span className="text-emerald-700 text-xs block font-medium">Total Collected / Advance</span>
                  <span className="text-lg font-bold text-emerald-800 mt-1 block">₹{Number(totalPaid || 0).toLocaleString('en-IN')}</span>
                </div>
                <div className="p-3 bg-amber-50 rounded-lg">
                  <span className="text-amber-800 text-xs block font-medium">Outstanding Balance Due</span>
                  <span className="text-lg font-bold text-amber-900 mt-1 block">₹{Number(balanceDue || 0).toLocaleString('en-IN')}</span>
                </div>
              </div>

              {/* Direct Ledger & Payment Action Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
                <div className="text-xs text-slate-600">
                  <span>Double-entry ledger with automatic order & invoice linking</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsLedgerModalOpen(true)}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>View Full Account Ledger Statement</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsRecordPaymentOpen(true)}
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Record Payment / Adjustment</span>
                  </button>
                </div>
              </div>

              {customerPayments.length === 0 ? (
                <div className="bg-white rounded-xl p-10 border border-slate-200 text-center">
                  <CreditCard className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                  <h4 className="text-sm font-bold text-slate-700">No Payment Records Found</h4>
                  <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                    Payment transactions, UPI receipts, and cash collections recorded for this customer will appear here.
                  </p>
                </div>
              ) : (
                <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                        <tr>
                          <th className="px-4 py-3">Payment ID</th>
                          <th className="px-4 py-3">Order ID</th>
                          <th className="px-4 py-3">Payment Mode</th>
                          <th className="px-4 py-3">Amount</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3">Date</th>
                          <th className="px-4 py-3">Collected By / Ref</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-700">
                        {customerPayments.map((p) => (
                          <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                            <td className="px-4 py-3 font-semibold text-blue-600">{p.id}</td>
                            <td className="px-4 py-3 font-medium text-slate-900">{p.orderId}</td>
                            <td className="px-4 py-3">{p.paymentMethod || p.paymentMode || 'UPI'}</td>
                            <td className="px-4 py-3 font-bold text-emerald-700">
                              ₹{(p.amount ?? p.amountPaid ?? 0).toLocaleString('en-IN')}
                            </td>
                            <td className="px-4 py-3">
                              <Badge status={p.paymentStatus || p.status || 'Paid'} />
                            </td>
                            <td className="px-4 py-3 text-slate-600">{formatAnyDateTime(p.paymentDate || (p as any).createdAt, '—')}</td>
                            <td className="px-4 py-3 text-slate-600">{p.collectedBy || p.referenceNumber || 'System'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: AMC & SUBSCRIPTIONS */}
          {activeTab === 'amc' && (
            <div className="space-y-5">
              {/* Action bar for AMC in Customer 360 */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200">
                <div>
                  <h4 className="text-xs font-bold text-slate-900">AMC Contracts & Service Quota History</h4>
                  <p className="text-[11px] text-slate-500">Track entitlements, visit logs, next routine dates and renewal alerts</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedAMCForSchedule(null);
                      setIsScheduleAMCOpen(true);
                    }}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <CalendarPlus className="w-3.5 h-3.5 text-blue-400" />
                    <span>Schedule AMC Visit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsCreateAMCOpen(true)}
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Create AMC Contract</span>
                  </button>
                </div>
              </div>

              {customerAMCs.length === 0 ? (
                <div className="bg-white rounded-xl p-10 border border-slate-200 text-center">
                  <ShieldCheck className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                  <h4 className="text-sm font-bold text-slate-700">No Active AMC Subscriptions</h4>
                  <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                    This customer does not have any active or past Annual Maintenance Contracts registered.
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsCreateAMCOpen(true)}
                    className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Assign AMC Plan</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Subscription Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {customerAMCs.map((sub) => {
                      const visitsUsed = sub.visitsUsed || 0;
                      const totalVisits = sub.totalVisits || 0;
                      const visitsRemaining = sub.visitsRemaining ?? Math.max(0, totalVisits - visitsUsed);
                      const usagePct = totalVisits > 0 ? Math.round((visitsUsed / totalVisits) * 100) : 0;

                      return (
                        <div key={sub.id} className="bg-white rounded-xl border border-slate-200 p-4 space-y-3 shadow-xs">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-slate-900 text-sm">{sub.planName}</span>
                                <Badge 
                                  variant={
                                    sub.status === 'Active' ? 'success' :
                                    sub.status === 'Draft' ? 'warning' :
                                    sub.status === 'Expired' ? 'secondary' : 'error'
                                  }
                                >
                                  {sub.status}
                                </Badge>
                              </div>
                              <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                                #{sub.subscriptionNumber || sub.id} • {sub.serviceCategory}
                              </div>
                            </div>
                            <div className="text-right">
                              <span className="text-sm font-bold text-slate-900">₹{sub.totalAmount}</span>
                              <span className={`block text-[10px] font-semibold ${sub.paymentStatus === 'Paid' ? 'text-emerald-600' : 'text-amber-600'}`}>
                                {sub.paymentStatus}
                              </span>
                            </div>
                          </div>

                          {/* Quota Progress */}
                          <div className="space-y-1 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                            <div className="flex justify-between text-[11px]">
                              <span className="text-slate-600 font-medium">Visits Entitlement</span>
                              <span className="font-bold text-slate-900">
                                {visitsUsed} / {totalVisits} used ({visitsRemaining} remaining)
                              </span>
                            </div>
                            <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all ${
                                  usagePct >= 100 ? 'bg-rose-500' : usagePct > 60 ? 'bg-amber-500' : 'bg-blue-600'
                                }`}
                                style={{ width: `${Math.min(100, usagePct)}%` }}
                              />
                            </div>
                          </div>

                          {/* Dates Grid */}
                          <div className="grid grid-cols-3 gap-2 text-[10px] text-slate-600">
                            <div className="bg-slate-50 p-1.5 rounded">
                              <span className="text-slate-400 block">Start</span>
                              <span className="font-semibold text-slate-800">{sub.startDate || '—'}</span>
                            </div>
                            <div className="bg-slate-50 p-1.5 rounded">
                              <span className="text-slate-400 block">Expiry</span>
                              <span className="font-semibold text-slate-800">{sub.expiryDate || '—'}</span>
                            </div>
                            <div className="bg-blue-50/70 p-1.5 rounded text-blue-900">
                              <span className="text-blue-500 block">Next Due</span>
                              <span className="font-bold">{sub.nextServiceDue || '—'}</span>
                            </div>
                          </div>

                          {/* Actions */}
                          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                            {sub.status === 'Draft' && (
                              <button
                                type="button"
                                onClick={() => activateAMCSubscription(sub.id)}
                                className="px-2.5 py-1 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors cursor-pointer"
                              >
                                Activate
                              </button>
                            )}
                            {sub.status === 'Active' && visitsRemaining > 0 && (
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedAMCForSchedule(sub);
                                  setIsScheduleAMCOpen(true);
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors cursor-pointer"
                              >
                                <CalendarPlus className="w-3 h-3" />
                                <span>Schedule Visit</span>
                              </button>
                            )}
                            {(sub.status === 'Active' || sub.status === 'Expired') && (
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedAMCForRenew(sub);
                                  setIsRenewAMCOpen(true);
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200 rounded-lg transition-colors cursor-pointer"
                              >
                                <RefreshCw className="w-3 h-3" />
                                <span>Renew</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Visit Logs Table for Customer */}
                  <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
                    <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
                      <h5 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <Wrench className="w-3.5 h-3.5 text-slate-500" />
                        <span>Service Visit Logs ({customerAMCVisits.length})</span>
                      </h5>
                    </div>

                    {customerAMCVisits.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-400">
                        No service visits logged under this customer's contracts yet.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                            <tr>
                              <th className="px-3 py-2.5">Visit #</th>
                              <th className="px-3 py-2.5">Date</th>
                              <th className="px-3 py-2.5">Category</th>
                              <th className="px-3 py-2.5">Technician</th>
                              <th className="px-3 py-2.5">Status</th>
                              <th className="px-3 py-2.5">Notes</th>
                              <th className="px-3 py-2.5 text-right">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 text-slate-700">
                            {customerAMCVisits.map((v) => (
                              <tr key={v.id} className="hover:bg-slate-50/70 transition-colors">
                                <td className="px-3 py-2.5 font-mono font-semibold text-blue-600">
                                  #{v.visitNumber || v.id.slice(-6)}
                                </td>
                                <td className="px-3 py-2.5 whitespace-nowrap">{v.scheduledDate}</td>
                                <td className="px-3 py-2.5">{v.serviceCategory}</td>
                                <td className="px-3 py-2.5 font-medium">{v.technicianName || 'Unassigned'}</td>
                                <td className="px-3 py-2.5">
                                  <Badge
                                    variant={
                                      v.status === 'Completed' ? 'success' :
                                      v.status === 'Assigned' || v.status === 'Scheduled' ? 'info' :
                                      v.status === 'Missed' ? 'error' : 'secondary'
                                    }
                                  >
                                    {v.status}
                                  </Badge>
                                </td>
                                <td className="px-3 py-2.5 max-w-[150px] truncate text-slate-500">{v.notes || '—'}</td>
                                <td className="px-3 py-2.5 text-right">
                                  {v.status !== 'Completed' && v.status !== 'Cancelled' && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSelectedVisitForComplete(v);
                                        setIsCompleteAMCOpen(true);
                                      }}
                                      className="px-2 py-0.5 text-[11px] font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded cursor-pointer"
                                    >
                                      Complete
                                    </button>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 5: COMPLAINTS */}
          {activeTab === 'complaints' && (
            <div>
              {customerComplaints.length === 0 ? (
                <div className="bg-white rounded-xl p-10 border border-slate-200 text-center">
                  <AlertCircle className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                  <h4 className="text-sm font-bold text-slate-700">No Complaints Logged</h4>
                  <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                    This customer has not submitted any service issues or warranty tickets.
                  </p>
                </div>
              ) : (
                <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                        <tr>
                          <th className="px-4 py-3">Ticket ID</th>
                          <th className="px-4 py-3">Service Name</th>
                          <th className="px-4 py-3">Issue Description</th>
                          <th className="px-4 py-3">Urgency</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3">Date</th>
                          <th className="px-4 py-3">Technician</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-700">
                        {customerComplaints.map((c) => (
                          <tr key={c.id} className="hover:bg-slate-50/70 transition-colors">
                            <td className="px-4 py-3 font-semibold text-rose-600">{c.id}</td>
                            <td className="px-4 py-3 font-medium text-slate-900">{c.serviceName}</td>
                            <td className="px-4 py-3 text-slate-600 max-w-xs truncate">{c.issueDescription}</td>
                            <td className="px-4 py-3">
                              <Badge status={c.urgency} />
                            </td>
                            <td className="px-4 py-3">
                              <Badge status={c.status} />
                            </td>
                            <td className="px-4 py-3 text-slate-600">{formatAnyDate(c.date)}</td>
                            <td className="px-4 py-3 text-slate-600">{c.technicianName || 'Unassigned'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 5: ACTIVITY TIMELINE */}
          {activeTab === 'activity' && (
            <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-xs">
              <h3 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
                <Activity className="w-4 h-4 text-blue-600" />
                Customer Real-Time Audit & Session Stream
              </h3>

              {customerActivityList.length === 0 ? (
                <div className="py-8 text-center text-slate-400 text-xs">
                  No recorded activity events for this customer yet.
                </div>
              ) : (
                <div className="relative pl-6 border-l-2 border-slate-200 space-y-6">
                  {customerActivityList.map((act) => {
                    const isLogin = act.eventType === 'LOGIN_SUCCESS' || act.activityType === 'LOGIN_SUCCESS';
                    const isLogout = act.eventType === 'LOGOUT' || act.activityType === 'LOGOUT';
                    const isOrder = act.eventType === 'ORDER_PLACED' || act.activityType === 'ORDER_PLACED';

                    return (
                      <div key={act.id} className="relative group">
                        {/* Dot */}
                        <div
                          className={`absolute -left-[31px] top-0 w-4 h-4 rounded-full border-2 border-white shadow-xs ${
                            isLogin
                              ? 'bg-emerald-500 ring-2 ring-emerald-100'
                              : isLogout
                              ? 'bg-slate-400 ring-2 ring-slate-100'
                              : isOrder
                              ? 'bg-blue-500 ring-2 ring-blue-100'
                              : 'bg-purple-500 ring-2 ring-purple-100'
                          }`}
                        />
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-xs text-slate-900">
                              {act.eventType || act.activityType}
                            </span>
                            {act.devicePlatform && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-600">
                                {act.devicePlatform} {act.appVersion}
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-slate-400 font-mono">
                            {formatTimestamp(act.timestamp)}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 mt-1">
                          {act.description || 'Customer activity event logged.'}
                        </p>
                        {act.metadata && Object.keys(act.metadata).length > 0 && (
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {Object.entries(act.metadata).map(([key, val]) => (
                              <span key={key} className="px-2 py-0.5 rounded text-[10px] bg-slate-100 text-slate-600 font-mono">
                                {key}: {String(val)}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* MODAL FOOTER */}
        <div className="bg-slate-50 px-6 py-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <div className="flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-slate-400" />
            <span>Synced live with Firestore collection <code>/customers/{canonicalUid}</code></span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 font-semibold transition-colors"
          >
            Close
          </button>
        </div>
      </div>

      {/* Embedded Customer Ledger Modal */}
      {isLedgerModalOpen && (
        <CustomerLedgerModal
          isOpen={isLedgerModalOpen}
          onClose={() => setIsLedgerModalOpen(false)}
          customerIdOrPhone={canonicalUid || canonicalPhone}
        />
      )}

      {/* Embedded Record Payment Modal */}
      {isRecordPaymentOpen && (
        <RecordPaymentModal
          isOpen={isRecordPaymentOpen}
          onClose={() => setIsRecordPaymentOpen(false)}
          initialTargetType="CUSTOMER"
          initialCustomerId={canonicalUid || customer.id}
        />
      )}

      {/* Embedded AMC Modals */}
      {isCreateAMCOpen && (
        <CreateAMCSubscriptionModal
          isOpen={isCreateAMCOpen}
          onClose={() => setIsCreateAMCOpen(false)}
          customers={[customer]}
          plans={amcPlans}
          onCreateSubscription={createAMCSubscription}
          preselectedCustomerId={canonicalUid || customer.id}
        />
      )}

      {isRenewAMCOpen && selectedAMCForRenew && (
        <RenewAMCSubscriptionModal
          isOpen={isRenewAMCOpen}
          onClose={() => {
            setIsRenewAMCOpen(false);
            setSelectedAMCForRenew(null);
          }}
          subscription={selectedAMCForRenew}
          plans={amcPlans}
          onRenew={renewAMCSubscription}
        />
      )}

      {isScheduleAMCOpen && (
        <ScheduleAMCVisitModal
          isOpen={isScheduleAMCOpen}
          onClose={() => {
            setIsScheduleAMCOpen(false);
            setSelectedAMCForSchedule(null);
          }}
          subscriptions={customerAMCs}
          technicians={technicians}
          onScheduleVisit={scheduleAMCVisit}
          preselectedSubscription={selectedAMCForSchedule || (customerAMCs.length > 0 ? customerAMCs[0] : null)}
        />
      )}

      {isCompleteAMCOpen && selectedVisitForComplete && (
        <CompleteAMCVisitModal
          isOpen={isCompleteAMCOpen}
          onClose={() => {
            setIsCompleteAMCOpen(false);
            setSelectedVisitForComplete(null);
          }}
          visit={selectedVisitForComplete}
          onComplete={completeAMCVisit}
        />
      )}
    </div>
  );
};
