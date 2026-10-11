export type ProductCategory = 
  | 'CCTV' 
  | 'Door Lock' 
  | 'Home Security' 
  | 'Home Automation' 
  | 'Motorized Gate'
  | 'Automatic Boom Barrier'
  | 'Gate Automation'
  | string;

export type CCTVCameraType = 
  | 'HD Camera' 
  | 'IP Camera' 
  | 'WiFi Camera' 
  | 'PTZ Camera';

export const CCTV_CAMERA_TYPES: CCTVCameraType[] = [
  'HD Camera',
  'IP Camera',
  'WiFi Camera',
  'PTZ Camera'
];

export type CCTVItemGroup = 
  | 'CAMERA'
  | 'DVR_NVR'
  | 'DVR'
  | 'NVR'
  | 'STORAGE'
  | 'POWER_SUPPLY'
  | 'CABLE'
  | 'WIRE'
  | 'CONNECTOR'
  | 'PVC_BOX'
  | 'RACK'
  | 'INSTALLATION';

export interface CCTVItemGroupMeta {
  key: CCTVItemGroup;
  label: string;
  shortLabel: string;
  defaultUnit: ProductUnitType;
  description: string;
  iconName: string;
}

export const CCTV_ITEM_GROUPS: CCTVItemGroupMeta[] = [
  { key: 'CAMERA', label: 'Cameras', shortLabel: 'Camera', defaultUnit: 'Per Piece', description: 'HD, IP, WiFi & PTZ Surveillance Cameras', iconName: 'Camera' },
  { key: 'DVR', label: '1. DVR Recorders', shortLabel: 'DVR', defaultUnit: 'Per Unit', description: '4 / 8 / 16 Channel HD Coaxial Video Recorders', iconName: 'HardDrive' },
  { key: 'NVR', label: '2. NVR Recorders', shortLabel: 'NVR', defaultUnit: 'Per Unit', description: '4 / 8 / 16 Channel IP Network Video Recorders', iconName: 'Network' },
  { key: 'STORAGE', label: 'Storage / HDD', shortLabel: 'Storage', defaultUnit: 'Per Unit', description: 'Surveillance Hard Drives (500GB - 6TB+)', iconName: 'Database' },
  { key: 'POWER_SUPPLY', label: 'Power Supply / PoE', shortLabel: 'Power & PoE', defaultUnit: 'Per Unit', description: 'HD SMPS (4/8/16CH) & IP PoE Switches (4/8CH)', iconName: 'Zap' },
  { key: 'WIRE', label: 'CCTV Wire (3+1)', shortLabel: 'Wire', defaultUnit: 'Per Meter', description: 'CP Plus, D-Link & Alloy 3+1 CCTV Coaxial Wire', iconName: 'Cable' },
  { key: 'CABLE', label: 'Cables & Wiring', shortLabel: 'Cable', defaultUnit: 'Per Meter', description: '3+1 Copper CCTV & Cat6 Network Cable', iconName: 'Cable' },
  { key: 'CONNECTOR', label: 'Connectors', shortLabel: 'Connectors', defaultUnit: 'Per Piece', description: 'BNC & DC Power Connectors', iconName: 'Cpu' },
  { key: 'PVC_BOX', label: 'PVC Junction Boxes', shortLabel: 'PVC Box', defaultUnit: 'Per Piece', description: 'Camera Weatherproof Mounting Boxes', iconName: 'Box' },
  { key: 'RACK', label: 'Equipment Racks', shortLabel: 'Rack', defaultUnit: 'Per Unit', description: '2U / 4U / 6U Wall Mount DVR/NVR Racks', iconName: 'Layers' },
  { key: 'INSTALLATION', label: 'Installation Charges', shortLabel: 'Installation', defaultUnit: 'Per Camera', description: 'Camera Mounting & Setup Labor', iconName: 'Wrench' },
];

export type ProductUnitType = 
  | 'Per Piece' 
  | 'Per Camera' 
  | 'Per Meter' 
  | 'Per Service'
  | 'Per Unit' 
  | 'Per Set';

export const PRODUCT_UNIT_TYPES: ProductUnitType[] = [
  'Per Piece',
  'Per Camera',
  'Per Meter',
  'Per Service',
  'Per Unit',
  'Per Set'
];

export interface Category {
  categoryId: string; // e.g. 'cat-cctv', 'cat-doorlock'
  name: string; // 'CCTV', 'Door Lock', 'Home Security', 'Home Automation', 'Motorized Gate'
  icon?: string; // Lucide icon identifier
  description?: string;
  sortOrder: number;
  active: boolean;
  bannerUrl?: string;
}

