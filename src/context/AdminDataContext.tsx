import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { 
  Product, 
  ServiceItem, 
  Order, 
  OrderItem,
  Customer, 
  CustomerActivity,
  CustomerAccountStatus,
  Technician, 
  Payment, 
  Expense,
  ExpenseCategory,
  ExpensePaymentMode,
  ProfitLossSummary,
  Supplier,
  Purchase,
  PurchaseItem,
  StockTransaction,
  StockTransactionType,
  ServiceComplaintRequest, 
  CompanySettings, 
  AdminNotification,
  ProductCategory,
  TechnicianStatus,
  PaymentMode,
  TransactionRecordStatus,
  Brand,
  LedgerEntry,
  LedgerEntryType,
  CustomerLedgerSummary,
  SupplierPayableSummary,
  RecordManualPaymentParams,
  AMCPlan,
  AMCSubscription,
  AMCVisit,
  AMCSubscriptionStatus,
  AMCVisitStatus,
  AMCVisitType,
  AMCPaymentStatus
} from '../types';
import { 
  INITIAL_SETTINGS 
} from '../data/mockData';
import { 
  fetchProductsFromFirestore,
  fetchServicesFromFirestore,
  fetchOrdersFromFirestore,
  fetchBrandsFromFirestore,
  fetchExpensesFromFirestore,
  fetchSuppliersFromFirestore,
  fetchPurchasesFromFirestore,
  fetchStockTransactionsFromFirestore,
  fetchAMCPlansFromFirestore,
  fetchAMCSubscriptionsFromFirestore,
  fetchAMCVisitsFromFirestore,
  saveProductToFirestore,
  toggleProductActiveInFirestore,
  deleteProductFromFirestore,
  saveServiceToFirestore,
  toggleServiceActiveInFirestore,
  deleteServiceFromFirestore,
  saveOrderToFirestore,
  saveCustomerToFirestore,
  updateCustomerStatusInFirestore,
  updateCustomerNotesInFirestore,
  saveCustomerActivityToFirestore,
  saveTechnicianToFirestore,
  saveComplaintToFirestore,
  savePaymentToFirestore,
  voidPaymentInFirestore,
  adjustPaymentInFirestore,
  saveExpenseToFirestore,
  deleteExpenseFromFirestore,
  saveSupplierToFirestore,
  deleteSupplierFromFirestore,
  savePurchaseToFirestore,
  deletePurchaseFromFirestore,
  saveStockTransactionToFirestore,
  updateProductStockInFirestore,
  saveAMCPlanToFirestore,
  deleteAMCPlanFromFirestore,
  saveAMCSubscriptionToFirestore,
  updateAMCSubscriptionStatusInFirestore,
  saveAMCVisitToFirestore,
  completeAMCVisitInFirestore,
  seedInitialAMCPlansIfEmpty,
  seedInitialProductsIfEmpty,
  ensureDvrCatalogInFirestore,
  ensureCpPlusDvrInFirestore,
  calculateCostProfitPricing,
  extractDvrChannels,
  seedInitialTechniciansIfEmpty,
  seedInitialOrdersIfEmpty,
  INITIAL_AMC_PLANS,
  saveSettingsToFirestore,
  uploadImageToFirebaseStorage,
  deleteImageFromFirebaseStorage,
  subscribeToProducts,
  subscribeToServices,
  subscribeToOrders,
  subscribeToCustomers,
  subscribeToCustomerActivity,
  subscribeToAMCPlans,
  subscribeToAMCSubscriptions,
  subscribeToAMCVisits,
  subscribeToTechnicians,
  subscribeToComplaints,
  subscribeToPayments,
  subscribeToExpenses,
  subscribeToSuppliers,
  subscribeToPurchases,
  subscribeToStockTransactions,
  subscribeToSettings,
  subscribeToBrands,
  saveBrandToFirestore,
  toggleBrandActiveInFirestore,
  deleteBrandFromFirestore,
  normalizeOrderFromFirestore
} from '../services/firestoreService';
import { collection, onSnapshot } from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from '../lib/firebase';
import { logAuditEvent } from '../services/adminManagementService';
import {
  apiAssignOrderTechnician,
  apiUpdateOrderStatus,
  apiUpdateOrderPayment,
  apiModifyOrder,
  apiDeleteOrder,
  apiBulkDeleteOrders,
  apiFetchOrders,
  BulkDeleteOrdersApiResponse
} from '../services/adminOrderApiService';
import {
  recordOrderAsDeleted,
  recordBulkOrdersAsDeleted,
  filterOutDeletedOrders,
  syncRemoteDeletedOrders
} from '../services/deletedOrdersStore';
import { useAuth } from './AuthContext';
import { generateCanonicalOrderId } from '../services/orderRepository';
import {
  triggerOrderPlacedNotification,
  triggerTechnicianAssignedNotification,
  triggerVisitScheduledNotification,
  triggerPaymentReceivedNotification,
  triggerAmcServiceDueNotification,
  triggerAmcRenewalDueNotification,
  triggerComplaintStatusNotification
} from '../services/notificationService';

export type NavigationSection = 
  | 'Dashboard' 
  | 'Products' 
  | 'Services & Complaint' 
  | 'Orders' 
  | 'Customers' 
  | 'Customer Ledger'
  | 'AMC Subscriptions'
  | 'AMC'
  | 'Subscriptions'
  | 'Payments' 
  | 'Expenses'
  | 'Inventory'
  | 'Suppliers'
  | 'Purchases'
  | 'Technicians' 
  | 'Notifications'
  | 'Android App'
  | 'Reports' 
  | 'Settings'
  | 'Staff'
  | 'Audit Logs'
  | 'dashboard' 
  | 'products' 
  | 'services' 
  | 'orders' 
  | 'customers' 
  | 'customer_ledger'
  | 'amc'
  | 'amc_subscriptions'
  | 'subscriptions'
  | 'amc_plans'
  | 'ledger'
  | 'receivables'
  | 'payables'
  | 'technicians' 
  | 'notifications'
  | 'android_app'
  | 'payments' 
  | 'expenses'
  | 'inventory'
  | 'suppliers'
  | 'purchases'
  | 'reports' 
  | 'settings'
  | 'staff'
  | 'audit_logs';

export interface ToastMessage {
  id: string;
  type: 'success' | 'info' | 'warning' | 'error';
  title: string;
  message: string;
}

interface AdminDataContextType {
  activeSection: string;
  setActiveSection: (section: string) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  isFirebaseOnline: boolean;
  isSyncing: boolean;
  syncWithFirestore: () => Promise<void>;
  
  // Products
  products: Product[];
  addProduct: (productData: Omit<Product, 'id' | 'createdAt'>, imageFile?: File | Blob, onProgress?: (step: 'compressing' | 'uploading_image' | 'upload_complete' | 'saving_firestore' | 'success') => void) => Promise<Product>;
  updateProduct: (id: string, updates: Partial<Product>, imageFile?: File | Blob, onProgress?: (step: 'compressing' | 'uploading_image' | 'upload_complete' | 'saving_firestore' | 'success') => void) => Promise<Product | null>;
  toggleProductActive: (id: string) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;

  // Inventory & Stock Hub
  stockTransactions: StockTransaction[];
  adjustStock: (params: { 
    productId: string; 
    adjustmentType: 'ADD' | 'SUBTRACT' | 'SET'; 
    quantity: number; 
    reason: string; 
    unitCost?: number; 
    referenceId?: string; 
    serialNumbers?: string[];
  }) => Promise<void>;
  lowStockProducts: Product[];
  outOfStockProducts: Product[];

  // Suppliers Directory
  suppliers: Supplier[];
  addSupplier: (supplierData: Omit<Supplier, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Supplier>;
  updateSupplier: (id: string, updates: Partial<Supplier>) => Promise<Supplier | null>;
  deleteSupplier: (id: string) => Promise<void>;

  // Purchases & PO Bills
  purchases: Purchase[];
  createPurchase: (purchaseData: Omit<Purchase, 'id' | 'createdAt' | 'updatedAt'>, invoiceFile?: File | Blob) => Promise<Purchase>;
  updatePurchase: (id: string, updates: Partial<Purchase>, invoiceFile?: File | Blob) => Promise<Purchase | null>;
  deletePurchase: (id: string) => Promise<void>;

  // Brands
  brands: Brand[];
  addBrand: (brandData: Omit<Brand, 'brandId' | 'createdAt' | 'updatedAt'>) => Promise<Brand>;
  updateBrand: (brandId: string, updates: Partial<Brand>) => Promise<void>;
  toggleBrandActive: (brandId: string) => Promise<void>;
  deleteBrand: (brandId: string) => Promise<{ success: boolean; message?: string }>;

  // Services
  services: ServiceItem[];
  addService: (
    serviceData: Omit<ServiceItem, 'id'>, 
    imageFile?: File | Blob, 
    onProgress?: (step: 'compressing' | 'uploading_image' | 'upload_complete' | 'saving_firestore' | 'success') => void
  ) => Promise<void>;
  updateService: (
    id: string, 
    updates: Partial<ServiceItem>, 
    imageFile?: File | Blob, 
    onProgress?: (step: 'compressing' | 'uploading_image' | 'upload_complete' | 'saving_firestore' | 'success') => void
  ) => Promise<void>;
  toggleServiceActive: (id: string) => Promise<void>;
  deleteService: (id: string) => Promise<void>;

  // Service Complaints / Requests
  serviceComplaints: ServiceComplaintRequest[];
  updateComplaintStatus: (id: string, status: ServiceComplaintRequest['status'], technicianName?: string) => Promise<void>;
  addComplaintRequest: (reqData: Omit<ServiceComplaintRequest, 'id' | 'date'>) => Promise<void>;

  // Orders
  orders: Order[];
  createOrder: (orderData: Omit<Order, 'id' | 'bookingDate' | 'history'>) => Promise<void>;
  updateOrderStatus: (orderId: string, status: Order['status']) => Promise<void>;
  modifyOrder: (params: { orderId: string; items: OrderItem[]; reason?: string }) => Promise<Order>;
  assignOrderTechnician: (orderId: string, technicianId: string, technicianName?: string, reason?: string) => Promise<void>;
  unassignOrderTechnician: (orderId: string, reason?: string) => Promise<void>;
  deleteOrder: (orderId: string, reason?: string) => Promise<void>;
  bulkDeleteOrders: (orderIds: string[], reason?: string) => Promise<BulkDeleteOrdersApiResponse>;
  refreshOrders: () => Promise<void>;
  recordOrderPayment: (orderId: string, amount: number, method: Order['paymentMethod']) => Promise<void>;
  isOrdersLoading: boolean;
  ordersListenerError: string | null;

  // Customers
  customers: Customer[];
  customerActivities: CustomerActivity[];
  addCustomer: (custData: Omit<Customer, 'id' | 'totalOrders' | 'totalSpent' | 'registeredDate'>) => Promise<void>;
  updateCustomer: (id: string, updates: Partial<Customer>) => Promise<void>;
  updateCustomerStatus: (id: string, status: CustomerAccountStatus) => Promise<void>;
  updateCustomerNotes: (id: string, notes: string) => Promise<void>;
  recordCustomerActivity: (activity: Partial<CustomerActivity>) => Promise<void>;

  // Payments & Financials
  payments: Payment[];
  recordPayment: (paymentData: Omit<Payment, 'id' | 'paymentDate'>) => Promise<void>;
  recordOrderPaymentTransaction: (params: {
    orderId: string;
    amount: number;
    paymentMode: PaymentMode;
    paymentDate?: string;
    transactionRef?: string;
    referenceNumber?: string;
    collectedBy?: string;
    notes?: string;
  }) => Promise<void>;
  voidPaymentTransaction: (paymentId: string, voidReason: string) => Promise<void>;
  adjustPaymentTransaction: (
    paymentId: string,
    newAmount: number,
    adjustmentReason: string,
    updates?: Partial<Payment>
  ) => Promise<void>;
  updatePaymentStatus: (id: string, status: Payment['paymentStatus']) => Promise<void>;
  getOrderFinancials: (
    order: Order,
    customPayments?: Payment[]
  ) => {
    cashReceived: number;
    onlineReceived: number;
    totalReceived: number;
    remainingDue: number;
    paymentStatus: 'Pending' | 'Partially Paid' | 'Paid' | 'Refunded';
  };

  // Customer Ledger & Receivables / Payables
  getCustomerLedger: (customerIdOrPhone: string) => CustomerLedgerSummary | null;
  getAllCustomerLedgers: () => CustomerLedgerSummary[];
  getSupplierPayables: () => SupplierPayableSummary[];
  recordManualLedgerPayment: (params: RecordManualPaymentParams) => Promise<Payment>;
  recordSupplierPayment: (params: {
    supplierId: string;
    purchaseId?: string;
    amount: number;
    paymentMode: PaymentMode | string;
    paymentDate: string;
    referenceNumber?: string;
    notes?: string;
    receiptFile?: File | Blob;
    collectedBy?: string;
  }) => Promise<Payment>;

  // Expenses & Profit & Loss
  expenses: Expense[];
  addExpense: (expenseData: Omit<Expense, 'id' | 'createdAt'>, receiptFile?: File | Blob) => Promise<Expense>;
  updateExpense: (id: string, updates: Partial<Expense>, receiptFile?: File | Blob) => Promise<Expense | null>;
  deleteExpense: (id: string) => Promise<void>;
  getProfitLossSummary: (options?: {
    range?: 'today' | 'this_month' | 'custom' | string;
    startDate?: string;
    endDate?: string;
  }) => ProfitLossSummary;

  // Technicians
  technicians: Technician[];
  addTechnician: (techData: Omit<Technician, 'id' | 'assignedOrdersCount' | 'rating' | 'completedJobsCount' | 'joiningDate'>) => Promise<void>;
  updateTechnician: (id: string, updates: Partial<Technician>) => Promise<void>;
  updateTechnicianStatus: (id: string, status: TechnicianStatus) => Promise<void>;
  toggleTechnicianActive: (id: string) => Promise<void>;

  // AMC & Subscriptions
  amcPlans: AMCPlan[];
  amcSubscriptions: AMCSubscription[];
  amcVisits: AMCVisit[];
  createAMCPlan: (planData: Omit<AMCPlan, 'id' | 'createdAt' | 'updatedAt'>) => Promise<AMCPlan>;
  updateAMCPlan: (id: string, updates: Partial<AMCPlan>) => Promise<AMCPlan | null>;
  toggleAMCPlanActive: (id: string) => Promise<void>;
  deleteAMCPlan: (id: string) => Promise<void>;
  createAMCSubscription: (subData: Omit<AMCSubscription, 'id' | 'createdAt' | 'updatedAt'>) => Promise<AMCSubscription>;
  updateAMCSubscription: (id: string, updates: Partial<AMCSubscription>) => Promise<AMCSubscription | null>;
  activateAMCSubscription: (id: string) => Promise<void>;
  renewAMCSubscription: (id: string, renewalData: {
    planId?: string;
    startDate: string;
    expiryDate: string;
    totalVisits: number;
    routineFrequencyMonths: number;
    planPrice: number;
    gstRate: number;
    totalAmount: number;
    amountPaid: number;
    paymentMethod?: string;
    notes?: string;
  }) => Promise<AMCSubscription>;
  cancelAMCSubscription: (id: string, reason?: string) => Promise<void>;
  scheduleAMCVisit: (visitData: Omit<AMCVisit, 'id' | 'createdAt' | 'updatedAt'>) => Promise<AMCVisit>;
  assignTechnicianToAMCVisit: (visitId: string, technicianId: string, technicianName?: string, technicianPhone?: string) => Promise<void>;
  completeAMCVisit: (
    visitId: string,
    completionDetails: {
      technicianRemarks?: string;
      checklist?: { item: string; done: boolean }[];
      completedDate?: string;
    }
  ) => Promise<void>;
  cancelAMCVisit: (visitId: string, reason?: string) => Promise<void>;

  // AMC Automation & Computed Metrics
  amcActiveCount: number;
  amcRoutineDueCount: number;
  amcRenewalDueCount: number;
  amcMissedVisitsCount: number;
  amcTotalRevenue: number;
  amcUpcomingServiceDue: AMCSubscription[];
  amcRenewalAlerts: AMCSubscription[];
  amcMissedVisits: AMCVisit[];

  // Settings
  settings: CompanySettings;
  updateSettings: (newSettings: Partial<CompanySettings>) => Promise<void>;

  // Notifications
  notifications: AdminNotification[];
  markNotificationAsRead: (id: string) => void;
  markAllNotificationsAsRead: () => void;

  // Toasts
  toasts: ToastMessage[];
  addToast: (type: ToastMessage['type'], title: string, message: string) => void;
  removeToast: (id: string) => void;

  // Selection & Details Modal state
  selectedOrderIdForDetail: string | null;
  setSelectedOrderIdForDetail: (id: string | null) => void;
  selectedCustomerIdForDetail: string | null;
  setSelectedCustomerIdForDetail: (id: string | null) => void;
  selectedCustomerIdForLedger: string | null;
  setSelectedCustomerIdForLedger: (id: string | null) => void;
}

const AdminDataContext = createContext<AdminDataContextType | undefined>(undefined);

export const AdminDataProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { firebaseUser, currentUser, adminProfile, isAuthReady, isAuthLoading } = useAuth();
  const [activeSection, setActiveSection] = useState<string>('dashboard');
  const [searchQuery, setSearchQuery] = useState<string>('');
  
