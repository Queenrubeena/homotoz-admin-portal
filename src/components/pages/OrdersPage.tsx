import React, { useState, useMemo, useEffect } from 'react';
import { useAdminData } from '../../context/AdminDataContext';
import { useAuth } from '../../context/AuthContext';
import { isUserSuperAdmin, SUPER_ADMIN_EMAIL, SECONDARY_SUPER_ADMIN_EMAIL } from '../../utils/permissionUtils';
import { Order, OrderStatus, ProductCategory, Payment, PaymentMode, Technician } from '../../types';
import { isOrderDeleted } from '../../services/deletedOrdersStore';
import { Modal } from '../common/Modal';
import { Badge } from '../common/Badge';
import { ModifyOrderModal } from '../orders/ModifyOrderModal';
import { formatAnyDate, formatAnyDateTime, parseAnyDate } from '../../utils/dateUtils';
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
  Edit3,
  Trash2,
  Info,
  Check,
  Briefcase,
  Star,
  Layers,
  ChevronRight,
  Sparkles,
  Loader2,
  Lock,
  LogIn
} from 'lucide-react';

const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Technician Assigned',
  'In Progress',
  'Completed',
  'Cancelled'
];

export const ORDER_FILTER_TABS = ['All', 'Active', 'Completed', 'Cancelled', 'Test/Demo'] as const;
export type OrderFilterTab = typeof ORDER_FILTER_TABS[number] | 'Test/Trial';

export const isTestOrTrialOrder = (order: Order): boolean => {
  if (!order) return false;
  // Strictly check explicit flags only - DO NOT falsely flag real orders because customer email,
  // name, summary, or notes happen to contain "test" (e.g. audit test accounts or testing notes)
  if ((order as any).isTest === true || (order as any).isTrial === true) return true;
  if (order.orderType === 'Test' || order.orderType === 'Trial' || order.orderType === 'Demo') return true;
  return false;
};

export interface OrderItemSecondaryDetail {
  label: string;
  value: string;
}

/**
 * Safely resolves the best available human-readable item/part name from existing item aliases.
 * Aliases supported: name, itemName, productName, title, description, serviceName, accessoryName, variantName.
 * Never returns mock text; falls back to 'Item details unavailable' if no name is found.
 */
export const getOrderItemDisplayName = (item: any): string => {
  if (!item || typeof item !== 'object') {
    return 'Item details unavailable';
  }

  const candidateAliases = [
    item.productName,
    item.itemName,
    item.name,
    item.title,
    item.serviceName,
    item.accessoryName,
    item.variantName,
    item.description
  ];

  let fallbackGeneric = '';
  for (const alias of candidateAliases) {
    if (alias !== undefined && alias !== null) {
      const trimmed = String(alias).trim();
      if (trimmed && trimmed !== 'undefined' && trimmed !== 'null') {
        if (trimmed === 'Service Item' || trimmed === 'Item') {
          if (!fallbackGeneric) fallbackGeneric = trimmed;
          continue;
        }
        return trimmed;
      }
    }
  }

  return fallbackGeneric || 'Item details unavailable';
};

/**
 * Extracts secondary item details (brand, model/variant, resolution, category/type)
 * to display beneath the primary item name.
 */