export interface Brand {
  brandId: string; // e.g. 'brand-proteq', 'brand-cp-plus', 'brand-hikvision'
  name: string;
  category: ProductCategory | string;
  categoryId: string; // e.g. 'cat-cctv'
  categoryIds?: string[];
  active: boolean;
  sortOrder: number;
  logoUrl?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Product {
  id: string; // Unique Product SKU / ID (e.g., 'PRD-101')
  productId: string; // Firestore unique ID
  itemType?: CCTVItemGroup | string; // CCTV item group classification (e.g. CAMERA, DVR_NVR, STORAGE, etc.)
  categoryId?: string; // e.g., 'cat-cctv'
  category: ProductCategory | string; // Main category name
  categoryName?: ProductCategory | string; // Alias
  productType?: CCTVCameraType | string; // Canonical product classification (e.g. 'HD Camera', 'IP Camera', 'WiFi Camera', 'PTZ Camera')
  subCategory?: CCTVCameraType | string; // Canonical sub-category matching productType for CCTV (e.g., 'HD Camera')
  cameraType?: CCTVCameraType | string; // Alias for CCTV camera classification
  resolution?: string; // Camera resolution (e.g. '3MP', '2MP', '5MP', '8MP')
  indoorOutdoor?: 'Indoor' | 'Outdoor' | 'Indoor/Outdoor' | string; // Mounting environment
  cameraStyle?: 'Bullet' | 'Dome' | 'PTZ' | 'Cube' | string; // Physical housing form factor
  brandId?: string; // Firestore brand document ID (e.g., 'brand-cp-plus', 'brand-proteq')
  brand: string; // Manufacturer / Brand Name (e.g., 'Proteq', 'CP Plus', 'Hikvision')
  name?: string; // Product title (alias for productName)
  productName: string; // Official Firestore field
  model: string; // Model number / SKU identifier
  variant?: string; // Resolution / Type / Finish variant
  specification?: string; // Technical specifications
  specifications?: string; // Alias for specification
  productCost?: number; // Canonical procurement cost before profit (INR)
  profitAmount?: number; // Canonical profit added by admin (INR)
  price: number; // Base Price before taxes (INR)
  basePrice?: number; // Base Price alias (INR)
  unitType?: ProductUnitType | string; // Unit type (Per Piece, Per Camera, Per Meter, Per Unit, Per Set)
  gstRate: number; // GST Rate percentage (e.g., 18)
  gstPercent?: number; // Alias for gstRate
  gstAmount?: number; // Calculated GST Amount (INR)
  finalPrice: number; // Calculated Base Price + GST (INR)
  finalCustomerPrice?: number; // Authoritative Final Customer Price (GST included)
  imageUrl: string; // Firebase Storage download URL or hosted URL
  hasMissingImage?: boolean; // Flagged in Admin if image is missing
  description: string; // Detailed product description
  active?: boolean; // Official Firestore visibility flag
  isActive?: boolean; // Alias for active
  variants?: string[]; // Multiple variants if applicable
  sortOrder?: number; // Display priority
  stock?: number; // Current physical quantity in inventory
  currentStock?: number; // Alias for stock
  minStockLevel?: number; // Reorder threshold for Low Stock Alert (default: 5)
  purchasePrice?: number; // Latest / standard procurement unit cost (INR)
  sellingPrice?: number; // Retail selling price (INR)
  sku?: string; // Stock Keeping Unit / Barcode
  serialNumbers?: string[]; // Tracked serial numbers for high-value items
  location?: string; // Warehouse bin / rack location
  stockStatus?: 'In Stock' | 'Low Stock' | 'Out of Stock';
  createdAt: string; // Creation timestamp ISO / Date string
  updatedAt?: string; // Last updated timestamp
  imageUpdatedAt?: string; // Timestamp of latest image upload
  capacity?: string; // HDD Storage Capacity (e.g. 500 GB, 1 TB, 2 TB, 4 TB, 6 TB, 8 TB)
  hddType?: 'Refurbished' | 'WD' | 'Seagate' | string; // HDD Class / Brand type
  channels?: string; // DVR / NVR Channels (e.g. '4CH', '8CH', '16CH', '32CH')
  recorderType?: 'DVR' | 'NVR'; // Canonical recorder type
  recordingType?: 'DVR' | 'NVR'; // Alias for recorderType
  deviceType?: string; // Device classification
  wireType?: 'Branded' | 'Non-Branded' | string; // Wire brand type
}

export type ServiceUnitType =
  | 'Per Camera'
  | 'Per Lock'
  | 'Per VDP'
  | 'Per ADP'
  | 'Per Access Control'
  | 'Per Intercom'
  | 'Per Networking Line'
  | 'Per Biometric'
  | 'Per Touch Panel'
  | 'Per Curtain Motor'
  | 'Per Blinds Motor'
  | 'Per Alarm System'
  | 'Per Projector'
  | 'Per Home Theater Projector System'
  | 'Per Sound System'
  | 'Per PA System'
  | 'Per Motor'
  | 'Per Boom Barrier'
  | 'Per Point / Sensor'
  | 'Per Device'
  | 'Per Line'
  | 'Per Visit'
  | 'Per Gate'
  | 'Per Meter'
  | 'Fixed Rate';

export interface ServiceItem {
  id: string; // SKU / Unique ID (e.g. 'SRV-101')
  serviceId: string; // Official Firestore unique ID
  category: ProductCategory | string; // CCTV | Home Security | Door Lock | Home Automation | Motorized Gate
  categoryName?: ProductCategory | string; // Alias
  categoryId?: string; // e.g. 'cat-cctv'
  brand?: string; // Brand or 'Universal / All Brands' (e.g. 'Proteq', 'CP Plus', 'Universal')
  brandId?: string; // Brand Firestore identifier
  variant?: string; // Service Tier / Scope variant (e.g. 'Standard Inspection', 'Comprehensive Overhaul', 'Emergency Express')
  variants?: string[]; // Scope variants
  serviceName: string; // Title of check-up / service
  name?: string; // Alias for serviceName
  unitType: ServiceUnitType | string; // Customer booking unit for quantity calculation
  basePrice?: number; // Base check-up & service price (INR)
  pricePerUnit?: number; // Alias for basePrice
  servicePrice?: number; // Alias for basePrice
  price?: number; // Alias
  gstRate?: number; // GST Rate percentage (e.g., 18)
  gstPercent?: number; // Alias for gstRate
  gstAmount?: number; // Calculated GST Amount (INR)
  finalPrice: number; // Calculated Base + GST (INR)
  finalCustomerPrice?: number; // Authoritative Final Customer Price (GST included)
  imageUrl?: string; // Service illustration or photo URL
  hasMissingImage?: boolean; // Flagged in Admin if image is missing
  description: string; // Scope of inspection and diagnosis
  active?: boolean; // Official Firestore active flag
  isActive?: boolean; // Alias for active
  estimatedDuration?: string; // Expected technician inspection time
  isComplaintService?: boolean; // Tag for diagnostic complaint dispatch
  createdAt?: string; // ISO / Date string
  updatedAt?: string; // Last updated timestamp
}

// ----------------------------------------------------
// CATALOG READINESS & PRODUCTION AUDIT TYPES
// ----------------------------------------------------
export type CatalogReadinessFilter = 
  | 'all'
  | 'ready'
  | 'missing_price'
  | 'missing_image'
  | 'missing_category_variant'
  | 'inactive';

export interface CatalogItemAudit {
  id: string;
  type: 'product' | 'service';
  name: string;
  brand: string;
  category: string;
  variant: string;
  finalCustomerPrice: number;
  gstRate: number;
  imageUrl: string;
  isActive: boolean;
  hasMissingPrice: boolean;
  hasMissingImage: boolean;
  hasMissingCategoryVariant: boolean;
  isReady: boolean;
  readinessReasons: string[];
  item: any;
}

export interface CatalogReadinessStats {
  totalSkus: number;
  productionReady: number;
  missingPrice: number;
  missingImage: number;
  missingCategoryVariant: number;
  inactive: number;
  readinessPercent: number;
}

export type OrderStatus = 
  | 'Pending' 
  | 'Confirmed' 
  | 'Technician Assigned' 
  | 'In Progress' 
  | 'Completed' 
  | 'Cancelled';

export interface OrderItem {
  type?: 'Product' | 'Service' | string;
  itemId?: string;
  productId?: string;
  title?: string;
  name?: string;
  itemName?: string;
  productName?: string;
  description?: string;
  serviceName?: string;
  accessoryName?: string;
  variantName?: string;
  brand?: string;
  brandName?: string;
  model?: string;
  variant?: string;
  modelVariant?: string;
  modelNumber?: string;
  resolution?: string;
  category?: string;
  categoryType?: string;
  quantity: number;
  unitPrice?: number;
  price?: number;
  totalPrice?: number;
}

export interface Order {
  id: string;
  customerId?: string;
  userId?: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  serviceAddress: string;
  category: ProductCategory;
  items: OrderItem[];
  itemSummary: string;
  totalAmount: number;
  finalAmount?: number;
  gstAmount?: number;
  discountAmount?: number;
  advanceRequired?: number;
  advancePaid: number;
  balanceAmount: number;
  cashReceived?: number;
  onlineReceived?: number;
  totalReceived?: number;
  remainingDue?: number;
  bookingDate: string;
  preferredSlot: string;
  technicianId?: string;
  technicianName?: string;
  technicianPhone?: string;
  technicianPhotoUrl?: string;
  technicianAssignedAt?: string;
  customerAddress?: string;
  serviceName?: string;
  status: OrderStatus;
  paymentStatus: 'Pending' | 'Partially Paid' | 'Paid' | 'Refunded';
  paymentMethod: 'UPI' | 'Credit/Debit Card' | 'Net Banking' | 'Cash on Service' | 'Bank Transfer' | 'Cash' | 'Card' | 'Other Online';
  notes?: string;
  isTest?: boolean;
  isTrial?: boolean;
  orderType?: 'Standard' | 'Test' | 'Trial' | string;
  createdAt?: string;
  updatedAt?: string;
  history: {
    timestamp: string;
    action: string;
    actor: string;
  }[];
  subtotal?: number;
  discountPercent?: number;
  modificationHistory?: OrderModificationRecord[];
  lastModifiedAt?: string;
  lastModifiedBy?: string;
  extraAmountPayable?: number;
  refundDue?: number;
}

export interface OrderModificationQuantityChange {
  name: string;
  oldQty: number;
  newQty: number;
}

export interface OrderModificationRecord {
  id: string;
  timestamp: string;
  formattedDate?: string;
  modifiedBy: string;
  adminEmail?: string;
  adminUid?: string;
  reason?: string;
  oldSubtotal: number;
  newSubtotal: number;
  oldGrandTotal: number;
  newGrandTotal: number;
  paymentDifference: number; // positive = extra payable, negative = refund/adjustment due
  differenceType: 'EXTRA_PAYABLE' | 'REFUND_DUE' | 'NO_CHANGE';
  oldItems: OrderItem[];
  newItems: OrderItem[];
  itemsAdded?: OrderItem[];
  itemsRemoved?: OrderItem[];
  quantityChanges?: OrderModificationQuantityChange[];
  changesSummary?: string[];
}

export interface ServiceComplaintRequest {
  id: string;
  customerName: string;
  customerPhone: string;
  category: ProductCategory;
  serviceName: string;
  issueDescription: string;
  amount: number;
  status: 'Open' | 'Technician Assigned' | 'In Progress' | 'Resolved' | 'Closed';
  date: string;
  urgency: 'Standard' | 'Urgent' | 'Emergency';
  technicianId?: string;
  technicianName?: string;
}

export interface CustomerAddress {
  id?: string;
  addressLine?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  landmark?: string;
  type?: 'Home' | 'Office' | 'Commercial' | 'Other' | string;
  isDefault?: boolean;
}

export type CustomerAccountStatus = 'Active' | 'Inactive' | 'Blocked';

export interface Customer {
  id: string;
  uid?: string;
  userId?: string;
  name: string;
  fullName?: string;
  phone: string;
  phoneNumber?: string;
  email: string;
  address: string;
  city: string;
  state?: string;
  pincode: string;
  addresses?: CustomerAddress[];
  totalOrders: number;
  totalSpent: number;
  status: CustomerAccountStatus;
  accountStatus?: CustomerAccountStatus | string;
  registeredDate: string;
  createdAt?: string;
  updatedAt?: string;
  lastLoginAt?: string;
  lastActiveAt?: string;
  appVersion?: string;
  devicePlatform?: 'Android' | 'iOS' | 'Web' | string;
  loginRegion?: string;
  isOtpAuthenticated?: boolean;
  notes?: string;
  notificationPreferences?: {
    sms?: boolean;
    whatsapp?: boolean;
    optOutAll?: boolean;
  };
}

export type CustomerActivityEventType =
  | 'LOGIN_SUCCESS'
  | 'LOGOUT'
  | 'ORDER_PLACED'
  | 'COMPLAINT_CREATED'
  | 'PAYMENT_RECORDED'
  | 'ADDRESS_UPDATED';

export interface CustomerActivity {
  id: string;
  activityId?: string;
  customerId: string;
  customerPhone?: string;
  customerName?: string;
  activityType?: string;
  eventType?: CustomerActivityEventType | string;
  description?: string;
  timestamp: string;
  createdAt?: string;
  appVersion?: string;
  devicePlatform?: string;
  relatedOrderId?: string;
  metadata?: Record<string, any>;
}

export type PaymentStatus = 'Pending' | 'Paid' | 'Partially Paid' | 'Failed' | 'Refunded';
export type PaymentMethod = 'UPI' | 'Credit/Debit Card' | 'Net Banking' | 'Cash on Service' | 'Cash' | 'Card' | 'Bank Transfer' | 'Other Online';
export type PaymentMode = 'Cash' | 'UPI' | 'Bank Transfer' | 'Card' | 'Cheque' | 'Net Banking' | 'Other Online';
export type TransactionRecordStatus = 'Completed' | 'Voided' | 'Adjusted' | 'Refunded';

export type LedgerEntryType = 
  | 'INVOICE' 
  | 'ADVANCE_PAYMENT' 
  | 'BALANCE_PAYMENT' 
  | 'PAYMENT' 
  | 'REFUND' 
  | 'ADJUSTMENT' 
  | 'CREDIT_NOTE' 
  | 'DEBIT_NOTE'
  | 'SUPPLIER_PAYOUT';

export interface Payment {
  id: string;
  orderId?: string;
  purchaseId?: string;
  customerId?: string;
  customerName?: string;
  customerPhone?: string;
  supplierId?: string;
  supplierName?: string;
  type?: LedgerEntryType;
  totalAmount?: number;
  amountPaid?: number;
  amount: number; // Normalized transaction amount
  balance?: number;
  paymentMethod?: PaymentMethod | string;
  paymentMode?: PaymentMode | string;
  paymentStatus: PaymentStatus;
  status?: TransactionRecordStatus;
  paymentDate: string;
  transactionRef?: string;
  referenceNumber?: string;
  receiptUrl?: string;
  receiptFileName?: string;
  collectedBy?: string;
  notes?: string;
  isVoided?: boolean;
  voidReason?: string;
  voidedBy?: string;
  voidedAt?: string;
  adjustedBy?: string;
  adjustedAt?: string;
  adjustmentReason?: string;
  originalAmount?: number;
  createdByUid?: string;
  createdByName?: string;
  createdAt?: string;
  updatedAt?: string;
}

// ----------------------------------------------------
// CUSTOMER LEDGER & RECEIVABLES / PAYABLES
// ----------------------------------------------------

export interface LedgerEntry {
  id: string;
  date: string; // ISO date / YYYY-MM-DD
  type: LedgerEntryType;
  title: string;
  description?: string;
  referenceType: 'ORDER' | 'PAYMENT' | 'PURCHASE' | 'REFUND' | 'ADJUSTMENT' | 'CREDIT_NOTE' | 'DEBIT_NOTE' | 'MANUAL';
  referenceId: string;
  orderId?: string;
  purchaseId?: string;
  paymentId?: string;
  debit: number; // Increases customer receivable / charge
  credit: number; // Decreases customer receivable / payment / rebate
  runningBalance: number; // Running balance after transaction
  paymentMode?: string;
  referenceNumber?: string;
  receiptUrl?: string;
  receiptFileName?: string;
  notes?: string;
  createdBy?: string;
  createdAt: string;
}

export interface CustomerLedgerSummary {
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  address?: string;
  city?: string;
  totalOrders: number;
  totalBilling: number; // Total invoiced
  advanceReceived: number; // Advance payments
  balanceReceived: number; // Balance collections
  totalReceived: number; // Total payments credited
  refunds: number; // Sum of refunds
  adjustments: number; // Net debit/credit adjustments
  outstandingBalance: number; // Invoices - Payments + Refunds + Adjustments
  lastPaymentDate?: string;
  lastOrderDate?: string;
  status: 'Paid' | 'Partial' | 'Due' | 'Overdue';
  entries: LedgerEntry[];
}

export interface SupplierPayableSummary {
  supplierId: string;
  supplierName: string;
  supplierPhone: string;
  email?: string;
  gstin?: string;
  address?: string;
  totalPurchases: number; // Total procurement billing
  paidAmount: number; // Total paid to vendor
  dueAmount: number; // Purchases - Paid
  billsCount: number;
  lastPaymentDate?: string;
  lastPurchaseDate?: string;
  status: 'Paid' | 'Partial' | 'Due';
  purchases: Purchase[];
  payments: Payment[];
}

export interface RecordManualPaymentParams {
  targetType: 'CUSTOMER' | 'SUPPLIER';
  customerId?: string;
  customerName?: string;
  customerPhone?: string;
  supplierId?: string;
  supplierName?: string;
  orderId?: string;
  purchaseId?: string;
  entryType: LedgerEntryType;
  amount: number;
  paymentMode: PaymentMode | string;
  paymentDate: string;
  referenceNumber?: string;
  notes?: string;
  receiptFile?: File | Blob;
  receiptUrl?: string;
  collectedBy?: string;
}

// ----------------------------------------------------
// EXPENSES & PROFIT/LOSS MANAGEMENT SYSTEM
// ----------------------------------------------------

export type ExpenseCategory = 
  | 'Technician Travel/Fuel'
  | 'Material Purchase'
  | 'Salary'
  | 'Office Expense'
  | 'Marketing'
  | 'Tools/Repair'
  | 'Miscellaneous';

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Technician Travel/Fuel',
  'Material Purchase',
  'Salary',
  'Office Expense',
  'Marketing',
  'Tools/Repair',
  'Miscellaneous'
];

