import React, { useState, useMemo, useEffect } from 'react';
import { useAdminData } from '../../context/AdminDataContext';
import { useAuth } from '../../context/AuthContext';
import { Order, OrderStatus, ProductCategory, Payment, PaymentMode, Technician } from '../../types';
import { Modal } from '../common/Modal';
import { Badge } from '../common/Badge';
import { formatAnyDate, formatAnyDateTime } from '../../utils/dateUtils';
import {
  ShoppingBag,
  Plus,
  Search,
  Filter,
  Eye,
  UserCheck,
  UserX,
  CreditCard,
  Clock,
  CheckCircle2,
  XCircle,
  MapPin,
  Phone,
  Mail,
  Calendar,
  AlertCircle,
  Receipt,
  ArrowRight,
  Shield,
  FileText,
  DollarSign,
  AlertTriangle,
  RotateCcw,
  Edit2,
  Trash2,
  Info,
  Check,
  Briefcase,
  Star,
  Layers,
  ChevronRight
} from 'lucide-react';

const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Technician Assigned',
  'In Progress',
  'Completed',
  'Cancelled'
];

export const ORDER_FILTER_TABS = ['All', 'Active', 'Completed', 'Cancelled', 'Test/Trial'] as const;
export type OrderFilterTab = typeof ORDER_FILTER_TABS[number];

export const isTestOrTrialOrder = (order: Order): boolean => {
  if (!order) return false;
  if ((order as any).isTest === true || (order as any).isTrial === true) return true;
  if (order.orderType === 'Test' || order.orderType === 'Trial') return true;
  const id = (order.id || '').toLowerCase();
  const name = (order.customerName || '').toLowerCase();
  const email = (order.customerEmail || '').toLowerCase();
  const phone = (order.customerPhone || '');
  const summary = (order.itemSummary || '').toLowerCase();
  const notes = (order.notes || '').toLowerCase();

  if (id.includes('test') || id.includes('trial') || id.includes('demo')) return true;
  if (name.includes('test') || name.includes('trial') || name.includes('demo')) return true;
  if (email.includes('test') || email.includes('trial')) return true;
  if (summary.includes('test') || summary.includes('trial') || summary.includes('demo')) return true;
  if (notes.includes('test') || notes.includes('trial')) return true;
  if (phone.includes('0000000000') || phone.includes('9999999999')) return true;
  return false;
};

interface OrdersPageProps {
  isCreateModalOpenFromOutside?: boolean;
  onCloseCreateModalOutside?: () => void;
}