  // Realtime Cloud Firestore sync state
  const [isFirebaseOnline, setIsFirebaseOnline] = useState<boolean>(isFirebaseConfigured);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  // App entities - Clean initial real-time Firestore state
  const [products, setProducts] = useState<Product[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [serviceComplaints, setServiceComplaints] = useState<ServiceComplaintRequest[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [isOrdersLoading, setIsOrdersLoading] = useState<boolean>(true);
  const [ordersListenerError, setOrdersListenerError] = useState<string | null>(null);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customerActivities, setCustomerActivities] = useState<CustomerActivity[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [stockTransactions, setStockTransactions] = useState<StockTransaction[]>([]);
  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [settings, setSettings] = useState<CompanySettings>(INITIAL_SETTINGS);
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);

  // AMC state
  const [amcPlans, setAmcPlans] = useState<AMCPlan[]>(INITIAL_AMC_PLANS);
  const [amcSubscriptions, setAmcSubscriptions] = useState<AMCSubscription[]>([]);
  const [amcVisits, setAmcVisits] = useState<AMCVisit[]>([]);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [selectedOrderIdForDetail, setSelectedOrderIdForDetail] = useState<string | null>(null);
  const [selectedCustomerIdForDetail, setSelectedCustomerIdForDetail] = useState<string | null>(null);

  const addToast = useCallback((type: ToastMessage['type'], title: string, message: string) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    setToasts((prev) => [...prev, { id, type, title, message }]);
    setTimeout(() => {
      removeToast(id);
    }, 4000);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Fetch initial data & subscribe to real-time changes
  const syncWithFirestore = useCallback(async () => {
    if (!isFirebaseConfigured) return;
    setIsSyncing(true);
    try {
      await seedInitialAMCPlansIfEmpty();
      const [
        fsProducts, 
        fsBrands, 
        fsServices, 
        fsOrders, 
        fsExpenses, 
        fsSuppliers, 
        fsPurchases, 
        fsStockTx,
        fsAMCPlans,
        fsAMCSubs,
        fsAMCVisits
      ] = await Promise.all([
        fetchProductsFromFirestore(),
        fetchBrandsFromFirestore(),
        fetchServicesFromFirestore(),
        fetchOrdersFromFirestore(),
        fetchExpensesFromFirestore(),
        fetchSuppliersFromFirestore(),
        fetchPurchasesFromFirestore(),
        fetchStockTransactionsFromFirestore(),
        fetchAMCPlansFromFirestore(),
        fetchAMCSubscriptionsFromFirestore(),
        fetchAMCVisitsFromFirestore()
      ]);

      setProducts(fsProducts || []);
      setBrands(fsBrands || []);
      setServices(fsServices || []);
      setOrders(fsOrders || []);
      setExpenses(fsExpenses || []);
      setSuppliers(fsSuppliers || []);
      setPurchases(fsPurchases || []);
      setStockTransactions(fsStockTx || []);
      if (fsAMCPlans && fsAMCPlans.length > 0) setAmcPlans(fsAMCPlans);
      setAmcSubscriptions(fsAMCSubs || []);
      setAmcVisits(fsAMCVisits || []);

      setIsFirebaseOnline(true);
      addToast('info', 'Firebase Synced', 'Live Cloud Firestore catalog and inventory synchronized.');
    } catch (err) {
      console.error('Error synchronizing with Firestore:', err);
    } finally {
      setIsSyncing(false);
    }
  }, [addToast]);

  // Real-time Firestore Subscriptions for all collections
  useEffect(() => {
    if (!isFirebaseConfigured) return;

    // Seed initial plans, catalog, and technicians if collections are empty (never seed mock orders)
    seedInitialAMCPlansIfEmpty().catch(console.warn);
    seedInitialProductsIfEmpty().catch(console.warn);
    ensureCpPlusDvrInFirestore().catch(console.warn);
    seedInitialTechniciansIfEmpty().catch(console.warn);
    syncRemoteDeletedOrders().catch(console.warn);

    // 1. Public catalog streams directly from Firestore
    const unsubProducts = subscribeToProducts((realtimeProducts) => {
      const sanitized = (realtimeProducts || []).map((p) => {
        let mappedBrand = p.brand;
        let mappedBrandId = p.brandId;
        if ((p.brand && p.brand.toLowerCase() === 'proteq') || (p.brandId && p.brandId.toLowerCase() === 'brand-proteq')) {
          if (p.itemType === 'STORAGE' || p.category === 'STORAGE' || p.id?.includes('hdd')) {
            const hddType = p.hddType || (p.id?.includes('wd') ? 'WD' : p.id?.includes('seagate') ? 'Seagate' : 'Refurbished');
            mappedBrand = hddType;
            mappedBrandId = `brand-${hddType.toLowerCase()}`;
          } else {
            mappedBrand = 'Prama';
            mappedBrandId = 'brand-prama';
          }
        }
        const name = (p.name || '').replace(/\bProteq\b/gi, (m: string) => m === 'PROTEQ' ? 'PRAMA' : 'Prama');
        const productName = (p.productName || '').replace(/\bProteq\b/gi, (m: string) => m === 'PROTEQ' ? 'PRAMA' : 'Prama');
        const description = (p.description || '').replace(/\bProteq\b/gi, 'Prama');

        return {
          ...p,
          brand: mappedBrand === 'Proteq' ? 'Prama' : mappedBrand,
          brandId: mappedBrandId === 'brand-proteq' ? 'brand-prama' : mappedBrandId,
          name: name || p.name,
          productName: productName || p.productName,
          description: description || p.description
        };
      });
      setProducts(sanitized);
    });

    const unsubBrands = subscribeToBrands((realtimeBrands) => {
      const filtered = (realtimeBrands || []).filter(
        (b) => (b.name || '').trim().toLowerCase() !== 'proteq' && (b.brandId || '').trim().toLowerCase() !== 'brand-proteq'
      );
      // Ensure Prama brand exists in list
      if (!filtered.some((b) => (b.name || '').trim().toLowerCase() === 'prama' || b.brandId === 'brand-prama')) {
        filtered.unshift({
          brandId: 'brand-prama',
          name: 'Prama',
          category: 'CCTV',
          categoryId: 'cat-cctv',
          categoryIds: ['cat-cctv'],
          active: true,
          sortOrder: 1,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        } as any);
      }
      setBrands(filtered);
    });

    const unsubServices = subscribeToServices((realtimeServices) => {
      setServices(realtimeServices || []);
    });

    const unsubAMCPlans = subscribeToAMCPlans((realtimePlans) => {
      if (realtimePlans && realtimePlans.length > 0) {
        setAmcPlans(realtimePlans);
      }
    });

    const unsubCustomers = subscribeToCustomers((realtimeCustomers) => {
      setCustomers(realtimeCustomers || []);
    });

    const unsubCustomerActivity = subscribeToCustomerActivity((realtimeActivities) => {
      setCustomerActivities(realtimeActivities || []);
    });

    const unsubTechnicians = subscribeToTechnicians((realtimeTechnicians) => {
      setTechnicians(realtimeTechnicians || []);
    });

    const unsubComplaints = subscribeToComplaints((realtimeComplaints) => {
      setServiceComplaints(realtimeComplaints || []);
    });

    const unsubPayments = subscribeToPayments((realtimePayments) => {
      setPayments(realtimePayments || []);
    });

    const unsubExpenses = subscribeToExpenses((realtimeExpenses) => {
      setExpenses(realtimeExpenses || []);
    });

    const unsubSuppliers = subscribeToSuppliers((realtimeSuppliers) => {
      setSuppliers(realtimeSuppliers || []);
    });

    const unsubPurchases = subscribeToPurchases((realtimePurchases) => {
      setPurchases(realtimePurchases || []);
    });

    const unsubStockTransactions = subscribeToStockTransactions((realtimeTx) => {
      setStockTransactions(realtimeTx || []);
    });

    const unsubAMCSubscriptions = subscribeToAMCSubscriptions((realtimeSubs) => {
      setAmcSubscriptions(realtimeSubs || []);
    });

    const unsubAMCVisits = subscribeToAMCVisits((realtimeVisits) => {
      setAmcVisits(realtimeVisits || []);
    });

    const unsubSettings = subscribeToSettings((realtimeSettings) => {
      if (realtimeSettings) {
        setSettings(realtimeSettings);
      }
    });

    return () => {
      unsubProducts();
      unsubBrands();
      unsubServices();
      unsubCustomers();
      unsubCustomerActivity();
      unsubTechnicians();
      unsubComplaints();
      unsubPayments();
      unsubExpenses();
      unsubSuppliers();
      unsubPurchases();
      unsubStockTransactions();
      unsubAMCPlans();
      unsubAMCSubscriptions();
      unsubAMCVisits();
      unsubSettings();
    };
  }, [isFirebaseConfigured]);

  // 6. Admin Portal OrdersPage/AdminDataContext loads orders from the authoritative backend endpoint,
  // with fallback to client Firestore if the network drops or backend is temporarily unreachable.
  const refreshOrders = useCallback(async () => {
    try {
      setIsOrdersLoading(true);
      console.log('[AdminDataContext] refreshOrders: fetching authoritative orders from backend /api/admin/orders...');
      const result = await apiFetchOrders();
      if (result && Array.isArray(result.orders)) {
        const filtered = filterOutDeletedOrders(result.orders);
        const targetOrderInUi = filtered.some(
          (o) => o.id === 'HMTZ-ORD-1789893513934' || (o as any).orderId === 'HMTZ-ORD-1789893513934'
        );
        console.log(`[AdminDataContext] refreshOrders complete. Total orders: ${filtered.length}. Target order HMTZ-ORD-1789893513934 in API: ${result.targetOrderExists}. In UI state: ${targetOrderInUi}`);
        setOrders(filtered);
        setOrdersListenerError(null);
      } else {
        setOrdersListenerError('Backend returned empty or invalid response');
      }
    } catch (err: any) {
      console.error('[AdminDataContext] Backend /api/admin/orders error:', err);
      const errMsg = err?.message || String(err);

      // Resilient fallback: Query Firestore directly if backend API failed (e.g. network blip or Failed to fetch)
      try {
        console.log('[AdminDataContext] Attempting fallback to direct Firestore fetch...');
        const fallbackOrders = await fetchOrdersFromFirestore();
        if (fallbackOrders && fallbackOrders.length > 0) {
          console.log(`[AdminDataContext] Fallback to direct Firestore succeeded with ${fallbackOrders.length} orders.`);
          setOrders(fallbackOrders);
          setOrdersListenerError(null);
          return;
        }
      } catch (fsErr) {
        console.warn('[AdminDataContext] Direct Firestore fallback notice:', fsErr);
      }

      setOrdersListenerError(errMsg);
    } finally {
      setIsOrdersLoading(false);
    }
  }, []);

  // 7. Refresh orders: immediately after portal login or auth ready
  useEffect(() => {
    // Avoid firing before auth initialization has finished
    if (isAuthLoading && !isAuthReady) {
      return;
    }
    console.log('[AdminDataContext Orders Backend Init] Triggering backend orders fetch...');
    refreshOrders().catch(console.warn);
  }, [isAuthReady, isAuthLoading, firebaseUser, refreshOrders]);

  const getCategoryId = (category: ProductCategory | string): string => {
    switch (category) {
      case 'CCTV': return 'cat-cctv';
      case 'Door Lock': return 'cat-doorlock';
      case 'Home Security': return 'cat-security';
      case 'Home Automation': return 'cat-automation';
      case 'Motorized Gate': return 'cat-gate';
      default: return 'cat-general';
    }
  };

  // ----------------------------------------------------
  // PRODUCTS CRUD (Firestore & Cloud Storage Integrated)
  // ----------------------------------------------------
  const addProduct = async (
    productData: Omit<Product, 'id' | 'createdAt'>, 
    imageFile?: File | Blob,
    onProgress?: (step: 'compressing' | 'uploading_image' | 'upload_complete' | 'saving_firestore' | 'success') => void
  ): Promise<Product> => {
    const generatedId = (productData as any).productId || (productData as any).id || `PRD-${Math.floor(100 + Math.random() * 900)}`;

    // Canonical Cost + Profit Pricing Logic:
    let productCost: number;
    let profitAmount: number;
    const gstRate = Math.max(0, Number(productData.gstRate ?? productData.gstPercent ?? 18) || 18);
    let gstAmount: number;
    let finalCustomerPrice: number;
    let basePrice: number;

    const hasExplicitCost = productData.productCost !== undefined && !isNaN(Number(productData.productCost));
    const hasExplicitProfit = productData.profitAmount !== undefined && !isNaN(Number(productData.profitAmount));
    const hasExplicitFinalPrice = productData.finalCustomerPrice !== undefined && !isNaN(Number(productData.finalCustomerPrice)) && Number(productData.finalCustomerPrice) > 0;

    if (hasExplicitCost && hasExplicitProfit) {
      productCost = Math.max(0, Number(productData.productCost));
      profitAmount = Math.max(0, Number(productData.profitAmount));
      gstAmount = Number(((profitAmount * gstRate) / 100).toFixed(2));
      finalCustomerPrice = Number((productCost + profitAmount + gstAmount).toFixed(2));
      basePrice = productCost + profitAmount;
    } else if (hasExplicitFinalPrice) {
      finalCustomerPrice = Number(productData.finalCustomerPrice);
      productCost = hasExplicitCost ? Math.max(0, Number(productData.productCost)) : finalCustomerPrice;
      profitAmount = hasExplicitProfit 
        ? Math.max(0, Number(productData.profitAmount)) 
        : (productData.profitAmount !== undefined && !isNaN(Number(productData.profitAmount)) 
            ? Number(productData.profitAmount) 
            : (hasExplicitCost && finalCustomerPrice > productCost 
                ? Math.round(((finalCustomerPrice - productCost) / (1 + gstRate / 100)) * 100) / 100 
                : 0));
      gstAmount = productData.gstAmount !== undefined && !isNaN(Number(productData.gstAmount))
        ? Number(productData.gstAmount)
        : Number(((profitAmount * gstRate) / 100).toFixed(2));
      basePrice = productCost + profitAmount;
    } else {
      const rawBase = Number((productData as any).basePrice ?? productData.price ?? 0);
      productCost = Math.max(0, rawBase);
      profitAmount = 0;
      gstAmount = 0;
      finalCustomerPrice = productCost;
      basePrice = productCost;
    }

    let finalImageUrl = productData.imageUrl || '';
    if (imageFile) {
      try {
        finalImageUrl = await uploadImageToFirebaseStorage(
          imageFile,
          'products',
          `${generatedId}.jpg`,
          generatedId,
          (step) => {
            if (onProgress) {
              if (step === 'compressing') onProgress('compressing');
              else if (step === 'uploading') onProgress('uploading_image');
              else if (step === 'upload_complete') onProgress('upload_complete');
            }
          }
        );
      } catch (uploadErr: any) {
        console.error('[HOMOTOZ AddProduct Storage Upload Error]:', uploadErr);
        throw uploadErr;
      }
    }

    if (onProgress) onProgress('saving_firestore');

    const brandName = (productData.brand || '').trim();
    const brandId = productData.brandId || (brandName ? `brand-${brandName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}` : '');

    let canonicalProductType = (productData.productType || productData.cameraType || '').trim();
    let canonicalSubCategory = (productData.subCategory || productData.productType || productData.cameraType || '').trim();

    if (productData.category === 'CCTV') {
      const cctvType = (productData.productType || productData.subCategory || productData.cameraType || '').trim();
      canonicalProductType = cctvType;
      canonicalSubCategory = cctvType;
    } else {
      if (!canonicalSubCategory) canonicalSubCategory = (productData.variant || 'General').trim();
      if (!canonicalProductType) canonicalProductType = canonicalSubCategory;
    }

    const newProduct: Product = {
      ...productData,
      id: generatedId,
      productId: generatedId,
      itemType: productData.itemType || (productData.category === 'CCTV' ? 'CAMERA' : undefined),
      categoryId: productData.categoryId || getCategoryId(productData.category),
      categoryName: productData.category,
      category: productData.category,
      productType: canonicalProductType,
      subCategory: canonicalSubCategory,
      cameraType: canonicalProductType,
      resolution: productData.resolution || '',
      indoorOutdoor: productData.indoorOutdoor || '',
      cameraStyle: productData.cameraStyle || '',
      brandId: brandId,
      brand: brandName,
      name: (productData.name || productData.productName || 'New Product').trim(),
      productName: (productData.productName || productData.name || 'New Product').trim(),
      model: (productData.model || generatedId).trim(),
      variant: (productData.variant || '').trim(),
      productCost: productCost,
      profitAmount: profitAmount,
      basePrice: basePrice,
      price: finalCustomerPrice,
      unitType: productData.unitType || 'Per Piece',
      gstRate: gstRate,
      gstPercent: gstRate,
      gstAmount: gstAmount,
      finalPrice: finalCustomerPrice,
      finalCustomerPrice: finalCustomerPrice,
      imageUrl: finalImageUrl,
      hasMissingImage: !finalImageUrl || finalImageUrl.includes('placeholder') || finalImageUrl.includes('missing'),
      specification: (productData.specification || productData.specifications || '').trim(),
      specifications: (productData.specifications || productData.specification || '').trim(),
      description: (productData.description || '').trim(),
      active: productData.active !== undefined ? productData.active : (productData.isActive !== undefined ? productData.isActive : true),
      isActive: productData.active !== undefined ? productData.active : (productData.isActive !== undefined ? productData.isActive : true),
      sortOrder: productData.sortOrder ?? (products.length + 1),
      stockStatus: productData.stockStatus || 'In Stock',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    // 1. Persist to Firestore master collection
    const saved = await saveProductToFirestore(newProduct);

    if (onProgress) onProgress('success');

    // 2. Update local state
    setProducts((prev) => [saved, ...prev.filter(p => p.id !== saved.id && p.productId !== saved.productId)]);
    addToast('success', 'Product Added', `${newProduct.productName} saved to Firestore catalog.`);

    // 3. Log Audit Event
    try {
      await logAuditEvent({
        module: 'products',
        actionType: 'PRODUCT_CREATED',
        targetId: saved.productId,
        targetName: saved.productName,
        description: `Created new catalog item "${saved.productName}" (${saved.category} / ${saved.itemType || 'Product'}) at ₹${saved.finalCustomerPrice || saved.finalPrice} (${saved.unitType || 'Per Piece'})`,
        afterState: {
          productId: saved.productId,
          productName: saved.productName,
          category: saved.category,
          itemType: saved.itemType,
          brand: saved.brand,
          productCost: saved.productCost,
          profitAmount: saved.profitAmount,
          basePrice: saved.basePrice,
          gstRate: saved.gstRate,
          finalPrice: saved.finalPrice,
          finalCustomerPrice: saved.finalCustomerPrice,
          unitType: saved.unitType,
          active: saved.active
        }
      });
    } catch (auditErr) {
      console.warn('Could not record PRODUCT_CREATED audit log:', auditErr);
    }

    return saved;
  };

  const updateProduct = async (
    id: string, 
    updates: Partial<Product>, 
    imageFile?: File | Blob,
    onProgress?: (step: 'compressing' | 'uploading_image' | 'upload_complete' | 'saving_firestore' | 'success') => void
  ): Promise<Product | null> => {
    const existingP = products.find(p => p.id === id || p.productId === id);
    let finalImageUrl = updates.imageUrl;
    if (imageFile) {
      try {
        finalImageUrl = await uploadImageToFirebaseStorage(
          imageFile,
          'products',
          `${id}_${Date.now()}.jpg`,
          id,
          (step) => {
            if (onProgress) {
              if (step === 'compressing') onProgress('compressing');
              else if (step === 'uploading') onProgress('uploading_image');
              else if (step === 'upload_complete') onProgress('upload_complete');
            }
          }
        );
        // Replace old image safely in Firebase Storage when updated
        if (existingP?.imageUrl && existingP.imageUrl !== finalImageUrl && existingP.imageUrl.includes('firebasestorage.googleapis.com')) {
          try {
            await deleteImageFromFirebaseStorage(existingP.imageUrl);
            console.log('[HOMOTOZ Storage] Safely cleaned up replaced product image:', existingP.imageUrl);
          } catch (delErr) {
            console.warn('[HOMOTOZ Storage] Safe notice deleting replaced image:', delErr);
          }
        }
      } catch (uploadErr: any) {
        console.error('[HOMOTOZ UpdateProduct Storage Upload Error]:', uploadErr);
        throw uploadErr;
      }
    }

    if (onProgress) onProgress('saving_firestore');

    let updatedTarget: Product | null = null;
    let oldProduct: Product | undefined = undefined;

    setProducts((prev) =>
      prev.map((p) => {
        if (p.id === id || p.productId === id) {
          oldProduct = p;
          const category = (updates.category || updates.categoryName || p.category) as ProductCategory;
          const active = updates.active !== undefined ? updates.active : (updates.isActive !== undefined ? updates.isActive : p.active);

          const updatedBrand = updates.brand !== undefined ? updates.brand : p.brand;
          const updatedBrandId = updates.brandId !== undefined ? updates.brandId : (p.brandId || (updatedBrand ? `brand-${updatedBrand.toLowerCase().replace(/[^a-z0-9]+/g, '-')}` : ''));

          let canonicalProductType = updates.productType !== undefined ? (updates.productType || '').trim() : (p.productType || '');
          let canonicalSubCategory = updates.subCategory !== undefined ? (updates.subCategory || '').trim() : (p.subCategory || '');

          if (category === 'CCTV') {
            const cctvType = updates.productType !== undefined 
              ? (updates.productType || '').trim() 
              : (updates.subCategory !== undefined 
                ? (updates.subCategory || '').trim() 
                : (updates.cameraType !== undefined 
                  ? (updates.cameraType || '').trim() 
                  : (p.productType || p.subCategory || '').trim()));
            canonicalProductType = cctvType;
            canonicalSubCategory = cctvType;
          }

          // Determine if this is an explicit pricing edit:
          const isPriceEdit = updates.productCost !== undefined || updates.profitAmount !== undefined;

          let productCost: number;
          let profitAmount: number;
          let gstRate: number;
          let gstAmount: number;
          let calculatedFinalPrice: number;
          let calculatedBasePrice: number;

          if (isPriceEdit) {
            // Explicit pricing edit: use updated values or preserve existing product's values
            // NEVER default missing profitAmount to 0 for an existing product!
            const rawCost = updates.productCost !== undefined
              ? Number(updates.productCost)
              : (p.productCost !== undefined ? Number(p.productCost) : Number(p.finalCustomerPrice ?? p.price ?? 0));
            const existingFinal = Number(p.finalCustomerPrice ?? p.price ?? 0);
            const rawProfit = updates.profitAmount !== undefined
              ? Number(updates.profitAmount)
              : (p.profitAmount !== undefined && !isNaN(Number(p.profitAmount))
                  ? Number(p.profitAmount)
                  : (existingFinal > rawCost
                      ? Math.round(((existingFinal - rawCost) / (1 + (Number(p.gstRate ?? p.gstPercent ?? 18) / 100))) * 100) / 100
                      : 0));
            const rawGst = updates.gstRate !== undefined
              ? Number(updates.gstRate)
              : (updates.gstPercent !== undefined ? Number(updates.gstPercent) : Number(p.gstRate ?? p.gstPercent ?? 18));

            productCost = Math.max(0, !isNaN(rawCost) ? rawCost : 0);
            profitAmount = Math.max(0, !isNaN(rawProfit) ? rawProfit : 0);
            gstRate = Math.max(0, !isNaN(rawGst) ? rawGst : 18);

            gstAmount = Number(((profitAmount * gstRate) / 100).toFixed(2));
            calculatedFinalPrice = Number((productCost + profitAmount + gstAmount).toFixed(2));
            calculatedBasePrice = productCost + profitAmount;
          } else {
            // Non-price edit: NEVER recalculate price!
            // Strictly PRESERVE existing productCost, profitAmount, gstAmount, and finalCustomerPrice
            productCost = p.productCost !== undefined ? Number(p.productCost) : Number(p.finalCustomerPrice ?? p.price ?? 0);
            profitAmount = p.profitAmount !== undefined 
              ? Number(p.profitAmount) 
              : (p.finalCustomerPrice && p.productCost && Number(p.finalCustomerPrice) > Number(p.productCost)
                  ? Math.round(((Number(p.finalCustomerPrice) - Number(p.productCost)) / (1 + (Number(p.gstRate ?? p.gstPercent ?? 18) / 100))) * 100) / 100
                  : 0);
            gstRate = Number(p.gstRate ?? p.gstPercent ?? 18);
            gstAmount = p.gstAmount !== undefined ? Number(p.gstAmount) : Number(((profitAmount * gstRate) / 100).toFixed(2));
            calculatedFinalPrice = Number(p.finalCustomerPrice ?? p.finalPrice ?? p.price ?? (productCost + profitAmount + gstAmount));
            calculatedBasePrice = p.basePrice !== undefined ? Number(p.basePrice) : (productCost + profitAmount);
          }

          const updatedChannels = updates.channels !== undefined ? updates.channels : ((p as any).channels || extractDvrChannels(p) || '');

          const updated: Product = {
            ...p,
            ...updates,
            id: p.id,
            productId: p.productId || p.id,
            itemType: updates.itemType !== undefined ? updates.itemType : p.itemType,
            category,
            categoryName: category,
            categoryId: updates.categoryId || getCategoryId(category),
            productType: canonicalProductType,
            subCategory: canonicalSubCategory,
            cameraType: canonicalProductType,
            resolution: updates.resolution !== undefined ? updates.resolution : p.resolution,
            indoorOutdoor: updates.indoorOutdoor !== undefined ? updates.indoorOutdoor : p.indoorOutdoor,
            cameraStyle: updates.cameraStyle !== undefined ? updates.cameraStyle : p.cameraStyle,
            brandId: updatedBrandId,
            brand: updatedBrand,
            name: updates.name || updates.productName || p.name,
            productName: updates.productName || updates.name || p.productName || p.name,
            model: updates.model !== undefined ? updates.model : p.model,
            variant: updates.variant !== undefined ? updates.variant : p.variant,
            channels: updatedChannels,
            productCost: productCost,
            profitAmount: profitAmount,
            basePrice: calculatedBasePrice,
            price: calculatedFinalPrice,
            unitType: updates.unitType !== undefined ? updates.unitType : (p.unitType || 'Per Piece'),
            gstPercent: gstRate,
            gstRate: gstRate,
            gstAmount: gstAmount,
            finalPrice: calculatedFinalPrice,
            finalCustomerPrice: calculatedFinalPrice,
            imageUrl: finalImageUrl !== undefined ? finalImageUrl : p.imageUrl,
            hasMissingImage: !(finalImageUrl !== undefined ? finalImageUrl : p.imageUrl) || (finalImageUrl !== undefined ? finalImageUrl : p.imageUrl).includes('placeholder'),
            specification: updates.specification || updates.specifications || p.specification || p.specifications,
            specifications: updates.specifications || updates.specification || p.specifications || p.specification,
            description: updates.description !== undefined ? updates.description : p.description,
            active: active,
            isActive: active,
            sortOrder: updates.sortOrder !== undefined ? updates.sortOrder : p.sortOrder,
            capacity: updates.capacity !== undefined ? updates.capacity : p.capacity,
            hddType: updates.hddType !== undefined ? updates.hddType : p.hddType,
            sku: updates.sku !== undefined ? updates.sku : p.sku,
            imageUpdatedAt: finalImageUrl !== undefined ? new Date().toISOString() : (updates.imageUpdatedAt || p.imageUpdatedAt),
            updatedAt: new Date().toISOString()
          };
          updatedTarget = updated;
          return updated;
        }
        return p;
      })
    );

    if (updatedTarget) {
      const saved = await saveProductToFirestore(updatedTarget);
      if (onProgress) onProgress('success');
      addToast('success', 'Product Updated', `Product ${id} updated in Firestore.`);

      // Audit Logging for Product Updates & Specific Changes
      try {
        const oldP: Product | undefined = oldProduct;
        if (oldP) {
          const oldPrice = oldP.finalCustomerPrice ?? oldP.finalPrice ?? 0;
          const newPrice = saved.finalCustomerPrice ?? saved.finalPrice ?? 0;
          const oldGst = oldP.gstRate ?? oldP.gstPercent ?? 18;
          const newGst = saved.gstRate ?? saved.gstPercent ?? 18;

          if (oldPrice !== newPrice || oldGst !== newGst) {
            await logAuditEvent({
              module: 'products',
              actionType: 'PRICE_CHANGED',
              targetId: saved.productId,
              targetName: saved.productName,
              description: `Price changed for "${saved.productName}": ₹${oldPrice} (GST ${oldGst}%) → ₹${newPrice} (GST ${newGst}%, Final ₹${saved.finalPrice})`,
              beforeState: { basePrice: oldP.basePrice, gstRate: oldGst, finalPrice: oldP.finalPrice },
              afterState: { basePrice: saved.basePrice, gstRate: newGst, finalPrice: saved.finalPrice, unitType: saved.unitType }
            });
          }

          if (oldP.imageUrl !== saved.imageUrl) {
            await logAuditEvent({
              module: 'products',
              actionType: 'IMAGE_CHANGED',
              targetId: saved.productId,
              targetName: saved.productName,
              description: `Product photograph updated for "${saved.productName}"`,
              beforeState: { imageUrl: oldP.imageUrl },
              afterState: { imageUrl: saved.imageUrl }
            });
          }

          if (oldP.active !== saved.active) {
            await logAuditEvent({
              module: 'products',
              actionType: 'STATUS_CHANGED',
              targetId: saved.productId,
              targetName: saved.productName,
              description: `Status changed for "${saved.productName}" to ${saved.active ? 'ACTIVE' : 'INACTIVE'}`,
              beforeState: { active: oldP.active },
              afterState: { active: saved.active }
            });
          }
        }

        await logAuditEvent({
          module: 'products',
          actionType: 'PRODUCT_UPDATED',
          targetId: saved.productId,
          targetName: saved.productName,
          description: `Updated product details for "${saved.productName}" (${saved.model})`,
          afterState: {
            productId: saved.productId,
            productName: saved.productName,
            brand: saved.brand,
            category: saved.category,
            itemType: saved.itemType,
            productCost: saved.productCost,
            profitAmount: saved.profitAmount,
            basePrice: saved.basePrice,
            unitType: saved.unitType,
            active: saved.active
          }
        });
      } catch (auditErr) {
        console.warn('Could not record product update audit event:', auditErr);
      }

      return saved;
    } else {
      // If product was not in local array yet, construct and persist directly to Firestore
      const hasExplicitCost = updates.productCost !== undefined && !isNaN(Number(updates.productCost));
      const hasExplicitProfit = updates.profitAmount !== undefined && !isNaN(Number(updates.profitAmount));
      const hasExplicitFinal = updates.finalCustomerPrice !== undefined && !isNaN(Number(updates.finalCustomerPrice)) && Number(updates.finalCustomerPrice) > 0;
      const gstRate = Math.max(0, Number(updates.gstRate ?? updates.gstPercent ?? 18) || 18);

      let productCost: number;
      let profitAmount: number;
      let gstAmount: number;
      let finalCustomerPrice: number;
      let basePrice: number;

      if (hasExplicitCost && hasExplicitProfit) {
        productCost = Math.max(0, Number(updates.productCost));
        profitAmount = Math.max(0, Number(updates.profitAmount));
        gstAmount = Number(((profitAmount * gstRate) / 100).toFixed(2));
        finalCustomerPrice = Number((productCost + profitAmount + gstAmount).toFixed(2));
        basePrice = productCost + profitAmount;
      } else if (hasExplicitFinal) {
        finalCustomerPrice = Number(updates.finalCustomerPrice);
        productCost = hasExplicitCost ? Math.max(0, Number(updates.productCost)) : finalCustomerPrice;
        profitAmount = hasExplicitProfit ? Math.max(0, Number(updates.profitAmount)) : 0;
        gstAmount = Number(((profitAmount * gstRate) / 100).toFixed(2));
        basePrice = productCost + profitAmount;
      } else {
        const rawBase = Number(updates.basePrice ?? updates.price ?? 0);
        productCost = Math.max(0, rawBase);
        profitAmount = 0;
        gstAmount = 0;
        finalCustomerPrice = productCost;
        basePrice = productCost;
      }

      const newProd: Partial<Product> = {
        id,
        productId: id,
        ...updates,
        productCost,
        profitAmount,
        basePrice,
        price: finalCustomerPrice,
        gstRate,
        gstPercent: gstRate,
        gstAmount,
        finalPrice: finalCustomerPrice,
        finalCustomerPrice: finalCustomerPrice,
        imageUrl: finalImageUrl !== undefined ? finalImageUrl : (updates.imageUrl || ''),
        active: updates.active !== undefined ? updates.active : true,
        isActive: updates.active !== undefined ? updates.active : true,
        updatedAt: new Date().toISOString()
      };
      const saved = await saveProductToFirestore(newProd);
      setProducts((prev) => [saved, ...prev.filter((p) => p.id !== id && p.productId !== id)]);
      if (onProgress) onProgress('success');
      addToast('success', 'Product Updated in Firestore', `Product ${id} updated to ₹${saved.finalCustomerPrice || saved.basePrice}`);
      return saved;
    }
  };

  const toggleProductActive = async (id: string) => {
    let nextActiveState = false;
    let targetName = id;
    let oldState = true;
    setProducts((prev) =>
      prev.map((p) => {
        if (p.id === id || p.productId === id) {
          const current = p.active !== undefined ? p.active : (p.isActive !== undefined ? p.isActive : true);
          oldState = current;
          nextActiveState = !current;
          targetName = p.productName || p.name || id;
          addToast('info', 'Status Changed', `${targetName} is now ${nextActiveState ? 'Active' : 'Inactive'}.`);
          return { ...p, active: nextActiveState, isActive: nextActiveState, updatedAt: new Date().toISOString() };
        }
        return p;
      })
    );

    try {
      await toggleProductActiveInFirestore(id, nextActiveState);
      await logAuditEvent({
        module: 'products',
        actionType: 'STATUS_CHANGED',
        targetId: id,
        targetName: targetName,
        description: `Toggled product status for "${targetName}" to ${nextActiveState ? 'ACTIVE' : 'INACTIVE'}`,
        beforeState: { active: oldState },
        afterState: { active: nextActiveState }
      });
    } catch (err) {
      console.error('Error toggling product active in Firestore:', err);
    }
  };

  const deleteProduct = async (id: string) => {
    const prod = products.find((p) => p.id === id || p.productId === id);
    setProducts((prev) => prev.filter((p) => p.id !== id && p.productId !== id));
    addToast('warning', 'Product Removed', `${prod?.productName || prod?.name || id} was deleted from Firestore.`);

    try {
      await deleteProductFromFirestore(id);
      await logAuditEvent({
        module: 'products',
        actionType: 'DELETE',
        targetId: id,
        targetName: prod?.productName || prod?.name || id,
        description: `Deleted catalog item "${prod?.productName || prod?.name || id}" (${id}) from catalog`,
        beforeState: prod ? { productId: prod.productId, productName: prod.productName, basePrice: prod.basePrice } : undefined
      });
    } catch (err) {
      console.error('Error deleting product from Firestore:', err);
    }
  };

  // ----------------------------------------------------
  // BRANDS CRUD (Firestore Integrated)
  // ----------------------------------------------------
  const addBrand = async (brandData: Omit<Brand, 'brandId' | 'createdAt' | 'updatedAt'>): Promise<Brand> => {
    const saved = await saveBrandToFirestore(brandData);
    setBrands((prev) => {
      const filtered = prev.filter((b) => b.brandId !== saved.brandId);
      const updated = [...filtered, saved];
      updated.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.name.localeCompare(b.name));
      return updated;
    });
    addToast('success', 'Brand Saved', `Brand "${saved.name}" configured for ${saved.category}.`);
    return saved;
  };

  const updateBrand = async (brandId: string, updates: Partial<Brand>) => {
    const existing = brands.find((b) => b.brandId === brandId);
    if (!existing) return;
    const merged: Brand = {
      ...existing,
      ...updates,
      updatedAt: new Date().toISOString()
    };
    setBrands((prev) =>
      prev.map((b) => (b.brandId === brandId ? merged : b))
    );
    await saveBrandToFirestore(merged);
    addToast('success', 'Brand Updated', `Brand "${merged.name}" updated successfully.`);
  };

  const toggleBrandActive = async (brandId: string) => {
    const target = brands.find((b) => b.brandId === brandId);
    if (!target) return;
    const nextActive = !target.active;
    setBrands((prev) =>
      prev.map((b) => (b.brandId === brandId ? { ...b, active: nextActive, updatedAt: new Date().toISOString() } : b))
    );
    await toggleBrandActiveInFirestore(brandId, nextActive);
    addToast('info', 'Brand Status Changed', `${target.name} is now ${nextActive ? 'Active' : 'Inactive'}.`);
  };

  const deleteBrand = async (brandId: string): Promise<{ success: boolean; message?: string }> => {
    const target = brands.find((b) => b.brandId === brandId);
    const brandName = target?.name || brandId;

    // Guard: Prevent deletion if any product in catalog references this brand
    const referencingProducts = products.filter(
      (p) => p.brandId === brandId || (p.brand && p.brand.trim().toLowerCase() === brandName.trim().toLowerCase())
    );

    if (referencingProducts.length > 0) {
      const msg = `Cannot permanently delete "${brandName}" because it is currently assigned to ${referencingProducts.length} product(s) in your catalog. Deactivate the brand instead.`;
      addToast('error', 'Brand in Use', msg);
      return { success: false, message: msg };
    }

    setBrands((prev) => prev.filter((b) => b.brandId !== brandId));
    await deleteBrandFromFirestore(brandId);
    addToast('success', 'Brand Deleted', `Brand "${brandName}" removed from Firestore.`);
    return { success: true };
  };

  // ----------------------------------------------------
  // SERVICES CRUD (Firestore Integrated)
  // ----------------------------------------------------
  const addService = async (
    serviceData: Omit<ServiceItem, 'id'>,
    imageFile?: File | Blob,
    onProgress?: (step: 'compressing' | 'uploading_image' | 'upload_complete' | 'saving_firestore' | 'success') => void
  ) => {
    const generatedId = `SRV-${Math.floor(100 + Math.random() * 900)}`;
    const category = (serviceData.category || serviceData.categoryName || 'CCTV') as ProductCategory;
    const base = Number(serviceData.basePrice ?? serviceData.pricePerUnit ?? serviceData.servicePrice ?? serviceData.price ?? 199);
    const gst = Number(serviceData.gstRate ?? serviceData.gstPercent ?? 18);
    const gstAmount = Math.round((base * gst) / 100);
    const finalCalc = Number(serviceData.finalCustomerPrice ?? serviceData.finalPrice ?? (base + gstAmount));
    const active = serviceData.active !== undefined ? serviceData.active : (serviceData.isActive !== undefined ? serviceData.isActive : true);

    let finalImageUrl = serviceData.imageUrl || '';
    if (imageFile) {
      try {
        finalImageUrl = await uploadImageToFirebaseStorage(
          imageFile,
          'services',
          `${generatedId}.jpg`,
          generatedId,
          (step) => {
            if (onProgress) {
              if (step === 'compressing') onProgress('compressing');
              else if (step === 'uploading') onProgress('uploading_image');
              else if (step === 'upload_complete') onProgress('upload_complete');
            }
          }
        );
      } catch (uploadErr: any) {
        console.error('[HOMOTOZ AddService Storage Upload Error]:', uploadErr);
        throw uploadErr;
      }
    }

    if (onProgress) onProgress('saving_firestore');

    const brandName = (serviceData.brand || 'Universal').trim();
    const brandId = serviceData.brandId || (brandName ? `brand-${brandName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}` : 'brand-universal');
    const variant = (serviceData.variant || 'Standard Check-up').trim();

    const newService: ServiceItem = {
      ...serviceData,
      id: generatedId,
      serviceId: generatedId,
      categoryId: serviceData.categoryId || getCategoryId(category),
      categoryName: category,
      category,
      brand: brandName,
      brandId: brandId,
      variant: variant,
      variants: Array.isArray(serviceData.variants) ? serviceData.variants : [variant],
      serviceName: serviceData.serviceName || 'New Service',
      name: serviceData.serviceName || 'New Service',
      unitType: serviceData.unitType || 'Per Camera',
      basePrice: base,
      pricePerUnit: base,
      servicePrice: base,
      price: base,
      gstRate: gst,
      gstPercent: gst,
      gstAmount: gstAmount,
      finalPrice: finalCalc,
      finalCustomerPrice: finalCalc,
      imageUrl: finalImageUrl,
      hasMissingImage: !finalImageUrl || finalImageUrl.includes('placeholder') || finalImageUrl.includes('missing'),
      description: serviceData.description || 'Technician check-up, inspection and service/labour charge only. Material, product and replacement parts are charged separately if required.',
      active: active,
      isActive: active,
      estimatedDuration: serviceData.estimatedDuration || '30 - 45 mins',
      isComplaintService: serviceData.isComplaintService ?? true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    setServices((prev) => [newService, ...prev]);
    addToast('success', 'Service Added', `${newService.serviceName} added at ₹${newService.finalCustomerPrice} (${newService.unitType}).`);

    try {
      await saveServiceToFirestore(newService);
      if (onProgress) onProgress('success');
    } catch (e) {
      console.error('Firestore save service error:', e);
    }
  };

  const updateService = async (
    id: string, 
    updates: Partial<ServiceItem>,
    imageFile?: File | Blob,
    onProgress?: (step: 'compressing' | 'uploading_image' | 'upload_complete' | 'saving_firestore' | 'success') => void
  ) => {
    let finalImageUrl = updates.imageUrl;
    if (imageFile) {
      try {
        finalImageUrl = await uploadImageToFirebaseStorage(
          imageFile,
          'services',
          `${id}_${Date.now()}.jpg`,
          id,
          (step) => {
            if (onProgress) {
              if (step === 'compressing') onProgress('compressing');
              else if (step === 'uploading') onProgress('uploading_image');
              else if (step === 'upload_complete') onProgress('upload_complete');
            }
          }
        );
      } catch (uploadErr: any) {
        console.error('[HOMOTOZ UpdateService Storage Upload Error]:', uploadErr);
        throw uploadErr;
      }
    }

    if (onProgress) onProgress('saving_firestore');

    let updatedTarget: ServiceItem | null = null;

    setServices((prev) =>
      prev.map((s) => {
        if (s.id === id || s.serviceId === id) {
          const category = (updates.category || updates.categoryName || s.category) as ProductCategory;
          const base = updates.basePrice !== undefined ? Number(updates.basePrice) : (updates.pricePerUnit !== undefined ? Number(updates.pricePerUnit) : (updates.servicePrice !== undefined ? Number(updates.servicePrice) : (s.basePrice ?? s.pricePerUnit ?? s.servicePrice ?? 0)));
          const gst = updates.gstRate !== undefined ? Number(updates.gstRate) : (updates.gstPercent !== undefined ? Number(updates.gstPercent) : (s.gstRate ?? s.gstPercent ?? 18));
          const gstAmount = Math.round((base * gst) / 100);
          const finalCalc = Number(updates.finalCustomerPrice ?? updates.finalPrice ?? (base + gstAmount));
          const active = updates.active !== undefined ? updates.active : (updates.isActive !== undefined ? updates.isActive : s.active);
          const brand = updates.brand !== undefined ? updates.brand : (s.brand || 'Universal');
          const brandId = updates.brandId !== undefined ? updates.brandId : (s.brandId || `brand-${brand.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`);
          const variant = updates.variant !== undefined ? updates.variant : (s.variant || 'Standard Check-up');
          const resolvedImageUrl = finalImageUrl !== undefined ? finalImageUrl : (s.imageUrl || '');

          const updated: ServiceItem = {
            ...s,
            ...updates,
            id: s.id,
            serviceId: s.serviceId || s.id,
            category,
            categoryName: category,
            categoryId: updates.categoryId || getCategoryId(category),
            brand,
            brandId,
            variant,
            variants: Array.isArray(updates.variants) ? updates.variants : (s.variants || [variant]),
            serviceName: updates.serviceName || s.serviceName,
            name: updates.serviceName || s.serviceName,
            unitType: updates.unitType || s.unitType,
            basePrice: base,
            pricePerUnit: base,
            servicePrice: base,
            price: base,
            gstRate: gst,
            gstPercent: gst,
            gstAmount: gstAmount,
            finalPrice: finalCalc,
            finalCustomerPrice: finalCalc,
            imageUrl: resolvedImageUrl,
            hasMissingImage: !resolvedImageUrl || resolvedImageUrl.includes('placeholder') || resolvedImageUrl.includes('missing'),
            description: updates.description !== undefined ? updates.description : s.description,
            active: active,
            isActive: active,
            estimatedDuration: updates.estimatedDuration || s.estimatedDuration,
            updatedAt: new Date().toISOString()
          };
          updatedTarget = updated;
          return updated;
        }
        return s;
      })
    );

    addToast('success', 'Service Updated', `Service ${id} saved to Firestore.`);

    if (updatedTarget) {
      try {
        await saveServiceToFirestore(updatedTarget);
        if (onProgress) onProgress('success');
      } catch (err) {
        console.error('Error saving updated service to Firestore:', err);
      }
    }
  };

  const toggleServiceActive = async (id: string) => {
    let nextActiveState = false;
    setServices((prev) =>
      prev.map((s) => {
        if (s.id === id || s.serviceId === id) {
          const current = s.active !== undefined ? s.active : (s.isActive !== undefined ? s.isActive : true);
          nextActiveState = !current;
          addToast('info', 'Status Changed', `${s.serviceName} is now ${nextActiveState ? 'Active' : 'Inactive'}.`);
          return { ...s, active: nextActiveState, isActive: nextActiveState, updatedAt: new Date().toISOString() };
        }
        return s;
      })
    );

    try {
      await toggleServiceActiveInFirestore(id, nextActiveState);
    } catch (err) {
      console.error('Error toggling service active in Firestore:', err);
    }
  };

  const deleteService = async (id: string) => {
    const srv = services.find((s) => s.id === id || s.serviceId === id);
    setServices((prev) => prev.filter((s) => s.id !== id && s.serviceId !== id));
    addToast('warning', 'Service Removed', `${srv?.serviceName || id} was deleted from Firestore.`);

    try {
      await deleteServiceFromFirestore(id);
    } catch (err) {
      console.error('Error deleting service from Firestore:', err);
    }
  };

  // ----------------------------------------------------
  // COMPLAINTS & ORDERS
  // ----------------------------------------------------
  const updateComplaintStatus = async (id: string, status: ServiceComplaintRequest['status'], technicianName?: string) => {
    let updatedTarget: ServiceComplaintRequest | null = null;
    setServiceComplaints((prev) =>
      prev.map((req) => {
        if (req.id === id) {
          const updated = {
            ...req,
            status,
            ...(technicianName ? { technicianName } : {})
          };
          updatedTarget = updated;
          return updated;
        }
        return req;
      })
    );
    addToast('success', 'Request Updated', `Service request ${id} updated to ${status}.`);
    if (updatedTarget) {
      try {
        await saveComplaintToFirestore(updatedTarget);
        // Automated notification dispatch
        triggerComplaintStatusNotification(updatedTarget).catch((err) =>
          console.warn('Complaint notification dispatch deferred:', err)
        );
      } catch (e) {
        console.error('Error saving complaint update:', e);
      }
    }
  };

  const addComplaintRequest = async (reqData: Omit<ServiceComplaintRequest, 'id' | 'date'>) => {
    const newReq: ServiceComplaintRequest = {
      ...reqData,
      id: `REQ-${Math.floor(300 + Math.random() * 600)}`,
      date: new Date().toLocaleString()
    };
    setServiceComplaints((prev) => [newReq, ...prev]);
    addToast('info', 'Complaint Logged', `Request ${newReq.id} recorded for ${newReq.customerName}.`);
    try {
      await saveComplaintToFirestore(newReq);
      triggerComplaintStatusNotification(newReq).catch((err) =>
        console.warn('Complaint notification dispatch deferred:', err)
      );
    } catch (e) {
      console.error('Error saving complaint:', e);
    }
  };

  const createOrder = async (orderData: Omit<Order, 'id' | 'bookingDate' | 'history'> & { id?: string; bookingDate?: string; history?: any[] }) => {
    const now = new Date();
    const formattedDate = `${now.toISOString().split('T')[0]} ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    // Disabled legacy ORD-9xxx generation: preserve exact incoming order ID (e.g. HMTZ-ORD-*) or generate canonical HMTZ-ORD-*
    const newId = (orderData as any).id || (orderData as any).orderId || generateCanonicalOrderId();
    
    const newOrder: Order = {
      ...orderData,
      id: newId,
      bookingDate: (orderData as any).bookingDate || formattedDate,
      history: (orderData as any).history || [
        { timestamp: formattedDate, action: 'Order Created by Admin Portal', actor: 'Admin' }
      ]
    };

    setOrders((prev) => [newOrder, ...prev]);

    if (orderData.advancePaid > 0) {
      const newPayment: Payment = {
        id: `PAY-${Math.floor(7000 + Math.random() * 999)}`,
        orderId: newId,
        customerName: orderData.customerName,
        customerPhone: orderData.customerPhone,
        totalAmount: orderData.totalAmount,
        amount: orderData.advancePaid,
        amountPaid: orderData.advancePaid,
        balance: orderData.balanceAmount,
        paymentMethod: orderData.paymentMethod,
        paymentStatus: orderData.paymentStatus,
        paymentDate: formattedDate,
        transactionRef: `ADV_${orderData.paymentMethod.toUpperCase().replace(/\s+/g, '_')}_${Date.now().toString().slice(-6)}`
      };
      setPayments((prev) => [newPayment, ...prev]);
      try {
        await savePaymentToFirestore(newPayment);
        triggerPaymentReceivedNotification(newPayment, newOrder).catch((err) =>
          console.warn('Payment notification dispatch deferred:', err)
        );
      } catch (e) {
        console.error('Error saving advance payment:', e);
      }
    }

    addToast('success', 'Order Placed', `Order ${newId} created for ${orderData.customerName}.`);

    try {
      await saveOrderToFirestore(newOrder);
      triggerOrderPlacedNotification(newOrder).catch((err) =>
        console.warn('Order notification dispatch deferred:', err)
      );
    } catch (e) {
      console.error('Error creating order in Firestore:', e);
    }
  };

  const updateOrderStatus = async (orderId: string, status: Order['status']) => {
    const now = new Date();
    const formattedDate = `${now.toISOString().split('T')[0]} ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    let updatedTarget: Order | null = null;
    let previousStatus: Order['status'] = 'Pending';
    const existingOrder = orders.find((o) => o.id === orderId);
    if (existingOrder) {
      previousStatus = existingOrder.status;
    }

    setOrders((prev) =>
      prev.map((ord) => {
        if (ord.id === orderId) {
          const updated: Order = {
            ...ord,
            status,
            history: [
              ...(Array.isArray(ord.history) ? ord.history : []),
              {
                timestamp: formattedDate,
                action: `Status transitioned to "${status}"`,
                actor: 'Admin'
              }
            ]
          };
          updatedTarget = updated;
          return updated;
        }
        return ord;
      })
    );

    addToast('info', 'Order Status Updated', `Order ${orderId} is now ${status}.`);

    // If order transitions to Completed from non-completed, deduct inventory stock for hardware items
    if (status === 'Completed' && previousStatus !== 'Completed' && existingOrder?.items && existingOrder.items.length > 0) {
      for (const item of existingOrder.items) {
        const itemQuantity = Number(item.quantity || 1);
        if (itemQuantity <= 0) continue;

        // Find matching product in catalog
        const itemId = (item as any).id || item.productId;
        const matchedProduct = products.find(
          (p) => (itemId && (p.id === itemId || p.productId === itemId)) || ((p.name || '').toLowerCase() === (item.name || '').toLowerCase())
        );

        if (matchedProduct) {
          const currentStock = Number(matchedProduct.stock ?? 0);
          const newStock = Math.max(0, currentStock - itemQuantity);

          // Update local state
          setProducts((prev) =>
            prev.map((p) => (p.id === matchedProduct.id || p.productId === matchedProduct.productId ? { ...p, stock: newStock } : p))
          );

          // Save product stock to Firestore
          updateProductStockInFirestore(matchedProduct.productId || matchedProduct.id, newStock, matchedProduct.minStockLevel).catch((e) =>
            console.error('Error updating product stock on order completion:', e)
          );

          // Record stock transaction
          const txId = `STK-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;
          const stockTx: StockTransaction = {
            id: txId,
            productId: matchedProduct.productId || matchedProduct.id,
            productName: matchedProduct.name,
            sku: matchedProduct.sku,
            type: 'ORDER_OUT',
            quantity: -itemQuantity,
            previousStock: currentStock,
            newStock: newStock,
            referenceType: 'ORDER',
            referenceId: orderId,
            reason: `Deducted for completed service order #${orderId} (${item.name})`,
            actorUid: auth.currentUser?.uid || 'admin',
            actorName: auth.currentUser?.displayName || auth.currentUser?.email || 'Admin',
            actorEmail: auth.currentUser?.email || undefined,
            createdByUid: auth.currentUser?.uid || 'admin',
            createdByName: auth.currentUser?.displayName || auth.currentUser?.email || 'Admin',
            timestamp: now.toISOString(),
            createdAt: now.toISOString()
          };

          setStockTransactions((prev) => [stockTx, ...prev]);
          saveStockTransactionToFirestore(stockTx).catch((e) => console.error('Error recording order stock transaction:', e));

          logAuditEvent({
            module: 'inventory',
            actionType: 'STOCK_OUT',
            targetId: matchedProduct.productId || matchedProduct.id,
            targetName: matchedProduct.name,
            description: `Auto stock-out: Deducted ${itemQuantity} units of ${matchedProduct.name} for completed Order #${orderId}`,
            beforeState: { stock: currentStock },
            afterState: { stock: newStock },
            metadata: { orderId, productId: matchedProduct.productId, quantity: itemQuantity, previousStock: currentStock, newStock }
          }).catch((e) => console.error('Audit log error:', e));
        }
      }
    }

    if (updatedTarget) {
      try {
        console.log(`[AdminDataContext] Dispatching status update for order ${orderId} via authenticated Cloud Run API...`);
        await apiUpdateOrderStatus({
          orderId,
          status
        });
        await refreshOrders().catch(console.warn);
      } catch (e: any) {
        console.error('Error updating order status via Cloud Run API:', e);
        addToast('error', 'Status Update Failed', e?.message || 'Failed to update order status via API');
      }
    }
  };

  const modifyOrder = async (params: { orderId: string; items: OrderItem[]; reason?: string }): Promise<Order> => {
    const { orderId, items, reason } = params;
    const existingOrder = orders.find((o) => o.id === orderId);
    if (!existingOrder) {
      throw new Error(`Order #${orderId} not found in database.`);
    }

    const currentStatus = String(existingOrder.status || '').toLowerCase();
    if (
      currentStatus === 'completed' ||
      currentStatus === 'installation completed' ||
      currentStatus === 'installation_completed' ||
      currentStatus === 'closed' ||
      currentStatus === 'cancelled' ||
      currentStatus === 'canceled'
    ) {
      throw new Error(`Order #${orderId} is ${existingOrder.status} and is read-only. Completed or cancelled orders cannot be modified.`);
    }

    console.log(`[AdminDataContext] Dispatching order modification for ${orderId}...`, {
      itemsCount: items.length,
      reason
    });

    const res = await apiModifyOrder({
      orderId,
      items,
      reason
    });

    if (res.order) {
      setOrders((prev) =>
        prev.map((ord) => (ord.id === orderId ? { ...ord, ...res.order } : ord))
      );
    }

    addToast('success', 'Order Modified', `Order #${orderId} items and totals successfully updated.`);
    await refreshOrders().catch(console.warn);
    return res.order || existingOrder;
  };

  // Financial calculations helper
  const getOrderFinancials = useCallback((order: Order, customPayments?: Payment[]) => {
    const relevantPayments = (customPayments || payments).filter(
      (p) => p.orderId === order.id && !p.isVoided && p.status !== 'Voided'
    );
    
    let cashReceived = 0;
    let onlineReceived = 0;

    relevantPayments.forEach((p) => {
      const amt = Number(p.amount ?? p.amountPaid ?? 0);
      const isCash = p.paymentMode === 'Cash' || p.paymentMethod === 'Cash on Service' || p.paymentMethod === 'Cash';
      if (isCash) {
        cashReceived += amt;
      } else {
        onlineReceived += amt;
      }
    });

    const totalOrderAmount = Number(order.totalAmount ?? order.finalAmount ?? 0);
    const totalReceived = cashReceived + onlineReceived;
    const remainingDue = Math.max(0, totalOrderAmount - totalReceived);
    
    let paymentStatus: 'Pending' | 'Partially Paid' | 'Paid' | 'Refunded' = 'Pending';
    if (relevantPayments.some((p) => p.paymentStatus === 'Refunded' || p.status === 'Refunded')) {
      paymentStatus = 'Refunded';
    } else if (totalReceived >= totalOrderAmount && totalOrderAmount > 0) {
      paymentStatus = 'Paid';
    } else if (totalReceived > 0) {
      paymentStatus = 'Partially Paid';
    } else {
      paymentStatus = 'Pending';
    }

    return {
      cashReceived,
      onlineReceived,
      totalReceived,
      remainingDue,
      paymentStatus
    };
  }, [payments]);

  const assignOrderTechnician = async (
    orderId: string, 
    technicianId: string, 
    technicianName?: string, 
    reason?: string
  ) => {
    console.log('[AssignTech] 3. API function start: assignOrderTechnician called', {
      orderId,
      technicianId,
      technicianName,
      reason
    });

    const now = new Date();
    const formattedDate = `${now.toISOString().split('T')[0]} ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    const targetOrder = orders.find((o) => o.id === orderId || String(o.id).trim().toLowerCase() === String(orderId).trim().toLowerCase());

    const targetTech = technicians.find((t) => t.id === technicianId || String(t.id).trim().toLowerCase() === String(technicianId).trim().toLowerCase());
    const techName = technicianName || targetTech?.name || 'Technician';
    const techPhone = targetTech?.phone || '';
    const techPhotoUrl = targetTech?.photoUrl || targetTech?.avatarUrl || '';
    const previousTechId = targetOrder?.technicianId;
    const previousTechName = targetOrder?.technicianName;
    const isReassignment = !!previousTechId && previousTechId !== technicianId;

    console.log(`[AdminDataContext] assignOrderTechnician calling API: Order=${orderId}, Tech=${technicianId} (${techName}), Reassign=${isReassignment}`);

    // 1. Dispatch through authenticated Cloud Run backend API first
    // Strictly NO direct Firestore mutation fallback for admin order mutations
    let apiResponse;
    try {
      apiResponse = await apiAssignOrderTechnician({
        orderId,
        technicianId,
        technicianName: techName,
        technicianPhone: techPhone,
        technicianPhotoUrl: techPhotoUrl,
        reason
      });
      console.log(`[AdminDataContext] assignOrderTechnician API success:`, apiResponse);
    } catch (apiErr: any) {
      console.error(`[AdminDataContext] assignOrderTechnician API failed for Order ${orderId}:`, apiErr);
      const errorMsg = apiErr?.message || `Failed to assign technician via backend API (${apiErr?.status || 'network error'})`;
      addToast('error', 'Technician Assignment Failed', errorMsg);
      throw apiErr;
    }

    // 2. Once backend mutation succeeds, update local Order state
    let nextOrderStatus: Order['status'] = 'Technician Assigned';
    let updatedOrder: Order | null = null;

    if (targetOrder) {
      nextOrderStatus = 
        targetOrder.status === 'Pending' || targetOrder.status === 'Confirmed' 
          ? 'Technician Assigned' 
          : targetOrder.status;

      const historyAction = isReassignment
        ? `Reassigned to technician ${techName} (${technicianId}) from ${previousTechName || previousTechId}${reason ? ` - Reason: ${reason}` : ''}`
        : `Assigned to technician ${techName} (${technicianId})${reason ? ` - Note: ${reason}` : ''}`;

      updatedOrder = {
        ...targetOrder,
        technicianId,
        technicianName: techName,
        technicianPhone: techPhone,
        technicianPhotoUrl: techPhotoUrl,
        technicianAssignedAt: now.toISOString(),
        status: nextOrderStatus,
        history: [
          ...(Array.isArray(targetOrder.history) ? targetOrder.history : []),
          {
            timestamp: formattedDate,
            action: historyAction,
            actor: 'Admin'
          }
        ]
      };

      setOrders((prev) => prev.map((o) => (o.id === orderId ? updatedOrder! : o)));
    }

    // 3. Update Technicians state
    let updatedPrevTech: Technician | null = null;
    let updatedNewTech: Technician | null = null;

    setTechnicians((prev) =>
      prev.map((t) => {
        if (isReassignment && t.id === previousTechId) {
          const newCount = Math.max(0, (t.assignedOrdersCount || 1) - 1);
          const newStatus: TechnicianStatus = newCount === 0 && t.currentStatus === 'Assigned' ? 'Available' : t.currentStatus;
          const updated: Technician = {
            ...t,
            assignedOrdersCount: newCount,
            currentStatus: newStatus,
            currentAssignedOrderId: t.currentAssignedOrderId === orderId ? undefined : t.currentAssignedOrderId,
            updatedAt: now.toISOString()
          };
          updatedPrevTech = updated;
          return updated;
        }
        if (t.id === technicianId) {
          const newCount = (t.assignedOrdersCount || 0) + 1;
          const newStatus: TechnicianStatus = t.currentStatus === 'Available' ? 'Assigned' : t.currentStatus;
          const updated: Technician = {
            ...t,
            assignedOrdersCount: newCount,
            currentStatus: newStatus,
            currentAssignedOrderId: orderId,
            lastActiveAt: now.toISOString(),
            updatedAt: now.toISOString()
          };
          updatedNewTech = updated;
          return updated;
        }
        return t;
      })
    );

    addToast(
      'success', 
      isReassignment ? 'Technician Reassigned' : 'Technician Assigned', 
      `${techName} ${isReassignment ? 'reassigned to' : 'assigned to'} Order ${orderId}.`
    );

    if (updatedNewTech) await saveTechnicianToFirestore(updatedNewTech).catch((e) => console.warn('Tech save deferred:', e));
    if (updatedPrevTech) await saveTechnicianToFirestore(updatedPrevTech).catch((e) => console.warn('Prev tech save deferred:', e));
    await refreshOrders().catch(console.warn);

    // Automated notification to customer about technician assignment
    if (updatedOrder) {
      triggerTechnicianAssignedNotification(
        updatedOrder,
        targetTech || ({ id: technicianId, name: techName, phone: techPhone } as any)
      ).catch((err) => console.warn('Technician assignment notification dispatch deferred:', err));
    }
    // Server-side firebase-admin creates the audit log record during apiAssignOrderTechnician mutation.
  };

  const unassignOrderTechnician = async (orderId: string, reason?: string) => {
    console.log('[AssignTech] 3. API function start: unassignOrderTechnician called', {
      orderId,
      reason
    });

    const now = new Date();
    const formattedDate = `${now.toISOString().split('T')[0]} ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    const targetOrder = orders.find((o) => o.id === orderId || String(o.id).trim().toLowerCase() === String(orderId).trim().toLowerCase());

    const previousTechId = targetOrder?.technicianId;
    const previousTechName = targetOrder?.technicianName;

    console.log(`[AdminDataContext] unassignOrderTechnician calling API: Order=${orderId}, PreviousTech=${previousTechId}`);

    // 1. Dispatch through authenticated Cloud Run backend API first
    // Strictly NO direct Firestore mutation fallback for admin order mutations
    try {
      await apiAssignOrderTechnician({
        orderId,
        technicianId: null,
        reason
      });
      console.log(`[AdminDataContext] unassignOrderTechnician API success for Order ${orderId}`);
    } catch (apiErr: any) {
      console.error(`[AdminDataContext] unassignOrderTechnician API failed for Order ${orderId}:`, apiErr);
      const errorMsg = apiErr?.message || `Failed to unassign technician via backend API (${apiErr?.status || 'network error'})`;
      addToast('error', 'Technician Unassignment Failed', errorMsg);
      throw apiErr;
    }

    // 2. Once backend mutation succeeds, update local state
    const updatedOrder: Order = {
      ...targetOrder,
      technicianId: undefined,
      technicianName: undefined,
      technicianPhone: undefined,
      technicianPhotoUrl: undefined,
      technicianAssignedAt: undefined,
      status: targetOrder.status === 'Technician Assigned' ? 'Confirmed' : targetOrder.status,
      history: [
        ...(Array.isArray(targetOrder.history) ? targetOrder.history : []),
        {
          timestamp: formattedDate,
          action: `Technician ${previousTechName || previousTechId} unassigned${reason ? ` - Reason: ${reason}` : ''}`,
          actor: 'Admin'
        }
      ]
    };

    setOrders((prev) => prev.map((o) => (o.id === orderId ? updatedOrder : o)));

    let updatedPrevTech: Technician | null = null;
    setTechnicians((prev) =>
      prev.map((t) => {
        if (t.id === previousTechId) {
          const newCount = Math.max(0, (t.assignedOrdersCount || 1) - 1);
          const newStatus: TechnicianStatus = newCount === 0 && t.currentStatus === 'Assigned' ? 'Available' : t.currentStatus;
          const updated: Technician = {
            ...t,
            assignedOrdersCount: newCount,
            currentStatus: newStatus,
            currentAssignedOrderId: t.currentAssignedOrderId === orderId ? undefined : t.currentAssignedOrderId,
            updatedAt: now.toISOString()
          };
          updatedPrevTech = updated;
          return updated;
        }
        return t;
      })
    );

    addToast('warning', 'Technician Unassigned', `Removed technician from Order ${orderId}.`);

    if (updatedPrevTech) await saveTechnicianToFirestore(updatedPrevTech).catch((e) => console.warn('Prev tech save deferred:', e));
    await refreshOrders().catch(console.warn);
    // Server-side firebase-admin creates the audit log record during apiAssignOrderTechnician unassignment mutation.
  };

  const deleteOrder = async (orderId: string, reason?: string) => {
    const targetOrder = orders.find((o) => o.id === orderId);
    if (!targetOrder) {
      console.warn(`[AdminDataContext] Order ${orderId} not found in state.`);
    }

    console.log(`[AdminDataContext] deleteOrder calling Cloud Run API for Order: ${orderId}`);

    try {
      // 1. Call Cloud Run backend API (Super Admin only, ADC write, audit logged server-side)
      const res = await apiDeleteOrder({ orderId, reason });
      console.log(`[AdminDataContext] deleteOrder API success:`, res);
    } catch (apiErr: any) {
      console.error(`[AdminDataContext] deleteOrder API failed for Order ${orderId}:`, apiErr);
      const errorMsg = apiErr?.message || `Failed to delete order via backend API (${apiErr?.status || 'error'})`;
      addToast('error', 'Order Deletion Failed', errorMsg);
      throw apiErr;
    }

    // 2. Persistently record in deleted order tombstone store (clears localStorage & prevents mock re-seeding)
    recordOrderAsDeleted(orderId);

    // 3. Remove order and linked payments from local state immediately across all tabs
    setOrders((prev) => filterOutDeletedOrders(prev.filter((o) => o.id !== orderId)));
    setPayments((prev) => prev.filter((p) => p.orderId !== orderId));

    // 4. If a technician was assigned to this order, free up local technician state
    if (targetOrder?.technicianId) {
      setTechnicians((prev) =>
        prev.map((t) => {
          if (t.id === targetOrder.technicianId) {
            const newCount = Math.max(0, (t.assignedOrdersCount || 1) - 1);
            return {
              ...t,
              assignedOrdersCount: newCount,
              currentStatus: newCount === 0 && t.currentStatus === 'Assigned' ? 'Available' : t.currentStatus,
              currentAssignedOrderId: t.currentAssignedOrderId === orderId ? undefined : t.currentAssignedOrderId
            };
          }
          return t;
        })
      );
    }

    // 5. Clear any active selection / detail view
    if (selectedOrderIdForDetail === orderId) {
      setSelectedOrderIdForDetail(null);
    }

    // 6. Refresh orders list from backend/Firestore
    await refreshOrders().catch(console.warn);

    // 7. Show success toast with deleted orderId
    addToast('success', 'Order Deleted', `Order ${orderId} successfully deleted.`);
  };

  const bulkDeleteOrders = async (orderIds: string[], reason?: string): Promise<BulkDeleteOrdersApiResponse> => {
    if (!orderIds || orderIds.length === 0) {
      throw new Error('No order IDs provided for bulk deletion.');
    }

    console.log(`[AdminDataContext] bulkDeleteOrders calling Cloud Run API for ${orderIds.length} orders:`, orderIds);

    let res: BulkDeleteOrdersApiResponse;
    try {
      res = await apiBulkDeleteOrders({ orderIds, reason });
      console.log(`[AdminDataContext] bulkDeleteOrders API response:`, res);
    } catch (apiErr: any) {
      console.error(`[AdminDataContext] bulkDeleteOrders API call failed:`, apiErr);
      const errorMsg = apiErr?.message || `Failed to bulk delete orders via backend API (${apiErr?.status || 'error'})`;
      addToast('error', 'Bulk Deletion Failed', errorMsg);
      throw apiErr;
    }

    const successfulIds = new Set(res.results.filter((r) => r.success).map((r) => r.orderId));

    if (successfulIds.size > 0) {
      // 1. Record all deleted IDs in persistent tombstone store
      recordBulkOrdersAsDeleted(Array.from(successfulIds));

      // 2. Remove successfully deleted orders and payments from local state immediately
      setOrders((prev) => filterOutDeletedOrders(prev.filter((o) => !successfulIds.has(o.id))));
      setPayments((prev) => prev.filter((p) => !successfulIds.has(p.orderId)));

      // 3. Free up assigned technicians
      setTechnicians((prev) =>
        prev.map((t) => {
          if (t.currentAssignedOrderId && successfulIds.has(t.currentAssignedOrderId)) {
            return {
              ...t,
              currentAssignedOrderId: undefined,
              currentStatus: 'Available'
            };
          }
          return t;
        })
      );

      // 4. Clear active selection if in deleted set
      if (selectedOrderIdForDetail && successfulIds.has(selectedOrderIdForDetail)) {
        setSelectedOrderIdForDetail(null);
      }

      // 5. Refresh orders list from backend/Firestore
      await refreshOrders().catch(console.warn);
    }

    if (res.deletedCount > 0) {
      const deletedIdsList = Array.from(successfulIds).join(', ');
      addToast(
        res.failedCount === 0 ? 'success' : 'warning',
        'Bulk Cleanup Completed',
        `Successfully deleted ${res.deletedCount} orders: ${deletedIdsList}`
      );
    } else {
      addToast('error', 'Bulk Cleanup Failed', 'None of the selected orders could be deleted.');
    }

    return res;
  };

  const recordOrderPaymentTransaction = async (params: {
    orderId: string;
    amount: number;
    paymentMode: PaymentMode;
    paymentDate?: string;
    transactionRef?: string;
    referenceNumber?: string;
    collectedBy?: string;
    notes?: string;
  }) => {
    const now = new Date();
    const formattedDate = params.paymentDate || `${now.toISOString().split('T')[0]} ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    const targetOrder = orders.find((o) => o.id === params.orderId);
    if (!targetOrder || params.amount <= 0) return;

    const paymentId = `PAY-${Date.now().toString().slice(-6)}`;
    const refNumber = params.transactionRef || params.referenceNumber || (params.paymentMode === 'Cash' ? undefined : `REF-${Date.now().toString().slice(-6)}`);

    const newPayment: Payment = {
      id: paymentId,
      orderId: params.orderId,
      customerName: targetOrder.customerName,
      customerPhone: targetOrder.customerPhone,
      totalAmount: targetOrder.totalAmount,
      amountPaid: params.amount,
      amount: params.amount,
      balance: Math.max(0, (targetOrder.remainingDue ?? targetOrder.balanceAmount) - params.amount),
      paymentMethod: params.paymentMode as any,
      paymentMode: params.paymentMode,
      paymentStatus: (targetOrder.remainingDue ?? targetOrder.balanceAmount) - params.amount <= 0 ? 'Paid' : 'Partially Paid',
      status: 'Completed',
      paymentDate: formattedDate,
      transactionRef: refNumber,
      referenceNumber: refNumber,
      collectedBy: params.collectedBy || 'Admin',
      notes: params.notes || '',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString()
    };

    const updatedPayments = [newPayment, ...payments];
    setPayments(updatedPayments);

    // Recalculate order financial numbers based on all active payments
    const financials = getOrderFinancials(targetOrder, updatedPayments);

    const updatedOrder: Order = {
      ...targetOrder,
      advancePaid: financials.totalReceived,
      balanceAmount: financials.remainingDue,
      cashReceived: financials.cashReceived,
      onlineReceived: financials.onlineReceived,
      totalReceived: financials.totalReceived,
      remainingDue: financials.remainingDue,
      paymentStatus: financials.paymentStatus,
      paymentMethod: params.paymentMode as any,
      history: [
        ...(Array.isArray(targetOrder.history) ? targetOrder.history : []),
        {
          timestamp: formattedDate,
          action: `Payment recorded: ₹${Number(params.amount || 0).toLocaleString('en-IN')} via ${params.paymentMode}${refNumber ? ` (Ref: ${refNumber})` : ''} - Collected by ${params.collectedBy || 'Admin'}`,
          actor: params.collectedBy || 'Admin'
        }
      ]
    };

    setOrders((prev) => prev.map((o) => (o.id === params.orderId ? updatedOrder : o)));

    // Update customer totalSpent
    setCustomers((prev) =>
      prev.map((c) => {
        const matchesPhone = Boolean(c.phone && targetOrder.customerPhone && c.phone === targetOrder.customerPhone);
        const matchesName = Boolean(c.name && targetOrder.customerName && c.name.toLowerCase() === targetOrder.customerName.toLowerCase());
        if (matchesPhone || matchesName) {
          const updatedCust = { ...c, totalSpent: (c.totalSpent || 0) + params.amount };
          saveCustomerToFirestore(updatedCust).catch((e) => console.warn('Customer spent update deferred:', e));
          return updatedCust;
        }
        return c;
      })
    );

    addToast('success', 'Payment Recorded', `₹${Number(params.amount || 0).toLocaleString('en-IN')} collected for Order ${params.orderId} via ${params.paymentMode}.`);

    try {
      console.log(`[AdminDataContext] Dispatching payment update for order ${params.orderId} via authenticated Cloud Run API...`);
      await apiUpdateOrderPayment({
        orderId: params.orderId,
        paymentStatus: updatedOrder.paymentStatus,
        amountPaid: params.amount,
        balanceAmount: updatedOrder.remainingDue ?? updatedOrder.balanceAmount,
        paymentMode: params.paymentMode,
        transactionRef: refNumber,
        notes: params.notes,
        collectedBy: params.collectedBy
      });
      await refreshOrders().catch(console.warn);
      // Server-side firebase-admin creates the audit log record during apiUpdateOrderPayment mutation.
    } catch (err: any) {
      console.error('Error saving payment transaction via API:', err);
      addToast('error', 'Payment API Error', err?.message || 'Failed to record payment on Cloud Run API');
    }
  };

  const voidPaymentTransaction = async (paymentId: string, voidReason: string) => {
    const now = new Date();
    const targetPayment = payments.find((p) => p.id === paymentId);
    if (!targetPayment || targetPayment.isVoided || targetPayment.status === 'Voided') return;

    const updatedPayment: Payment = {
      ...targetPayment,
      status: 'Voided',
      paymentStatus: 'Failed',
      isVoided: true,
      voidReason,
      voidedBy: 'Admin',
      voidedAt: now.toISOString(),
      updatedAt: now.toISOString()
    };

    const updatedPayments = payments.map((p) => (p.id === paymentId ? updatedPayment : p));
    setPayments(updatedPayments);

    const voidAmount = Number(targetPayment.amount ?? targetPayment.amountPaid ?? 0);

    // Recalculate target order
    const targetOrder = orders.find((o) => o.id === targetPayment.orderId);
    if (targetOrder) {
      const financials = getOrderFinancials(targetOrder, updatedPayments);
      const formattedDate = `${now.toISOString().split('T')[0]} ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;

      const updatedOrder: Order = {
        ...targetOrder,
        advancePaid: financials.totalReceived,
        balanceAmount: financials.remainingDue,
        cashReceived: financials.cashReceived,
        onlineReceived: financials.onlineReceived,
        totalReceived: financials.totalReceived,
        remainingDue: financials.remainingDue,
        paymentStatus: financials.paymentStatus,
        history: [
          ...(Array.isArray(targetOrder.history) ? targetOrder.history : []),
          {
            timestamp: formattedDate,
            action: `Payment ${paymentId} of ₹${Number(voidAmount || 0).toLocaleString('en-IN')} VOIDED: ${voidReason}`,
            actor: 'Admin'
          }
        ]
      };

      setOrders((prev) => prev.map((o) => (o.id === targetOrder.id ? updatedOrder : o)));
      saveOrderToFirestore(updatedOrder).catch((e) => console.error('Error updating order on void:', e));
    }

    addToast('warning', 'Payment Voided', `Transaction ${paymentId} marked as voided.`);

    try {
      await voidPaymentInFirestore(paymentId, {
        voidReason,
        voidedBy: 'Admin',
        voidedAt: now.toISOString()
      });

      await logAuditEvent({
        module: 'payments',
        actionType: 'PAYMENT_VOIDED',
        targetId: paymentId,
        targetName: targetPayment.customerName,
        description: `Voided payment ${paymentId} (₹${Number(voidAmount || 0).toLocaleString('en-IN')}) for order ${targetPayment.orderId}. Reason: ${voidReason}`,
        beforeState: { paymentId, amount: voidAmount, status: targetPayment.status },
        afterState: { paymentId, status: 'Voided', isVoided: true, voidReason },
        metadata: { paymentId, orderId: targetPayment.orderId, voidReason }
      });
    } catch (err) {
      console.error('Error saving void payment:', err);
    }
  };

  const adjustPaymentTransaction = async (
    paymentId: string, 
    newAmount: number, 
    adjustmentReason: string, 
    updates?: Partial<Payment>
  ) => {
    const now = new Date();
    const targetPayment = payments.find((p) => p.id === paymentId);
    if (!targetPayment) return;

    const prevAmount = Number(targetPayment.amount ?? targetPayment.amountPaid ?? 0);
    const updatedPayment: Payment = {
      ...targetPayment,
      ...updates,
      originalAmount: targetPayment.originalAmount ?? prevAmount,
      amount: newAmount,
      amountPaid: newAmount,
      adjustmentReason,
      adjustedBy: 'Admin',
      adjustedAt: now.toISOString(),
      status: 'Adjusted',
      updatedAt: now.toISOString()
    };

    const updatedPayments = payments.map((p) => (p.id === paymentId ? updatedPayment : p));
    setPayments(updatedPayments);

    // Recalculate target order
    const targetOrder = orders.find((o) => o.id === targetPayment.orderId);
    if (targetOrder) {
      const financials = getOrderFinancials(targetOrder, updatedPayments);
      const formattedDate = `${now.toISOString().split('T')[0]} ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;

      const updatedOrder: Order = {
        ...targetOrder,
        advancePaid: financials.totalReceived,
        balanceAmount: financials.remainingDue,
        cashReceived: financials.cashReceived,
        onlineReceived: financials.onlineReceived,
        totalReceived: financials.totalReceived,
        remainingDue: financials.remainingDue,
        paymentStatus: financials.paymentStatus,
        history: [
          ...(Array.isArray(targetOrder.history) ? targetOrder.history : []),
          {
            timestamp: formattedDate,
            action: `Payment ${paymentId} ADJUSTED from ₹${Number(prevAmount || 0).toLocaleString('en-IN')} to ₹${Number(newAmount || 0).toLocaleString('en-IN')}: ${adjustmentReason}`,
            actor: 'Admin'
          }
        ]
      };

      setOrders((prev) => prev.map((o) => (o.id === targetOrder.id ? updatedOrder : o)));
      saveOrderToFirestore(updatedOrder).catch((e) => console.error('Error updating order on adjustment:', e));
    }

    addToast('success', 'Payment Adjusted', `Transaction ${paymentId} adjusted to ₹${Number(newAmount || 0).toLocaleString('en-IN')}.`);

    try {
      await adjustPaymentInFirestore(paymentId, updatedPayment);

      await logAuditEvent({
        module: 'payments',
        actionType: 'PAYMENT_ADJUSTED',
        targetId: paymentId,
        targetName: targetPayment.customerName,
        description: `Adjusted payment ${paymentId} from ₹${Number(prevAmount || 0).toLocaleString('en-IN')} to ₹${Number(newAmount || 0).toLocaleString('en-IN')} for order ${targetPayment.orderId}. Reason: ${adjustmentReason}`,
        beforeState: { paymentId, amount: prevAmount, status: targetPayment.status },
        afterState: { paymentId, amount: newAmount, status: 'Adjusted', adjustmentReason },
        metadata: { paymentId, orderId: targetPayment.orderId, prevAmount, newAmount, adjustmentReason }
      });
    } catch (err) {
      console.error('Error saving adjusted payment:', err);
    }
  };

  const recordOrderPayment = async (orderId: string, amount: number, method: Order['paymentMethod']) => {
    let mode: PaymentMode = 'UPI';
    if (method === 'Cash on Service' || method === 'Cash') mode = 'Cash';
    else if (method === 'Net Banking' || method === 'Bank Transfer') mode = 'Bank Transfer';
    else if (method === 'Credit/Debit Card' || method === 'Card') mode = 'Card';
    else mode = 'UPI';

    await recordOrderPaymentTransaction({
      orderId,
      amount,
      paymentMode: mode,
      notes: `Recorded via Order quick payment modal`
    });
  };

  // ----------------------------------------------------
  // CUSTOMER LEDGER ENGINE & RECEIVABLES / PAYABLES
  // ----------------------------------------------------
  const [selectedCustomerIdForLedger, setSelectedCustomerIdForLedger] = useState<string | null>(null);

  const getCustomerLedger = useCallback((customerIdOrPhone: string): CustomerLedgerSummary | null => {
    if (!customerIdOrPhone) return null;
    const cleanLookup = customerIdOrPhone.trim().toLowerCase();

    // 1. Find customer record
    const customer = customers.find((c) => 
      ((c.id || '').toLowerCase() === cleanLookup) || 
      (c.uid && c.uid.toLowerCase() === cleanLookup) ||
      (c.phone && c.phone.toLowerCase() === cleanLookup) ||
      (c.name && c.name.toLowerCase() === cleanLookup)
    );

    const customerId = customer?.id || customerIdOrPhone;
    const customerName = customer?.name || customer?.fullName || `Customer (${customerIdOrPhone})`;
    const customerPhone = customer?.phone || customer?.phoneNumber || customerIdOrPhone;
    const customerEmail = customer?.email || '';
    const address = customer?.address || '';
    const city = customer?.city || '';

    // 2. Find all orders belonging to this customer
    const customerOrders = orders.filter((o) => {
      const matchPhone = o.customerPhone && (o.customerPhone.trim() === customerPhone.trim() || o.customerPhone.trim().toLowerCase() === cleanLookup);
      const matchName = o.customerName && (o.customerName.trim().toLowerCase() === customerName.trim().toLowerCase() || o.customerName.trim().toLowerCase() === cleanLookup);
      const matchId = (o as any).customerId && (o as any).customerId === customerId;
      return Boolean(matchPhone || matchName || matchId);
    });

    const orderIdsSet = new Set(customerOrders.map((o) => o.id));

    // 3. Find all payments belonging to this customer or their orders
    const customerPayments = payments.filter((p) => {
      if (p.isVoided || p.status === 'Voided' || p.paymentStatus === 'Failed') return false;
      const matchOrderId = p.orderId && orderIdsSet.has(p.orderId);
      const matchPhone = p.customerPhone && (p.customerPhone.trim() === customerPhone.trim() || p.customerPhone.trim().toLowerCase() === cleanLookup);
      const matchName = p.customerName && (p.customerName.trim().toLowerCase() === customerName.trim().toLowerCase() || p.customerName.trim().toLowerCase() === cleanLookup);
      const matchCustId = p.customerId && (p.customerId === customerId || (p.customerId || '').toLowerCase() === cleanLookup);
      return Boolean(matchOrderId || matchPhone || matchName || matchCustId);
    });

    // 4. Construct chronological raw ledger entries
    const rawEntries: LedgerEntry[] = [];

    // Track which order IDs have payments in the payments collection
    const orderIdsWithPayments = new Set<string>();
    customerPayments.forEach((p) => {
      if (p.orderId) orderIdsWithPayments.add(p.orderId);
    });

    // Add Invoices for every order
    customerOrders.forEach((o) => {
      const invoiceAmount = Number(o.totalAmount ?? o.finalAmount ?? 0);
      const orderDate = o.bookingDate || o.orderDate || o.createdAt || new Date().toISOString();
      
      rawEntries.push({
        id: `LED-INV-${o.id}`,
        date: orderDate,
        type: 'INVOICE',
        title: `Order Invoice #${o.id}`,
        description: o.items && o.items.length > 0 ? o.items.map((i) => `${i.name} (x${i.quantity || 1})`).join(', ') : (o.serviceType || 'Security System & Installation'),
        referenceType: 'ORDER',
        referenceId: o.id,
        orderId: o.id,
        debit: invoiceAmount,
        credit: 0,
        runningBalance: 0,
        paymentMode: undefined,
        referenceNumber: undefined,
        receiptUrl: undefined,
        notes: o.notes || undefined,
        createdBy: 'HOMOTOZ Billing System',
        createdAt: orderDate
      });

      // If this order has advance payment directly on the order document,
      // but NO separate payment document exists in the payments collection,
      // synthesize a credit entry to preserve complete financial accuracy without duplication.
      if (Number(o.advancePaid || 0) > 0 && !orderIdsWithPayments.has(o.id)) {
        rawEntries.push({
          id: `LED-ADV-${o.id}`,
          date: orderDate,
          type: 'ADVANCE_PAYMENT',
          title: `Advance Payment Received (Order #${o.id})`,
          description: `Advance collected at booking via ${o.paymentMethod || 'Online'}`,
          referenceType: 'ORDER',
          referenceId: o.id,
          orderId: o.id,
          debit: 0,
          credit: Number(o.advancePaid || 0),
          runningBalance: 0,
          paymentMode: o.paymentMethod || 'UPI',
          referenceNumber: (o as any).transactionId || (o as any).transactionRef || undefined,
          notes: 'Advance recorded at order placement',
          createdBy: 'Order System',
          createdAt: orderDate
        });
      }
    });

    // Add Payments, Refunds, Adjustments, Credit/Debit Notes
    customerPayments.forEach((p) => {
      const pAmount = Number(p.amount ?? p.amountPaid ?? 0);
      const pDate = p.paymentDate || p.createdAt || new Date().toISOString();
      const pType = p.type || (p.notes?.toLowerCase().includes('advance') ? 'ADVANCE_PAYMENT' : 'PAYMENT');
      const ref = p.transactionRef || p.referenceNumber || p.id;

      if (pType === 'REFUND' || p.status === 'Refunded' || p.paymentStatus === 'Refunded') {
        // Refund: Cash returned to customer, increases receivable debit
        rawEntries.push({
          id: `LED-${p.id}`,
          date: pDate,
          type: 'REFUND',
          title: `Refund Issued (${ref})`,
          description: p.notes || `Refund processed to customer via ${p.paymentMode || p.paymentMethod || 'Bank Transfer'}`,
          referenceType: 'REFUND',
          referenceId: ref,
          orderId: p.orderId,
          paymentId: p.id,
          debit: pAmount,
          credit: 0,
          runningBalance: 0,
          paymentMode: p.paymentMode || (p.paymentMethod as string) || 'Bank Transfer',
          referenceNumber: ref,
          receiptUrl: p.receiptUrl,
          receiptFileName: p.receiptFileName,
          notes: p.notes,
          createdBy: p.collectedBy || p.createdByName || 'Admin',
          createdAt: pDate
        });
      } else if (pType === 'CREDIT_NOTE') {
        // Credit note: Customer is granted credit/rebate, reduces due (credit)
        rawEntries.push({
          id: `LED-${p.id}`,
          date: pDate,
          type: 'CREDIT_NOTE',
          title: `Credit Note Issued (${ref})`,
          description: p.notes || 'Commercial discount / waiver / concession credited',
          referenceType: 'CREDIT_NOTE',
          referenceId: ref,
          orderId: p.orderId,
          paymentId: p.id,
          debit: 0,
          credit: pAmount,
          runningBalance: 0,
          paymentMode: 'Credit Note',
          referenceNumber: ref,
          receiptUrl: p.receiptUrl,
          notes: p.notes,
          createdBy: p.collectedBy || p.createdByName || 'Admin',
          createdAt: pDate
        });
      } else if (pType === 'DEBIT_NOTE') {
        // Debit note: Additional charge billed, increases due (debit)
        rawEntries.push({
          id: `LED-${p.id}`,
          date: pDate,
          type: 'DEBIT_NOTE',
          title: `Debit Note Issued (${ref})`,
          description: p.notes || 'Additional cabling / accessories / surcharge billed',
          referenceType: 'DEBIT_NOTE',
          referenceId: ref,
          orderId: p.orderId,
          paymentId: p.id,
          debit: pAmount,
          credit: 0,
          runningBalance: 0,
          paymentMode: 'Debit Note',
          referenceNumber: ref,
          receiptUrl: p.receiptUrl,
          notes: p.notes,
          createdBy: p.collectedBy || p.createdByName || 'Admin',
          createdAt: pDate
        });
      } else if (pType === 'ADVANCE_PAYMENT') {
        rawEntries.push({
          id: `LED-${p.id}`,
          date: pDate,
          type: 'ADVANCE_PAYMENT',
          title: `Advance Payment Received (${ref})`,
          description: p.notes || `Advance deposit received via ${p.paymentMode || p.paymentMethod || 'UPI'}`,
          referenceType: 'PAYMENT',
          referenceId: ref,
          orderId: p.orderId,
          paymentId: p.id,
          debit: 0,
          credit: pAmount,
          runningBalance: 0,
          paymentMode: p.paymentMode || (p.paymentMethod as string) || 'UPI',
          referenceNumber: ref,
          receiptUrl: p.receiptUrl,
          receiptFileName: p.receiptFileName,
          notes: p.notes,
          createdBy: p.collectedBy || p.createdByName || 'Admin',
          createdAt: pDate
        });
      } else if (pType === 'BALANCE_PAYMENT') {
        rawEntries.push({
          id: `LED-${p.id}`,
          date: pDate,
          type: 'BALANCE_PAYMENT',
          title: `Balance Payment Received (${ref})`,
          description: p.notes || `Balance settlement received via ${p.paymentMode || p.paymentMethod || 'Cash'}`,
          referenceType: 'PAYMENT',
          referenceId: ref,
          orderId: p.orderId,
          paymentId: p.id,
          debit: 0,
          credit: pAmount,
          runningBalance: 0,
          paymentMode: p.paymentMode || (p.paymentMethod as string) || 'Cash',
          referenceNumber: ref,
          receiptUrl: p.receiptUrl,
          receiptFileName: p.receiptFileName,
          notes: p.notes,
          createdBy: p.collectedBy || p.createdByName || 'Admin',
          createdAt: pDate
        });
      } else {
        // Standard payment
        rawEntries.push({
          id: `LED-${p.id}`,
          date: pDate,
          type: 'PAYMENT',
          title: `Payment Received (${ref})`,
          description: p.notes || `Payment collection received via ${p.paymentMode || p.paymentMethod || 'UPI'}`,
          referenceType: 'PAYMENT',
          referenceId: ref,
          orderId: p.orderId,
          paymentId: p.id,
          debit: 0,
          credit: pAmount,
          runningBalance: 0,
          paymentMode: p.paymentMode || (p.paymentMethod as string) || 'UPI',
          referenceNumber: ref,
          receiptUrl: p.receiptUrl,
          receiptFileName: p.receiptFileName,
          notes: p.notes,
          createdBy: p.collectedBy || p.createdByName || 'Admin',
          createdAt: pDate
        });
      }
    });

    // 5. Sort entries chronologically: oldest first
    rawEntries.sort((a, b) => {
      const timeA = new Date(a.date).getTime() || 0;
      const timeB = new Date(b.date).getTime() || 0;
      if (timeA !== timeB) return timeA - timeB;
      if (a.type === 'INVOICE' && b.type !== 'INVOICE') return -1;
      if (b.type === 'INVOICE' && a.type !== 'INVOICE') return 1;
      return 0;
    });

    // 6. Calculate running balance sequentially
    let currentBalance = 0;
    const finalEntries = rawEntries.map((entry) => {
      currentBalance = currentBalance + entry.debit - entry.credit;
      return {
        ...entry,
        runningBalance: currentBalance
      };
    });

    // 7. Aggregate key metrics
    let totalBilling = 0;
    let advanceReceived = 0;
    let balanceReceived = 0;
    let totalReceived = 0;
    let refunds = 0;
    let adjustments = 0;
    let lastPaymentDate: string | undefined = undefined;
    let lastOrderDate: string | undefined = undefined;

    finalEntries.forEach((e) => {
      if (e.type === 'INVOICE') {
        totalBilling += e.debit;
        if (!lastOrderDate || new Date(e.date).getTime() > new Date(lastOrderDate).getTime()) {
          lastOrderDate = e.date;
        }
      } else if (e.type === 'ADVANCE_PAYMENT') {
        advanceReceived += e.credit;
        totalReceived += e.credit;
        if (!lastPaymentDate || new Date(e.date).getTime() > new Date(lastPaymentDate).getTime()) {
          lastPaymentDate = e.date;
        }
      } else if (e.type === 'BALANCE_PAYMENT' || e.type === 'PAYMENT') {
        balanceReceived += e.credit;
        totalReceived += e.credit;
        if (!lastPaymentDate || new Date(e.date).getTime() > new Date(lastPaymentDate).getTime()) {
          lastPaymentDate = e.date;
        }
      } else if (e.type === 'REFUND') {
        refunds += e.debit;
      } else if (e.type === 'CREDIT_NOTE') {
        adjustments -= e.credit;
        totalReceived += e.credit;
      } else if (e.type === 'DEBIT_NOTE') {
        adjustments += e.debit;
        totalBilling += e.debit;
      } else if (e.type === 'ADJUSTMENT') {
        adjustments += (e.debit - e.credit);
      }
    });

    const outstandingBalance = currentBalance;

    let status: 'Paid' | 'Partial' | 'Due' | 'Overdue' = 'Paid';
    if (outstandingBalance <= 0) {
      status = 'Paid';
    } else if (totalReceived > 0) {
      status = 'Partial';
    } else {
      status = 'Due';
    }

    return {
      customerId,
      customerName,
      customerPhone,
      customerEmail,
      address,
      city,
      totalOrders: customerOrders.length,
      totalBilling,
      advanceReceived,
      balanceReceived,
      totalReceived,
      refunds,
      adjustments,
      outstandingBalance,
      lastPaymentDate,
      lastOrderDate,
      status,
      entries: finalEntries
    };
  }, [customers, orders, payments]);

  const getAllCustomerLedgers = useCallback((): CustomerLedgerSummary[] => {
    const customerKeysMap = new Map<string, string>();

    customers.forEach((c) => {
      const key = c.phone || c.id;
      if (key) customerKeysMap.set(key, c.id);
    });

    orders.forEach((o) => {
      if (o.customerPhone && !customerKeysMap.has(o.customerPhone)) {
        customerKeysMap.set(o.customerPhone, o.customerPhone);
      }
    });

    payments.forEach((p) => {
      if (p.customerPhone && !customerKeysMap.has(p.customerPhone)) {
        customerKeysMap.set(p.customerPhone, p.customerPhone);
      }
    });

    const summaries: CustomerLedgerSummary[] = [];
    customerKeysMap.forEach((lookupVal) => {
      const ledger = getCustomerLedger(lookupVal);
      if (ledger && (ledger.totalOrders > 0 || ledger.totalReceived > 0 || ledger.outstandingBalance !== 0 || ledger.entries.length > 0)) {
        summaries.push(ledger);
      }
    });

    summaries.sort((a, b) => {
      if (b.outstandingBalance !== a.outstandingBalance) {
        return b.outstandingBalance - a.outstandingBalance;
      }
      return b.totalBilling - a.totalBilling;
    });

    return summaries;
  }, [customers, orders, payments, getCustomerLedger]);

  const getSupplierPayables = useCallback((): SupplierPayableSummary[] => {
    return suppliers.map((s) => {
      const sName = (s.name || '').toLowerCase();
      const suppPurchases = purchases.filter((p) => p.supplierId === s.id || (p.supplierName && sName && p.supplierName.toLowerCase() === sName));
      const suppPayments = payments.filter((p) => p.supplierId === s.id || (p.supplierName && sName && p.supplierName.toLowerCase() === sName));

      const totalPurchases = suppPurchases.reduce((sum, p) => sum + Number(p.grandTotal || 0), 0);
      
      let paidAmount = suppPayments.reduce((sum, p) => sum + Number(p.amount ?? p.amountPaid ?? 0), 0);
      if (paidAmount === 0 && suppPurchases.length > 0) {
        paidAmount = suppPurchases.reduce((sum, p) => sum + Number(p.amountPaid || 0), 0);
      }

      const dueAmount = Math.max(0, totalPurchases - paidAmount);
      const status: 'Paid' | 'Partial' | 'Due' = dueAmount <= 0 ? 'Paid' : paidAmount > 0 ? 'Partial' : 'Due';

      const lastPurchaseDate = suppPurchases.length > 0 ? suppPurchases[0].billDate || suppPurchases[0].createdAt : undefined;
      const lastPaymentDate = suppPayments.length > 0 ? suppPayments[0].paymentDate || suppPayments[0].createdAt : undefined;

      return {
        supplierId: s.id,
        supplierName: s.name,
        supplierPhone: s.phone,
        email: s.email,
        gstin: s.gstin,
        address: s.address,
        totalPurchases,
        paidAmount,
        dueAmount,
        billsCount: suppPurchases.length,
        lastPaymentDate,
        lastPurchaseDate,
        status,
        purchases: suppPurchases,
        payments: suppPayments
      };
    });
  }, [suppliers, purchases, payments]);

  const recordManualLedgerPayment = async (params: RecordManualPaymentParams): Promise<Payment> => {
    const now = new Date();
    const formattedDate = params.paymentDate || `${now.toISOString().split('T')[0]} ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    const paymentId = `PAY-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
    const currentUser = auth.currentUser;

    let receiptUrl = params.receiptUrl || '';
    let receiptFileName = '';

    if (params.receiptFile) {
      try {
        receiptFileName = (params.receiptFile as File).name || `receipt_${paymentId}.jpg`;
        receiptUrl = await uploadImageToFirebaseStorage(params.receiptFile, 'uploads');
      } catch (e) {
        console.warn('Receipt upload deferred:', e);
      }
    }

    const refNumber = params.referenceNumber?.trim() || `UTR-${Date.now().toString(36).toUpperCase()}`;

    const newPayment: Payment = {
      id: paymentId,
      orderId: params.orderId,
      purchaseId: params.purchaseId,
      customerId: params.customerId,
      customerName: params.customerName || (params.targetType === 'CUSTOMER' ? 'Customer' : undefined),
      customerPhone: params.customerPhone || '',
      supplierId: params.supplierId,
      supplierName: params.supplierName,
      type: params.entryType,
      amount: Number(params.amount || 0),
      amountPaid: Number(params.amount || 0),
      paymentMethod: params.paymentMode as any,
      paymentMode: params.paymentMode,
      paymentStatus: 'Paid',
      status: 'Completed',
      paymentDate: formattedDate,
      transactionRef: refNumber,
      referenceNumber: refNumber,
      receiptUrl,
      receiptFileName,
      collectedBy: params.collectedBy || currentUser?.displayName || currentUser?.email || 'Admin',
      notes: params.notes || '',
      createdByUid: currentUser?.uid || 'admin',
      createdByName: currentUser?.displayName || currentUser?.email || 'Admin',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString()
    };

    const updatedPayments = [newPayment, ...payments];
    setPayments(updatedPayments);

    // If linked to an order, update order status & financials
    if (params.orderId) {
      const targetOrder = orders.find((o) => o.id === params.orderId);
      if (targetOrder) {
        const financials = getOrderFinancials(targetOrder, updatedPayments);
        const updatedOrder: Order = {
          ...targetOrder,
          advancePaid: financials.totalReceived,
          balanceAmount: financials.remainingDue,
          cashReceived: financials.cashReceived,
          onlineReceived: financials.onlineReceived,
          totalReceived: financials.totalReceived,
          remainingDue: financials.remainingDue,
          paymentStatus: financials.paymentStatus,
          history: [
            ...(Array.isArray(targetOrder.history) ? targetOrder.history : []),
            {
              timestamp: formattedDate,
              action: `${params.entryType.replace(/_/g, ' ')}: ₹${Number(params.amount || 0).toLocaleString('en-IN')} via ${params.paymentMode}${refNumber ? ` (Ref: ${refNumber})` : ''} - Recorded by ${params.collectedBy || 'Admin'}`,
              actor: params.collectedBy || 'Admin'
            }
          ]
        };
        setOrders((prev) => prev.map((o) => (o.id === params.orderId ? updatedOrder : o)));
        saveOrderToFirestore(updatedOrder).catch((e) => console.error('Error updating order:', e));
      }
    }

    // If linked to a purchase bill, update purchase status & amounts
    if (params.purchaseId) {
      const targetPurchase = purchases.find((p) => p.id === params.purchaseId || p.purchaseId === params.purchaseId);
      if (targetPurchase) {
        const newPaid = Number(targetPurchase.amountPaid || 0) + Number(params.amount || 0);
        const newDue = Math.max(0, Number(targetPurchase.grandTotal || 0) - newPaid);
        const newStatus = newPaid >= Number(targetPurchase.grandTotal || 0) ? 'Paid' : newPaid > 0 ? 'Partially Paid' : 'Due';
        
        const updatedPurchase: Purchase = {
          ...targetPurchase,
          amountPaid: newPaid,
          balanceDue: newDue,
          paymentStatus: newStatus,
          updatedAt: now.toISOString()
        };
        setPurchases((prev) => prev.map((p) => (p.id === targetPurchase.id ? updatedPurchase : p)));
        savePurchaseToFirestore(updatedPurchase).catch((e) => console.error('Error updating purchase:', e));
      }
    }

    // Update customer totalSpent if applicable
    if (params.targetType === 'CUSTOMER' && (params.customerId || params.customerPhone)) {
      setCustomers((prev) =>
        prev.map((c) => {
          if (c.id === params.customerId || c.phone === params.customerPhone) {
            const delta = params.entryType === 'REFUND' ? -Number(params.amount || 0) : Number(params.amount || 0);
            const updatedCust = { ...c, totalSpent: Math.max(0, (c.totalSpent || 0) + delta) };
            saveCustomerToFirestore(updatedCust).catch((e) => console.warn('Customer update deferred:', e));
            return updatedCust;
          }
          return c;
        })
      );
    }

    addToast(
      'success',
      'Transaction Recorded',
      `₹${Number(params.amount || 0).toLocaleString('en-IN')} ${params.entryType.replace(/_/g, ' ').toLowerCase()} recorded successfully.`
    );

    // Save to Firestore and create audit log
    try {
      await savePaymentToFirestore(newPayment);

      let auditAction: any = 'PAYMENT_RECORDED';
      if (params.entryType === 'REFUND') auditAction = 'CUSTOMER_REFUND_RECORDED';
      else if (params.entryType === 'CREDIT_NOTE') auditAction = 'CREDIT_NOTE_ISSUED';
      else if (params.entryType === 'DEBIT_NOTE') auditAction = 'DEBIT_NOTE_ISSUED';
      else if (params.targetType === 'SUPPLIER') auditAction = 'SUPPLIER_PAYOUT_RECORDED';

      await logAuditEvent({
        module: 'payments',
        actionType: auditAction,
        targetId: paymentId,
        targetName: params.customerName || params.supplierName || 'Account Entry',
        description: `Manual ledger entry [${params.entryType}] of ₹${Number(params.amount || 0).toLocaleString('en-IN')} via ${params.paymentMode}${refNumber ? ` (Ref: ${refNumber})` : ''}`,
        afterState: newPayment,
        metadata: {
          paymentId,
          targetType: params.targetType,
          customerId: params.customerId,
          supplierId: params.supplierId,
          orderId: params.orderId,
          purchaseId: params.purchaseId,
          entryType: params.entryType,
          amount: params.amount,
          paymentMode: params.paymentMode,
          referenceNumber: refNumber,
          notes: params.notes
        }
      });
    } catch (err) {
      console.error('Error saving manual ledger transaction:', err);
    }

    return newPayment;
  };

  const recordSupplierPayment = async (params: {
    supplierId: string;
    purchaseId?: string;
    amount: number;
    paymentMode: PaymentMode | string;
    paymentDate: string;
    referenceNumber?: string;
    notes?: string;
    receiptFile?: File | Blob;
    collectedBy?: string;
  }): Promise<Payment> => {
    const supplier = suppliers.find((s) => s.id === params.supplierId);
    return recordManualLedgerPayment({
      targetType: 'SUPPLIER',
      supplierId: params.supplierId,
      supplierName: supplier?.name,
      purchaseId: params.purchaseId,
      entryType: 'SUPPLIER_PAYOUT',
      amount: params.amount,
      paymentMode: params.paymentMode,
      paymentDate: params.paymentDate,
      referenceNumber: params.referenceNumber,
      notes: params.notes,
      receiptFile: params.receiptFile,
      collectedBy: params.collectedBy
    });
  };

  // Customers CRUD
  const addCustomer = async (custData: Omit<Customer, 'id' | 'totalOrders' | 'totalSpent' | 'registeredDate'>) => {
    const newCust: Customer = {
      ...custData,
      id: `CUST-${Math.floor(800 + Math.random() * 199)}`,
      totalOrders: 0,
      totalSpent: 0,
      registeredDate: new Date().toISOString().split('T')[0]
    };
    setCustomers((prev) => [newCust, ...prev]);
    addToast('success', 'Customer Added', `Customer record for ${newCust.name} created.`);
    try {
      await saveCustomerToFirestore(newCust);
    } catch (e) {
      console.error('Error saving customer:', e);
    }
  };

  const updateCustomer = async (id: string, updates: Partial<Customer>) => {
    let updatedTarget: Customer | null = null;
    setCustomers((prev) =>
      prev.map((c) => {
        if (c.id === id || c.uid === id) {
          const updated = { ...c, ...updates, updatedAt: new Date().toISOString() };
          updatedTarget = updated;
          return updated;
        }
        return c;
      })
    );
    addToast('success', 'Customer Profile Updated', `Updated details for customer ${id}.`);
    if (updatedTarget) {
      try {
        await saveCustomerToFirestore(updatedTarget);
      } catch (e) {
        console.error('Error updating customer:', e);
      }
    }
  };

  const updateCustomerStatus = async (id: string, status: CustomerAccountStatus) => {
    setCustomers((prev) =>
      prev.map((c) => (c.id === id || c.uid === id ? { ...c, status, accountStatus: status, updatedAt: new Date().toISOString() } : c))
    );
    addToast('info', 'Customer Status Updated', `Account status set to ${status}.`);
    try {
      await updateCustomerStatusInFirestore(id, status);
      await logAuditEvent({
        module: 'customers' as any,
        actionType: 'STATUS_CHANGED' as any,
        targetId: id,
        targetName: id,
        description: `Changed customer ${id} account status to ${status}`,
        afterState: { status }
      });
    } catch (e) {
      console.error('Error updating customer status:', e);
    }
  };

  const updateCustomerNotes = async (id: string, notes: string) => {
    setCustomers((prev) =>
      prev.map((c) => (c.id === id || c.uid === id ? { ...c, notes, updatedAt: new Date().toISOString() } : c))
    );
    addToast('success', 'Notes Saved', 'Customer admin notes updated.');
    try {
      await updateCustomerNotesInFirestore(id, notes);
    } catch (e) {
      console.error('Error updating customer notes:', e);
    }
  };

  const recordCustomerActivity = async (activity: Partial<CustomerActivity>) => {
    try {
      await saveCustomerActivityToFirestore(activity);
    } catch (e) {
      console.error('Error recording customer activity:', e);
    }
  };

  // Payments CRUD
  const recordPayment = async (paymentData: Omit<Payment, 'id' | 'paymentDate'>) => {
    const newPayment: Payment = {
      ...paymentData,
      id: `PAY-${Math.floor(7000 + Math.random() * 999)}`,
      paymentDate: new Date().toLocaleString()
    };
    const paidAmt = Number(paymentData.amountPaid ?? paymentData.amount ?? 0);
    setPayments((prev) => [newPayment, ...prev]);
    addToast('success', 'Payment Recorded', `Payment of ₹${paidAmt.toLocaleString('en-IN')} logged.`);
    try {
      await savePaymentToFirestore(newPayment);
    } catch (e) {
      console.error('Error saving payment:', e);
    }
  };

  const updatePaymentStatus = async (id: string, status: Payment['paymentStatus']) => {
    let updatedTarget: Payment | null = null;
    setPayments((prev) =>
      prev.map((p) => {
        if (p.id === id) {
          const updated = { ...p, ...(status ? { paymentStatus: status } : {}) };
          updatedTarget = updated;
          return updated;
        }
        return p;
      })
    );
    addToast('info', 'Payment Updated', `Payment ${id} marked as ${status}.`);
    if (updatedTarget) {
      try {
        await savePaymentToFirestore(updatedTarget);
      } catch (e) {
        console.error('Error updating payment status:', e);
      }
    }
  };

  // Technicians CRUD
  const addTechnician = async (techData: Omit<Technician, 'id' | 'assignedOrdersCount' | 'rating' | 'completedJobsCount' | 'joiningDate'>) => {
    const techId = `TECH-${Math.floor(100 + Math.random() * 900)}`;
    const newTech: Technician = {
      ...techData,
      id: techId,
      assignedOrdersCount: 0,
      rating: 5.0,
      completedJobsCount: 0,
      joiningDate: new Date().toISOString().split('T')[0],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    setTechnicians((prev) => [...prev, newTech]);
    addToast('success', 'Technician Onboarded', `${newTech.name} added to field workforce.`);
    try {
      await saveTechnicianToFirestore(newTech);
      await logAuditEvent({
        module: 'technicians',
        actionType: 'CREATE',
        targetId: newTech.id,
        targetName: newTech.name,
        description: `Onboarded new field technician ${newTech.name} (${newTech.phone}) with specializations: ${newTech.specialization.join(', ')}`,
        afterState: { id: newTech.id, name: newTech.name, phone: newTech.phone, specialization: newTech.specialization }
      });
    } catch (e) {
      console.error('Error saving technician:', e);
    }
  };

  const updateTechnician = async (id: string, updates: Partial<Technician>) => {
    let updatedTarget: Technician | null = null;
    let previousTarget: Technician | null = null;
    setTechnicians((prev) =>
      prev.map((t) => {
        if (t.id === id) {
          previousTarget = t;
          const updated = { ...t, ...updates, updatedAt: new Date().toISOString() };
          updatedTarget = updated;
          return updated;
        }
        return t;
      })
    );
    addToast('success', 'Technician Updated', `Technician profile ${id} updated.`);
    if (updatedTarget) {
      try {
        await saveTechnicianToFirestore(updatedTarget);
        await logAuditEvent({
          module: 'technicians',
          actionType: 'UPDATE',
          targetId: id,
          targetName: (updatedTarget as Technician).name,
          description: `Updated technician profile for ${(updatedTarget as Technician).name} (${id})`,
          beforeState: previousTarget ? { name: (previousTarget as Technician).name, currentStatus: (previousTarget as Technician).currentStatus } : undefined,
          afterState: { name: (updatedTarget as Technician).name, currentStatus: (updatedTarget as Technician).currentStatus }
        });
      } catch (e) {
        console.error('Error updating technician:', e);
      }
    }
  };

  const updateTechnicianStatus = async (id: string, status: TechnicianStatus) => {
    let updatedTarget: Technician | null = null;
    let previousStatus: TechnicianStatus = 'Available';
    setTechnicians((prev) =>
      prev.map((t) => {
        if (t.id === id) {
          previousStatus = t.currentStatus;
          const updated = { ...t, currentStatus: status, updatedAt: new Date().toISOString() };
          updatedTarget = updated;
          return updated;
        }
        return t;
      })
    );
    addToast('info', 'Technician Status Changed', `Technician ${id} is now ${status}.`);
    if (updatedTarget) {
      try {
        await saveTechnicianToFirestore(updatedTarget);
        await logAuditEvent({
          module: 'technicians',
          actionType: 'STATUS_CHANGE',
          targetId: id,
          targetName: (updatedTarget as Technician).name,
          description: `Changed status of technician ${(updatedTarget as Technician).name} from ${previousStatus} to ${status}`,
          beforeState: { status: previousStatus },
          afterState: { status }
        });
      } catch (e) {
        console.error('Error updating technician status:', e);
      }
    }
  };

  const toggleTechnicianActive = async (id: string) => {
    let updatedTarget: Technician | null = null;
    let nextState = false;
    setTechnicians((prev) =>
      prev.map((t) => {
        if (t.id === id) {
          nextState = !t.isActive;
          const updated = { 
            ...t, 
            isActive: nextState, 
            currentStatus: nextState ? 'Available' : ('Offline' as TechnicianStatus),
            updatedAt: new Date().toISOString()
          };
          updatedTarget = updated;
          return updated;
        }
        return t;
      })
    );
    addToast(nextState ? 'success' : 'warning', 'Technician Status', `Technician ${id} marked as ${nextState ? 'Active' : 'Inactive'}.`);
    if (updatedTarget) {
      try {
        await saveTechnicianToFirestore(updatedTarget);
        await logAuditEvent({
          module: 'technicians',
          actionType: 'STATUS_CHANGE',
          targetId: id,
          targetName: (updatedTarget as Technician).name,
          description: `${nextState ? 'Activated' : 'Deactivated'} technician ${(updatedTarget as Technician).name} (${id})`,
          afterState: { isActive: nextState, currentStatus: (updatedTarget as Technician).currentStatus }
        });
      } catch (e) {
        console.error('Error toggling technician active in Firestore:', e);
      }
    }
  };

  // ----------------------------------------------------
  // EXPENSES & PROFIT/LOSS MANAGEMENT
  // ----------------------------------------------------
  const addExpense = async (
    expenseData: Omit<Expense, 'id' | 'createdAt'>,
    receiptFile?: File | Blob
  ): Promise<Expense> => {
    const generatedId = `EXP-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;
    let finalReceiptUrl = expenseData.receiptUrl || '';
    let finalReceiptFileName = expenseData.receiptFileName || '';

    if (receiptFile) {
      try {
        const fileName = (receiptFile as File).name || `receipt_${generatedId}.jpg`;
        finalReceiptFileName = fileName;
        finalReceiptUrl = await uploadImageToFirebaseStorage(
          receiptFile,
          'uploads'
        );
      } catch (e) {
        console.warn('Receipt image upload deferred, proceeding with expense:', e);
      }
    }

    const currentUser = auth.currentUser;
    const now = new Date().toISOString();

    const newExpense: Expense = {
      ...expenseData,
      id: generatedId,
      expenseId: generatedId,
      amount: Number(expenseData.amount || 0),
      receiptUrl: finalReceiptUrl,
      receiptFileName: finalReceiptFileName,
      createdByUid: expenseData.createdByUid || currentUser?.uid || 'admin',
      createdByName: expenseData.createdByName || currentUser?.displayName || currentUser?.email || 'Admin',
      createdByEmail: expenseData.createdByEmail || currentUser?.email || 'admin@homotoz.com',
      createdAt: now,
      updatedAt: now
    };

    setExpenses((prev) => [newExpense, ...prev]);
    addToast('success', 'Expense Recorded', `₹${Number(newExpense.amount).toLocaleString('en-IN')} added under ${newExpense.category}.`);

    try {
      await saveExpenseToFirestore(newExpense);
      await logAuditEvent({
        module: 'expenses',
        actionType: 'EXPENSE_CREATED',
        targetId: generatedId,
        targetName: newExpense.category,
        description: `Created expense of ₹${Number(newExpense.amount).toLocaleString('en-IN')} for ${newExpense.vendorPayee || newExpense.category} (${newExpense.description || 'No description'}) via ${newExpense.paymentMode}`,
        afterState: newExpense,
        metadata: { expenseId: generatedId, amount: newExpense.amount, category: newExpense.category, paymentMode: newExpense.paymentMode, vendor: newExpense.vendorPayee }
      });
    } catch (err) {
      console.error('Error persisting expense:', err);
    }

    return newExpense;
  };

  const updateExpense = async (
    id: string,
    updates: Partial<Expense>,
    receiptFile?: File | Blob
  ): Promise<Expense | null> => {
    const existing = expenses.find((e) => e.id === id);
    if (!existing) return null;

    let finalReceiptUrl = updates.receiptUrl ?? existing.receiptUrl;
    let finalReceiptFileName = updates.receiptFileName ?? existing.receiptFileName;

    if (receiptFile) {
      try {
        const fileName = (receiptFile as File).name || `receipt_${id}.jpg`;
        finalReceiptFileName = fileName;
        finalReceiptUrl = await uploadImageToFirebaseStorage(
          receiptFile,
          'uploads'
        );
      } catch (e) {
        console.warn('Receipt upload update failed:', e);
      }
    }

    const currentUser = auth.currentUser;
    const now = new Date().toISOString();

    const updatedExpense: Expense = {
      ...existing,
      ...updates,
      amount: updates.amount !== undefined ? Number(updates.amount) : existing.amount,
      receiptUrl: finalReceiptUrl,
      receiptFileName: finalReceiptFileName,
      updatedAt: now,
      updatedByUid: currentUser?.uid || 'admin',
      updatedByName: currentUser?.displayName || currentUser?.email || 'Admin'
    };

    setExpenses((prev) => prev.map((e) => (e.id === id ? updatedExpense : e)));
    addToast('success', 'Expense Updated', `Expense ${id} updated successfully.`);

    try {
      await saveExpenseToFirestore(updatedExpense);
      await logAuditEvent({
        module: 'expenses',
        actionType: 'EXPENSE_UPDATED',
        targetId: id,
        targetName: updatedExpense.category,
        description: `Updated expense ${id} (₹${Number(updatedExpense.amount).toLocaleString('en-IN')}) - ${updatedExpense.vendorPayee || updatedExpense.category}`,
        beforeState: existing,
        afterState: updatedExpense,
        metadata: { expenseId: id, updates }
      });
    } catch (err) {
      console.error('Error updating expense:', err);
    }

    return updatedExpense;
  };

  const deleteExpense = async (id: string): Promise<void> => {
    const target = expenses.find((e) => e.id === id);
    if (!target) return;

    setExpenses((prev) => prev.filter((e) => e.id !== id));
    addToast('warning', 'Expense Deleted', `Expense ${id} has been removed.`);

    try {
      await deleteExpenseFromFirestore(id);
      await logAuditEvent({
        module: 'expenses',
        actionType: 'EXPENSE_DELETED',
        targetId: id,
        targetName: target.category,
        description: `Deleted expense ${id} (₹${Number(target.amount).toLocaleString('en-IN')}) - ${target.vendorPayee || target.category}`,
        beforeState: target,
        metadata: { expenseId: id, amount: target.amount, category: target.category }
      });
    } catch (err) {
      console.error('Error deleting expense from Firestore:', err);
    }
  };

  // ----------------------------------------------------
  // SUPPLIERS DIRECTORY CRUD
  // ----------------------------------------------------
  const addSupplier = async (
    supplierData: Omit<Supplier, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<Supplier> => {
    const generatedId = `SUP-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;
    const now = new Date().toISOString();

    const newSupplier: Supplier = {
      ...supplierData,
      id: generatedId,
      supplierId: generatedId,
      name: supplierData.name.trim(),
      phone: supplierData.phone.trim(),
      gstin: supplierData.gstin?.trim().toUpperCase(),
      status: supplierData.status || 'Active',
      totalPurchases: Number(supplierData.totalPurchases || 0),
      totalPaid: Number(supplierData.totalPaid || 0),
      totalDue: Number(supplierData.totalDue || 0),
      createdAt: now,
      updatedAt: now
    };

    setSuppliers((prev) => [newSupplier, ...prev]);
    addToast('success', 'Supplier Registered', `${newSupplier.name} added to vendor database.`);

    try {
      await saveSupplierToFirestore(newSupplier);
      await logAuditEvent({
        module: 'suppliers',
        actionType: 'SUPPLIER_CREATED',
        targetId: generatedId,
        targetName: newSupplier.name,
        description: `Registered new supplier: ${newSupplier.name} (${newSupplier.phone}, GSTIN: ${newSupplier.gstin || 'N/A'})`,
        afterState: newSupplier,
        metadata: { supplierId: generatedId, name: newSupplier.name, phone: newSupplier.phone, gstin: newSupplier.gstin }
      });
    } catch (err) {
      console.error('Error adding supplier to Firestore:', err);
    }

    return newSupplier;
  };

  const updateSupplier = async (
    id: string,
    updates: Partial<Supplier>
  ): Promise<Supplier | null> => {
    const existing = suppliers.find((s) => s.id === id || s.supplierId === id);
    if (!existing) return null;

    const now = new Date().toISOString();
    const updatedSupplier: Supplier = {
      ...existing,
      ...updates,
      updatedAt: now
    };

    setSuppliers((prev) => prev.map((s) => (s.id === id || s.supplierId === id ? updatedSupplier : s)));
    addToast('success', 'Supplier Updated', `${updatedSupplier.name} profile updated.`);

    try {
      await saveSupplierToFirestore(updatedSupplier);
      await logAuditEvent({
        module: 'suppliers',
        actionType: 'SUPPLIER_UPDATED',
        targetId: id,
        targetName: updatedSupplier.name,
        description: `Updated supplier profile: ${updatedSupplier.name}`,
        beforeState: existing,
        afterState: updatedSupplier,
        metadata: { supplierId: id, updates }
      });
    } catch (err) {
      console.error('Error updating supplier in Firestore:', err);
    }

    return updatedSupplier;
  };

  const deleteSupplier = async (id: string): Promise<void> => {
    const target = suppliers.find((s) => s.id === id || s.supplierId === id);
    if (!target) return;

    setSuppliers((prev) => prev.filter((s) => s.id !== id && s.supplierId !== id));
    addToast('warning', 'Supplier Removed', `${target.name} has been deleted.`);

    try {
      await deleteSupplierFromFirestore(id);
      await logAuditEvent({
        module: 'suppliers',
        actionType: 'SUPPLIER_DELETED',
        targetId: id,
        targetName: target.name,
        description: `Deleted supplier: ${target.name} (${id})`,
        beforeState: target,
        metadata: { supplierId: id, name: target.name }
      });
    } catch (err) {
      console.error('Error deleting supplier:', err);
    }
  };

  // ----------------------------------------------------
  // PURCHASES & PO INVOICE MANAGEMENT (STOCK IN FLOW)
  // ----------------------------------------------------
  const createPurchase = async (
    purchaseData: Omit<Purchase, 'id' | 'createdAt' | 'updatedAt'>,
    invoiceFile?: File | Blob
  ): Promise<Purchase> => {
    const generatedId = `PUR-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;
    let invoiceUrl = purchaseData.invoiceUrl || '';
    let invoiceFileName = purchaseData.invoiceFileName || '';

    if (invoiceFile) {
      try {
        invoiceFileName = (invoiceFile as File).name || `invoice_${generatedId}.jpg`;
        invoiceUrl = await uploadImageToFirebaseStorage(invoiceFile, 'uploads');
      } catch (e) {
        console.warn('Invoice image upload deferred:', e);
      }
    }

    const currentUser = auth.currentUser;
    const now = new Date().toISOString();

    const grandTotal = Number(purchaseData.grandTotal || 0);
    const amountPaid = Number(purchaseData.amountPaid || 0);
    const balanceDue = Math.max(0, grandTotal - amountPaid);
    const paymentStatus: Purchase['paymentStatus'] = 
      amountPaid >= grandTotal && grandTotal > 0 ? 'Paid' : amountPaid > 0 ? 'Partially Paid' : 'Due';

    const newPurchase: Purchase = {
      ...purchaseData,
      id: generatedId,
      purchaseId: generatedId,
      billNumber: (purchaseData.billNumber || generatedId).trim(),
      grandTotal,
      amountPaid,
      balanceDue,
      paymentStatus,
      invoiceUrl,
      invoiceFileName,
      createdByUid: currentUser?.uid || 'admin',
      createdByName: currentUser?.displayName || currentUser?.email || 'Admin',
      createdAt: now,
      updatedAt: now
    };

    setPurchases((prev) => [newPurchase, ...prev]);
    addToast('success', 'Purchase Bill Created', `Bill #${newPurchase.billNumber} recorded (₹${grandTotal.toLocaleString('en-IN')}).`);

    // INVENTORY STOCK IN: Update catalog stock for each purchase item
    const createdStockTxList: StockTransaction[] = [];
    if (newPurchase.items && newPurchase.items.length > 0) {
      for (const item of newPurchase.items) {
        const qty = Number(item.quantity || 0);
        if (qty <= 0) continue;

        const matchedProduct = products.find(
          (p) => p.id === item.productId || p.productId === item.productId || ((p.name || '').toLowerCase() === (item.productName || '').toLowerCase())
        );

        if (matchedProduct) {
          const currentStock = Number(matchedProduct.stock ?? 0);
          const newStock = currentStock + qty;

          // Update local state product stock and purchase price
          setProducts((prev) =>
            prev.map((p) =>
              p.id === matchedProduct.id || p.productId === matchedProduct.productId
                ? {
                    ...p,
                    stock: newStock,
                    purchasePrice: Number(item.purchasePrice || p.purchasePrice || 0),
                    sellingPrice: Number(item.sellingPrice || p.sellingPrice || p.price || 0)
                  }
                : p
            )
          );

          // Save product stock and pricing to Firestore
          updateProductStockInFirestore(matchedProduct.productId || matchedProduct.id, newStock, matchedProduct.minStockLevel).catch((e) =>
            console.error('Error updating stock in firestore from purchase:', e)
          );

          // Record Stock In Transaction
          const txId = `STK-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;
          const stockTx: StockTransaction = {
            id: txId,
            productId: matchedProduct.productId || matchedProduct.id,
            productName: matchedProduct.name,
            sku: item.sku || matchedProduct.sku,
            type: 'PURCHASE_IN',
            quantity: qty,
            previousStock: currentStock,
            newStock: newStock,
            referenceType: 'PURCHASE',
            referenceId: newPurchase.billNumber || generatedId,
            unitCost: Number(item.purchasePrice || 0),
            reason: `Stock In via Purchase Bill #${newPurchase.billNumber || generatedId} from ${newPurchase.supplierName}`,
            actorUid: currentUser?.uid || 'admin',
            actorName: currentUser?.displayName || currentUser?.email || 'Admin',
            actorEmail: currentUser?.email || undefined,
            createdByUid: currentUser?.uid || 'admin',
            createdByName: currentUser?.displayName || currentUser?.email || 'Admin',
            timestamp: now,
            createdAt: now
          };

          createdStockTxList.push(stockTx);
          saveStockTransactionToFirestore(stockTx).catch((e) => console.error('Error saving stock in transaction:', e));
        }
      }
    }

    if (createdStockTxList.length > 0) {
      setStockTransactions((prev) => [...createdStockTxList, ...prev]);
    }

    // UPDATE SUPPLIER LEDGER: Increase totalPurchases, totalPaid, totalDue
    const matchedSupplier = suppliers.find((s) => s.id === purchaseData.supplierId || s.supplierId === purchaseData.supplierId);
    if (matchedSupplier) {
      const updatedSupplier: Supplier = {
        ...matchedSupplier,
        totalPurchases: Number(matchedSupplier.totalPurchases || 0) + grandTotal,
        totalPaid: Number(matchedSupplier.totalPaid || 0) + amountPaid,
        totalDue: Number(matchedSupplier.totalDue || 0) + balanceDue,
        updatedAt: now
      };
      setSuppliers((prev) => prev.map((s) => (s.id === matchedSupplier.id ? updatedSupplier : s)));
      saveSupplierToFirestore(updatedSupplier).catch((e) => console.error('Error updating supplier ledger:', e));
    }

    try {
      await savePurchaseToFirestore(newPurchase);
      await logAuditEvent({
        module: 'purchases',
        actionType: 'PURCHASE_CREATED',
        targetId: generatedId,
        targetName: newPurchase.supplierName,
        description: `Created Purchase Bill #${newPurchase.billNumber} from ${newPurchase.supplierName} for ₹${grandTotal.toLocaleString('en-IN')} (${newPurchase.items?.length || 0} items)`,
        afterState: newPurchase,
        metadata: { purchaseId: generatedId, supplierId: newPurchase.supplierId, grandTotal, amountPaid, balanceDue, itemsCount: newPurchase.items?.length }
      });
    } catch (err) {
      console.error('Error saving purchase to Firestore:', err);
    }

    return newPurchase;
  };

  const updatePurchase = async (
    id: string,
    updates: Partial<Purchase>,
    invoiceFile?: File | Blob
  ): Promise<Purchase | null> => {
    const existing = purchases.find((p) => p.id === id || p.purchaseId === id);
    if (!existing) return null;

    let invoiceUrl = updates.invoiceUrl ?? existing.invoiceUrl;
    let invoiceFileName = updates.invoiceFileName ?? existing.invoiceFileName;

    if (invoiceFile) {
      try {
        invoiceFileName = (invoiceFile as File).name || `invoice_${id}.jpg`;
        invoiceUrl = await uploadImageToFirebaseStorage(invoiceFile, 'uploads');
      } catch (e) {
        console.warn('Invoice image upload update deferred:', e);
      }
    }

    const now = new Date().toISOString();
    const grandTotal = updates.grandTotal !== undefined ? Number(updates.grandTotal) : Number(existing.grandTotal || 0);
    const amountPaid = updates.amountPaid !== undefined ? Number(updates.amountPaid) : Number(existing.amountPaid || 0);
    const balanceDue = Math.max(0, grandTotal - amountPaid);
    const paymentStatus: Purchase['paymentStatus'] =
      amountPaid >= grandTotal && grandTotal > 0 ? 'Paid' : amountPaid > 0 ? 'Partially Paid' : 'Due';

    const updatedPurchase: Purchase = {
      ...existing,
      ...updates,
      grandTotal,
      amountPaid,
      balanceDue,
      paymentStatus,
      invoiceUrl,
      invoiceFileName,
      updatedAt: now
    };

    setPurchases((prev) => prev.map((p) => (p.id === id || p.purchaseId === id ? updatedPurchase : p)));
    addToast('success', 'Purchase Updated', `Bill #${updatedPurchase.billNumber} updated.`);

    try {
      await savePurchaseToFirestore(updatedPurchase);
      await logAuditEvent({
        module: 'purchases',
        actionType: 'PURCHASE_UPDATED',
        targetId: id,
        targetName: updatedPurchase.supplierName,
        description: `Updated Purchase Bill #${updatedPurchase.billNumber} (₹${grandTotal.toLocaleString('en-IN')})`,
        beforeState: existing,
        afterState: updatedPurchase,
        metadata: { purchaseId: id, updates }
      });
    } catch (err) {
      console.error('Error updating purchase in Firestore:', err);
    }

    return updatedPurchase;
  };

  const deletePurchase = async (id: string): Promise<void> => {
    const target = purchases.find((p) => p.id === id || p.purchaseId === id);
    if (!target) return;

    setPurchases((prev) => prev.filter((p) => p.id !== id && p.purchaseId !== id));
    addToast('warning', 'Purchase Deleted', `Purchase bill #${target.billNumber} was removed.`);

    try {
      await deletePurchaseFromFirestore(id);
      await logAuditEvent({
        module: 'purchases',
        actionType: 'PURCHASE_DELETED',
        targetId: id,
        targetName: target.supplierName,
        description: `Deleted Purchase Bill #${target.billNumber} (₹${Number(target.grandTotal).toLocaleString('en-IN')}) from ${target.supplierName}`,
        beforeState: target,
        metadata: { purchaseId: id, billNumber: target.billNumber, grandTotal: target.grandTotal }
      });
    } catch (err) {
      console.error('Error deleting purchase:', err);
    }
  };

  // ----------------------------------------------------
  // INVENTORY STOCK ADJUSTMENT WITH STRICT ZERO-FLOOR
  // ----------------------------------------------------
  const adjustStock = async (params: {
    productId: string;
    adjustmentType: 'ADD' | 'SUBTRACT' | 'SET';
    quantity: number;
    reason: string;
    unitCost?: number;
    referenceId?: string;
    serialNumbers?: string[];
  }): Promise<void> => {
    const product = products.find((p) => p.id === params.productId || p.productId === params.productId);
    if (!product) {
      addToast('error', 'Product Not Found', `Cannot adjust stock for unknown product ID: ${params.productId}`);
      return;
    }

    const currentStock = Number(product.stock ?? 0);
    const qty = Number(params.quantity || 0);
    let newStock = currentStock;

    if (params.adjustmentType === 'ADD') {
      newStock = currentStock + qty;
    } else if (params.adjustmentType === 'SUBTRACT') {
      newStock = Math.max(0, currentStock - qty);
    } else if (params.adjustmentType === 'SET') {
      newStock = Math.max(0, qty);
    }

    const diff = newStock - currentStock;
    if (diff === 0 && params.adjustmentType !== 'SET') {
      addToast('info', 'No Change', 'Stock adjustment quantity resulted in no change.');
      return;
    }

    const now = new Date().toISOString();
    const currentUser = auth.currentUser;

    // Determine transaction type
    let txType: StockTransactionType = 'ADJUSTMENT_ADD';
    if (diff < 0) {
      if (params.reason.toLowerCase().includes('damage')) txType = 'DAMAGE_OUT';
      else if (params.reason.toLowerCase().includes('return')) txType = 'RETURN_OUT';
      else txType = 'ADJUSTMENT_SUBTRACT';
    } else if (diff > 0) {
      if (params.reason.toLowerCase().includes('return')) txType = 'RETURN_IN';
      else txType = 'ADJUSTMENT_ADD';
    }

    const txId = `STK-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;
    const stockTx: StockTransaction = {
      id: txId,
      productId: product.productId || product.id,
      productName: product.name,
      sku: product.sku,
      type: txType,
      quantity: diff,
      previousStock: currentStock,
      newStock: newStock,
      unitCost: params.unitCost ?? product.purchasePrice ?? 0,
      reason: params.reason || 'Authorized stock adjustment',
      referenceType: 'MANUAL',
      referenceId: params.referenceId || txId,
      serialNumbers: params.serialNumbers,
      actorUid: currentUser?.uid || 'admin',
      actorName: currentUser?.displayName || currentUser?.email || 'Admin',
      actorEmail: currentUser?.email || undefined,
      createdByUid: currentUser?.uid || 'admin',
      createdByName: currentUser?.displayName || currentUser?.email || 'Admin',
      timestamp: now,
      createdAt: now
    };

    // Update local products state
    setProducts((prev) =>
      prev.map((p) => (p.id === product.id || p.productId === product.productId ? { ...p, stock: newStock } : p))
    );

    // Update local stock transactions state
    setStockTransactions((prev) => [stockTx, ...prev]);

    addToast('success', 'Stock Adjusted', `${product.name} stock updated from ${currentStock} to ${newStock} units.`);

    try {
      await updateProductStockInFirestore(product.productId || product.id, newStock, product.minStockLevel);
      await saveStockTransactionToFirestore(stockTx);
      await logAuditEvent({
        module: 'inventory',
        actionType: 'STOCK_ADJUSTED',
        targetId: product.productId || product.id,
        targetName: product.name,
        description: `Manual stock adjustment for ${product.name}: ${currentStock} → ${newStock} (${diff >= 0 ? '+' : ''}${diff}). Reason: ${params.reason}`,
        beforeState: { stock: currentStock },
        afterState: { stock: newStock },
        metadata: { productId: product.productId || product.id, previousStock: currentStock, newStock, difference: diff, reason: params.reason }
      });
    } catch (err) {
      console.error('Error saving stock adjustment to Firestore:', err);
    }
  };

  // Helper getters for low and out-of-stock items
  const lowStockProducts = React.useMemo(() => {
    return products.filter((p) => {
      const stock = Number(p.stock ?? 0);
      const minStock = Number(p.minStockLevel ?? 5);
      return stock > 0 && stock <= minStock;
    });
  }, [products]);

  const outOfStockProducts = React.useMemo(() => {
    return products.filter((p) => Number(p.stock ?? 0) <= 0);
  }, [products]);

  const getProfitLossSummary = useCallback((options?: {
    range?: 'today' | 'this_month' | 'custom' | string;
    startDate?: string;
    endDate?: string;
  }): ProfitLossSummary => {
    const range = options?.range || 'this_month';
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    const currentMonthPrefix = todayStr.substring(0, 7);

    const isDateInRange = (dateStr?: string): boolean => {
      if (!dateStr) return false;
      const cleanDate = dateStr.split('T')[0];
      if (range === 'today') {
        return cleanDate === todayStr;
      }
      if (range === 'this_month') {
        return cleanDate.startsWith(currentMonthPrefix);
      }
      if (range === 'custom') {
        if (options?.startDate && cleanDate < options.startDate) return false;
        if (options?.endDate && cleanDate > options.endDate) return false;
        return true;
      }
      return true;
    };

    // 1. Calculate Total Revenue from payments and orders
    const validPayments = payments.filter((p) => {
      if (p.isVoided || p.status === 'Voided' || p.paymentStatus === 'Failed') return false;
      const pDate = p.paymentDate || p.createdAt || '';
      return isDateInRange(pDate);
    });

    let totalRevenue = validPayments.reduce((sum, p) => sum + Number(p.amount ?? p.amountPaid ?? 0), 0);

    // If payments collection is empty or sparse, also check delivered/completed orders within range
    if (totalRevenue === 0 && orders.length > 0) {
      const completedOrders = orders.filter((o) => {
        const orderDate = o.bookingDate || o.orderDate || '';
        return isDateInRange(orderDate) && (o.status === 'Completed' || o.paymentStatus === 'Paid');
      });
      totalRevenue = completedOrders.reduce((sum, o) => sum + Number(o.advancePaid ?? o.totalReceived ?? o.finalAmount ?? 0), 0);
    }

    // 2. Filter expenses within range
    const filteredExpenses = expenses.filter((e) => isDateInRange(e.date || e.createdAt));
    
    const totalExpenses = filteredExpenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);

    const materialCost = filteredExpenses
      .filter((e) => e.category === 'Material Purchase')
      .reduce((sum, e) => sum + Number(e.amount || 0), 0);

    const operatingExpenses = totalExpenses - materialCost;

    // Formula: Net Profit = Revenue - Material Cost - Expenses (or Net Profit = Revenue - Total Expenses)
    const netProfit = totalRevenue - totalExpenses;
    const profitMarginPercent = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;

    const expensesByCategory: Record<string, number> = {};
    const expensesByPaymentMode: Record<string, number> = {};

    filteredExpenses.forEach((e) => {
      const cat = e.category || 'Miscellaneous';
      const mode = e.paymentMode || 'Cash';
      expensesByCategory[cat] = (expensesByCategory[cat] || 0) + Number(e.amount || 0);
      expensesByPaymentMode[mode] = (expensesByPaymentMode[mode] || 0) + Number(e.amount || 0);
    });

    return {
      totalRevenue,
      totalExpenses,
      materialCost,
      operatingExpenses,
      netProfit,
      profitMarginPercent,
      dateRange: range,
      startDate: options?.startDate,
      endDate: options?.endDate,
      expensesByCategory,
      expensesByPaymentMode
    };
  }, [expenses, payments, orders]);

  // ----------------------------------------------------
  // AMC & SUBSCRIPTION AUTOMATION CRUD & WORKFLOWS
  // ----------------------------------------------------

  const createAMCPlan = async (planData: Omit<AMCPlan, 'id' | 'createdAt' | 'updatedAt'>): Promise<AMCPlan> => {
    const generatedId = `amc-plan-${Date.now()}`;
    const newPlan: AMCPlan = {
      ...planData,
      id: generatedId,
      planId: generatedId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const saved = await saveAMCPlanToFirestore(newPlan);
    setAmcPlans((prev) => [saved, ...prev.filter((p) => p.id !== saved.id && p.planId !== saved.planId)]);
    addToast('success', 'AMC Plan Created', `Plan "${saved.name}" has been created.`);

    try {
      await logAuditEvent({
        module: 'amc',
        actionType: 'AMC_PLAN_CREATED',
        targetId: saved.id,
        targetName: saved.name,
        description: `Created AMC Plan "${saved.name}" (${saved.serviceCategory || 'General'}) with ${saved.totalVisits} visits at ₹${saved.planPrice} (GST: ${saved.gstRate}%)`,
        afterState: saved
      });
    } catch (err) {
      console.warn('Could not record AMC_PLAN_CREATED audit log:', err);
    }

    return saved;
  };

  const updateAMCPlan = async (id: string, updates: Partial<AMCPlan>): Promise<AMCPlan | null> => {
    const existing = amcPlans.find((p) => p.id === id || p.planId === id);
    if (!existing) return null;

    const merged: AMCPlan = {
      ...existing,
      ...updates,
      updatedAt: new Date().toISOString()
    };

    const saved = await saveAMCPlanToFirestore(merged);
    setAmcPlans((prev) => prev.map((p) => (p.id === id || p.planId === id ? saved : p)));
    addToast('success', 'AMC Plan Updated', `Plan "${saved.name}" changes saved.`);

    try {
      await logAuditEvent({
        module: 'amc',
        actionType: 'AMC_PLAN_UPDATED',
        targetId: saved.id,
        targetName: saved.name,
        description: `Updated AMC Plan "${saved.name}" parameters (Price: ₹${saved.planPrice}, Visits: ${saved.totalVisits})`,
        beforeState: existing,
        afterState: saved
      });
    } catch (err) {
      console.warn('Could not record AMC_PLAN_UPDATED audit log:', err);
    }

    return saved;
  };

  const toggleAMCPlanActive = async (id: string): Promise<void> => {
    const existing = amcPlans.find((p) => p.id === id || p.planId === id);
    if (!existing) return;

    const updated = await updateAMCPlan(id, { isActive: !existing.isActive });
    if (updated) {
      addToast('info', 'Plan Status Updated', `Plan "${updated.name}" is now ${updated.isActive ? 'Active' : 'Inactive'}.`);
    }
  };

  const deleteAMCPlan = async (id: string): Promise<void> => {
    const existing = amcPlans.find((p) => p.id === id || p.planId === id);
    await deleteAMCPlanFromFirestore(id);
    setAmcPlans((prev) => prev.filter((p) => p.id !== id && p.planId !== id));
    addToast('success', 'AMC Plan Deleted', 'Plan removed from system.');

    if (existing) {
      try {
        await logAuditEvent({
          module: 'amc',
          actionType: 'AMC_PLAN_DELETED',
          targetId: id,
          targetName: existing.name,
          description: `Deleted AMC Plan "${existing.name}"`,
          beforeState: existing
        });
      } catch (err) {
        console.warn('Could not record AMC_PLAN_DELETED audit log:', err);
      }
    }
  };

  const createAMCSubscription = async (subData: Omit<AMCSubscription, 'id' | 'createdAt' | 'updatedAt'>): Promise<AMCSubscription> => {
    const generatedId = `amc-sub-${Date.now()}`;
    const newSub: AMCSubscription = {
      ...subData,
      id: generatedId,
      subscriptionId: generatedId,
      visitsUsed: subData.visitsUsed ?? 0,
      visitsRemaining: subData.visitsRemaining ?? subData.totalVisits,
      status: subData.status ?? 'Active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const saved = await saveAMCSubscriptionToFirestore(newSub);
    setAmcSubscriptions((prev) => [saved, ...prev.filter((s) => s.id !== saved.id && s.subscriptionId !== saved.subscriptionId)]);
    addToast('success', 'AMC Subscription Created', `Subscription #${saved.subscriptionNumber || saved.id} for ${saved.customerName} activated.`);

    try {
      await logAuditEvent({
        module: 'amc',
        actionType: 'AMC_SUBSCRIPTION_CREATED',
        targetId: saved.id,
        targetName: saved.subscriptionNumber || saved.planName,
        description: `Created AMC Subscription for ${saved.customerName} (${saved.planName}) with ${saved.totalVisits} visits valid until ${saved.expiryDate}`,
        afterState: saved
      });
    } catch (err) {
      console.warn('Could not record AMC_SUBSCRIPTION_CREATED audit log:', err);
    }

    return saved;
  };

  const updateAMCSubscription = async (id: string, updates: Partial<AMCSubscription>): Promise<AMCSubscription | null> => {
    const existing = amcSubscriptions.find((s) => s.id === id || s.subscriptionId === id);
    if (!existing) return null;

    const merged: AMCSubscription = {
      ...existing,
      ...updates,
      updatedAt: new Date().toISOString()
    };

    const saved = await saveAMCSubscriptionToFirestore(merged);
    setAmcSubscriptions((prev) => prev.map((s) => (s.id === id || s.subscriptionId === id ? saved : s)));
    addToast('success', 'Subscription Updated', `AMC #${saved.subscriptionNumber || saved.id} details updated.`);

    try {
      await logAuditEvent({
        module: 'amc',
        actionType: 'AMC_SUBSCRIPTION_UPDATED',
        targetId: saved.id,
        targetName: saved.subscriptionNumber || saved.planName,
        description: `Updated AMC Subscription #${saved.subscriptionNumber || saved.id} parameters`,
        beforeState: existing,
        afterState: saved
      });
    } catch (err) {
      console.warn('Could not record AMC_SUBSCRIPTION_UPDATED audit log:', err);
    }

    return saved;
  };

  const activateAMCSubscription = async (id: string): Promise<void> => {
    await updateAMCSubscriptionStatusInFirestore(id, 'Active');
    setAmcSubscriptions((prev) => prev.map((s) => (s.id === id || s.subscriptionId === id ? { ...s, status: 'Active', updatedAt: new Date().toISOString() } : s)));
    addToast('success', 'AMC Activated', `Subscription #${id} marked as Active.`);

    try {
      await logAuditEvent({
        module: 'amc',
        actionType: 'AMC_SUBSCRIPTION_ACTIVATED',
        targetId: id,
        description: `Activated AMC Subscription #${id}`
      });
    } catch (err) {
      console.warn('Could not record AMC_SUBSCRIPTION_ACTIVATED audit log:', err);
    }
  };

  const renewAMCSubscription = async (
    id: string,
    renewalData: {
      planId?: string;
      startDate: string;
      expiryDate: string;
      totalVisits: number;
      routineFrequencyMonths: number;
      planPrice: number;
      gstRate: number;
      totalAmount: number;
      amountPaid: number;
      paymentMethod?: string;
      notes?: string;
    }
  ): Promise<AMCSubscription> => {
    const existing = amcSubscriptions.find((s) => s.id === id || s.subscriptionId === id);
    if (!existing) throw new Error('Subscription not found');

    const nextServiceDate = new Date(renewalData.startDate);
    nextServiceDate.setMonth(nextServiceDate.getMonth() + (renewalData.routineFrequencyMonths || 3));

    const updatedSub: AMCSubscription = {
      ...existing,
      planId: renewalData.planId || existing.planId,
      startDate: renewalData.startDate,
      expiryDate: renewalData.expiryDate,
      totalVisits: renewalData.totalVisits,
      visitsUsed: 0,
      visitsRemaining: renewalData.totalVisits,
      routineFrequencyMonths: renewalData.routineFrequencyMonths,
      planPrice: renewalData.planPrice,
      gstRate: renewalData.gstRate,
      totalAmount: renewalData.totalAmount,
      amountPaid: (existing.amountPaid || 0) + renewalData.amountPaid,
      paymentStatus: (existing.amountPaid || 0) + renewalData.amountPaid >= renewalData.totalAmount ? 'Paid' : 'Partially Paid',
      status: 'Active',
      nextServiceDue: nextServiceDate.toISOString().split('T')[0],
      renewalAlert: false,
      notes: renewalData.notes || existing.notes,
      updatedAt: new Date().toISOString()
    };

    const saved = await saveAMCSubscriptionToFirestore(updatedSub);
    setAmcSubscriptions((prev) => prev.map((s) => (s.id === id || s.subscriptionId === id ? saved : s)));
    addToast('success', 'AMC Subscription Renewed', `Subscription #${saved.subscriptionNumber || saved.id} renewed until ${saved.expiryDate}.`);

    try {
      await logAuditEvent({
        module: 'amc',
        actionType: 'AMC_SUBSCRIPTION_RENEWED',
        targetId: saved.id,
        targetName: saved.subscriptionNumber || saved.planName,
        description: `Renewed AMC Subscription #${saved.subscriptionNumber || saved.id} for ${saved.customerName}. New validity: ${saved.startDate} to ${saved.expiryDate}, Total visits: ${saved.totalVisits}`,
        beforeState: existing,
        afterState: saved
      });
    } catch (err) {
      console.warn('Could not record AMC_SUBSCRIPTION_RENEWED audit log:', err);
    }

    return saved;
  };

  const cancelAMCSubscription = async (id: string, reason?: string): Promise<void> => {
    const existing = amcSubscriptions.find((s) => s.id === id || s.subscriptionId === id);
    await updateAMCSubscriptionStatusInFirestore(id, 'Cancelled');
    setAmcSubscriptions((prev) => prev.map((s) => (s.id === id || s.subscriptionId === id ? { ...s, status: 'Cancelled', notes: reason ? `${s.notes ? s.notes + '\n' : ''}Cancellation reason: ${reason}` : s.notes, updatedAt: new Date().toISOString() } : s)));
    addToast('warning', 'AMC Subscription Cancelled', `Subscription #${id} has been cancelled.`);

    try {
      await logAuditEvent({
        module: 'amc',
        actionType: 'AMC_SUBSCRIPTION_CANCELLED',
        targetId: id,
        targetName: existing?.subscriptionNumber || id,
        description: `Cancelled AMC Subscription #${existing?.subscriptionNumber || id}. Reason: ${reason || 'Not specified'}`,
        beforeState: existing
      });
    } catch (err) {
      console.warn('Could not record AMC_SUBSCRIPTION_CANCELLED audit log:', err);
    }
  };

  const scheduleAMCVisit = async (visitData: Omit<AMCVisit, 'id' | 'createdAt' | 'updatedAt'>): Promise<AMCVisit> => {
    const generatedId = `amc-visit-${Date.now()}`;
    const newVisit: AMCVisit = {
      ...visitData,
      id: generatedId,
      visitId: generatedId,
      status: visitData.status ?? (visitData.technicianId ? 'Assigned' : 'Scheduled'),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const saved = await saveAMCVisitToFirestore(newVisit);
    setAmcVisits((prev) => [saved, ...prev.filter((v) => v.id !== saved.id && v.visitId !== saved.visitId)]);
    addToast('success', 'AMC Visit Scheduled', `Visit #${saved.visitNumber || saved.id} scheduled for ${saved.scheduledDate}.`);

    try {
      await logAuditEvent({
        module: 'amc',
        actionType: 'AMC_VISIT_SCHEDULED',
        targetId: saved.id,
        targetName: saved.visitNumber || `Visit ${saved.visitSequenceNumber}`,
        description: `Scheduled ${saved.visitType} AMC Visit for ${saved.customerName} on ${saved.scheduledDate}`,
        afterState: saved
      });
    } catch (err) {
      console.warn('Could not record AMC_VISIT_SCHEDULED audit log:', err);
    }

    return saved;
  };

  const assignTechnicianToAMCVisit = async (
    visitId: string,
    technicianId: string,
    technicianName?: string,
    technicianPhone?: string
  ): Promise<void> => {
    const existing = amcVisits.find((v) => v.id === visitId || v.visitId === visitId);
    if (!existing) return;

    const matchedTech = technicians.find((t) => t.id === technicianId || t.technicianId === technicianId);
    const resolvedName = technicianName || matchedTech?.name || 'Assigned Technician';
    const resolvedPhone = technicianPhone || matchedTech?.phone || '';

    const updatedVisit: AMCVisit = {
      ...existing,
      technicianId,
      technicianName: resolvedName,
      technicianPhone: resolvedPhone,
      status: existing.status === 'Scheduled' ? 'Assigned' : existing.status,
      updatedAt: new Date().toISOString()
    };

    const saved = await saveAMCVisitToFirestore(updatedVisit);
    setAmcVisits((prev) => prev.map((v) => (v.id === visitId || v.visitId === visitId ? saved : v)));
    addToast('success', 'Technician Assigned', `${resolvedName} assigned to AMC visit.`);

    try {
      await logAuditEvent({
        module: 'amc',
        actionType: 'AMC_VISIT_ASSIGNED',
        targetId: saved.id,
        targetName: saved.visitNumber || saved.id,
        description: `Assigned Technician ${resolvedName} to AMC Visit #${saved.visitNumber || saved.id}`,
        beforeState: existing,
        afterState: saved
      });
    } catch (err) {
      console.warn('Could not record AMC_VISIT_ASSIGNED audit log:', err);
    }
  };

  const completeAMCVisit = async (
    visitId: string,
    completionDetails: {
      technicianRemarks?: string;
      checklist?: { item: string; done: boolean }[];
      completedDate?: string;
    }
  ): Promise<void> => {
    const existing = amcVisits.find((v) => v.id === visitId || v.visitId === visitId);
    if (!existing) throw new Error('Visit not found');

    const result = await completeAMCVisitInFirestore(visitId, completionDetails);
    
    // Update local state for visit
    setAmcVisits((prev) => prev.map((v) => (v.id === visitId || v.visitId === visitId ? result.updatedVisit : v)));

    // Update local state for subscription if modified
    if (result.updatedSubscription) {
      setAmcSubscriptions((prev) => prev.map((s) => (s.id === result.updatedSubscription.id || s.subscriptionId === result.updatedSubscription.subscriptionId ? result.updatedSubscription : s)));
    }

    addToast('success', 'AMC Visit Completed', `Visit marked completed. Remaining visits updated automatically.`);

    try {
      await logAuditEvent({
        module: 'amc',
        actionType: 'AMC_VISIT_COMPLETED',
        targetId: visitId,
        targetName: existing.visitNumber || visitId,
        description: `Completed AMC Visit for ${existing.customerName}. Routine visits remaining: ${result.updatedSubscription?.visitsRemaining ?? 'N/A'}`,
        beforeState: existing,
        afterState: result.updatedVisit
      });
    } catch (err) {
      console.warn('Could not record AMC_VISIT_COMPLETED audit log:', err);
    }
  };

  const cancelAMCVisit = async (visitId: string, reason?: string): Promise<void> => {
    const existing = amcVisits.find((v) => v.id === visitId || v.visitId === visitId);
    if (!existing) return;

    const updatedVisit: AMCVisit = {
      ...existing,
      status: 'Cancelled',
      technicianRemarks: reason ? `${existing.technicianRemarks ? existing.technicianRemarks + '\n' : ''}Cancellation: ${reason}` : existing.technicianRemarks,
      updatedAt: new Date().toISOString()
    };

    const saved = await saveAMCVisitToFirestore(updatedVisit);
    setAmcVisits((prev) => prev.map((v) => (v.id === visitId || v.visitId === visitId ? saved : v)));
    addToast('info', 'AMC Visit Cancelled', `Visit #${saved.visitNumber || saved.id} cancelled.`);

    try {
      await logAuditEvent({
        module: 'amc',
        actionType: 'AMC_VISIT_CANCELLED',
        targetId: visitId,
        targetName: existing.visitNumber || visitId,
        description: `Cancelled AMC Visit #${existing.visitNumber || visitId}. Reason: ${reason || 'Not specified'}`,
        beforeState: existing,
        afterState: saved
      });
    } catch (err) {
      console.warn('Could not record AMC_VISIT_CANCELLED audit log:', err);
    }
  };

  // AMC Automation & Computed Metrics
  const todayDateStr = new Date().toISOString().split('T')[0];
  const in30DaysDate = new Date();
  in30DaysDate.setDate(in30DaysDate.getDate() + 30);
  const in30DaysStr = in30DaysDate.toISOString().split('T')[0];
  const in7DaysDate = new Date();
  in7DaysDate.setDate(in7DaysDate.getDate() + 7);
  const in7DaysStr = in7DaysDate.toISOString().split('T')[0];

  const amcActiveCount = amcSubscriptions.filter((s) => s.status === 'Active').length;

  const amcUpcomingServiceDue = amcSubscriptions.filter((s) => {
    if (s.status !== 'Active' || (s.visitsRemaining ?? 0) <= 0) return false;
    if (!s.nextServiceDue) return false;
    return s.nextServiceDue <= in7DaysStr;
  });

  const amcRoutineDueCount = amcUpcomingServiceDue.length;

  const amcRenewalAlerts = amcSubscriptions.filter((s) => {
    if (s.status === 'Cancelled') return false;
    if (s.renewalAlert) return true;
    if (!s.expiryDate) return false;
    return s.expiryDate <= in30DaysStr;
  });

  const amcRenewalDueCount = amcRenewalAlerts.length;

  const amcMissedVisits = amcVisits.filter((v) => {
    if (v.status !== 'Scheduled' && v.status !== 'Assigned') return false;
    if (!v.scheduledDate) return false;
    return v.scheduledDate < todayDateStr;
  });

  const amcMissedVisitsCount = amcMissedVisits.length;

  const amcTotalRevenue = amcSubscriptions.reduce((sum, s) => {
    return sum + (Number(s.amountPaid) || 0);
  }, 0);

  // Settings
  const updateSettings = async (newSettings: Partial<CompanySettings>) => {
    const merged = { ...settings, ...newSettings };
    setSettings(merged);
    addToast('success', 'Settings Saved', 'Company profile and operational configurations updated.');
    try {
      await saveSettingsToFirestore(merged);
    } catch (e) {
      console.error('Error saving settings to Firestore:', e);
    }
  };

  // Notifications
  const markNotificationAsRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
  };

  const markAllNotificationsAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    addToast('info', 'Notifications Cleared', 'All notifications marked as read.');
  };

  return (
    <AdminDataContext.Provider
      value={{
        activeSection,
        setActiveSection,
        searchQuery,
        setSearchQuery,
        isFirebaseOnline,
        isSyncing,
        syncWithFirestore,
        products,
        addProduct,
        updateProduct,
        toggleProductActive,
        deleteProduct,
        brands,
        addBrand,
        updateBrand,
        toggleBrandActive,
        deleteBrand,
        services,
        addService,
        updateService,
        toggleServiceActive,
        deleteService,
        serviceComplaints,
        updateComplaintStatus,
        addComplaintRequest,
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
        recordOrderPayment,
        customers,
        customerActivities,
        addCustomer,
        updateCustomer,
        updateCustomerStatus,
        updateCustomerNotes,
        recordCustomerActivity,
        payments,
        recordPayment,
        recordOrderPaymentTransaction,
        voidPaymentTransaction,
        adjustPaymentTransaction,
        updatePaymentStatus,
        getOrderFinancials,
        getCustomerLedger,
        getAllCustomerLedgers,
        getSupplierPayables,
        recordManualLedgerPayment,
        recordSupplierPayment,
        selectedCustomerIdForLedger,
        setSelectedCustomerIdForLedger,
        expenses,
        addExpense,
        updateExpense,
        deleteExpense,
        getProfitLossSummary,
        stockTransactions,
        adjustStock,
        lowStockProducts,
        outOfStockProducts,
        suppliers,
        addSupplier,
        updateSupplier,
        deleteSupplier,
        purchases,
        createPurchase,
        updatePurchase,
        deletePurchase,
        technicians,
        addTechnician,
        updateTechnician,
        updateTechnicianStatus,
        toggleTechnicianActive,
        amcPlans,
        amcSubscriptions,
        amcVisits,
        createAMCPlan,
        updateAMCPlan,
        toggleAMCPlanActive,
        deleteAMCPlan,
        createAMCSubscription,
        updateAMCSubscription,
        activateAMCSubscription,
        renewAMCSubscription,
        cancelAMCSubscription,
        scheduleAMCVisit,
        assignTechnicianToAMCVisit,
        completeAMCVisit,
        cancelAMCVisit,
        amcActiveCount,
        amcRoutineDueCount,
        amcRenewalDueCount,
        amcMissedVisitsCount,
        amcTotalRevenue,
        amcUpcomingServiceDue,
        amcRenewalAlerts,
        amcMissedVisits,
        settings,
        updateSettings,
        notifications,
        markNotificationAsRead,
        markAllNotificationsAsRead,
        toasts,
        addToast,
        removeToast,
        selectedOrderIdForDetail,
        setSelectedOrderIdForDetail,
        selectedCustomerIdForDetail,
        setSelectedCustomerIdForDetail
      }}
    >
      {children}
    </AdminDataContext.Provider>
  );
};

export const useAdminData = () => {
  const context = useContext(AdminDataContext);
  if (!context) {
    throw new Error('useAdminData must be used within an AdminDataProvider');
  }
  return context;
};