export type ExpensePaymentMode = 
  | 'Cash'
  | 'UPI'
  | 'Bank Transfer'
  | 'Card'
  | 'Net Banking'
  | 'Cheque'
  | 'Other';

export const EXPENSE_PAYMENT_MODES: ExpensePaymentMode[] = [
  'Cash',
  'UPI',
  'Bank Transfer',
  'Card',
  'Net Banking',
  'Cheque',
  'Other'
];

export interface Expense {
  id: string;
  expenseId?: string; // Canonical alias
  date: string; // YYYY-MM-DD or ISO string
  category: ExpenseCategory | string;
  amount: number;
  paymentMode: ExpensePaymentMode | string;
  description: string;
  vendorPayee: string; // Vendor or Payee name
  receiptUrl?: string; // Receipt photo / download URL / Base64 image
  receiptFileName?: string;
  createdByUid?: string;
  createdByName?: string;
  createdByEmail?: string;
  createdAt: string;
  updatedAt?: string;
  updatedByUid?: string;
  updatedByName?: string;
  notes?: string;
  referenceNumber?: string;
}

export interface ProfitLossSummary {
  totalRevenue: number;
  totalExpenses: number;
  materialCost: number;
  operatingExpenses: number;
  netProfit: number;
  profitMarginPercent: number;
  dateRange: 'today' | 'this_month' | 'custom' | string;
  startDate?: string;
  endDate?: string;
  expensesByCategory: Record<string, number>;
  expensesByPaymentMode: Record<string, number>;
}