export const getOrderItemSecondaryDetails = (item: any): OrderItemSecondaryDetail[] => {
  if (!item || typeof item !== 'object') return [];

  const details: OrderItemSecondaryDetail[] = [];
  const primaryName = getOrderItemDisplayName(item);

  // 1. Brand
  const brand = String(item.brand || item.brandName || '').trim();
  if (brand && brand !== 'undefined' && brand !== 'null' && brand !== primaryName) {
    details.push({ label: 'Brand', value: brand });
  }

  // 2. Model / Variant
  const modelVariant = String(item.model || item.variant || item.modelVariant || item.modelNumber || '').trim();
  if (modelVariant && modelVariant !== 'undefined' && modelVariant !== 'null' && modelVariant !== primaryName) {
    details.push({ label: 'Model/Variant', value: modelVariant });
  } else if (item.variantName && String(item.variantName).trim() && String(item.variantName).trim() !== primaryName) {
    details.push({ label: 'Variant', value: String(item.variantName).trim() });
  }

  // 3. Resolution
  const resolution = String(item.resolution || '').trim();
  if (resolution && resolution !== 'undefined' && resolution !== 'null' && resolution !== primaryName) {
    details.push({ label: 'Resolution', value: resolution });
  }

  // 4. Category / Type
  const categoryType = String(
    item.category ||
    item.categoryType ||
    (item.type && item.type !== 'Product' && item.type !== 'Service' ? item.type : '')
  ).trim();
  if (categoryType && categoryType !== 'undefined' && categoryType !== 'null' && categoryType !== primaryName) {
    details.push({ label: 'Category/Type', value: categoryType });
  }

  return details;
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
    isOrdersLoading,
    ordersListenerError,
    createOrder,
    updateOrderStatus,
    modifyOrder,
    assignOrderTechnician,
    unassignOrderTechnician,
    deleteOrder,
    bulkDeleteOrders,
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

  const { 
    hasPermission, 
    isSuperAdmin, 
    currentUser, 
    adminProfile, 
    firebaseUser,
    isAuthReady,
    isLoading: isAuthLoading,
    isAuthenticated,
    loginWithEmail,
    loginWithGoogle,
    authError,
    clearAuthError
  } = useAuth();

  // Login form states for unauthenticated redirect view
  const [loginEmailInput, setLoginEmailInput] = useState('admin@homotoz.com');
  const [loginPasswordInput, setLoginPasswordInput] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginFormError, setLoginFormError] = useState<string | null>(null);

  const currentRole = (currentUser?.role || adminProfile?.role || 'SUPER_ADMIN').toString();
  const currentEmail = (currentUser?.email || adminProfile?.email || firebaseUser?.email || '').toLowerCase();
  const effectiveIsSuperAdmin = Boolean(
    isSuperAdmin ||
    isUserSuperAdmin(currentUser || adminProfile || (currentEmail ? { email: currentEmail, role: currentRole } : null)) ||
    currentEmail === SUPER_ADMIN_EMAIL.toLowerCase() ||
    currentEmail === SECONDARY_SUPER_ADMIN_EMAIL.toLowerCase() ||
    currentRole.toUpperCase() === 'SUPER_ADMIN' ||
    currentRole.toUpperCase() === 'SUPER ADMIN' ||
    currentRole.toUpperCase() === 'ADMIN'
  );

  // Helper to trace and log role, orderId, and disabled reason
  const getDeleteDisabledInfo = (orderId?: string) => {
    let disabledReason: string | null = null;
    let isDisabled = false;

    if (isDeletingOrder) {
      isDisabled = true;
      disabledReason = 'Delete API request is currently running in background';
    } else if (!effectiveIsSuperAdmin) {
      isDisabled = true;
      disabledReason = `Current role (${currentRole}) does not have SUPER_ADMIN permissions`;
    } else if (!orderId) {
      isDisabled = true;
      disabledReason = 'No order selected for deletion';
    }

    return {
      currentRole,
      orderId: orderId || 'N/A',
      isDisabled,
      disabledReason
    };
  };

  const logDeleteTrace = (orderId: string, eventName: string) => {
    const trace = getDeleteDisabledInfo(orderId);
    console.log(
      `[DeleteOrderTrace] Event: "${eventName}" | Role: "${trace.currentRole}" | OrderID: "${trace.orderId}" | Disabled: ${trace.isDisabled} | Reason: ${trace.disabledReason || 'None (Button is ENABLED)'}`
    );
  };

  const [selectedStatusTab, setSelectedStatusTab] = useState<string>('All');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('All');
  const [selectedTechFilter, setSelectedTechFilter] = useState<string>('All');
  const [selectedPaymentStatusFilter, setSelectedPaymentStatusFilter] = useState<string>('All');
  const [localSearch, setLocalSearch] = useState<string>('');

  // OrdersPage consumes context orders exclusively from AdminDataContext (single source of truth)
  const effectiveOrders = orders;
  const listenerErrorMessage = ordersListenerError;

  // Delete Order state (Super Admin Only)
  const [orderToDelete, setOrderToDelete] = useState<Order | null>(null);
  const [deleteReason, setDeleteReason] = useState<string>('');
  const [isDeletingOrder, setIsDeletingOrder] = useState<boolean>(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Bulk Cleanup State for Test/Demo tab (Super Admin Only)
  const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([]);
  const [showBulkDeleteModal, setShowBulkDeleteModal] = useState<boolean>(false);
  const [isBulkDeleting, setIsBulkDeleting] = useState<boolean>(false);
  const [bulkDeleteReason, setBulkDeleteReason] = useState<string>('Bulk cleanup of Test/Demo orders');
  const [bulkDeleteError, setBulkDeleteError] = useState<string | null>(null);
  const [bulkDeleteResult, setBulkDeleteResult] = useState<{
    totalRequested: number;
    deletedCount: number;
    failedCount: number;
    results: Array<{ orderId: string; success: boolean; deletedPaymentsCount?: number; error?: string }>;
  } | null>(null);

  const isTestTab = selectedStatusTab === 'Test/Demo' || (selectedStatusTab as string) === 'Test/Trial';

  // 7. Refresh orders:
  // - when Orders page opens
  // - automatically every 5 seconds while Orders page is open
  useEffect(() => {
    refreshOrders().catch(console.warn);
    const interval = setInterval(() => {
      refreshOrders().catch(console.warn);
    }, 5000);
    return () => clearInterval(interval);
  }, [refreshOrders]);

  // Clear selection when changing tabs
  useEffect(() => {
    setSelectedOrderIds([]);
    setBulkDeleteError(null);
    setBulkDeleteResult(null);
  }, [selectedStatusTab]);

  // Toggle single order selection
  const handleToggleSelectOrder = (orderId: string) => {
    setSelectedOrderIds((prev) =>
      prev.includes(orderId) ? prev.filter((id) => id !== orderId) : [...prev, orderId]
    );
  };

  // Toggle select all orders visible on current tab
  const handleToggleSelectAll = () => {
    const visibleIds = filteredOrders.map((o) => o.id);
    const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedOrderIds.includes(id));
    if (allSelected) {
      setSelectedOrderIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedOrderIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const handleOpenBulkDeleteModal = () => {
    if (selectedOrderIds.length === 0) {
      addToast('warning', 'No Orders Selected', 'Please select at least one Test/Demo order to delete.');
      return;
    }
    setBulkDeleteReason('Bulk cleanup of Test/Demo orders by Super Admin');
    setBulkDeleteError(null);
    setBulkDeleteResult(null);
    setShowBulkDeleteModal(true);
  };

  const handleBulkDeleteConfirm = async () => {
    if (selectedOrderIds.length === 0) return;
    setIsBulkDeleting(true);
    setBulkDeleteError(null);
    setBulkDeleteResult(null);

    try {
      // Calls Cloud Run bulk-delete API: deletes order documents and linked payments only, preserves customer profiles, writes server audit log
      const res = await bulkDeleteOrders(selectedOrderIds, bulkDeleteReason);
      setBulkDeleteResult(res);

      if (res.failedCount === 0) {
        if (activeOrderForDetail && selectedOrderIds.includes(activeOrderForDetail.id)) {
          setActiveOrderForDetail(null);
        }
        setSelectedOrderIds([]);
        setShowBulkDeleteModal(false);
      } else {
        // Keep failed IDs selected so user can see what failed
        const failedIds = res.results.filter((r) => !r.success).map((r) => r.orderId);
        setSelectedOrderIds(failedIds);
      }
    } catch (err: any) {
      const msg = err?.message || 'Failed to execute bulk deletion via Cloud Run backend API.';
      setBulkDeleteError(msg);
    } finally {
      setIsBulkDeleting(false);
    }
  };

  // Monitor and log delete disabled condition & role tracing
  useEffect(() => {
    if (orderToDelete) {
      logDeleteTrace(orderToDelete.id, isDeletingOrder ? 'DELETING_API_REQUEST_RUNNING' : 'DELETE_MODAL_READY');
    }
  }, [orderToDelete, isDeletingOrder]);

  const handleOpenDeleteModal = (order: Order) => {
    logDeleteTrace(order.id, 'CLICK_ROW_DELETE_BUTTON');
    setOrderToDelete(order);
    setDeleteReason('');
    setDeleteError(null);
  };

  // Active Order Details state
  const [activeOrderForDetail, setActiveOrderForDetail] = useState<Order | null>(null);
  const [activeDetailTab, setActiveDetailTab] = useState<'overview' | 'payments' | 'timeline'>('overview');

  // Modals state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isModifyOrderModalOpen, setIsModifyOrderModalOpen] = useState(false);
  const [isModifyingOrder, setIsModifyingOrder] = useState(false);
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
    if (!orderToDelete) {
      logDeleteTrace('unknown', 'CONFIRM_CLICK_NO_ORDER');
      return;
    }

    logDeleteTrace(orderToDelete.id, 'CONFIRM_DELETE_API_CALL_START');
    setIsDeletingOrder(true);
    setDeleteError(null);

    try {
      // Calls Cloud Run delete-order API, purges selected order and linked test payments, preserves customer profile, refreshes order list
      await deleteOrder(orderToDelete.id, deleteReason || 'Manual deletion by Super Admin');
      console.log(`[DeleteOrderTrace] PASS: Order ${orderToDelete.id} successfully deleted.`);

      if (activeOrderForDetail?.id === orderToDelete.id) {
        setActiveOrderForDetail(null);
      }
      setSelectedOrderIds((prev) => prev.filter((id) => id !== orderToDelete.id));
      setOrderToDelete(null);
      setDeleteReason('');
    } catch (err: any) {
      console.error(`[DeleteOrderTrace] FAIL: Delete failed for order ${orderToDelete.id}:`, err);
      const backendError = err?.data?.error || err?.message || 'Failed to delete order via Cloud Run backend API.';
      setDeleteError(backendError);
    } finally {
      setIsDeletingOrder(false);
      logDeleteTrace(orderToDelete?.id || 'unknown', 'CONFIRM_DELETE_API_CALL_END');
    }
  };

  // Filter tab counts
  const filterCounts = useMemo(() => {
    const validOrders = effectiveOrders.filter((o) => !isOrderDeleted(o.id));
    const all = validOrders.length;
    // Active tab includes all active (non-completed, non-cancelled) orders, including pending orders
    const active = validOrders.filter((o) => o.status !== 'Completed' && o.status !== 'Cancelled').length;
    const completed = validOrders.filter((o) => o.status === 'Completed').length;
    const cancelled = validOrders.filter((o) => o.status === 'Cancelled').length;
    const testCount = validOrders.filter((o) => isTestOrTrialOrder(o)).length;

    return {
      All: all,
      Active: active,
      Completed: completed,
      Cancelled: cancelled,
      'Test/Demo': testCount,
      'Test/Trial': testCount
    };
  }, [effectiveOrders]);

  // Filtered orders list - Renders raw Firestore orders first, then applies filters
  const filteredOrders = useMemo(() => {
    const query = (localSearch || globalSearchQuery).toLowerCase().trim();
    const matched = effectiveOrders.filter((order) => {
      // Instantly exclude any deleted order from all tabs
      if (!order || isOrderDeleted(order.id)) return false;

      const isTest = isTestOrTrialOrder(order);

      // Status tab matching: All, Active, Completed, Cancelled, Test/Demo
      let matchTab = true;
      if (selectedStatusTab === 'All') {
        // Pending and all orders appear in All tab
        matchTab = true;
      } else if (selectedStatusTab === 'Active') {
        // Pending order must appear in All and Active tabs. Do not hide orders because test/demo detection is wrong.
        matchTab = order.status !== 'Completed' && order.status !== 'Cancelled';
      } else if (selectedStatusTab === 'Completed') {
        matchTab = order.status === 'Completed';
      } else if (selectedStatusTab === 'Cancelled') {
        matchTab = order.status === 'Cancelled';
      } else if (selectedStatusTab === 'Test/Demo' || (selectedStatusTab as string) === 'Test/Trial') {
        matchTab = isTest;
      }

      const matchCategory = selectedCategoryFilter === 'All' || order.category === selectedCategoryFilter;
      const matchTech =
        selectedTechFilter === 'All' ||
        (selectedTechFilter === 'unassigned' ? !order.technicianId : order.technicianId === selectedTechFilter);
      const matchPaymentStatus =
        selectedPaymentStatusFilter === 'All' || order.paymentStatus === selectedPaymentStatusFilter;

      // Search by Order ID, customer name, phone, email, technician, address, items
      const matchQuery =
        !query ||
        (order.id || '').toLowerCase().includes(query) ||
        (order.customerName || '').toLowerCase().includes(query) ||
        (order.customerPhone || '').toLowerCase().includes(query) ||
        (order.customerEmail ? order.customerEmail.toLowerCase().includes(query) : false) ||
        (order.technicianName ? order.technicianName.toLowerCase().includes(query) : false) ||
        (order.serviceAddress ? order.serviceAddress.toLowerCase().includes(query) : false) ||
        (order.itemSummary ? order.itemSummary.toLowerCase().includes(query) : false);

      return matchTab && matchCategory && matchTech && matchPaymentStatus && matchQuery;
    });

    // Sort by createdAt descending (newest first)
    const sorted = [...matched].sort((a, b) => {
      const timeA = a.createdAt ? new Date(a.createdAt).getTime() : (a.bookingDate ? new Date(a.bookingDate).getTime() : 0);
      const timeB = b.createdAt ? new Date(b.createdAt).getTime() : (b.bookingDate ? new Date(b.bookingDate).getTime() : 0);
      return timeB - timeA;
    });

    // Detailed audit logging of raw Firestore order count and filtered count
    console.log(`[OrdersPage] Raw Firestore order count: ${effectiveOrders.length}, filtered count: ${sorted.length}, Tab: "${selectedStatusTab}"`);
    
    const TARGET_ORDER_ID = 'HMTZ-ORD-1789814421183';
    const targetInRaw = effectiveOrders.find((o) => o.id === TARGET_ORDER_ID || (o as any).orderId === TARGET_ORDER_ID);

    if (targetInRaw) {
      const isTest = isTestOrTrialOrder(targetInRaw);
      const isDeleted = isOrderDeleted(targetInRaw.id);

      // 1. Log confirm snapshot contains this order & raw fields
      console.log(`[Trace: ${TARGET_ORDER_ID}] Realtime snapshot CONTAINS this order: true (effectiveOrders count: ${effectiveOrders.length})`);
      console.log(`[Trace: ${TARGET_ORDER_ID}] Raw fields for this order:`, {
        id: targetInRaw.id,
        orderId: (targetInRaw as any).orderId,
        customerName: targetInRaw.customerName,
        customerPhone: targetInRaw.customerPhone,
        customerEmail: targetInRaw.customerEmail,
        category: targetInRaw.category,
        serviceName: targetInRaw.serviceName,
        totalAmount: targetInRaw.totalAmount,
        status: targetInRaw.status,
        paymentStatus: targetInRaw.paymentStatus,
        technicianId: targetInRaw.technicianId,
        technicianName: targetInRaw.technicianName,
        createdAt: targetInRaw.createdAt,
        bookingDate: targetInRaw.bookingDate,
        isTest: targetInRaw.isTest,
        orderType: targetInRaw.orderType
      });

      // 2. Log normalized status
      console.log(`[Trace: ${TARGET_ORDER_ID}] Normalized status: "${targetInRaw.status}"`);

      // 3. Log isTestOrTrialOrder result
      console.log(`[Trace: ${TARGET_ORDER_ID}] isTestOrTrialOrder result: ${isTest}`);

      // 4. Log All tab inclusion result
      const matchCategory = selectedCategoryFilter === 'All' || targetInRaw.category === selectedCategoryFilter;
      const matchTech = selectedTechFilter === 'All' || (selectedTechFilter === 'unassigned' ? !targetInRaw.technicianId : targetInRaw.technicianId === selectedTechFilter);
      const matchPaymentStatus = selectedPaymentStatusFilter === 'All' || targetInRaw.paymentStatus === selectedPaymentStatusFilter;
      const matchQuery =
        !query ||
        (targetInRaw.id || '').toLowerCase().includes(query) ||
        (targetInRaw.customerName || '').toLowerCase().includes(query) ||
        (targetInRaw.customerPhone || '').toLowerCase().includes(query) ||
        (targetInRaw.customerEmail ? targetInRaw.customerEmail.toLowerCase().includes(query) : false) ||
        (targetInRaw.technicianName ? targetInRaw.technicianName.toLowerCase().includes(query) : false) ||
        (targetInRaw.serviceAddress ? targetInRaw.serviceAddress.toLowerCase().includes(query) : false) ||
        (targetInRaw.itemSummary ? targetInRaw.itemSummary.toLowerCase().includes(query) : false);

      const allTabIncluded = !isDeleted && matchCategory && matchTech && matchPaymentStatus && matchQuery;
      console.log(`[Trace: ${TARGET_ORDER_ID}] All tab inclusion result: ${allTabIncluded} (isDeleted: ${isDeleted}, matchCategory: ${matchCategory}, matchTech: ${matchTech}, matchPayment: ${matchPaymentStatus}, matchQuery: ${matchQuery})`);

      // 5. Log Active tab inclusion result
      const activeStatusMatch = targetInRaw.status !== 'Completed' && targetInRaw.status !== 'Cancelled';
      const activeTabIncluded = activeStatusMatch && !isDeleted && matchCategory && matchTech && matchPaymentStatus && matchQuery;
      console.log(`[Trace: ${TARGET_ORDER_ID}] Active tab inclusion result: ${activeTabIncluded} (activeStatusMatch: ${activeStatusMatch}, status: "${targetInRaw.status}")`);

      // 6. Log createdAt parsing result
      const parsedCreatedAt = targetInRaw.createdAt ? parseAnyDate(targetInRaw.createdAt) : null;
      const millisCreatedAt = parsedCreatedAt ? parsedCreatedAt.getTime() : null;
      console.log(`[Trace: ${TARGET_ORDER_ID}] createdAt parsing result: raw="${targetInRaw.createdAt}", parsedISO="${parsedCreatedAt ? parsedCreatedAt.toISOString() : 'Invalid/Null'}", timestampMillis=${millisCreatedAt}`);

      // 7. Log final filteredOrders contains order: true/false
      const inFinalFiltered = sorted.some((o) => o.id === TARGET_ORDER_ID || (o as any).orderId === TARGET_ORDER_ID);
      console.log(`[Trace: ${TARGET_ORDER_ID}] final filteredOrders contains order: ${inFinalFiltered} (currentTab: "${selectedStatusTab}")`);

      // 8. If hidden, print exact exclusion reason
      if (!inFinalFiltered) {
        const reasons: string[] = [];
        if (isDeleted) {
          reasons.push(`Excluded by local deleted orders tombstone (isOrderDeleted("${targetInRaw.id}") === true)`);
        }
        if (selectedStatusTab === 'Active' && !activeStatusMatch) {
          reasons.push(`Active tab requires status !== 'Completed' and !== 'Cancelled', but order status is "${targetInRaw.status}"`);
        } else if (selectedStatusTab === 'Completed' && targetInRaw.status !== 'Completed') {
          reasons.push(`Completed tab requires status === 'Completed', but order status is "${targetInRaw.status}"`);
        } else if (selectedStatusTab === 'Cancelled' && targetInRaw.status !== 'Cancelled') {
          reasons.push(`Cancelled tab requires status === 'Cancelled', but order status is "${targetInRaw.status}"`);
        } else if ((selectedStatusTab === 'Test/Demo' || (selectedStatusTab as string) === 'Test/Trial') && !isTest) {
          reasons.push(`Test/Demo tab requires isTestOrTrialOrder === true, but order is not flagged as test`);
        }
        if (!matchCategory) {
          reasons.push(`Category filter is "${selectedCategoryFilter}", but order category is "${targetInRaw.category}"`);
        }
        if (!matchTech) {
          reasons.push(`Technician filter is "${selectedTechFilter}", but order technicianId is "${targetInRaw.technicianId || 'unassigned'}"`);
        }
        if (!matchPaymentStatus) {
          reasons.push(`Payment status filter is "${selectedPaymentStatusFilter}", but order paymentStatus is "${targetInRaw.paymentStatus}"`);
        }
        if (!matchQuery) {
          reasons.push(`Search query "${query}" did not match order fields`);
        }
        console.warn(`[Trace: ${TARGET_ORDER_ID}] EXACT EXCLUSION REASON: ${reasons.join(' | ')}`);
      } else {
        console.log(`[Trace: ${TARGET_ORDER_ID}] Order is ACTIVE & VISIBLE in filteredOrders on tab "${selectedStatusTab}"!`);
      }
    } else {
      console.log(`[Trace: ${TARGET_ORDER_ID}] Realtime snapshot CONTAINS this order: false (effectiveOrders count: ${effectiveOrders.length})`);
      console.log(`[Trace: ${TARGET_ORDER_ID}] final filteredOrders contains order: false`);
      if (listenerErrorMessage) {
        console.error(`[Trace: ${TARGET_ORDER_ID}] Listener error: "${listenerErrorMessage}"`);
      }
      console.warn(`[Trace: ${TARGET_ORDER_ID}] EXACT EXCLUSION REASON: Order "${TARGET_ORDER_ID}" was not returned in the Firestore realtime snapshot.`);
    }

    return sorted;
  }, [
    effectiveOrders,
    selectedStatusTab,
    selectedCategoryFilter,
    selectedTechFilter,
    selectedPaymentStatusFilter,
    localSearch,
    globalSearchQuery
  ]);

  // Overall Financial & Dispatch KPIs
  const kpis = useMemo(() => {
    const totalOrdersCount = effectiveOrders.length;
    const pendingUnassigned = effectiveOrders.filter((o) => !o.technicianId && o.status !== 'Completed' && o.status !== 'Cancelled').length;
    const assignedInProgress = effectiveOrders.filter((o) => o.technicianId && o.status !== 'Completed' && o.status !== 'Cancelled').length;
    const completedCount = effectiveOrders.filter((o) => o.status === 'Completed').length;

    let totalOrderValue = 0;
    let totalCollectedAmount = 0;
    let totalOutstandingDue = 0;

    effectiveOrders.forEach((ord) => {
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
  }, [effectiveOrders, getOrderFinancials]);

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
      if (techFilterMatchCategoryOnly && activeOrderForDetail?.category) {
        const orderCat = activeOrderForDetail.category.toLowerCase();
        const matchesCategory = techSpecs.some(
          (spec) => (spec || '').toLowerCase() === orderCat
        );
        if (!matchesCategory) return false;
      }

      if (query) {
        const matchName = (tech.name || '').toLowerCase().includes(query);
        const matchPhone = (tech.phone || '').includes(query);
        const matchArea = (tech.serviceArea || '').toLowerCase().includes(query);
        const matchSpec = techSpecs.some((s) => (s || '').toLowerCase().includes(query));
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

  // 1. Wait for Firebase onAuthStateChanged before rendering or subscribing to /orders
  if (!isAuthReady || isAuthLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[450px] p-8 text-center bg-white rounded-2xl border border-slate-200 shadow-sm my-6">
        <div className="w-14 h-14 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mb-4 shadow-inner">
          <Loader2 className="w-7 h-7 animate-spin" />
        </div>
        <h3 className="text-base font-bold text-slate-900">Verifying Staff Authentication</h3>
        <p className="text-xs text-slate-500 mt-1 max-w-sm">
          Waiting for Firebase Auth to resolve and restore your authenticated staff session before accessing orders...
        </p>
      </div>
    );
  }

  // 2. If logged out, redirect to Admin Login instead of showing empty Orders
  if (!isAuthenticated || !firebaseUser) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[520px] p-6 text-center my-6 animate-in fade-in duration-300">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden text-left">
          {/* Header */}
          <div className="bg-slate-900 px-6 py-6 text-white text-center relative overflow-hidden">
            <div className="w-12 h-12 bg-blue-600 rounded-xl mx-auto flex items-center justify-center shadow-lg shadow-blue-500/30 mb-3">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <h2 className="text-lg font-bold">Admin Portal Staff Login</h2>
            <p className="text-xs text-slate-400 mt-1">
              Authentication required to access customer orders and dispatch streams
            </p>
          </div>

          <div className="p-6 space-y-4">
            {(loginFormError || authError) && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2.5 text-xs text-rose-700">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-500 mt-0.5" />
                <div className="flex-1 leading-relaxed">
                  <span className="font-semibold">Authentication Notice:</span> {loginFormError || authError}
                </div>
              </div>
            )}

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!loginEmailInput.trim() || !loginPasswordInput) return;
                setIsLoggingIn(true);
                setLoginFormError(null);
                clearAuthError();
                try {
                  await loginWithEmail(loginEmailInput.trim(), loginPasswordInput);
                } catch (err: any) {
                  setLoginFormError(err?.message || 'Login failed. Please check your credentials.');
                } finally {
                  setIsLoggingIn(false);
                }
              }}
              className="space-y-4"
            >
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    Staff Email
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setLoginEmailInput('admin@homotoz.com')}
                      className="text-[11px] text-blue-600 hover:text-blue-700 font-medium cursor-pointer"
                    >
                      admin@
                    </button>
                    <span className="text-slate-300">|</span>
                    <button
                      type="button"
                      onClick={() => setLoginEmailInput('rashidkhan732001@gmail.com')}
                      className="text-[11px] text-blue-600 hover:text-blue-700 font-medium cursor-pointer"
                    >
                      rashidkhan@
                    </button>
                  </div>
                </div>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={loginEmailInput}
                    onChange={(e) => setLoginEmailInput(e.target.value)}
                    placeholder="admin@homotoz.com"
                    className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={loginPasswordInput}
                    onChange={(e) => setLoginPasswordInput(e.target.value)}
                    placeholder="Enter staff password"
                    className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-900"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoggingIn}
                className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-sm shadow-blue-500/20 disabled:opacity-50"
              >
                {isLoggingIn ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Signing in & Attaching /orders...</span>
                  </>
                ) : (
                  <>
                    <LogIn className="w-4 h-4" />
                    <span>Sign In to Access Orders</span>
                  </>
                )}
              </button>
            </form>

            <div className="relative my-4 text-center">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200" />
              </div>
              <span className="relative px-3 bg-white text-[11px] text-slate-400 uppercase tracking-wider font-semibold">
                Or authenticate with
              </span>
            </div>

            <button
              type="button"
              onClick={async () => {
                setIsLoggingIn(true);
                setLoginFormError(null);
                clearAuthError();
                try {
                  await loginWithGoogle();
                } catch (err: any) {
                  setLoginFormError(err?.message || 'Google sign-in failed');
                } finally {
                  setIsLoggingIn(false);
                }
              }}
              disabled={isLoggingIn}
              className="w-full py-2.5 px-4 border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>Continue with Google</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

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

      {/* Backend Live Status / Error Banner */}
      {listenerErrorMessage && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs text-red-900">
          <div className="flex items-start sm:items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5 sm:mt-0" />
            <span>
              <strong>Backend Orders API Notice:</strong> {listenerErrorMessage}
              {!firebaseUser ? " (Click the Admin profile icon in the top right header to sign in with your staff account)" : ` (Active staff: ${firebaseUser.email})`}
            </span>
          </div>
          <button
            type="button"
            onClick={() => refreshOrders()}
            className="self-start sm:self-auto px-3 py-1 bg-white border border-red-300 rounded-lg text-red-900 font-medium hover:bg-red-100 transition-colors shrink-0 cursor-pointer"
          >
            Retry Live Fetch
          </button>
        </div>
      )}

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

              {/* Live Sync / Refresh button */}
              <button
                type="button"
                onClick={() => refreshOrders()}
                disabled={isOrdersLoading}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border border-slate-200 rounded-lg bg-white text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-50 cursor-pointer"
                title="Refresh live orders from Firestore"
              >
                <RotateCcw className={`w-3.5 h-3.5 text-slate-500 ${isOrdersLoading ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>
          </div>          {/* Status Tabs Navigation: All, Active, Completed, Cancelled, Test/Demo */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs border-t border-slate-100 pt-2.5">
            {ORDER_FILTER_TABS.map((tab) => {
              const count = filterCounts[tab] || 0;
              const isSelected = selectedStatusTab === tab || (tab === 'Test/Demo' && (selectedStatusTab as string) === 'Test/Trial');
              return (
                <button
                  key={tab}
                  onClick={() => setSelectedStatusTab(tab)}
                  className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition-colors flex items-center gap-1.5 cursor-pointer ${
                    isSelected
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <span>{tab}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                      isSelected ? 'bg-blue-700 text-white' : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Test/Demo Bulk Cleanup Action Bar */}
        {isTestTab && (
          <div className="mx-4 mt-3 mb-1 p-3 bg-amber-50/80 border border-amber-200 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-amber-100 text-amber-800 rounded-lg shrink-0">
                <Sparkles className="w-4 h-4 text-amber-700" />
              </div>
              <div>
                <div className="text-xs font-bold text-amber-900 flex items-center gap-2 flex-wrap">
                  <span>Test & Demo Orders Cleanup</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] bg-amber-200 text-amber-900 font-semibold">
                    {filteredOrders.length} {filteredOrders.length === 1 ? 'Order' : 'Orders'}
                  </span>
                  {selectedOrderIds.length > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] bg-blue-100 text-blue-800 font-bold border border-blue-200">
                      {selectedOrderIds.length} Selected
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-amber-800 mt-0.5">
                  Select test/demo orders to bulk purge their order records and linked payments. Customer profiles are preserved.
                </p>
              </div>
            </div>

            {effectiveIsSuperAdmin && (
              <div className="flex items-center gap-2 w-full sm:w-auto justify-end shrink-0">
                <button
                  type="button"
                  id="btn-toggle-select-all-test-orders"
                  onClick={handleToggleSelectAll}
                  disabled={filteredOrders.length === 0}
                  className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {filteredOrders.length > 0 && filteredOrders.every((o) => selectedOrderIds.includes(o.id))
                    ? 'Deselect All'
                    : 'Select All'}
                </button>

                <button
                  id="btn-bulk-delete-test-orders"
                  type="button"
                  onClick={handleOpenBulkDeleteModal}
                  disabled={selectedOrderIds.length === 0 || isBulkDeleting}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shadow-xs shadow-rose-600/20"
                  title={
                    selectedOrderIds.length === 0
                      ? 'Select test/demo orders to bulk delete'
                      : `Bulk delete ${selectedOrderIds.length} selected orders`
                  }
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Bulk Delete ({selectedOrderIds.length})</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Orders Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 text-slate-500 font-semibold border-b border-slate-200">
              <tr>
                {isTestTab && (
                  <th className="w-10 px-3 py-3 text-center">
                    <input
                      type="checkbox"
                      id="select-all-orders-header-checkbox"
                      aria-label="Select all test orders"
                      className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                      checked={filteredOrders.length > 0 && filteredOrders.every((o) => selectedOrderIds.includes(o.id))}
                      ref={(el) => {
                        if (el) {
                          const anySelected = filteredOrders.some((o) => selectedOrderIds.includes(o.id));
                          const allSelected = filteredOrders.length > 0 && filteredOrders.every((o) => selectedOrderIds.includes(o.id));
                          el.indeterminate = anySelected && !allSelected;
                        }
                      }}
                      onChange={handleToggleSelectAll}
                    />
                  </th>
                )}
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
              {isOrdersLoading && filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={isTestTab ? 11 : 10} className="px-4 py-12 text-center text-slate-500">
                    <Loader2 className="w-8 h-8 mx-auto mb-2 text-blue-600 animate-spin" />
                    <p className="font-semibold text-sm text-slate-700">Loading live orders from Firestore...</p>
                    <p className="text-xs text-slate-400 mt-1">Project: homotoz | /orders</p>
                  </td>
                </tr>
              ) : filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={isTestTab ? 11 : 10} className="px-4 py-12 text-center text-slate-400">
                    <ShoppingBag className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                    <p className="font-medium text-sm text-slate-600">No customer orders found matching this filter criteria.</p>
                    {listenerErrorMessage && (
                      <p className="text-xs text-amber-600 mt-1">Notice: {listenerErrorMessage}</p>
                    )}
                    <button
                      type="button"
                      onClick={() => refreshOrders()}
                      className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 shadow-xs cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
                      Refresh Live Orders
                    </button>
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => {
                  const financials = getOrderFinancials(order);
                  const isUnassigned = !order.technicianId;
                  const isSelected = selectedOrderIds.includes(order.id);
                  return (
                    <tr
                      key={order.id}
                      className={`transition-colors ${
                        isSelected ? 'bg-blue-50/70 hover:bg-blue-50/90' : 'hover:bg-slate-50/80'
                      }`}
                    >
                      {isTestTab && (
                        <td className="w-10 px-3 py-3.5 text-center">
                          <input
                            type="checkbox"
                            id={`checkbox-select-order-${order.id}`}
                            aria-label={`Select order ${order.id}`}
                            className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                            checked={isSelected}
                            onChange={() => handleToggleSelectOrder(order.id)}
                          />
                        </td>
                      )}
                      <td className="px-3.5 py-3.5 font-bold text-blue-600 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span>{order.id}</span>
                          {isTestOrTrialOrder(order) && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                              Test/Demo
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
                        <div
                          className="truncate font-medium text-slate-800"
                          title={
                            order.itemSummary ||
                            (order.items && order.items.length > 0
                              ? order.items.map((i: any) => `${i.quantity || 1}x ${getOrderItemDisplayName(i)}`).join(', ')
                              : order.serviceName || 'Service Order')
                          }
                        >
                          {order.itemSummary ||
                            (order.items && order.items.length > 0
                              ? order.items.map((i: any) => `${i.quantity || 1}x ${getOrderItemDisplayName(i)}`).join(', ')
                              : order.serviceName || 'Service Order')}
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
                          {effectiveIsSuperAdmin && (
                            <button
                              id={`btn-delete-order-${order.id}`}
                              onClick={() => handleOpenDeleteModal(order)}
                              disabled={isDeletingOrder}
                              title={
                                isDeletingOrder
                                  ? 'Deleting order in progress...'
                                  : 'Delete Order (Super Admin Only)'
                              }
                              className="px-2 py-1 text-xs font-semibold bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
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
                {hasPermission('orders', 'edit') && (
                  <button
                    id={`btn-detail-modify-order-${activeOrderForDetail.id}`}
                    onClick={() => setIsModifyOrderModalOpen(true)}
                    disabled={
                      activeOrderForDetail.status === 'Completed' ||
                      activeOrderForDetail.status === 'Cancelled'
                    }
                    title={
                      activeOrderForDetail.status === 'Completed'
                        ? 'Installation Completed orders are read-only'
                        : activeOrderForDetail.status === 'Cancelled'
                        ? 'Cancelled orders cannot be modified'
                        : 'Modify Order (Hardware, Services & Quantities)'
                    }
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                      activeOrderForDetail.status === 'Completed' || activeOrderForDetail.status === 'Cancelled'
                        ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed opacity-60'
                        : 'bg-blue-50 text-blue-700 hover:bg-blue-100 border-blue-200 shadow-2xs'
                    }`}
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Modify Order
                  </button>
                )}
                {effectiveIsSuperAdmin && (
                  <button
                    id={`btn-detail-delete-order-${activeOrderForDetail.id}`}
                    onClick={() => handleOpenDeleteModal(activeOrderForDetail)}
                    disabled={isDeletingOrder}
                    title={
                      isDeletingOrder
                        ? 'Deleting order in progress...'
                        : 'Delete Order (Super Admin Only)'
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 text-xs font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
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
                    <div className="flex items-center gap-3">
                      <span className="text-[11px] font-normal text-slate-500">Itemized billing specification</span>
                      {hasPermission('orders', 'edit') &&
                        activeOrderForDetail.status !== 'Completed' &&
                        activeOrderForDetail.status !== 'Cancelled' && (
                          <button
                            type="button"
                            onClick={() => setIsModifyOrderModalOpen(true)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-800 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            Modify Items
                          </button>
                        )}
                    </div>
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
                        {(activeOrderForDetail.items || []).map((item, idx) => {
                          const displayName = getOrderItemDisplayName(item);
                          const secondaryDetails = getOrderItemSecondaryDetails(item);
                          const resolvedType = item.type || (item.serviceName ? 'Service' : 'Product');

                          return (
                            <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                              <td className="py-2.5 align-top">
                                <span
                                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                    resolvedType === 'Product'
                                      ? 'bg-blue-50 text-blue-700 border border-blue-100'
                                      : 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                                  }`}
                                >
                                  {resolvedType}
                                </span>
                              </td>
                              <td className="py-2.5 align-top">
                                <div className="font-semibold text-slate-800 text-xs sm:text-sm">
                                  {displayName}
                                </div>
                                {secondaryDetails.length > 0 && (
                                  <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[11px]">
                                    {secondaryDetails.map((sec, sIdx) => (
                                      <span
                                        key={sIdx}
                                        className="inline-flex items-center px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200/60 font-medium"
                                      >
                                        <span className="text-slate-400 mr-1">{sec.label}:</span>
                                        <span className="text-slate-700 font-semibold">{sec.value}</span>
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </td>
                              <td className="py-2.5 text-center text-slate-600 align-top">{item.quantity}</td>
                              <td className="py-2.5 text-right font-mono align-top">₹{Number(item.unitPrice ?? item.price ?? 0).toLocaleString('en-IN')}</td>
                              <td className="py-2.5 text-right font-bold text-slate-900 font-mono align-top">
                                ₹{Number(item.totalPrice ?? ((item.unitPrice ?? item.price ?? 0) * (item.quantity ?? 1))).toLocaleString('en-IN')}
                              </td>
                            </tr>
                          );
                        })}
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

                {/* Itemized Modification History */}
                {Array.isArray(activeOrderForDetail.modificationHistory) && activeOrderForDetail.modificationHistory.length > 0 && (
                  <div className="space-y-3 pt-3 border-t border-slate-200">
                    <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-blue-600" />
                      Itemized Modification History ({activeOrderForDetail.modificationHistory.length})
                    </h4>
                    <div className="space-y-2.5">
                      {activeOrderForDetail.modificationHistory.map((mod, mIdx) => (
                        <div key={mod.id || mIdx} className="p-3 bg-white border border-slate-200 rounded-xl space-y-2 text-xs">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <span className="font-bold text-slate-900">Modified by {mod.modifiedBy}</span>
                              {mod.reason && <p className="text-[11px] text-slate-600 mt-0.5 italic">"{mod.reason}"</p>}
                            </div>
                            <span className="text-[10px] text-slate-400 font-mono shrink-0">
                              {formatAnyDateTime(mod.timestamp)}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-3 text-[11px] pt-1 border-t border-slate-100">
                            <div>
                              <span className="text-slate-400">Old Total: </span>
                              <strong className="text-slate-700 font-mono">₹{mod.oldGrandTotal.toLocaleString('en-IN')}</strong>
                            </div>
                            <div>
                              <span className="text-slate-400">New Total: </span>
                              <strong className="text-slate-900 font-mono">₹{mod.newGrandTotal.toLocaleString('en-IN')}</strong>
                            </div>
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              mod.differenceType === 'EXTRA_PAYABLE'
                                ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                : mod.differenceType === 'REFUND_DUE'
                                ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                : 'bg-slate-100 text-slate-700'
                            }`}>
                              {mod.differenceType === 'EXTRA_PAYABLE' ? `+₹${mod.paymentDifference.toLocaleString('en-IN')} Extra Payable` : (mod.differenceType === 'REFUND_DUE' ? `-₹${Math.abs(mod.paymentDifference).toLocaleString('en-IN')} Refund Due` : 'Price Neutral')}
                            </span>
                          </div>

                          {/* Items delta badges */}
                          {Boolean(mod.itemsAdded?.length || mod.itemsRemoved?.length || mod.quantityChanges?.length) && (
                            <div className="flex flex-wrap gap-1.5 pt-1 text-[10px]">
                              {(mod.itemsAdded || []).map((ai, aIdx) => (
                                <span key={aIdx} className="px-1.5 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded">
                                  + {ai.quantity}x {ai.name || ai.productName}
                                </span>
                              ))}
                              {(mod.quantityChanges || []).map((qc, qIdx) => (
                                <span key={qIdx} className="px-1.5 py-0.5 bg-blue-50 text-blue-700 border border-blue-200 rounded">
                                  {qc.name}: {qc.oldQty} → {qc.newQty}
                                </span>
                              ))}
                              {(mod.itemsRemoved || []).map((ri, rIdx) => (
                                <span key={rIdx} className="px-1.5 py-0.5 bg-rose-50 text-rose-700 border border-rose-200 rounded">
                                  - {ri.name || ri.productName}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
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
                  const activeCat = (activeOrderForDetail.category || '').toLowerCase();
                  const hasSkillMatch = activeCat ? techSpecs.some(
                    (s) => (s || '').toLowerCase() === activeCat
                  ) : true;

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
                                  activeCat && (sp || '').toLowerCase() === activeCat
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
                <h4 className="text-xs font-bold text-rose-900">Permanent Order Deletion</h4>
                <p className="text-[11px] text-rose-800 leading-relaxed">
                  Permanently delete order document <strong className="font-mono text-rose-950">{orderToDelete.id}</strong> and purge linked test payment records via Cloud Run backend API.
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
                Reason for Deletion <span className="text-slate-400 font-normal">(Optional • Recorded in server audit log)</span>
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

            {/* Backend Error Display */}
            {deleteError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
                <div className="space-y-0.5">
                  <div className="font-semibold text-rose-800">Order Deletion Error</div>
                  <div className="text-[11px] text-rose-700">{deleteError}</div>
                </div>
              </div>
            )}

            {/* Modal Footer Buttons */}
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
              <button
                id="btn-cancel-delete-order"
                type="button"
                onClick={() => {
                  setOrderToDelete(null);
                  setDeleteReason('');
                  setDeleteError(null);
                }}
                disabled={isDeletingOrder}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Cancel
              </button>
              <button
                id="btn-confirm-delete-order"
                type="button"
                onClick={handleDeleteOrderConfirm}
                disabled={isDeletingOrder}
                className="px-4 py-2 text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded-lg transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-xs shadow-rose-600/20"
              >
                {isDeletingOrder ? (
                  <>
                    <RotateCcw className="w-3.5 h-3.5 animate-spin" />
                    Deleting Order...
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete Order
                  </>
                )}
              </button>
            </div>
          </div>
        </Modal>
      )}
      {/* ====================================================================== */}
      {/* BULK DELETE TEST/DEMO ORDERS CONFIRMATION MODAL (SUPER ADMIN ONLY)     */}
      {/* ====================================================================== */}
      {showBulkDeleteModal && (
        <Modal
          isOpen={showBulkDeleteModal}
          onClose={() => {
            if (!isBulkDeleting) {
              setShowBulkDeleteModal(false);
              setBulkDeleteError(null);
              setBulkDeleteResult(null);
            }
          }}
          title="Bulk Cleanup Test/Demo Orders"
          maxWidth="lg"
        >
          <div className="space-y-4">
            {/* Warning Callout & Safety Guarantees */}
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl space-y-2">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-bold text-rose-900 text-xs sm:text-sm">
                    Permanent Deletion: {selectedOrderIds.length} Selected Test/Demo Orders
                  </div>
                  <p className="text-[11px] text-rose-800 leading-relaxed">
                    You are about to permanently purge the selected order documents and their linked payment records via the Cloud Run backend API.
                  </p>
                </div>
              </div>

              {/* Explicit Safety Guarantees */}
              <div className="pt-2 border-t border-rose-200/60 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                <div className="flex items-center gap-1.5 text-emerald-800 font-semibold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Customer profiles will NEVER be deleted</span>
                </div>
                <div className="flex items-center gap-1.5 text-blue-800 font-semibold">
                  <Shield className="w-4 h-4 text-blue-600 shrink-0" />
                  <span>Server-side audit log will be created</span>
                </div>
              </div>
            </div>

            {/* Selected Count & Order IDs Breakdown */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                  Target Orders ({selectedOrderIds.length})
                </span>
                <span className="text-[11px] text-slate-500 font-semibold">
                  Total Value: ₹
                  {orders
                    .filter((o) => selectedOrderIds.includes(o.id))
                    .reduce((sum, o) => sum + Number(o.totalAmount || o.finalAmount || 0), 0)
                    .toLocaleString('en-IN')}
                </span>
              </div>

              {/* Scrollable list of selected orders */}
              <div className="max-h-56 overflow-y-auto divide-y divide-slate-200/80 border border-slate-200 rounded-lg bg-white">
                {selectedOrderIds.map((orderId) => {
                  const targetOrder = orders.find((o) => o.id === orderId);
                  const itemResult = bulkDeleteResult?.results?.find((r) => r.orderId === orderId);
                  return (
                    <div key={orderId} className="p-2.5 flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono font-bold text-blue-700">{orderId}</span>
                        {targetOrder ? (
                          <div className="truncate">
                            <span className="font-semibold text-slate-900">{targetOrder.customerName}</span>
                            <span className="text-slate-400 font-mono text-[10px] ml-1.5">{targetOrder.customerPhone}</span>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic text-[11px]">(Order in queue)</span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {targetOrder && (
                          <span className="font-semibold text-slate-800">
                            ₹{Number(targetOrder.totalAmount || targetOrder.finalAmount || 0).toLocaleString('en-IN')}
                          </span>
                        )}
                        {itemResult && (
                          itemResult.success ? (
                            <span className="px-1.5 py-0.5 text-[10px] font-bold bg-emerald-100 text-emerald-800 rounded border border-emerald-200">
                              Purged ({itemResult.deletedPaymentsCount || 0} payments)
                            </span>
                          ) : (
                            <span className="px-1.5 py-0.5 text-[10px] font-bold bg-rose-100 text-rose-800 rounded border border-rose-200" title={itemResult.error}>
                              Failed: {itemResult.error}
                            </span>
                          )
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Optional Reason Input */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Reason for Bulk Deletion <span className="text-slate-400 font-normal">(Recorded in server audit log)</span>
              </label>
              <input
                type="text"
                value={bulkDeleteReason}
                onChange={(e) => setBulkDeleteReason(e.target.value)}
                placeholder="e.g. Test / Demo orders cleanup before release"
                disabled={isBulkDeleting}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500 disabled:bg-slate-100 text-slate-800"
              />
            </div>

            {/* Per-order Failures / Error Summary */}
            {bulkDeleteError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
                <div className="space-y-0.5">
                  <div className="font-semibold text-rose-800">Bulk Cleanup Error</div>
                  <div className="text-[11px] text-rose-700">{bulkDeleteError}</div>
                </div>
              </div>
            )}

            {bulkDeleteResult && bulkDeleteResult.failedCount > 0 && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 space-y-1.5">
                <div className="font-semibold text-amber-900 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  <span>
                    Partial Cleanup: {bulkDeleteResult.deletedCount} succeeded, {bulkDeleteResult.failedCount} failed
                  </span>
                </div>
                <div className="text-[11px] text-amber-800">
                  The following orders could not be deleted by the server:
                </div>
                <ul className="list-disc list-inside space-y-0.5 text-[11px] font-mono text-rose-700 bg-white/70 p-2 rounded border border-amber-200">
                  {bulkDeleteResult.results
                    .filter((r) => !r.success)
                    .map((r) => (
                      <li key={r.orderId}>
                        <strong>{r.orderId}</strong>: {r.error || 'Permission denied or document locked'}
                      </li>
                    ))}
                </ul>
              </div>
            )}

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
              <button
                id="btn-cancel-bulk-delete"
                type="button"
                onClick={() => {
                  setShowBulkDeleteModal(false);
                  setBulkDeleteError(null);
                  setBulkDeleteResult(null);
                }}
                disabled={isBulkDeleting}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {bulkDeleteResult && bulkDeleteResult.deletedCount > 0 ? 'Close' : 'Cancel'}
              </button>

              <button
                id="btn-confirm-bulk-delete"
                type="button"
                onClick={handleBulkDeleteConfirm}
                disabled={isBulkDeleting || selectedOrderIds.length === 0}
                className="px-4 py-2 text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded-lg transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-xs shadow-rose-600/20"
              >
                {isBulkDeleting ? (
                  <>
                    <RotateCcw className="w-3.5 h-3.5 animate-spin" />
                    Purging {selectedOrderIds.length} Orders...
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    Confirm Bulk Delete ({selectedOrderIds.length})
                  </>
                )}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* MODIFY ORDER MODAL */}
      {isModifyOrderModalOpen && activeOrderForDetail && (
        <ModifyOrderModal
          isOpen={isModifyOrderModalOpen}
          onClose={() => setIsModifyOrderModalOpen(false)}
          order={activeOrderForDetail}
          catalogProducts={products}
          catalogServices={services}
          isSaving={isModifyingOrder}
          onSave={async (params) => {
            setIsModifyingOrder(true);
            try {
              const updated = await modifyOrder(params);
              setActiveOrderForDetail(updated);
            } finally {
              setIsModifyingOrder(false);
            }
          }}
        />
      )}
    </div>
  );
};