export const OrdersPage: React.FC<OrdersPageProps> = ({
  isCreateModalOpenFromOutside = false,
  onCloseCreateModalOutside
}) => {
  const {
    orders,
    createOrder,
    updateOrderStatus,
    assignOrderTechnician,
    unassignOrderTechnician,
    deleteOrder,
    refreshOrders,
    recordOrderPaymentTransaction,
    voidPaymentTransaction,
    adjustPaymentTransaction,
    getOrderFinancials,
    payments,
    technicians,
    products,
    services,
    selectedOrderIdForDetail,
    setSelectedOrderIdForDetail,
    searchQuery: globalSearchQuery,
    addToast
  } = useAdminData();

  const { hasPermission, isSuperAdmin, currentUser } = useAuth();

  const [selectedStatusTab, setSelectedStatusTab] = useState<string>('All');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('All');
  const [selectedTechFilter, setSelectedTechFilter] = useState<string>('All');
  const [selectedPaymentStatusFilter, setSelectedPaymentStatusFilter] = useState<string>('All');
  const [localSearch, setLocalSearch] = useState<string>('');

  // Delete Order state (Super Admin Only)
  const [orderToDelete, setOrderToDelete] = useState<Order | null>(null);
  const [deleteConfirmationText, setDeleteConfirmationText] = useState<string>('');
  const [deleteAcknowledged, setDeleteAcknowledged] = useState<boolean>(false);
  const [deleteReason, setDeleteReason] = useState<string>('');
  const [isDeletingOrder, setIsDeletingOrder] = useState<boolean>(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Active Order Details state
  const [activeOrderForDetail, setActiveOrderForDetail] = useState<Order | null>(null);
  const [activeDetailTab, setActiveDetailTab] = useState<'overview' | 'payments' | 'timeline'>('overview');

  // Modals state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isAssignTechModalOpen, setIsAssignTechModalOpen] = useState(false);
  const [isUnassignTechModalOpen, setIsUnassignTechModalOpen] = useState(false);
  const [unassignReason, setUnassignReason] = useState<string>('');
  
  // Technician Assignment state
  const [selectedTechId, setSelectedTechId] = useState<string>('');
  const [assignmentNotes, setAssignmentNotes] = useState<string>('');
  const [techFilterMatchCategoryOnly, setTechFilterMatchCategoryOnly] = useState<boolean>(false);
  const [techSearchQuery, setTechSearchQuery] = useState<string>('');
  const [isAssigningTech, setIsAssigningTech] = useState<boolean>(false);
  const [assignTechError, setAssignTechError] = useState<string | null>(null);
  const [isUnassigningTech, setIsUnassigningTech] = useState<boolean>(false);
  const [unassignTechError, setUnassignTechError] = useState<string | null>(null);

  // Payment Modals state
  const [isRecordPaymentModalOpen, setIsRecordPaymentModalOpen] = useState(false);
  const [paymentAmountInput, setPaymentAmountInput] = useState<number>(0);
  const [paymentModeInput, setPaymentModeInput] = useState<PaymentMode>('UPI');
  const [paymentRefInput, setPaymentRefInput] = useState<string>('');
  const [paymentCollectedByInput, setPaymentCollectedByInput] = useState<string>('');
  const [paymentDateInput, setPaymentDateInput] = useState<string>('');
  const [paymentNotesInput, setPaymentNotesInput] = useState<string>('');

  // Void & Adjust Payment states
  const [paymentToVoid, setPaymentToVoid] = useState<Payment | null>(null);
  const [voidReasonInput, setVoidReasonInput] = useState<string>('');
  const [paymentToAdjust, setPaymentToAdjust] = useState<Payment | null>(null);
  const [adjustedAmountInput, setAdjustedAmountInput] = useState<number>(0);
  const [adjustmentReasonInput, setAdjustmentReasonInput] = useState<string>('');

  // Handle external selection from dashboard or navigation
  useEffect(() => {
    if (selectedOrderIdForDetail) {
      const target = orders.find((o) => o.id === selectedOrderIdForDetail);
      if (target) {
        setActiveOrderForDetail(target);
        setActiveDetailTab('overview');
      }
      setSelectedOrderIdForDetail(null);
    }
  }, [selectedOrderIdForDetail, orders, setSelectedOrderIdForDetail]);

  // Keep activeOrderForDetail updated if order state changes
  useEffect(() => {
    if (activeOrderForDetail) {
      const updated = orders.find((o) => o.id === activeOrderForDetail.id);
      if (updated) setActiveOrderForDetail(updated);
    }
  }, [orders]);

  const showCreateModal = isCreateModalOpen || isCreateModalOpenFromOutside;

  const handleCloseCreateModal = () => {
    setIsCreateModalOpen(false);
    if (onCloseCreateModalOutside) onCloseCreateModalOutside();
    resetCreateForm();
  };

  // Create Form state
  const [createFormData, setCreateFormData] = useState({
    customerName: '',
    customerPhone: '',
    customerEmail: '',
    serviceAddress: '',
    category: 'CCTV' as ProductCategory,
    itemSummary: '',
    totalAmount: 4850,
    advancePaid: 1000,
    preferredSlot: 'Tomorrow, 10:00 AM - 01:00 PM',
    paymentMethod: 'UPI' as Order['paymentMethod'],
    notes: '',
    isTest: false
  });

  const resetCreateForm = () => {
    setCreateFormData({
      customerName: '',
      customerPhone: '',
      customerEmail: '',
      serviceAddress: '',
      category: 'CCTV',
      itemSummary: '',
      totalAmount: 4850,
      advancePaid: 1000,
      preferredSlot: 'Tomorrow, 10:00 AM - 01:00 PM',
      paymentMethod: 'UPI',
      notes: '',
      isTest: false
    });
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createFormData.customerName || !createFormData.serviceAddress || createFormData.totalAmount <= 0) return;

    const balanceAmount = Math.max(0, createFormData.totalAmount - createFormData.advancePaid);
    const paymentStatus =
      balanceAmount === 0 ? 'Paid' : createFormData.advancePaid > 0 ? 'Partially Paid' : 'Pending';

    await createOrder({
      customerName: createFormData.customerName,
      customerPhone: createFormData.customerPhone,
      customerEmail: createFormData.customerEmail,
      serviceAddress: createFormData.serviceAddress,
      category: createFormData.category,
      items: [
        {
          type: 'Product',
          itemId: 'PRD-CUSTOM',
          title: createFormData.itemSummary || `${createFormData.category} Custom Booking`,
          quantity: 1,
          unitPrice: createFormData.totalAmount,
          totalPrice: createFormData.totalAmount
        }
      ],
      totalAmount: createFormData.totalAmount,
      advancePaid: createFormData.advancePaid,
      balanceAmount,
      cashReceived: createFormData.paymentMethod === 'Cash on Service' ? createFormData.advancePaid : 0,
      onlineReceived: createFormData.paymentMethod !== 'Cash on Service' ? createFormData.advancePaid : 0,
      totalReceived: createFormData.advancePaid,
      remainingDue: balanceAmount,
      status: 'Pending',
      paymentStatus,
      paymentMethod: createFormData.paymentMethod,
      preferredSlot: createFormData.preferredSlot,
      itemSummary: createFormData.itemSummary || `${createFormData.category} Standard Setup`,
      isTest: createFormData.isTest,
      orderType: createFormData.isTest ? 'Test' : 'Standard'
    });

    handleCloseCreateModal();
  };

  const handleDeleteOrderConfirm = async () => {
    if (!orderToDelete || !isSuperAdmin) return;
    setIsDeletingOrder(true);
    setDeleteError(null);

    try {
      await deleteOrder(orderToDelete.id, deleteReason || 'Manual deletion by Super Admin');
      if (activeOrderForDetail?.id === orderToDelete.id) {
        setActiveOrderForDetail(null);
      }
      setOrderToDelete(null);
      setDeleteConfirmationText('');
      setDeleteAcknowledged(false);
      setDeleteReason('');
    } catch (err: any) {
      console.error('Failed to delete order:', err);
      setDeleteError(err?.message || 'Failed to delete order. Please try again.');
    } finally {
      setIsDeletingOrder(false);
    }
  };

  // Filter tab counts
  const filterCounts = useMemo(() => {
    const all = orders.length;
    const active = orders.filter((o) => !isTestOrTrialOrder(o) && o.status !== 'Completed' && o.status !== 'Cancelled').length;
    const completed = orders.filter((o) => !isTestOrTrialOrder(o) && o.status === 'Completed').length;
    const cancelled = orders.filter((o) => !isTestOrTrialOrder(o) && o.status === 'Cancelled').length;
    const testTrial = orders.filter((o) => isTestOrTrialOrder(o)).length;

    return {
      All: all,
      Active: active,
      Completed: completed,
      Cancelled: cancelled,
      'Test/Trial': testTrial
    };
  }, [orders]);

  // Filtered orders list
  const filteredOrders = useMemo(() => {
    const query = (localSearch || globalSearchQuery).toLowerCase().trim();
    return orders.filter((order) => {
      const isTest = isTestOrTrialOrder(order);

      // Status tab matching: All, Active, Completed, Cancelled, Test/Trial
      let matchTab = true;
      if (selectedStatusTab === 'All') {
        matchTab = true;
      } else if (selectedStatusTab === 'Active') {
        matchTab = !isTest && order.status !== 'Completed' && order.status !== 'Cancelled';
      } else if (selectedStatusTab === 'Completed') {
        matchTab = !isTest && order.status === 'Completed';
      } else if (selectedStatusTab === 'Cancelled') {
        matchTab = !isTest && order.status === 'Cancelled';
      } else if (selectedStatusTab === 'Test/Trial') {
        matchTab = isTest;
      }

      const matchCategory = selectedCategoryFilter === 'All' || order.category === selectedCategoryFilter;
      const matchTech =
        selectedTechFilter === 'All' ||
        (selectedTechFilter === 'unassigned' ? !order.technicianId : order.technicianId === selectedTechFilter);
      const matchPaymentStatus =
        selectedPaymentStatusFilter === 'All' || order.paymentStatus === selectedPaymentStatusFilter;

      // Search by Order ID, customer name, phone
      const matchQuery =
        !query ||
        order.id.toLowerCase().includes(query) ||
        order.customerName.toLowerCase().includes(query) ||
        order.customerPhone.toLowerCase().includes(query) ||
        (order.customerEmail && order.customerEmail.toLowerCase().includes(query)) ||
        (order.technicianName && order.technicianName.toLowerCase().includes(query)) ||
        (order.serviceAddress && order.serviceAddress.toLowerCase().includes(query)) ||
        (order.itemSummary && order.itemSummary.toLowerCase().includes(query));

      return matchTab && matchCategory && matchTech && matchPaymentStatus && matchQuery;
    });
  }, [
    orders,
    selectedStatusTab,
    selectedCategoryFilter,
    selectedTechFilter,
    selectedPaymentStatusFilter,
    localSearch,
    globalSearchQuery
  ]);

  // Overall Financial & Dispatch KPIs
  const kpis = useMemo(() => {
    const totalOrdersCount = orders.length;
    const pendingUnassigned = orders.filter((o) => !o.technicianId && o.status !== 'Completed' && o.status !== 'Cancelled').length;
    const assignedInProgress = orders.filter((o) => o.technicianId && o.status !== 'Completed' && o.status !== 'Cancelled').length;
    const completedCount = orders.filter((o) => o.status === 'Completed').length;

    let totalOrderValue = 0;
    let totalCollectedAmount = 0;
    let totalOutstandingDue = 0;

    orders.forEach((ord) => {
      const financials = getOrderFinancials(ord);
      totalOrderValue += ord.totalAmount;
      totalCollectedAmount += financials.totalReceived;
      totalOutstandingDue += financials.remainingDue;
    });

    return {
      totalOrdersCount,
      pendingUnassigned,
      assignedInProgress,
      completedCount,
      totalOrderValue,
      totalCollectedAmount,
      totalOutstandingDue
    };
  }, [orders, getOrderFinancials]);

  // Active Order Financials
  const activeOrderFinancials = useMemo(() => {
    if (!activeOrderForDetail) return null;
    return getOrderFinancials(activeOrderForDetail);
  }, [activeOrderForDetail, getOrderFinancials, payments]);

  // Payments for active order
  const activeOrderPayments = useMemo(() => {
    if (!activeOrderForDetail) return [];
    return payments
      .filter((p) => p.orderId === activeOrderForDetail.id)
      .sort((a, b) => new Date(b.createdAt || b.paymentDate).getTime() - new Date(a.createdAt || a.paymentDate).getTime());
  }, [activeOrderForDetail, payments]);

  // Active order assigned technician record
  const assignedTechRecord = useMemo(() => {
    if (!activeOrderForDetail?.technicianId) return null;
    return technicians.find((t) => t.id === activeOrderForDetail.technicianId) || null;
  }, [activeOrderForDetail, technicians]);

  // Available technicians list for assignment modal
  const assignableTechnicians = useMemo(() => {
    if (!activeOrderForDetail) return [];
    const query = techSearchQuery.toLowerCase().trim();
    const filtered = (technicians || []).filter((tech) => {
      // Treat active as default unless explicitly false
      if (tech.isActive === false) return false;
      
      const techSpecs = tech.specialization || [];
      if (techFilterMatchCategoryOnly && activeOrderForDetail.category) {
        const matchesCategory = techSpecs.some(
          (spec) => spec.toLowerCase() === activeOrderForDetail.category.toLowerCase()
        );
        if (!matchesCategory) return false;
      }

      if (query) {
        const matchName = (tech.name || '').toLowerCase().includes(query);
        const matchPhone = (tech.phone || '').includes(query);
        const matchArea = (tech.serviceArea || '').toLowerCase().includes(query);
        const matchSpec = techSpecs.some((s) => s.toLowerCase().includes(query));
        return matchName || matchPhone || matchArea || matchSpec;
      }

      return true;
    });

    // Fall back to all active technicians if category filter produced 0 results
    if (filtered.length === 0 && (technicians || []).length > 0 && techFilterMatchCategoryOnly) {
      return (technicians || []).filter((t) => t.isActive !== false);
    }

    return filtered.length > 0 ? filtered : (technicians || []);
  }, [technicians, activeOrderForDetail, techFilterMatchCategoryOnly, techSearchQuery]);

  // Handle Assign / Reassign Submit
  const handleAssignTechnicianSubmit = async () => {
    console.log('[AssignTech] 2. handler start: handleAssignTechnicianSubmit triggered', {
      activeOrderId: activeOrderForDetail?.id,
      selectedTechId,
      assignmentNotes,
      techniciansCount: technicians?.length
    });

    if (!activeOrderForDetail) {
      console.error('[AssignTech] 2. handler start error: activeOrderForDetail is null');
      setAssignTechError('No order selected.');
      return;
    }

    if (!selectedTechId) {
      console.warn('[AssignTech] 2. handler start validation: No technician selected');
      setAssignTechError('Please select a technician from the list above before confirming assignment.');
      return;
    }

    const targetTech = technicians.find(
      (t) => t.id === selectedTechId || String(t.id).trim().toLowerCase() === String(selectedTechId).trim().toLowerCase()
    );
    const techName = targetTech?.name || selectedTechId;

    console.log(`[OrdersPage] Triggering assignOrderTechnician for Order ${activeOrderForDetail.id} to Tech ${selectedTechId} (${techName})`);
    setIsAssigningTech(true);
    setAssignTechError(null);

    try {
      await assignOrderTechnician(
        activeOrderForDetail.id,
        selectedTechId,
        techName,
        assignmentNotes.trim() || undefined
      );

      console.log(`[OrdersPage] Technician assigned successfully for Order ${activeOrderForDetail.id}`);
      // Do not close modal until API response succeeds
      setIsAssignTechModalOpen(false);
      setSelectedTechId('');
      setAssignmentNotes('');
    } catch (err: any) {
      console.error(`[OrdersPage] Failed to assign technician for Order ${activeOrderForDetail.id}:`, err);
      // Keep modal open and display error in UI
      setAssignTechError(err?.message || 'Failed to assign technician via backend API');
    } finally {
      setIsAssigningTech(false);
    }
  };

  // Handle Unassign Submit
  const handleUnassignTechnicianSubmit = async () => {
    console.log('[AssignTech] 2. handler start: handleUnassignTechnicianSubmit triggered', {
      activeOrderId: activeOrderForDetail?.id,
      technicianId: activeOrderForDetail?.technicianId,
      unassignReason
    });

    if (!activeOrderForDetail) {
      console.error('[AssignTech] 2. handler start error: activeOrderForDetail is null');
      setUnassignTechError('No order selected.');
      return;
    }

    console.log(`[OrdersPage] Triggering unassignOrderTechnician for Order ${activeOrderForDetail.id}`);
    setIsUnassigningTech(true);
    setUnassignTechError(null);

    try {
      await unassignOrderTechnician(
        activeOrderForDetail.id,
        unassignReason.trim() || 'Admin unassigned technician'
      );

      console.log(`[OrdersPage] Technician unassigned successfully for Order ${activeOrderForDetail.id}`);
      setIsUnassignTechModalOpen(false);
      setUnassignReason('');
    } catch (err: any) {
      console.error(`[OrdersPage] Failed to unassign technician for Order ${activeOrderForDetail.id}:`, err);
      setUnassignTechError(err?.message || 'Failed to unassign technician via backend API');
    } finally {
      setIsUnassigningTech(false);
    }
  };

  // Open Record Payment Modal
  const openRecordPaymentModal = () => {
    if (!activeOrderForDetail || !activeOrderFinancials) return;
    setPaymentAmountInput(activeOrderFinancials.remainingDue);
    setPaymentModeInput('UPI');
    setPaymentRefInput('');
    setPaymentCollectedByInput(currentUser?.displayName || 'Admin');
    setPaymentDateInput(new Date().toISOString().slice(0, 16));
    setPaymentNotesInput('');
    setIsRecordPaymentModalOpen(true);
  };

  // Handle Record Payment Submit
  const handleRecordPaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrderForDetail || paymentAmountInput <= 0) return;

    if (paymentModeInput !== 'Cash' && !paymentRefInput.trim()) {
      addToast('warning', 'Reference Required', 'Please provide a transaction reference or UTR ID for online/card payments.');
      return;
    }

    await recordOrderPaymentTransaction({
      orderId: activeOrderForDetail.id,
      amount: paymentAmountInput,
      paymentMode: paymentModeInput,
      paymentDate: paymentDateInput ? paymentDateInput.replace('T', ' ') : undefined,
      transactionRef: paymentRefInput.trim() || undefined,
      referenceNumber: paymentRefInput.trim() || undefined,
      collectedBy: paymentCollectedByInput.trim() || currentUser?.displayName || 'Admin',
      notes: paymentNotesInput.trim() || undefined
    });

    setIsRecordPaymentModalOpen(false);
  };

  // Handle Void Payment Submit
  const handleVoidPaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentToVoid || !voidReasonInput.trim()) return;

    await voidPaymentTransaction(paymentToVoid.id, voidReasonInput.trim());
    setPaymentToVoid(null);
    setVoidReasonInput('');
  };

  // Handle Adjust Payment Submit
  const handleAdjustPaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentToAdjust || adjustedAmountInput <= 0 || !adjustmentReasonInput.trim()) return;

    await adjustPaymentTransaction(
      paymentToAdjust.id,
      adjustedAmountInput,
      adjustmentReasonInput.trim()
    );
    setPaymentToAdjust(null);
    setAdjustedAmountInput(0);
    setAdjustmentReasonInput('');
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Customer Orders & Field Dispatches</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage customer bookings, technician dispatch assignments, and track payment transactions.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {hasPermission('orders', 'create') && (
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm shadow-blue-600/20 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Create Order Booking
            </button>
          )}
        </div>
      </div>

      {/* KPI Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-3.5 bg-white rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] text-slate-500 font-medium">Total Bookings</span>
            <div className="text-xl font-bold text-slate-900 mt-0.5">{kpis.totalOrdersCount}</div>
            <span className="text-[10px] text-slate-400 font-mono">₹{Number(kpis.totalOrderValue || 0).toLocaleString('en-IN')} gross value</span>
          </div>
          <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl">
            <ShoppingBag className="w-5 h-5" />
          </div>
        </div>

        <div className="p-3.5 bg-white rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] text-amber-700 font-medium">Unassigned / Pending</span>
            <div className="text-xl font-bold text-amber-700 mt-0.5">{kpis.pendingUnassigned}</div>
            <span className="text-[10px] text-amber-600 font-medium">Requires technician dispatch</span>
          </div>
          <div className="p-2.5 bg-amber-50 text-amber-600 rounded-xl">
            <AlertCircle className="w-5 h-5" />
          </div>
        </div>

        <div className="p-3.5 bg-white rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] text-indigo-700 font-medium">Assigned / In Field</span>
            <div className="text-xl font-bold text-indigo-700 mt-0.5">{kpis.assignedInProgress}</div>
            <span className="text-[10px] text-indigo-600 font-medium">With field engineers</span>
          </div>
          <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl">
            <UserCheck className="w-5 h-5" />
          </div>
        </div>

        <div className="p-3.5 bg-white rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] text-emerald-700 font-medium">Total Received / Due</span>
            <div className="text-lg font-bold text-emerald-700 mt-0.5">₹{Number(kpis.totalCollectedAmount || 0).toLocaleString('en-IN')}</div>
            <span className="text-[10px] text-amber-700 font-bold">₹{Number(kpis.totalOutstandingDue || 0).toLocaleString('en-IN')} balance due</span>
          </div>
          <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Main Table Container */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {/* Filter Controls Bar */}
        <div className="p-4 border-b border-slate-200 space-y-3">
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
            {/* Search Input */}
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder="Search by Order ID, customer name, phone..."
                className="w-full pl-9 pr-4 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all placeholder:text-slate-400 text-slate-800"
              />
            </div>

            {/* Dropdown Filters */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Category Filter */}
              <select
                value={selectedCategoryFilter}
                onChange={(e) => setSelectedCategoryFilter(e.target.value)}
                className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white font-medium text-slate-700 focus:outline-none focus:border-blue-500"
              >
                <option value="All">All Categories</option>
                <option value="CCTV">CCTV</option>
                <option value="Door Lock">Door Lock</option>
                <option value="Home Security">Home Security</option>
                <option value="Home Automation">Home Automation</option>
                <option value="Motorized Gate">Motorized Gate</option>
              </select>

              {/* Technician Dispatch Filter */}
              <select
                value={selectedTechFilter}
                onChange={(e) => setSelectedTechFilter(e.target.value)}
                className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white font-medium text-slate-700 focus:outline-none focus:border-blue-500"
              >
                <option value="All">All Dispatches</option>
                <option value="unassigned">⚠️ Unassigned Only</option>
                {technicians.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>

              {/* Payment Status Filter */}
              <select
                value={selectedPaymentStatusFilter}
                onChange={(e) => setSelectedPaymentStatusFilter(e.target.value)}
                className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white font-medium text-slate-700 focus:outline-none focus:border-blue-500"
              >
                <option value="All">All Payment States</option>
                <option value="Paid">Fully Paid</option>
                <option value="Partially Paid">Partially Paid</option>
                <option value="Pending">Payment Pending</option>
                <option value="Refunded">Refunded</option>
              </select>
            </div>
          </div>

          {/* Status Tabs Navigation: All, Active, Completed, Cancelled, Test/Trial */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs border-t border-slate-100 pt-2.5">
            {ORDER_FILTER_TABS.map((tab) => {
              const count = filterCounts[tab] || 0;
              return (
                <button
                  key={tab}
                  onClick={() => setSelectedStatusTab(tab)}
                  className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition-colors flex items-center gap-1.5 cursor-pointer ${
                    selectedStatusTab === tab
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {tab}
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                      selectedStatusTab === tab ? 'bg-blue-700 text-white' : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Orders Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 text-slate-500 font-semibold border-b border-slate-200">
              <tr>
                <th className="px-3.5 py-3">Order ID</th>
                <th className="px-3.5 py-3">Customer</th>
                <th className="px-3.5 py-3">Category</th>
                <th className="px-3.5 py-3">Product / Service</th>
                <th className="px-3.5 py-3">Total Amount</th>
                <th className="px-3.5 py-3">Received</th>
                <th className="px-3.5 py-3">Balance Due</th>
                <th className="px-3.5 py-3">Technician</th>
                <th className="px-3.5 py-3">Order Status</th>
                <th className="px-3.5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-12 text-center text-slate-400">
                    <ShoppingBag className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                    No customer orders found matching this filter criteria.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => {
                  const financials = getOrderFinancials(order);
                  const isUnassigned = !order.technicianId;
                  return (
                    <tr key={order.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-3.5 py-3.5 font-bold text-blue-600 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span>{order.id}</span>
                          {isTestOrTrialOrder(order) && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                              Test/Trial
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-3.5 py-3.5">
                        <div className="font-semibold text-slate-900 truncate max-w-[140px]">
                          {order.customerName}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono">{order.customerPhone}</div>
                      </td>
                      <td className="px-3.5 py-3.5 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-700 border border-slate-200">
                          {order.category}
                        </span>
                      </td>
                      <td className="px-3.5 py-3.5 max-w-xs">
                        <div className="truncate font-medium text-slate-800" title={order.itemSummary}>
                          {order.itemSummary}
                        </div>
                        <div className="text-[10px] text-slate-400">{order.preferredSlot}</div>
                      </td>
                      <td className="px-3.5 py-3.5 font-bold text-slate-900 whitespace-nowrap">
                        ₹{Number(order.totalAmount ?? order.finalAmount ?? 0).toLocaleString('en-IN')}
                      </td>
                      <td className="px-3.5 py-3.5 whitespace-nowrap font-semibold text-emerald-700">
                        ₹{Number(financials?.totalReceived || 0).toLocaleString('en-IN')}
                      </td>
                      <td className="px-3.5 py-3.5 whitespace-nowrap">
                        {Number(financials?.remainingDue || 0) > 0 ? (
                          <span className="font-bold text-amber-700">₹{Number(financials?.remainingDue || 0).toLocaleString('en-IN')}</span>
                        ) : (
                          <span className="text-emerald-600 font-semibold text-[11px] bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                            Paid ✓
                          </span>
                        )}
                      </td>
                      <td className="px-3.5 py-3.5 whitespace-nowrap">
                        {order.technicianName ? (
                          <span className="inline-flex items-center gap-1.5 font-medium text-slate-800 bg-blue-50/70 border border-blue-200 px-2 py-0.5 rounded-lg text-[11px]">
                            <UserCheck className="w-3.5 h-3.5 text-blue-600" />
                            <span className="font-semibold text-blue-900">{order.technicianName}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-medium bg-amber-50 text-amber-800 border border-amber-200">
                            <AlertTriangle className="w-3 h-3 text-amber-600" />
                            Unassigned
                          </span>
                        )}
                      </td>
                      <td className="px-3.5 py-3.5 whitespace-nowrap">
                        <Badge status={order.status} size="sm" />
                      </td>
                      <td className="px-3.5 py-3.5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => {
                              setActiveOrderForDetail(order);
                              setActiveDetailTab('overview');
                            }}
                            className="px-2.5 py-1 text-xs font-semibold bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg transition-colors inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Details & Ledger
                          </button>
                          {isSuperAdmin && (
                            <button
                              onClick={() => {
                                setOrderToDelete(order);
                                setDeleteConfirmationText('');
                                setDeleteAcknowledged(false);
                                setDeleteReason('');
                                setDeleteError(null);
                              }}
                              title="Delete Order (Super Admin Only)"
                              className="px-2 py-1 text-xs font-semibold bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Delete
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Complete Order Details & Financial Ledger Modal */}
      {activeOrderForDetail && activeOrderFinancials && (
        <Modal
          isOpen={true}
          onClose={() => setActiveOrderForDetail(null)}
          title={`Order: ${activeOrderForDetail.id}`}
          subtitle={`Booked on ${formatAnyDate(activeOrderForDetail.bookingDate)} | Category: ${activeOrderForDetail.category}`}
          maxWidth="4xl"
        >
          <div className="space-y-5">
            {/* Top Status and Actions Bar */}
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <Badge status={activeOrderForDetail.status} size="md" />
                <Badge status={activeOrderFinancials?.paymentStatus || 'Pending'} size="md" />
                <span className="text-xs text-slate-500">
                  Primary Mode: <strong className="text-slate-800">{activeOrderForDetail.paymentMethod}</strong>
                </span>
              </div>

              {/* Status Update Quick Dropdown & Super Admin Delete Action */}
              <div className="flex flex-wrap items-center gap-2">
                {hasPermission('orders', 'edit') && (
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-600">Update Status:</span>
                    <select
                      value={activeOrderForDetail.status}
                      onChange={(e) => updateOrderStatus(activeOrderForDetail.id, e.target.value as OrderStatus)}
                      className="text-xs font-semibold bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 focus:outline-none text-slate-800"
                    >
                      {ORDER_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                {isSuperAdmin && (
                  <button
                    onClick={() => {
                      setOrderToDelete(activeOrderForDetail);
                      setDeleteConfirmationText('');
                      setDeleteAcknowledged(false);
                      setDeleteReason('');
                      setDeleteError(null);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete Order
                  </button>
                )}
              </div>
            </div>

            {/* Navigation Tabs in Order Details */}
            <div className="flex border-b border-slate-200 gap-4 text-xs font-semibold">
              <button
                onClick={() => setActiveDetailTab('overview')}
                className={`pb-2.5 border-b-2 transition-colors cursor-pointer ${
                  activeDetailTab === 'overview'
                    ? 'border-blue-600 text-blue-600 font-bold'
                    : 'border-transparent text-slate-500 hover:text-slate-700'
                }`}
              >
                Overview & Dispatch
              </button>
              <button
                onClick={() => setActiveDetailTab('payments')}
                className={`pb-2.5 border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer ${
                  activeDetailTab === 'payments'
                    ? 'border-blue-600 text-blue-600 font-bold'
                    : 'border-transparent text-slate-500 hover:text-slate-700'
                }`}
              >
                <Receipt className="w-3.5 h-3.5" />
                Payments & Ledger ({activeOrderPayments.length})
              </button>
              <button
                onClick={() => setActiveDetailTab('timeline')}
                className={`pb-2.5 border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer ${
                  activeDetailTab === 'timeline'
                    ? 'border-blue-600 text-blue-600 font-bold'
                    : 'border-transparent text-slate-500 hover:text-slate-700'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                Audit Trail ({(activeOrderForDetail.history || []).length})
              </button>
            </div>

            {/* TAB 1: OVERVIEW & DISPATCH */}
            {activeDetailTab === 'overview' && (
              <div className="space-y-5">
                {/* 2-Column Info: Customer & Technician */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Customer Info Card */}
                  <div className="p-4 border border-slate-200 rounded-xl bg-white space-y-2">
                    <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-blue-600" />
                      Customer & Location
                    </h4>
                    <div className="text-sm font-semibold text-slate-900">{activeOrderForDetail.customerName}</div>
                    <div className="text-xs text-slate-600 flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      {activeOrderForDetail.customerPhone}
                    </div>
                    {activeOrderForDetail.customerEmail && (
                      <div className="text-xs text-slate-600 flex items-center gap-2">
                        <Mail className="w-3.5 h-3.5 text-slate-400" />
                        {activeOrderForDetail.customerEmail}
                      </div>
                    )}
                    <div className="p-2.5 bg-slate-50 rounded-lg text-xs text-slate-700 leading-relaxed border border-slate-100">
                      {activeOrderForDetail.serviceAddress}
                    </div>
                    <div className="text-xs text-slate-500">
                      Preferred Slot: <strong className="text-slate-800">{activeOrderForDetail.preferredSlot}</strong>
                    </div>
                  </div>

                  {/* Technician Dispatch Card */}
                  <div className="p-4 border border-slate-200 rounded-xl bg-white space-y-3 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                          <UserCheck className="w-4 h-4 text-blue-600" />
                          Field Technician Assignment
                        </h4>
                        {activeOrderForDetail.technicianId && (
                          <Badge status={assignedTechRecord?.currentStatus || 'Assigned'} size="sm" />
                        )}
                      </div>

                      {activeOrderForDetail.technicianName ? (
                        <div className="mt-3 p-3 bg-blue-50/70 border border-blue-200 rounded-xl space-y-1.5">
                          <div className="flex items-center justify-between">
                            <div className="font-bold text-sm text-blue-950">{activeOrderForDetail.technicianName}</div>
                            <span className="text-[10px] font-mono text-blue-700 bg-blue-100/70 px-1.5 py-0.5 rounded">
                              {activeOrderForDetail.technicianId}
                            </span>
                          </div>
                          {assignedTechRecord?.phone && (
                            <div className="text-xs text-blue-800 flex items-center gap-1.5">
                              <Phone className="w-3 h-3 text-blue-500" />
                              {assignedTechRecord.phone}
                            </div>
                          )}
                          {assignedTechRecord?.specialization && (
                            <div className="flex flex-wrap gap-1 pt-1">
                              {(assignedTechRecord.specialization || []).map((sp) => (
                                <span key={sp} className="text-[10px] bg-white text-blue-800 px-1.5 py-0.5 rounded border border-blue-200 font-medium">
                                  {sp}
                                </span>
                              ))}
                            </div>
                          )}
                          {activeOrderForDetail.technicianAssignedAt && (
                            <div className="text-[10px] text-blue-600 pt-1">
                              Assigned on: {formatAnyDateTime(activeOrderForDetail.technicianAssignedAt, '—')}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="mt-3 p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 space-y-1">
                          <div className="font-bold flex items-center gap-1 text-amber-800">
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                            No Technician Assigned
                          </div>
                          <p className="text-[11px] text-amber-700">
                            This order is pending field assignment. Assign a certified engineer to schedule the site visit.
                          </p>
                        </div>
                      )}
                    </div>

                    {hasPermission('orders', 'edit') && (
                      <div className="pt-2 flex items-center gap-2">
                        <button
                          id="open-assign-tech-modal-btn"
                          onClick={() => {
                            const defaultTech = activeOrderForDetail.technicianId || (assignableTechnicians[0]?.id) || (technicians[0]?.id) || '';
                            console.log('[OrdersPage] Open Assign Technician modal clicked', {
                              orderId: activeOrderForDetail.id,
                              defaultTech
                            });
                            setSelectedTechId(defaultTech);
                            setAssignmentNotes('');
                            setAssignTechError(null);
                            setIsAssignTechModalOpen(true);
                          }}
                          className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                        >
                          {activeOrderForDetail.technicianName ? 'Reassign Technician' : 'Assign Field Technician'}
                        </button>
                        {activeOrderForDetail.technicianName && (
                          <button
                            id="open-unassign-tech-modal-btn"
                            onClick={() => {
                              setUnassignReason('');
                              setUnassignTechError(null);
                              setIsUnassignTechModalOpen(true);
                            }}
                            className="px-3 py-2 border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                            title="Unassign technician"
                          >
                            <UserX className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Ordered Items Table */}
                <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
                  <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 font-bold text-xs text-slate-900 flex items-center justify-between">
                    <span>Ordered Hardware & Service Items</span>
                    <span className="text-[11px] font-normal text-slate-500">Itemized billing specification</span>
                  </div>
                  <div className="p-4">
                    <table className="w-full text-left text-xs">
                      <thead className="text-slate-400 uppercase text-[10px]">
                        <tr className="border-b border-slate-100">
                          <th className="pb-2">Type</th>
                          <th className="pb-2">Description</th>
                          <th className="pb-2 text-center">Qty</th>
                          <th className="pb-2 text-right">Unit Price</th>
                          <th className="pb-2 text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {(activeOrderForDetail.items || []).map((item, idx) => (
                          <tr key={idx}>
                            <td className="py-2.5">
                              <span
                                className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                  item.type === 'Product'
                                    ? 'bg-blue-50 text-blue-700'
                                    : 'bg-emerald-50 text-emerald-700'
                                }`}
                              >
                                {item.type}
                              </span>
                            </td>
                            <td className="py-2.5 font-medium text-slate-800">{item.title}</td>
                            <td className="py-2.5 text-center text-slate-600">{item.quantity}</td>
                            <td className="py-2.5 text-right font-mono">₹{Number(item.unitPrice ?? item.price ?? 0).toLocaleString('en-IN')}</td>
                            <td className="py-2.5 text-right font-bold text-slate-900 font-mono">
                              ₹{Number(item.totalPrice ?? ((item.unitPrice ?? item.price ?? 0) * (item.quantity ?? 1))).toLocaleString('en-IN')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    {/* Financial Summary Strip */}
                    <div className="mt-4 pt-3 border-t border-slate-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                      <div className="flex items-center gap-2">
                        {activeOrderFinancials && activeOrderFinancials.remainingDue > 0 && hasPermission('payments', 'create') && (
                          <button
                            onClick={openRecordPaymentModal}
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
                          >
                            <CreditCard className="w-4 h-4" />
                            Record Balance Payment (₹{Number(activeOrderFinancials?.remainingDue || 0).toLocaleString('en-IN')})
                          </button>
                        )}
                      </div>

                      <div className="w-full sm:w-72 space-y-1 text-xs">
                        <div className="flex justify-between text-slate-600">
                          <span>Total Invoice Amount:</span>
                          <span className="font-bold text-slate-900">₹{Number(activeOrderForDetail.totalAmount ?? activeOrderForDetail.finalAmount ?? 0).toLocaleString('en-IN')}</span>
                        </div>
                        <div className="flex justify-between text-emerald-700 font-medium">
                          <span>Total Received:</span>
                          <span>₹{Number(activeOrderFinancials?.totalReceived || 0).toLocaleString('en-IN')}</span>
                        </div>
                        <div className="flex justify-between text-xs text-slate-500 pl-2">
                          <span>• Cash Collected:</span>
                          <span>₹{Number(activeOrderFinancials?.cashReceived || 0).toLocaleString('en-IN')}</span>
                        </div>
                        <div className="flex justify-between text-xs text-slate-500 pl-2">
                          <span>• Online / UPI / Card:</span>
                          <span>₹{Number(activeOrderFinancials?.onlineReceived || 0).toLocaleString('en-IN')}</span>
                        </div>
                        <div className="flex justify-between text-sm font-bold pt-1.5 border-t border-slate-200 text-slate-900">
                          <span>Outstanding Balance:</span>
                          <span className={(activeOrderFinancials?.remainingDue || 0) > 0 ? 'text-amber-700' : 'text-emerald-600'}>
                            ₹{Number(activeOrderFinancials?.remainingDue || 0).toLocaleString('en-IN')}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: PAYMENTS & FINANCIAL LEDGER */}
            {activeDetailTab === 'payments' && (
              <div className="space-y-4">
                {/* Financial Metric Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                    <span className="text-[11px] text-slate-500">Total Order Value</span>
                    <div className="text-base font-bold text-slate-900 mt-0.5">
                      ₹{Number(activeOrderForDetail.totalAmount ?? activeOrderForDetail.finalAmount ?? 0).toLocaleString('en-IN')}
                    </div>
                  </div>
                  <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl">
                    <span className="text-[11px] text-emerald-700 font-medium">Total Received</span>
                    <div className="text-base font-bold text-emerald-800 mt-0.5">
                      ₹{Number(activeOrderFinancials?.totalReceived || 0).toLocaleString('en-IN')}
                    </div>
                  </div>
                  <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-xl">
                    <span className="text-[11px] text-blue-700 font-medium">Online / UPI</span>
                    <div className="text-base font-bold text-blue-800 mt-0.5">
                      ₹{Number(activeOrderFinancials?.onlineReceived || 0).toLocaleString('en-IN')}
                    </div>
                  </div>
                  <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-xl">
                    <span className="text-[11px] text-amber-700 font-medium">Outstanding Due</span>
                    <div className="text-base font-bold text-amber-800 mt-0.5">
                      ₹{Number(activeOrderFinancials?.remainingDue || 0).toLocaleString('en-IN')}
                    </div>
                  </div>
                </div>

                {/* Actions & Payment Ledger Table */}
                <div className="border border-slate-200 rounded-xl bg-white overflow-hidden">
                  <div className="p-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-slate-900">Transaction History & Receipts</h4>
                      <p className="text-[11px] text-slate-500">Immutable record of payments received for this order</p>
                    </div>
                    {hasPermission('payments', 'create') && (activeOrderFinancials?.remainingDue || 0) > 0 && (
                      <button
                        onClick={openRecordPaymentModal}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Record New Payment
                      </button>
                    )}
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50/50 text-slate-400 uppercase text-[10px] border-b border-slate-100">
                        <tr>
                          <th className="px-3 py-2.5">Receipt ID</th>
                          <th className="px-3 py-2.5">Date & Time</th>
                          <th className="px-3 py-2.5">Mode</th>
                          <th className="px-3 py-2.5">Transaction Ref / UTR</th>
                          <th className="px-3 py-2.5">Amount Paid</th>
                          <th className="px-3 py-2.5">Collected By</th>
                          <th className="px-3 py-2.5">Status</th>
                          <th className="px-3 py-2.5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {activeOrderPayments.length === 0 ? (
                          <tr>
                            <td colSpan={8} className="px-4 py-8 text-center text-slate-400">
                              <Receipt className="w-6 h-6 mx-auto mb-1 text-slate-300" />
                              No payment transactions recorded for this order yet.
                            </td>
                          </tr>
                        ) : (
                          activeOrderPayments.map((p) => {
                            const isVoided = p.isVoided || p.status === 'Voided';
                            const isAdjusted = p.status === 'Adjusted';
                            const amt = p.amount ?? p.amountPaid ?? 0;

                            return (
                              <tr key={p.id} className={isVoided ? 'bg-slate-50/70 opacity-60' : 'hover:bg-slate-50/50'}>
                                <td className="px-3 py-3 font-mono font-bold text-slate-900 whitespace-nowrap">
                                  {p.id}
                                </td>
                                <td className="px-3 py-3 text-slate-600 whitespace-nowrap">
                                  {formatAnyDateTime(p.paymentDate || p.createdAt)}
                                </td>
                                <td className="px-3 py-3 whitespace-nowrap">
                                  <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-800 border border-slate-200">
                                    {p.paymentMode || p.paymentMethod}
                                  </span>
                                </td>
                                <td className="px-3 py-3 font-mono text-[11px] text-slate-600 max-w-[150px] truncate">
                                  {p.transactionRef || p.referenceNumber || '—'}
                                </td>
                                <td className="px-3 py-3 font-bold text-slate-900 whitespace-nowrap">
                                  <span className={isVoided ? 'line-through text-rose-700' : 'text-emerald-700'}>
                                    ₹{Number(amt || 0).toLocaleString('en-IN')}
                                  </span>
                                  {isAdjusted && p.originalAmount && (
                                    <span className="text-[10px] text-slate-400 block font-normal">
                                      (Adj from ₹{Number(p.originalAmount || 0).toLocaleString('en-IN')})
                                    </span>
                                  )}
                                </td>
                                <td className="px-3 py-3 text-slate-600 whitespace-nowrap">
                                  {p.collectedBy || 'Admin'}
                                </td>
                                <td className="px-3 py-3 whitespace-nowrap">
                                  {isVoided ? (
                                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                                      Voided
                                    </span>
                                  ) : isAdjusted ? (
                                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-200">
                                      Adjusted
                                    </span>
                                  ) : (
                                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                                      Completed
                                    </span>
                                  )}
                                </td>
                                <td className="px-3 py-3 text-right whitespace-nowrap">
                                  {!isVoided && hasPermission('payments', 'edit') && (
                                    <div className="flex items-center justify-end gap-1.5">
                                      <button
                                        onClick={() => {
                                          setPaymentToAdjust(p);
                                          setAdjustedAmountInput(amt);
                                          setAdjustmentReasonInput('');
                                        }}
                                        className="p-1 text-slate-600 hover:text-blue-700 hover:bg-blue-50 rounded transition-colors cursor-pointer"
                                        title="Adjust Payment Amount"
                                      >
                                        <Edit2 className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        onClick={() => {
                                          setPaymentToVoid(p);
                                          setVoidReasonInput('');
                                        }}
                                        className="p-1 text-slate-600 hover:text-rose-700 hover:bg-rose-50 rounded transition-colors cursor-pointer"
                                        title="Void Payment Transaction"
                                      >
                                        <RotateCcw className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  )}
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: TIMELINE & AUDIT HISTORY */}
            {activeDetailTab === 'timeline' && (
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-slate-400" />
                  Chronological Order Audit Trail
                </h4>
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl divide-y divide-slate-200 text-xs">
                  {(activeOrderForDetail.history || []).map((h, i) => (
                    <div key={i} className="py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-3">
                      <div>
                        <span className="font-semibold text-slate-800">{h.action}</span>
                        <div className="text-[10px] text-slate-400 mt-0.5">Recorded by: {h.actor}</div>
                      </div>
                      <span className="text-[10px] text-slate-500 shrink-0 font-mono">{formatAnyDateTime(h.timestamp)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* ASSIGN / REASSIGN TECHNICIAN MODAL */}
      {isAssignTechModalOpen && activeOrderForDetail && (
        <Modal
          isOpen={true}
          onClose={() => setIsAssignTechModalOpen(false)}
          title={`${activeOrderForDetail.technicianId ? 'Reassign' : 'Assign'} Technician to Order ${activeOrderForDetail.id}`}
          subtitle={`Category: ${activeOrderForDetail.category} | Service Location: ${activeOrderForDetail.serviceAddress}`}
          maxWidth="2xl"
        >
          <div className="space-y-4">
            {/* Search & Filter bar for technicians */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={techSearchQuery}
                  onChange={(e) => setTechSearchQuery(e.target.value)}
                  placeholder="Search technician name, area, phone, skill..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={techFilterMatchCategoryOnly}
                  onChange={(e) => setTechFilterMatchCategoryOnly(e.target.checked)}
                  className="rounded text-blue-600 focus:ring-blue-500"
                />
                Match "{activeOrderForDetail.category}" skill only
              </label>
            </div>

            {/* Technicians List Radio Selector */}
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {assignableTechnicians.length === 0 ? (
                <div className="p-8 text-center text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                  <UserCheck className="w-8 h-8 mx-auto mb-1 text-slate-300" />
                  No matching technicians found. Try clearing filters.
                </div>
              ) : (
                assignableTechnicians.map((tech) => {
                  const isSelected = selectedTechId === tech.id;
                  const isCurrentAssigned = activeOrderForDetail.technicianId === tech.id;
                  const techSpecs = tech.specialization || [];
                  const hasSkillMatch = techSpecs.some(
                    (s) => s.toLowerCase() === (activeOrderForDetail.category || '').toLowerCase()
                  );

                  return (
                    <div
                      key={tech.id}
                      onClick={() => {
                        console.log('[AssignTech] Technician card selected:', { techId: tech.id, techName: tech.name });
                        setSelectedTechId(tech.id);
                        setAssignTechError(null);
                      }}
                      className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                        isSelected
                          ? 'border-blue-600 bg-blue-50/60 ring-2 ring-blue-500/20'
                          : isCurrentAssigned
                          ? 'border-indigo-300 bg-indigo-50/40'
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        {/* Avatar */}
                        {tech.photoUrl ? (
                          <img
                            src={tech.photoUrl}
                            alt={tech.name}
                            className="w-10 h-10 rounded-full object-cover border border-slate-200"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-xs">
                            {(tech.name || 'T').split(' ').map((n) => n[0]).join('').slice(0, 2)}
                          </div>
                        )}

                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-xs text-slate-900">{tech.name}</span>
                            <span className="text-[10px] font-mono text-slate-400">({tech.id})</span>
                            {isCurrentAssigned && (
                              <span className="text-[10px] bg-indigo-100 text-indigo-800 font-bold px-1.5 py-0.2 rounded">
                                Currently Assigned
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 flex items-center gap-2 mt-0.5">
                            <span>{tech.phone}</span>
                            <span>•</span>
                            <span>{tech.serviceArea}</span>
                            <span>•</span>
                            <span>{tech.experienceYears || 0}y exp</span>
                            <span>•</span>
                            <span className="text-amber-600 font-bold flex items-center gap-0.5">
                              <Star className="w-3 h-3 fill-amber-500 text-amber-500" /> {(Number(tech.rating) || 5.0).toFixed(1)}
                            </span>
                          </div>
                          {/* Specialization tags */}
                          <div className="flex flex-wrap gap-1 mt-1.5">
                            {techSpecs.map((sp) => (
                              <span
                                key={sp}
                                className={`text-[10px] px-1.5 py-0.2 rounded font-medium ${
                                  sp.toLowerCase() === (activeOrderForDetail.category || '').toLowerCase()
                                    ? 'bg-blue-600 text-white font-bold'
                                    : 'bg-slate-100 text-slate-700 border border-slate-200'
                                }`}
                              >
                                {sp}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Right Status & Workload Badge */}
                      <div className="text-right shrink-0">
                        <Badge status={tech.currentStatus} size="sm" />
                        <div className="text-[10px] text-slate-500 mt-1">
                          Active Orders: <strong>{tech.assignedOrdersCount || 0}</strong>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Optional Instructions for the Technician */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Field Instructions / Dispatch Notes (Optional)
              </label>
              <input
                type="text"
                value={assignmentNotes}
                onChange={(e) => setAssignmentNotes(e.target.value)}
                placeholder="e.g. Carry 4MP dome cameras and 4-channel NVR kit with standard tools"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
              />
            </div>

            {/* Error Feedback */}
            {assignTechError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 space-y-1">
                <div className="font-bold flex items-center gap-1.5 text-rose-700">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  Technician Assignment Failed
                </div>
                <p className="text-[11px] text-rose-700 break-words">{assignTechError}</p>
              </div>
            )}

            {/* Actions */}
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                disabled={isAssigningTech}
                onClick={() => setIsAssignTechModalOpen(false)}
                className="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                id="assign-technician-submit-btn"
                type="button"
                disabled={isAssigningTech}
                onClick={() => {
                  console.log('[AssignTech] 1. button click: Assign Technician button clicked', {
                    orderId: activeOrderForDetail.id,
                    selectedTechId,
                    isAssigningTech
                  });
                  handleAssignTechnicianSubmit();
                }}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold rounded-lg shadow-sm cursor-pointer transition-colors flex items-center gap-2"
              >
                {isAssigningTech ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Assigning via API...</span>
                  </>
                ) : (
                  activeOrderForDetail.technicianId ? 'Confirm Reassignment' : 'Assign & Notify Technician'
                )}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* UNASSIGN TECHNICIAN CONFIRMATION MODAL */}
      {isUnassignTechModalOpen && activeOrderForDetail && (
        <Modal
          isOpen={true}
          onClose={() => setIsUnassignTechModalOpen(false)}
          title="Unassign Technician"
          subtitle={`Remove ${activeOrderForDetail.technicianName} from Order ${activeOrderForDetail.id}`}
          maxWidth="md"
        >
          <div className="space-y-4">
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 space-y-1">
              <div className="font-bold flex items-center gap-1.5 text-amber-800">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                Technician Workload Update
              </div>
              <p>
                This will remove the technician from the order and decrement their active workload counter. The order status will revert to "Confirmed".
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Reason for Unassignment *
              </label>
              <input
                type="text"
                required
                value={unassignReason}
                onChange={(e) => setUnassignReason(e.target.value)}
                placeholder="e.g. Technician unavailable, customer rescheduled visit"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
              />
            </div>

            {/* Error Feedback */}
            {unassignTechError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 space-y-1">
                <div className="font-bold flex items-center gap-1.5 text-rose-700">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  Unassignment Failed
                </div>
                <p className="text-[11px] text-rose-700 break-words">{unassignTechError}</p>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                disabled={isUnassigningTech}
                onClick={() => setIsUnassignTechModalOpen(false)}
                className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                id="unassign-technician-submit-btn"
                type="button"
                disabled={isUnassigningTech}
                onClick={() => {
                  console.log('[AssignTech] 1. button click: Unassign Technician button clicked', {
                    orderId: activeOrderForDetail.id,
                    technicianId: activeOrderForDetail.technicianId,
                    isUnassigningTech
                  });
                  handleUnassignTechnicianSubmit();
                }}
                className="px-4 py-1.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-semibold rounded-lg shadow-sm cursor-pointer flex items-center gap-2"
              >
                {isUnassigningTech ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Removing via API...</span>
                  </>
                ) : (
                  'Confirm Unassignment'
                )}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* RECORD PAYMENT TRANSACTION MODAL */}
      {isRecordPaymentModalOpen && activeOrderForDetail && activeOrderFinancials && (
        <Modal
          isOpen={true}
          onClose={() => setIsRecordPaymentModalOpen(false)}
          title={`Record Payment: ${activeOrderForDetail.id}`}
          subtitle={`Customer: ${activeOrderForDetail.customerName} | Remaining Balance: ₹${Number(activeOrderFinancials?.remainingDue || 0).toLocaleString('en-IN')}`}
          maxWidth="lg"
        >
          <form onSubmit={handleRecordPaymentSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Payment Amount (INR) *
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">₹</span>
                  <input
                    type="number"
                    required
                    min="1"
                    value={paymentAmountInput}
                    onChange={(e) => setPaymentAmountInput(Number(e.target.value))}
                    className="w-full pl-7 pr-3 py-2 text-xs font-bold border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Payment Mode *
                </label>
                <select
                  value={paymentModeInput}
                  onChange={(e) => setPaymentModeInput(e.target.value as PaymentMode)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white font-medium focus:outline-none focus:border-blue-500"
                >
                  <option value="UPI">UPI (Google Pay / PhonePe / Paytm)</option>
                  <option value="Card">Credit / Debit Card POS</option>
                  <option value="Bank Transfer">Bank Transfer / IMPS / NEFT</option>
                  <option value="Cash">Cash Collected by Field Staff</option>
                  <option value="Cheque">Cheque</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Transaction Reference / UTR Number {paymentModeInput !== 'Cash' ? '*' : '(Optional)'}
                </label>
                <input
                  type="text"
                  required={paymentModeInput !== 'Cash'}
                  value={paymentRefInput}
                  onChange={(e) => setPaymentRefInput(e.target.value)}
                  placeholder={paymentModeInput === 'Cash' ? 'Cash receipt # (optional)' : 'e.g. UPI/328491823910'}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-mono focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Collected By *
                </label>
                <input
                  type="text"
                  required
                  value={paymentCollectedByInput}
                  onChange={(e) => setPaymentCollectedByInput(e.target.value)}
                  placeholder="Staff or Technician Name"
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Payment Date & Time *
              </label>
              <input
                type="datetime-local"
                required
                value={paymentDateInput}
                onChange={(e) => setPaymentDateInput(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Notes / Settlement Remarks
              </label>
              <input
                type="text"
                value={paymentNotesInput}
                onChange={(e) => setPaymentNotesInput(e.target.value)}
                placeholder="e.g. Customer paid final balance upon CCTV camera testing completion"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
              />
            </div>

            {/* Live Calculation Preview */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex justify-between text-xs font-medium">
              <span className="text-slate-600">New Balance After Receipt:</span>
              <span className="font-bold text-slate-900">
                ₹{Math.max(0, Number(activeOrderFinancials?.remainingDue || 0) - (paymentAmountInput || 0)).toLocaleString('en-IN')}
              </span>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsRecordPaymentModalOpen(false)}
                className="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg shadow-sm cursor-pointer transition-colors"
              >
                Save & Issue Receipt
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* VOID PAYMENT MODAL */}
      {paymentToVoid && (
        <Modal
          isOpen={true}
          onClose={() => setPaymentToVoid(null)}
          title="Void Payment Transaction"
          subtitle={`Receipt: ${paymentToVoid.id} | Amount: ₹${Number(paymentToVoid.amount ?? paymentToVoid.amountPaid ?? 0).toLocaleString('en-IN')}`}
          maxWidth="md"
        >
          <form onSubmit={handleVoidPaymentSubmit} className="space-y-4">
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-900 space-y-1">
              <div className="font-bold flex items-center gap-1.5 text-rose-800">
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                Financial Ledger Correction
              </div>
              <p>
                Voiding this transaction will mark the receipt as void and automatically restore the outstanding balance on Order {paymentToVoid.orderId}.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Reason for Voiding *
              </label>
              <textarea
                required
                rows={3}
                value={voidReasonInput}
                onChange={(e) => setVoidReasonInput(e.target.value)}
                placeholder="e.g. Transaction failed / bounced cheque / duplicate receipt entered by mistake"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-rose-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setPaymentToVoid(null)}
                className="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-lg shadow-sm cursor-pointer transition-colors"
              >
                Confirm Voiding
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* ADJUST PAYMENT MODAL */}
      {paymentToAdjust && (
        <Modal
          isOpen={true}
          onClose={() => setPaymentToAdjust(null)}
          title="Adjust Payment Transaction"
          subtitle={`Receipt: ${paymentToAdjust.id} | Current: ₹${Number(paymentToAdjust.amount ?? paymentToAdjust.amountPaid ?? 0).toLocaleString('en-IN')}`}
          maxWidth="md"
        >
          <form onSubmit={handleAdjustPaymentSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Adjusted Realized Amount (INR) *
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">₹</span>
                <input
                  type="number"
                  required
                  min="1"
                  value={adjustedAmountInput}
                  onChange={(e) => setAdjustedAmountInput(Number(e.target.value))}
                  className="w-full pl-7 pr-3 py-2 text-xs font-bold border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Reason for Adjustment *
              </label>
              <textarea
                required
                rows={3}
                value={adjustmentReasonInput}
                onChange={(e) => setAdjustmentReasonInput(e.target.value)}
                placeholder="e.g. Bank settlement deduction / partial reversal / discount rebate applied"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setPaymentToAdjust(null)}
                className="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm cursor-pointer transition-colors"
              >
                Save Adjustment
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* CREATE NEW ORDER MODAL */}
      <Modal
        isOpen={showCreateModal}
        onClose={handleCloseCreateModal}
        title="Create New Service / Product Booking"
        subtitle="Manual admin dispatch entry for customer orders."
        maxWidth="2xl"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Customer Full Name *</label>
              <input
                type="text"
                required
                value={createFormData.customerName}
                onChange={(e) => setCreateFormData({ ...createFormData, customerName: e.target.value })}
                placeholder="e.g. Ramesh Chandra"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Customer Phone *</label>
              <input
                type="text"
                required
                value={createFormData.customerPhone}
                onChange={(e) => setCreateFormData({ ...createFormData, customerPhone: e.target.value })}
                placeholder="+91 98765 43210"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Customer Email</label>
              <input
                type="email"
                value={createFormData.customerEmail}
                onChange={(e) => setCreateFormData({ ...createFormData, customerEmail: e.target.value })}
                placeholder="customer@example.com"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category *</label>
              <select
                value={createFormData.category}
                onChange={(e) => setCreateFormData({ ...createFormData, category: e.target.value as ProductCategory })}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
              >
                <option value="CCTV">CCTV</option>
                <option value="Door Lock">Door Lock</option>
                <option value="Home Security">Home Security</option>
                <option value="Home Automation">Home Automation</option>
                <option value="Motorized Gate">Motorized Gate</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Service / Installation Address *
            </label>
            <input
              type="text"
              required
              value={createFormData.serviceAddress}
              onChange={(e) => setCreateFormData({ ...createFormData, serviceAddress: e.target.value })}
              placeholder="Flat / Villa #, Street, Area, City, Pincode"
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Booking Item Summary / Products Included
            </label>
            <input
              type="text"
              value={createFormData.itemSummary}
              onChange={(e) => setCreateFormData({ ...createFormData, itemSummary: e.target.value })}
              placeholder="e.g. 1x Apex 3D Smart Lock + Mortising installation"
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Total Bill Amount (INR) *</label>
              <input
                type="number"
                required
                min="1"
                value={createFormData.totalAmount}
                onChange={(e) => setCreateFormData({ ...createFormData, totalAmount: Number(e.target.value) })}
                className="w-full px-3 py-2 text-xs font-bold border border-slate-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Advance Collected (INR)</label>
              <input
                type="number"
                min="0"
                max={createFormData.totalAmount}
                value={createFormData.advancePaid}
                onChange={(e) => setCreateFormData({ ...createFormData, advancePaid: Number(e.target.value) })}
                className="w-full px-3 py-2 text-xs font-bold border border-slate-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Payment Method</label>
              <select
                value={createFormData.paymentMethod}
                onChange={(e) => setCreateFormData({ ...createFormData, paymentMethod: e.target.value as any })}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
              >
                <option value="UPI">UPI</option>
                <option value="Credit/Debit Card">Card</option>
                <option value="Net Banking">Net Banking</option>
                <option value="Cash on Service">Cash on Service</option>
              </select>
            </div>

            <div className="col-span-full">
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer p-2.5 rounded-lg bg-slate-50 border border-slate-200 hover:bg-slate-100 transition-colors">
                <input
                  type="checkbox"
                  checked={createFormData.isTest}
                  onChange={(e) => setCreateFormData({ ...createFormData, isTest: e.target.checked })}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 w-4 h-4 cursor-pointer"
                />
                <div>
                  <span className="font-semibold text-slate-800">Mark as Test / Trial Order</span>
                  <p className="text-[10px] text-slate-500">Categorizes under Test/Trial filter tab for easy review and safe manual purging.</p>
                </div>
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={handleCloseCreateModal}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm cursor-pointer"
            >
              Confirm Booking
            </button>
          </div>
        </form>
      </Modal>

      {/* Two-Step Permanent Order Deletion Modal (Super Admin Only) */}
      {orderToDelete && (
        <Modal
          isOpen={true}
          onClose={() => {
            if (!isDeletingOrder) {
              setOrderToDelete(null);
              setDeleteConfirmationText('');
              setDeleteAcknowledged(false);
              setDeleteReason('');
              setDeleteError(null);
            }
          }}
          title="Delete Order Record"
          subtitle={`Order ID: ${orderToDelete.id} • Customer: ${orderToDelete.customerName}`}
          maxWidth="lg"
        >
          <div className="space-y-4 text-xs text-slate-700">
            {/* Warning Banner */}
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h4 className="text-xs font-bold text-rose-900">Irreversible Action: Permanent Order Deletion</h4>
                <p className="text-[11px] text-rose-800 leading-relaxed">
                  This action will permanently delete the order document <strong className="font-mono text-rose-950">{orderToDelete.id}</strong> and purge linked test payment records via Cloud Run backend API.
                </p>
                <div className="pt-1 text-[11px] text-emerald-800 font-medium flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>The customer account & profile (<strong>{orderToDelete.customerName}</strong>) will NOT be deleted.</span>
                </div>
              </div>
            </div>

            {/* Target Order Summary Card */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Target Order Summary</div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-slate-400 block text-[10px]">Order ID</span>
                  <span className="font-mono font-bold text-slate-900">{orderToDelete.id}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Customer Name</span>
                  <span className="font-semibold text-slate-900">{orderToDelete.customerName}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Customer Phone</span>
                  <span className="font-mono text-slate-700">{orderToDelete.customerPhone}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Total Amount</span>
                  <span className="font-bold text-slate-900">₹{Number(orderToDelete.totalAmount || 0).toLocaleString('en-IN')}</span>
                </div>
              </div>
              {isTestOrTrialOrder(orderToDelete) && (
                <div className="pt-1">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                    <Star className="w-3 h-3 text-amber-700" />
                    Classified as Test / Trial Order
                  </span>
                </div>
              )}
            </div>

            {/* Optional Deletion Reason */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Reason for Deletion <span className="text-slate-400 font-normal">(Recorded in server audit log)</span>
              </label>
              <input
                type="text"
                value={deleteReason}
                onChange={(e) => setDeleteReason(e.target.value)}
                placeholder="e.g. Test / trial booking cleanup, duplicate test entry, customer request..."
                disabled={isDeletingOrder}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500 disabled:bg-slate-100 text-slate-800"
              />
            </div>

            {/* Two-Step Confirmation Checklist & Typing Guard */}
            <div className="p-3.5 bg-amber-50/80 border border-amber-200 rounded-xl space-y-3">
              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={deleteAcknowledged}
                  onChange={(e) => setDeleteAcknowledged(e.target.checked)}
                  disabled={isDeletingOrder}
                  className="mt-0.5 rounded border-amber-300 text-rose-600 focus:ring-rose-500 w-4 h-4 cursor-pointer"
                />
                <span className="text-xs text-amber-900 leading-snug">
                  <strong>First Confirmation:</strong> I confirm that I want to delete order <span className="font-mono font-bold text-amber-950">{orderToDelete.id}</span> for customer <strong className="text-amber-950">{orderToDelete.customerName}</strong>.
                </span>
              </label>

              <div>
                <label className="block text-[11px] font-semibold text-amber-950 mb-1">
                  <strong>Second Confirmation:</strong> Type <span className="font-mono font-bold text-rose-700">DELETE</span> below to unlock permanent deletion:
                </label>
                <input
                  type="text"
                  value={deleteConfirmationText}
                  onChange={(e) => setDeleteConfirmationText(e.target.value)}
                  placeholder="Type DELETE to confirm"
                  disabled={isDeletingOrder}
                  className="w-full px-3 py-2 text-xs font-mono font-bold uppercase tracking-wider border border-amber-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 text-rose-900"
                />
              </div>
            </div>

            {deleteError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{deleteError}</span>
              </div>
            )}

            {/* Modal Footer Buttons */}
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => {
                  setOrderToDelete(null);
                  setDeleteConfirmationText('');
                  setDeleteAcknowledged(false);
                  setDeleteReason('');
                  setDeleteError(null);
                }}
                disabled={isDeletingOrder}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteOrderConfirm}
                disabled={
                  !deleteAcknowledged ||
                  deleteConfirmationText.trim().toUpperCase() !== 'DELETE' ||
                  isDeletingOrder
                }
                className="px-4 py-2 text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded-lg transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shadow-xs shadow-rose-600/20"
              >
                {isDeletingOrder ? (
                  <>
                    <RotateCcw className="w-3.5 h-3.5 animate-spin" />
                    Deleting Order...
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    Permanently Delete Order
                  </>
                )}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