// ----------------------------------------------------
// SUPPLIERS & VENDORS
// ----------------------------------------------------

export interface Supplier {
  id: string; // Document ID (e.g. 'SUP-101')
  supplierId?: string; // Alias
  name: string; // Business / Firm Name
  phone: string; // Primary phone
  email?: string; // Email address
  gstin?: string; // GST Number
  address?: string; // Physical business location
  contactPerson?: string; // Primary contact representative
  status: 'Active' | 'Inactive'; // Supplier active status
  totalPurchases: number; // Sum of all PO amounts in INR
  totalPaid: number; // Total amount settled in INR
  totalDue: number; // Outstanding accounts payable in INR
  notes?: string;
  createdAt: string;
  updatedAt?: string;
  createdByUid?: string;
  createdByName?: string;
}

// ----------------------------------------------------
// PURCHASES & PURCHASE ORDERS (PO)
// ----------------------------------------------------

export interface PurchaseItem {
  productId?: string; // Product ID linked to catalog (e.g., 'PRD-101')
  productName: string; // Product Title
  sku?: string; // SKU or Model
  model?: string;
  category?: string;
  quantity: number; // Units purchased
  purchasePrice: number; // Unit procurement cost before tax
  sellingPrice?: number; // Target customer selling price
  gstRate: number; // GST Rate percentage (0, 5, 12, 18, 28)
  gstAmount: number; // Calculated tax per unit or line
  discount: number; // Total line discount in INR
  totalPrice: number; // Net line amount (Qty * Price - Discount + GST)
  total?: number; // Alias for totalPrice
  cgst?: number;
  sgst?: number;
  igst?: number;
  unit?: string;
  serialNumbers?: string[]; // Serial numbers received
}

export type PurchasePaymentStatus = 'Paid' | 'Partially Paid' | 'Due';
export type PurchaseStatus = 'Ordered' | 'Received' | 'Cancelled';

export interface Purchase {
  id: string; // e.g. 'PO-1001' or firestore ID
  purchaseId?: string; // Alias
  billNumber?: string; // Supplier's Tax Invoice / Bill No
  referenceNumber?: string; // Secondary reference / PO number
  poNumber?: string;
  supplierId: string; // Reference to Supplier document
  supplierName: string; // Supplier company name
  supplierPhone?: string;
  supplierGstin?: string;
  purchaseDate: string; // ISO date string (YYYY-MM-DD)
  items: PurchaseItem[]; // Line items
  subTotal: number; // Total before GST & discount
  totalDiscount: number; // Total discount across all items
  totalGst: number; // Total GST amount
  grandTotal: number; // Net payable amount
  amountPaid: number; // Total amount paid to supplier
  balanceDue: number; // Remaining payable balance
  paymentStatus: PurchasePaymentStatus;
  paymentMode?: string; // 'Cash' | 'Bank Transfer' | 'UPI' | 'Cheque' | 'Credit'
  paymentReference?: string; // UTR / Cheque / Ref Number
  invoiceUrl?: string; // Storage URL of uploaded invoice/receipt
  invoiceFileName?: string;
  status: PurchaseStatus;
  stockUpdated: boolean; // True if goods received and inventory incremented
  notes?: string;
  createdByUid?: string;
  createdByName?: string;
  createdByEmail?: string;
  createdAt: string;
  updatedAt?: string;
}

// ----------------------------------------------------
// INVENTORY & STOCK TRANSACTIONS
// ----------------------------------------------------

export type StockTransactionType = 
  | 'PURCHASE_IN' 
  | 'ORDER_OUT' 
  | 'ADJUSTMENT_ADD' 
  | 'ADJUSTMENT_SUB' 
  | 'ADJUSTMENT_SUBTRACT'
  | 'DAMAGE_OUT'
  | 'RETURN_OUT'
  | 'MANUAL_IN' 
  | 'MANUAL_OUT' 
  | 'RETURN_IN'
  | 'INITIAL_STOCK';

export type StockMovementType = StockTransactionType;

export interface StockTransaction {
  id: string;
  transactionId?: string;
  productId: string;
  productName: string;
  sku?: string;
  model?: string;
  category?: string;
  type: StockTransactionType;
  quantity: number; // Positive number of units moved
  previousStock: number; // Stock balance before movement
  newStock: number; // Stock balance after movement
  unitCost?: number; // Cost at time of transaction
  unitPrice?: number;
  sellingPrice?: number;
  totalValue?: number;
  referenceType: 'PURCHASE' | 'ORDER' | 'ADJUSTMENT' | 'MANUAL';
  referenceId?: string; // e.g. 'PO-1001', 'ORD-9021', 'ADJ-102'
  reason: string; // Reason or description
  serialNumbers?: string[];
  actorUid: string;
  actorName: string;
  actorEmail?: string;
  createdByUid?: string;
  createdByName?: string;
  timestamp: string;
  createdAt?: string;
  updatedAt?: string;
}

export type TechnicianStatus = 'Available' | 'Assigned' | 'Busy' | 'Offline' | 'Inactive';

export interface Technician {
  id: string;
  name: string;
  phone: string;
  email: string;
  specialization: ProductCategory[];
  experienceYears: number;
  assignedOrdersCount: number;
  currentStatus: TechnicianStatus;
  isActive: boolean;
  rating: number;
  completedJobsCount: number;
  joiningDate: string;
  currentLocation?: string;
  serviceArea?: string;
  photoUrl?: string;
  avatarUrl?: string;
  availability?: 'Full-Time' | 'Part-Time' | 'On-Call' | string;
  currentAssignedOrderId?: string;
  lastActiveAt?: string;
  emergencyPhone?: string;
  address?: string;
  idProofNumber?: string;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AppSettings {
  companyName: string;
  legalEntity?: string;
  tagline?: string;
  phone?: string;
  email?: string;
  supportPhone: string;
  supportEmail?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  gstin?: string;
  defaultHardwareGst: number;
  defaultServiceGst: number;
  hsnCctv?: string;
  hsnGate?: string;
  sacService?: string;
  bookingAdvancePercentage: number;
  minAdvanceAmount: number;
  allowCashOnDelivery: boolean;
  cancellationRefundWindowHours?: number;
  currency?: string;
  currencySymbol?: string;
  minAppVersion?: string;
  maintenanceMode?: boolean;
}

export interface CompanySettings extends AppSettings {
  adminName: string;
  adminEmail: string;
  adminRole: string;
  smsNotifications: boolean;
  whatsappAlerts: boolean;
  emailInvoicing: boolean;
  autoAssignTechnicians: boolean;
}

export interface AdminNotification {
  id: string;
  title: string;
  message: string;
  time: string;
  type: 'order' | 'complaint' | 'payment' | 'technician' | 'system';
  isRead: boolean;
  linkId?: string;
  linkSection?: string;
}

// ----------------------------------------------------
// ADMIN USER, ROLES & PERMISSIONS SYSTEM
// ----------------------------------------------------

export type AdminRole = 
  | 'SUPER_ADMIN' 
  | 'MANAGER'
  | 'SALES'
  | 'AUDIT'
  | 'FINANCE'
  | 'OPERATIONS_MANAGER' 
  | 'CATALOG_LEAD' 
  | 'SUPPORT_STAFF' 
  | 'CUSTOM';

export type PermissionModule = 
  | 'dashboard' 
  | 'products' 
  | 'services' 
  | 'orders' 
  | 'customers' 
  | 'amc'
  | 'technicians' 
  | 'payments' 
  | 'expenses'
  | 'inventory'
  | 'suppliers'
  | 'purchases'
  | 'categories' 
  | 'brands' 
  | 'notifications'
  | 'settings' 
  | 'staff' 
  | 'audit_logs'
  | 'reports';

export type PermissionAction = 'view' | 'create' | 'edit' | 'delete';

export interface ModulePermissions {
  view: boolean;
  create: boolean;
  edit: boolean;
  delete: boolean;
}

export type StaffPermissions = Record<PermissionModule, ModulePermissions>;

export interface AdminUserRecord {
  uid: string;
  id?: string;
  email: string;
  name?: string;
  displayName: string;
  phone?: string;
  role: AdminRole;
  status: 'active' | 'inactive';
  permissions: StaffPermissions;
  customPermissions?: boolean;
  lastLoginAt?: string;
  lastActiveAt?: string;
  createdAt: string;
  createdBy?: string;
  updatedAt?: string;
}

// ----------------------------------------------------
// AUDIT LOG SYSTEM
// ----------------------------------------------------

export type AuditLogAction = 
  | 'CREATE' 
  | 'UPDATE' 
  | 'DELETE' 
  | 'STATUS_CHANGE' 
  | 'PRODUCT_CREATED'
  | 'PRODUCT_UPDATED'
  | 'PRICE_CHANGED'
  | 'IMAGE_CHANGED'
  | 'STATUS_CHANGED'
  | 'PROTEQ_CATALOG_SYNC'
  | 'LOGIN' 
  | 'LOGOUT' 
  | 'PERMISSION_CHANGE' 
  | 'SETTINGS_CHANGE'
  | 'TECHNICIAN_ASSIGNED'
  | 'TECHNICIAN_REASSIGNED'
  | 'TECHNICIAN_UNASSIGNED'
  | 'PAYMENT_RECORDED'
  | 'PAYMENT_ADJUSTED'
  | 'PAYMENT_VOIDED'
  | 'PAYMENT_STATUS_CHANGED'
  | 'LEDGER_ENTRY_RECORDED'
  | 'CUSTOMER_REFUND_RECORDED'
  | 'CREDIT_NOTE_ISSUED'
  | 'DEBIT_NOTE_ISSUED'
  | 'SUPPLIER_PAYOUT_RECORDED'
  | 'EXPENSE_CREATED'
  | 'EXPENSE_UPDATED'
  | 'EXPENSE_DELETED'
  | 'SUPPLIER_CREATED'
  | 'SUPPLIER_UPDATED'
  | 'SUPPLIER_DELETED'
  | 'SUPPLIER_STATUS_CHANGED'
  | 'SUPPLIER_PAYMENT'
  | 'PURCHASE_CREATED'
  | 'PURCHASE_UPDATED'
  | 'PURCHASE_DELETED'
  | 'PURCHASE_STATUS_CHANGED'
  | 'PURCHASE_PAYMENT_RECORDED'
  | 'STOCK_ADJUSTED'
  | 'STOCK_IN'
  | 'STOCK_OUT'
  | 'STOCK_AUDIT'
  | 'STOCK_IN_PURCHASE'
  | 'STOCK_OUT_ORDER'
  | 'STAFF_CREATED'
  | 'STAFF_ACTIVATED'
  | 'STAFF_DEACTIVATED'
  | 'STAFF_ROLE_CHANGED'
  | 'STAFF_PERMISSION_CHANGED'
  | 'PASSWORD_RESET'
  | 'STAFF_PASSWORD_RESET'
  | 'AMC_CREATED'
  | 'AMC_ACTIVATED'
  | 'AMC_RENEWED'
  | 'AMC_CANCELLED'
  | 'AMC_UPDATED'
  | 'AMC_STATUS_CHANGED'
  | 'AMC_SUBSCRIPTION_CREATED'
  | 'AMC_SUBSCRIPTION_ACTIVATED'
  | 'AMC_SUBSCRIPTION_RENEWED'
  | 'AMC_SUBSCRIPTION_CANCELLED'
  | 'AMC_SUBSCRIPTION_UPDATED'
  | 'AMC_VISIT_SCHEDULED'
  | 'AMC_VISIT_ASSIGNED'
  | 'AMC_VISIT_COMPLETED'
  | 'AMC_VISIT_CANCELLED'
  | 'AMC_PLAN_CREATED'
  | 'AMC_PLAN_UPDATED'
  | 'AMC_PLAN_DELETED'
  | 'NOTIFICATION_SENT'
  | 'NOTIFICATION_FAILED'
  | 'NOTIFICATION_RETRIED'
  | 'NOTIFICATION_SETTINGS_UPDATED'
  | 'NOTIFICATION_TEMPLATE_UPDATED'
  | 'NOTIFICATION_TEST_SENT';

export interface AuditLog {
  id: string;
  timestamp: string;
  actorUid: string;
  actorEmail: string;
  actorName: string;
  actorRole: AdminRole | string;
  module: PermissionModule | string;
  actionType: AuditLogAction;
  targetId?: string;
  targetName?: string;
  description: string;
  beforeState?: Record<string, any> | string;
  afterState?: Record<string, any> | string;
  metadata?: {
    userAgent?: string;
    ipAddress?: string;
    path?: string;
    [key: string]: any;
  };
}

export interface AdminActivityLog {
  id: string;
  timestamp: string;
  uid: string;
  email: string;
  displayName?: string;
  eventType: 'LOGIN' | 'LOGOUT' | 'SESSION_REFRESH';
  userAgent?: string;
  ipAddress?: string;
}

// ----------------------------------------------------
// AMC & SUBSCRIPTION AUTOMATION SYSTEM
// ----------------------------------------------------

export interface AMCPlan {
  id: string;
  planId?: string; // Canonical alias
  name: string; // Plan display name (e.g., 'CCTV Comprehensive Annual Care', 'Smart Door Lock Gold Care')
  category: ProductCategory | string;
  categoryId?: string;
  serviceCategory?: ProductCategory | string; // Compatibility alias
  description: string;
  validityMonths: number; // 12 for 1 year, 6 for 6 months, 24 for 2 years
  durationMonths?: number; // Compatibility alias
  totalVisits: number; // Total visit entitlement (e.g. 4 routine + breakdown)
  routineServiceFrequencyMonths: number; // Interval in months between routine checks (e.g. 3 for quarterly, 1 for monthly)
  routineFrequencyMonths?: number; // Compatibility alias
  breakdownVisitsIncluded: number; // Number of emergency/breakdown visits covered (e.g. 2)
  breakdownCovered?: boolean; // Compatibility alias
  sparePartsIncluded?: boolean; // Compatibility alias
  emergencySLAHours?: number; // Compatibility alias
  discountPercentage?: number; // Compatibility alias
  basePrice: number; // Base price before GST in INR (Editable)
  planPrice?: number; // Compatibility alias
  gstRate: number; // GST Rate percentage (e.g. 18)
  finalPrice: number; // Calculated Base + GST in INR
  features: string[]; // List of plan highlights
  active: boolean; // Active toggle
  isActive?: boolean; // Compatibility alias
  sortOrder?: number;
  createdAt?: string;
  updatedAt?: string;
}

export type AMCSubscriptionStatus = 
  | 'Active' 
  | 'Expired' 
  | 'Renewed' 
  | 'Cancelled' 
  | 'Pending_Activation'
  | 'Draft'
  | 'Suspended';

export type AMCPaymentStatus = 
  | 'Paid' 
  | 'Partially Paid' 
  | 'Due' 
  | 'Pending';

export interface AMCSubscription {
  id: string; // e.g., 'AMC-2024-001'
  subscriptionId?: string; // Compatibility alias
  subscriptionNumber?: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  customerAddress?: string; // Compatibility alias
  serviceAddress?: string;
  category?: ProductCategory | string;
  serviceCategory?: ProductCategory | string; // Compatibility alias
  categoryId?: string;
  planId: string;
  planName: string;
  startDate: string; // YYYY-MM-DD
  expiryDate: string; // YYYY-MM-DD
  totalVisits: number; // Total Visit Entitlement
  visitsUsed: number; // Visits completed so far
  visitsRemaining: number; // Remaining visits (totalVisits - visitsUsed)
  routineFrequencyMonths: number; // Interval between routine health checks (e.g. 1 = monthly, 3 = quarterly)
  routineServiceFrequencyMonths?: number; // Compatibility alias
  nextServiceDue: string; // YYYY-MM-DD
  status: AMCSubscriptionStatus;
  paymentStatus: AMCPaymentStatus;
  planPrice: number; // Base price
  gstRate: number; // GST %
  totalAmount: number; // Final amount with GST
  amountPaid: number; // Collected amount
  balanceDue?: number; // Outstanding amount
  paymentMethod?: string;
  paymentId?: string;
  renewalDue?: boolean; // Flag if expiration is within 30 days or expired
  renewalAlert?: boolean; // Compatibility alias
  breakdownCovered?: boolean; // Compatibility alias
  sparePartsIncluded?: boolean; // Compatibility alias
  emergencySLAHours?: number; // Compatibility alias
  autoRenew?: boolean;
  notes?: string;
  assignedTechnicianId?: string;
  assignedTechnicianName?: string;
  assignedTechnicianPhone?: string;
  previousSubscriptionId?: string; // If this was renewed from an older AMC
  renewedSubscriptionId?: string; // If this subscription was subsequently renewed
  createdAt: string;
  updatedAt?: string;
  createdByUid?: string;
  createdByName?: string;
}

export type AMCVisitType = 
  | 'Routine Service' 
  | 'Breakdown / Emergency' 
  | 'Preventive Checkup' 
  | 'Installation Audit' 
  | 'Renewal Inspection'
  | 'Routine_Maintenance'
  | 'Breakdown_Call'
  | 'Emergency_Support'
  | 'Installation_Audit';

export type AMCVisitStatus = 
  | 'Scheduled' 
  | 'Assigned' 
  | 'In Progress' 
  | 'In_Progress'
  | 'Completed' 
  | 'Missed' 
  | 'Cancelled';

export interface AMCVisitChecklistItem {
  item: string;
  done: boolean;
}

export interface AMCVisit {
  id: string; // e.g., 'VISIT-6001'
  visitId?: string; // Compatibility alias
  visitNumber?: string; // Compatibility alias
  visitSequenceNumber?: number; // Compatibility alias
  subscriptionId: string;
  subscriptionNumber?: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerAddress?: string; // Compatibility alias
  serviceAddress?: string;
  category?: ProductCategory | string;
  serviceCategory?: ProductCategory | string; // Compatibility alias
  planName?: string;
  totalVisitsEntitled?: number; // Compatibility alias
  visitType: AMCVisitType;
  scheduledDate: string; // YYYY-MM-DD
  scheduledTimeSlot?: string; // Compatibility alias
  completedDate?: string; // ISO / YYYY-MM-DD
  technicianId?: string;
  technicianName?: string;
  technicianPhone?: string;
  status: AMCVisitStatus;
  checklist?: AMCVisitChecklistItem[];
  notes?: string;
  technicianRemarks?: string;
  customerSignatureUrl?: string;
  createdAt: string;
  updatedAt?: string;
  createdByUid?: string;
  createdByName?: string;
}

// ----------------------------------------------------
// NOTIFICATIONS & WHATSAPP / SMS AUTOMATION SYSTEM
// ----------------------------------------------------

export type NotificationEventType =
  | 'ORDER_PLACED'
  | 'TECHNICIAN_ASSIGNED'
  | 'VISIT_SCHEDULED'
  | 'PAYMENT_RECEIVED'
  | 'PAYMENT_DUE'
  | 'AMC_SERVICE_DUE'
  | 'AMC_RENEWAL_DUE'
  | 'COMPLAINT_STATUS_UPDATED';

export const NOTIFICATION_EVENT_LABELS: Record<NotificationEventType, { title: string; category: string; description: string }> = {
  ORDER_PLACED: {
    title: 'Order Placed',
    category: 'Orders',
    description: 'Triggered immediately when a new booking or hardware order is confirmed.'
  },
  TECHNICIAN_ASSIGNED: {
    title: 'Technician Assigned',
    category: 'Workforce',
    description: 'Triggered when a field engineer is dispatched to an installation or service.'
  },
  VISIT_SCHEDULED: {
    title: 'Visit Scheduled',
    category: 'Field Service',
    description: 'Triggered when a routine checkup, inspection, or installation date/slot is locked.'
  },
  PAYMENT_RECEIVED: {
    title: 'Payment Received',
    category: 'Ledger & Billing',
    description: 'Triggered when advance deposit or balance payment is recorded.'
  },
  PAYMENT_DUE: {
    title: 'Payment Due / Balance Reminder',
    category: 'Ledger & Billing',
    description: 'Triggered when an outstanding receivable or balance payment is due.'
  },
  AMC_SERVICE_DUE: {
    title: 'AMC Routine Service Due',
    category: 'AMC Contracts',
    description: 'Triggered when an upcoming preventive maintenance visit is due for an active AMC.'
  },
  AMC_RENEWAL_DUE: {
    title: 'AMC Contract Renewal Due',
    category: 'AMC Contracts',
    description: 'Triggered when an AMC subscription is approaching expiration (e.g. 30 days).'
  },
  COMPLAINT_STATUS_UPDATED: {
    title: 'Complaint Status Update',
    category: 'Customer Grievances',
    description: 'Triggered when diagnosis or repair ticket status transitions.'
  }
};

export type NotificationChannel = 'SMS' | 'WHATSAPP' | 'BOTH';
export type NotificationDeliveryChannel = 'SMS' | 'WHATSAPP';
export type NotificationDeliveryStatus = 'Delivered' | 'Sent' | 'Failed' | 'Queued';
export type GatewayProviderType = 'SIMULATOR' | 'TWILIO' | 'GUPSHUP' | 'FAST2SMS' | 'MSG91' | 'GENERIC_WEBHOOK';

export interface NotificationTemplate {
  id: string;
  name: string;
  eventType: NotificationEventType;
  channel: NotificationDeliveryChannel;
  body: string;
  variables: string[];
  dltTemplateId?: string;
  whatsappTemplateName?: string;
  isActive: boolean;
  updatedAt?: string;
}

export interface EventNotificationConfig {
  enabled: boolean;
  channel: NotificationChannel;
  smsTemplateId?: string;
  whatsappTemplateId?: string;
  autoTrigger: boolean;
  description?: string;
}

export interface NotificationSettings {
  id: string; // 'global'
  masterEnabled: boolean;
  smsEnabled: boolean;
  whatsappEnabled: boolean;
  gatewayProvider: GatewayProviderType;
  senderId?: string;
  whatsappNumber?: string;
  eventConfigs: Record<NotificationEventType, EventNotificationConfig>;
  templates: NotificationTemplate[];
  updatedAt?: string;
  updatedBy?: string;
}

export interface NotificationLog {
  id: string;
  eventId: string;
  eventType: NotificationEventType;
  channel: NotificationDeliveryChannel;
  recipientPhone: string;
  recipientName: string;
  customerId?: string;
  relatedEntityId?: string;
  message: string;
  templateId?: string;
  status: NotificationDeliveryStatus;
  provider: string;
  providerMessageId?: string;
  error?: string;
  retryCount: number;
  createdAt: string;
  sentAt?: string;
  deliveredAt?: string;
  metadata?: {
    orderId?: string;
    amount?: number;
    technicianName?: string;
    scheduledDate?: string;
    planName?: string;
    ticketId?: string;
    [key: string]: any;
  };
}

export interface SendNotificationParams {
  eventType: NotificationEventType;
  eventId: string;
  recipientPhone: string;
  recipientName: string;
  customerId?: string;
  relatedEntityId?: string;
  variables?: Record<string, string | number>;
  customMessage?: string;
  forcedChannel?: NotificationChannel;
  forceSend?: boolean;
  customerPreferences?: {
    sms?: boolean;
    whatsapp?: boolean;
    optOutAll?: boolean;
  };
}

export interface SendTestNotificationParams {
  channel: NotificationDeliveryChannel;
  recipientPhone: string;
  recipientName?: string;
  templateId?: string;
  eventType?: NotificationEventType;
  customMessage?: string;
  variables?: Record<string, string | number>;
}



