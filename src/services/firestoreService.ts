import { 
  collection, 
  doc, 
  getDocs, 
  getDoc, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  orderBy, 
  where,
  onSnapshot,
  writeBatch,
  deleteField,
  Unsubscribe
} from 'firebase/firestore';
import { 
  ref, 
  uploadBytes, 
  getDownloadURL,
  uploadString,
  deleteObject
} from 'firebase/storage';
import { db, storage, auth, firebaseConfig, isFirebaseConfigured } from '../lib/firebase';
import { onAuthStateChanged, onIdTokenChanged } from 'firebase/auth';
import { 
  Product, 
  ServiceItem, 
  Category,
  Brand,
  Order, 
  Customer, 
  CustomerActivity,
  CustomerAccountStatus,
  Technician,
  TechnicianStatus,
  OrderStatus,
  ProductCategory,
  Payment, 
  Expense,
  ExpenseCategory,
  ExpensePaymentMode,
  Supplier,
  Purchase,
  PurchaseItem,
  StockTransaction,
  StockTransactionType,
  ServiceComplaintRequest,
  CompanySettings,
  AMCPlan,
  AMCSubscription,
  AMCVisit,
  AMCSubscriptionStatus,
  AMCVisitStatus,
  AMCVisitType,
  AMCPaymentStatus
} from '../types';
import { 
  INITIAL_SETTINGS,
  INITIAL_TECHNICIANS,
  INITIAL_ORDERS
} from '../data/mockData';
import { 
  RAW_PRAMA_CCTV_MASTER_DEFINITIONS, 
  RAW_CP_PLUS_2_4_MP_VARIANTS,
  RAW_CCTV_FORM_FACTOR_CATALOG,
  RAW_IP_CAMERA_CATALOG,
  RAW_WIFI_CAMERA_CATALOG,
  RAW_PTZ_CAMERA_CATALOG,
  ALL_CCTV_CAMERA_CATALOG
} from '../data/cctvCatalogPresets';
import { ALL_HDD_CATALOG } from '../data/hddCatalogPresets';
import { CANONICAL_WIRE_CATALOG, findWireInLiveProducts, isWireProduct } from '../data/wireCatalogPresets';
export { CANONICAL_WIRE_CATALOG, findWireInLiveProducts, isWireProduct };
import { 
  CANONICAL_POE_PRESETS, 
  findPoeInLiveProducts, 
  isPoeProduct, 
  extractPoeChannels, 
  type PoeCatalogItemDefinition 
} from '../data/poeCatalogPresets';
export { CANONICAL_POE_PRESETS, findPoeInLiveProducts, isPoeProduct, extractPoeChannels, type PoeCatalogItemDefinition };
import { CANONICAL_NVR_PRESETS } from '../data/recorderCatalogPresets';
import { 
  isRecorderProduct, 
  classifyRecorderType, 
  getRecorderBrand, 
  extractRecorderChannels 
} from '../utils/recorderClassifier';
import { RAW_YASHICOM_AUDIO_DOOR_PHONE_MASTER_DEFINITIONS } from '../data/homeSecurityPresets';
import { sanitizeFirestoreTimestamps, parseAnyDate } from '../utils/dateUtils';
import { sanitizeForFirestore } from './adminManagementService';
import { calculateCostProfitPricing, getInitialCostAndProfit, CostProfitPricing } from '../utils/pricingUtils';
export { calculateCostProfitPricing, getInitialCostAndProfit, type CostProfitPricing };
import { 
  filterOutDeletedOrders, 
  isOrderDeleted, 
  isOrdersSeedInitialized, 
  markOrdersSeedInitialized 
} from './deletedOrdersStore';

// Shared Firestore Collections
export const COLLECTIONS = {
  PRODUCTS: 'products',
  SERVICES: 'services',
  CATEGORIES: 'categories',
  BRANDS: 'brands',
  ORDERS: 'orders',
  CUSTOMERS: 'customers',
  CUSTOMER_ACTIVITY: 'customer_activity',
  AMC_PLANS: 'amc_plans',
  AMC_SUBSCRIPTIONS: 'amc_subscriptions',
  AMC_VISITS: 'amc_visits',
  TECHNICIANS: 'technicians',
  COMPLAINTS: 'complaints',
  PAYMENTS: 'payments',
  EXPENSES: 'expenses',
  SUPPLIERS: 'suppliers',
  PURCHASES: 'purchases',
  STOCK_TRANSACTIONS: 'stock_transactions',
  APP_SETTINGS: 'app_settings',
  SETTINGS: 'settings' // Alias for backward compatibility
};

// Initial Categories Seed Data
export const INITIAL_CATEGORIES: Category[] = [
  {
    categoryId: 'cat-cctv',
    name: 'CCTV',
    icon: 'Camera',
    description: 'High-definition IP, PTZ, Dome & Wireless Surveillance Cameras',
    sortOrder: 1,
    active: true
  },
  {
    categoryId: 'cat-doorlock',
    name: 'Door Lock',
    icon: 'Lock',
    description: 'Biometric, PIN, RFID & Smart WiFi Digital Door Locks',
    sortOrder: 2,
    active: true
  },
  {
    categoryId: 'cat-security',
    name: 'Home Security',
    icon: 'Shield',
    description: 'Video Door Phones, Alarm Panels, Motion Sensors & Intercoms',
    sortOrder: 3,
    active: true
  },
  {
    categoryId: 'cat-automation',
    name: 'Home Automation',
    icon: 'Cpu',
    description: 'Smart Touch Panels, Curtains, Lighting & Home Theater Control',
    sortOrder: 4,
    active: true
  },
  {
    categoryId: 'cat-gate',
    name: 'Motorized Gate',
    icon: 'DoorOpen',
    description: 'Automatic Sliding & Swing Gate Motors & Boom Barriers',
    sortOrder: 5,
    active: true
  }
];

// ----------------------------------------------------
// 1. PRODUCT NORMALIZATION & SERIALIZATION
// ----------------------------------------------------

export const formatProductToFirestore = (p: Partial<Product>): Record<string, any> => {
  const now = new Date().toISOString();
  const gstRate = Number(p.gstRate ?? p.gstPercent ?? 18);

  // Authoritative Cost + Profit calculation:
  // Canonical fields: productCost, profitAmount, gstAmount, finalCustomerPrice
  // GST is 18% of profitAmount ONLY.
  // finalCustomerPrice = productCost + profitAmount + gstAmount.
  let pricing: CostProfitPricing;
  if (p.productCost !== undefined && p.profitAmount !== undefined && !isNaN(Number(p.productCost)) && !isNaN(Number(p.profitAmount))) {
    const cost = Math.max(0, Math.round(Number(p.productCost) * 100) / 100);
    const profit = Math.max(0, Math.round(Number(p.profitAmount) * 100) / 100);
    const calculatedGst = Number(((profit * gstRate) / 100).toFixed(2));
    const calculatedFinal = Number((cost + profit + calculatedGst).toFixed(2));
    const finalCustomerPrice = (p.finalCustomerPrice !== undefined && !isNaN(Number(p.finalCustomerPrice)) && Number(p.finalCustomerPrice) > 0)
      ? Number(p.finalCustomerPrice)
      : calculatedFinal;
    const gstAmt = p.gstAmount !== undefined && !isNaN(Number(p.gstAmount))
      ? Number(p.gstAmount)
      : calculatedGst;

    pricing = {
      productCost: cost,
      profitAmount: profit,
      gstRate,
      gstAmount: gstAmt,
      finalCustomerPrice
    };
  } else if (p.finalCustomerPrice !== undefined && Number(p.finalCustomerPrice) > 0) {
    const finalPrice = Number(p.finalCustomerPrice);
    const cost = p.productCost !== undefined && !isNaN(Number(p.productCost)) ? Number(p.productCost) : finalPrice;
    const profit = p.profitAmount !== undefined && !isNaN(Number(p.profitAmount)) 
      ? Number(p.profitAmount) 
      : (finalPrice > cost ? Math.round(((finalPrice - cost) / (1 + gstRate / 100)) * 100) / 100 : 0);
    const gstAmt = p.gstAmount !== undefined && !isNaN(Number(p.gstAmount)) ? Number(p.gstAmount) : Number(((profit * gstRate) / 100).toFixed(2));
    pricing = {
      productCost: cost,
      profitAmount: profit,
      gstRate,
      gstAmount: gstAmt,
      finalCustomerPrice: finalPrice
    };
  } else {
    pricing = getInitialCostAndProfit(p);
  }

  const id = p.productId || p.id || `PRD-${Date.now()}`;
  const categoryStr = p.category || p.categoryName || 'CCTV';

  let categoryId = p.categoryId;
  if (!categoryId) {
    if (categoryStr === 'CCTV') categoryId = 'cat-cctv';
    else if (categoryStr === 'Door Lock') categoryId = 'cat-doorlock';
    else if (categoryStr === 'Home Security') categoryId = 'cat-security';
    else if (categoryStr === 'Home Automation') categoryId = 'cat-automation';
    else if (categoryStr === 'Motorized Gate') categoryId = 'cat-gate';
    else categoryId = 'cat-general';
  }

  // Canonical productType & subCategory mapping
  let canonicalProductType = (p.productType || p.cameraType || '').trim();
  let canonicalSubCategory = (p.subCategory || p.productType || p.cameraType || '').trim();

  // Deduce or preserve itemType
  let rawItemType = (p.itemType || '').trim().toUpperCase();
  if (rawItemType === 'DVR' || rawItemType === 'NVR' || rawItemType === 'RECORDER') {
    rawItemType = 'DVR_NVR';
  }
  if (rawItemType === 'WIRE' || (p as any).wireType) {
    rawItemType = 'WIRE';
  }
  if (!rawItemType && (categoryStr === 'CCTV' || isDvrProduct(p) || isWireProduct(p as Product))) {
    const textToCheck = `${p.productName || ''} ${p.name || ''} ${p.model || ''} ${canonicalProductType} ${canonicalSubCategory} ${p.variant || ''}`.toUpperCase();
    if (textToCheck.includes('DVR') || textToCheck.includes('NVR') || textToCheck.includes('RECORDER')) rawItemType = 'DVR_NVR';
    else if (textToCheck.includes('HARD DISK') || textToCheck.includes('HDD') || textToCheck.includes('STORAGE') || textToCheck.includes('SURVEILLANCE HARD')) rawItemType = 'STORAGE';
    else if (textToCheck.includes('SMPS') || textToCheck.includes('POWER SUPPLY') || textToCheck.includes('ADAPTER')) rawItemType = 'POWER_SUPPLY';
    else if (textToCheck.includes('WIRE')) rawItemType = 'WIRE';
    else if (textToCheck.includes('CABLE') || textToCheck.includes('CAT6') || textToCheck.includes('3+1')) rawItemType = 'CABLE';
    else if (textToCheck.includes('BNC') || textToCheck.includes('DC CONNECTOR') || textToCheck.includes('CONNECTOR')) rawItemType = 'CONNECTOR';
    else if (textToCheck.includes('PVC') || textToCheck.includes('JUNCTION BOX') || textToCheck.includes('CAMERA BOX')) rawItemType = 'PVC_BOX';
    else if (textToCheck.includes('RACK') || textToCheck.includes('2U') || textToCheck.includes('4U') || textToCheck.includes('6U')) rawItemType = 'RACK';
    else if (textToCheck.includes('INSTALLATION') || textToCheck.includes('LABOR') || textToCheck.includes('FITTING')) rawItemType = 'INSTALLATION';
    else rawItemType = 'CAMERA';
  }
  if (isDvrProduct(p)) {
    rawItemType = 'DVR_NVR';
  }
  if (isWireProduct(p as Product) && rawItemType !== 'CABLE') {
    rawItemType = 'WIRE';
  }

  if (categoryStr === 'CCTV') {
    if (rawItemType === 'CAMERA') {
      const cctvType = (p.productType || p.subCategory || p.cameraType || '').trim();
      canonicalProductType = cctvType;
      canonicalSubCategory = cctvType;
    } else {
      if (!canonicalSubCategory) canonicalSubCategory = rawItemType;
      if (!canonicalProductType) canonicalProductType = rawItemType;
    }
  } else {
    if (!canonicalSubCategory) canonicalSubCategory = p.variant || 'General';
    if (!canonicalProductType) canonicalProductType = canonicalSubCategory;
  }

  // Deduce or preserve unitType
  let unitType = (p.unitType || '').trim();
  if (!unitType) {
    if (rawItemType === 'CABLE' || rawItemType === 'WIRE') unitType = 'Per Meter';
    else if (rawItemType === 'INSTALLATION') unitType = 'Per Camera';
    else if (rawItemType === 'DVR_NVR' || rawItemType === 'STORAGE' || rawItemType === 'POWER_SUPPLY' || rawItemType === 'RACK') unitType = 'Per Unit';
    else unitType = 'Per Piece';
  }

  const isCpPlusWiFiCamera =
    (String(p.brand || '').toLowerCase().includes('cp') || id.includes('cpplus')) &&
    (String(p.cameraType || p.productType || p.subCategory || categoryStr || '').toLowerCase().includes('wifi') ||
     id.includes('wifi') ||
     String(p.name || p.productName || '').toLowerCase().includes('wifi') ||
     String(p.name || p.productName || '').toLowerCase().includes('ezykam'));

  let formattedModel = p.model || id;
  let formattedSku = p.sku || p.model || id;
  let formattedResolution = p.resolution || '';

  if (isCpPlusWiFiCamera) {
    if (id === 'cpplus-wifi-camera-2mp-pt' || formattedResolution.includes('2') || formattedModel.includes('E28') || formattedModel.includes('E25')) {
      formattedResolution = '2 MP';
      formattedModel = 'CP-E28Q';
      formattedSku = 'CP-E28Q';
    } else if (id === 'cpplus-wifi-camera-3mp-pt' || formattedResolution.includes('3') || formattedModel.includes('P34') || formattedModel.includes('E35')) {
      formattedResolution = '3 MP';
      formattedModel = 'CP-P34Q';
      formattedSku = 'CP-P34Q';
    } else if (id === 'cpplus-wifi-camera-4mp-outdoor' || formattedResolution.includes('4') || formattedModel.includes('243') || formattedModel.includes('V32')) {
      formattedResolution = '4 MP';
      formattedModel = 'CP-243Q';
      formattedSku = 'CP-243Q';
    }
  }

  let formattedName = p.productName || p.name || 'Smart Device';
  if (isCpPlusWiFiCamera) {
    if (formattedResolution === '3 MP') {
      formattedName = formattedName.replace(/E28Q/gi, 'P34Q').replace(/E35A/gi, 'P34Q');
    } else if (formattedResolution === '4 MP') {
      formattedName = formattedName.replace(/E28Q/gi, '243Q').replace(/V32G/gi, '243Q');
    } else if (formattedResolution === '2 MP') {
      formattedName = formattedName.replace(/E25A/gi, 'E28Q');
    }
  }

  return {
    id: id,
    productId: id,
    itemType: rawItemType || 'CAMERA',
    categoryId: categoryId,
    category: categoryStr,
    categoryName: categoryStr,
    productType: canonicalProductType,
    subCategory: canonicalSubCategory,
    cameraType: canonicalProductType,
    resolution: formattedResolution,
    indoorOutdoor: p.indoorOutdoor || '',
    cameraStyle: p.cameraStyle || '',
    brandId: p.brandId || '',
    brand: p.brand || '',
    name: formattedName,
    productName: formattedName,
    model: formattedModel,
    variant: p.variant || '',
    description: p.description || '',
    specification: p.specifications || p.specification || '',
    specifications: p.specifications || p.specification || '',
    // Canonical Cost + Profit pricing fields
    productCost: pricing.productCost,
    profitAmount: pricing.profitAmount,
    gstRate: pricing.gstRate,
    gstPercent: pricing.gstRate,
    gstAmount: pricing.gstAmount,
    finalCustomerPrice: pricing.finalCustomerPrice,
    // Backwards compatibility fields for existing consumers
    price: pricing.finalCustomerPrice,
    basePrice: pricing.productCost + pricing.profitAmount,
    finalPrice: pricing.finalCustomerPrice,
    unitType: unitType,
    imageUrl: p.imageUrl || '',
    imageUpdatedAt: p.imageUpdatedAt || (p.imageUrl ? (p.updatedAt || now) : ''),
    capacity: p.capacity || '',
    hddType: p.hddType || '',
    wireType: (p as any).wireType || '',
    channels: (p as any).channels || (isDvrProduct(p) ? extractDvrChannels(p) : '') || '',
    hasMissingImage: !p.imageUrl || p.imageUrl.trim() === '' || p.imageUrl.includes('placeholder') || p.imageUrl.includes('missing'),
    active: p.active !== undefined ? p.active : (p.isActive !== undefined ? p.isActive : true),
    isActive: p.active !== undefined ? p.active : (p.isActive !== undefined ? p.isActive : true),
    sortOrder: p.sortOrder ?? 0,
    stock: p.stock !== undefined ? Number(p.stock) : (p.currentStock !== undefined ? Number(p.currentStock) : 15),
    currentStock: p.stock !== undefined ? Number(p.stock) : (p.currentStock !== undefined ? Number(p.currentStock) : 15),
    minStockLevel: Number(p.minStockLevel ?? 5),
    purchasePrice: p.purchasePrice !== undefined ? Number(p.purchasePrice) : pricing.productCost,
    sellingPrice: pricing.finalCustomerPrice,
    sku: formattedSku || p.sku || p.model || id,
    serialNumbers: Array.isArray(p.serialNumbers) ? p.serialNumbers : [],
    stockStatus: p.stockStatus || (
      (p.stock ?? p.currentStock ?? 15) <= 0 ? 'Out of Stock' :
      (p.stock ?? p.currentStock ?? 15) <= (p.minStockLevel ?? 5) ? 'Low Stock' : 'In Stock'
    ),
    createdAt: p.createdAt || now,
    updatedAt: now
  };
};

export const normalizeProductFromFirestore = (docData: any, docId: string): Product => {
  const id = docData.productId || docId;
  const gstRate = Number(docData.gstRate ?? docData.gstPercent ?? 18);
  const active = docData.active !== undefined ? docData.active : (docData.isActive !== undefined ? docData.isActive : true);
  const category = docData.category || docData.categoryName || 'CCTV';

  // 1. Authoritative Live Firestore Customer Price:
  // Must strictly PREFER docData.finalCustomerPrice as the ONLY master source!
  let liveCustomerPrice: number | undefined = undefined;
  if (docData.finalCustomerPrice !== undefined && docData.finalCustomerPrice !== null && !isNaN(Number(docData.finalCustomerPrice)) && Number(docData.finalCustomerPrice) > 0) {
    liveCustomerPrice = Number(docData.finalCustomerPrice);
  } else if (docData.finalPrice !== undefined && docData.finalPrice !== null && !isNaN(Number(docData.finalPrice)) && Number(docData.finalPrice) > 0) {
    liveCustomerPrice = Number(docData.finalPrice);
  } else if (docData.price !== undefined && docData.price !== null && !isNaN(Number(docData.price)) && Number(docData.price) > 0) {
    liveCustomerPrice = Number(docData.price);
  }

  const finalCustomerPrice = liveCustomerPrice !== undefined ? liveCustomerPrice : 0;
  const productCost = docData.productCost !== undefined && !isNaN(Number(docData.productCost))
    ? Number(docData.productCost)
    : finalCustomerPrice;
  const profitAmount = docData.profitAmount !== undefined && !isNaN(Number(docData.profitAmount))
    ? Number(docData.profitAmount)
    : (docData.finalCustomerPrice && docData.productCost && Number(docData.finalCustomerPrice) > Number(docData.productCost)
        ? Math.round(((Number(docData.finalCustomerPrice) - Number(docData.productCost)) / (1 + gstRate / 100)) * 100) / 100
        : 0);
  const gstAmount = docData.gstAmount !== undefined && !isNaN(Number(docData.gstAmount))
    ? Number(docData.gstAmount)
    : Number(((profitAmount * gstRate) / 100).toFixed(2));
  const basePrice = (docData.productCost !== undefined && docData.profitAmount !== undefined)
    ? productCost + profitAmount
    : Number(docData.basePrice ?? finalCustomerPrice);

  const rawProductType = typeof docData.productType === 'string' ? docData.productType.trim() : '';
  const rawSubCategory = typeof docData.subCategory === 'string' ? docData.subCategory.trim() : '';

  let productType = rawProductType;
  let subCategory = rawSubCategory;

  // If productType is missing but subCategory matches one of the canonical 4 types
  if (!productType && (rawSubCategory === 'HD Camera' || rawSubCategory === 'IP Camera' || rawSubCategory === 'WiFi Camera' || rawSubCategory === 'PTZ Camera')) {
    productType = rawSubCategory;
  }

  // Deduce itemType if missing
  let itemType = docData.itemType ? String(docData.itemType).trim().toUpperCase() : '';
  if (itemType === 'DVR' || itemType === 'NVR' || itemType === 'RECORDER') {
    itemType = 'DVR_NVR';
  }
  if (itemType === 'WIRE' || docData.wireType) {
    itemType = 'WIRE';
  }
  const isDvr = isDvrProduct(docData) || itemType === 'DVR_NVR';
  if (isDvr) {
    itemType = 'DVR_NVR';
    if (!productType) productType = 'DVR';
    if (!subCategory) subCategory = 'DVR';
  } else if (!itemType && category === 'CCTV') {
    const textToCheck = `${docData.productName || ''} ${docData.name || ''} ${docData.model || ''} ${productType} ${subCategory} ${docData.variant || ''}`.toUpperCase();
    if (textToCheck.includes('DVR') || textToCheck.includes('NVR') || textToCheck.includes('RECORDER')) itemType = 'DVR_NVR';
    else if (textToCheck.includes('HARD DISK') || textToCheck.includes('HDD') || textToCheck.includes('STORAGE') || textToCheck.includes('SURVEILLANCE HARD')) itemType = 'STORAGE';
    else if (textToCheck.includes('SMPS') || textToCheck.includes('POWER SUPPLY') || textToCheck.includes('ADAPTER')) itemType = 'POWER_SUPPLY';
    else if (textToCheck.includes('WIRE')) itemType = 'WIRE';
    else if (textToCheck.includes('CABLE') || textToCheck.includes('CAT6') || textToCheck.includes('3+1')) itemType = 'CABLE';
    else if (textToCheck.includes('BNC') || textToCheck.includes('DC CONNECTOR') || textToCheck.includes('CONNECTOR')) itemType = 'CONNECTOR';
    else if (textToCheck.includes('PVC') || textToCheck.includes('JUNCTION BOX') || textToCheck.includes('CAMERA BOX')) itemType = 'PVC_BOX';
    else if (textToCheck.includes('RACK') || textToCheck.includes('2U') || textToCheck.includes('4U') || textToCheck.includes('6U')) itemType = 'RACK';
    else if (textToCheck.includes('INSTALLATION') || textToCheck.includes('LABOR') || textToCheck.includes('FITTING')) itemType = 'INSTALLATION';
    else itemType = 'CAMERA';
  }

  // Deduce unitType if missing
  let unitType = docData.unitType ? String(docData.unitType).trim() : '';
  if (!unitType) {
    if (itemType === 'CABLE' || itemType === 'WIRE') unitType = 'Per Meter';
    else if (itemType === 'INSTALLATION') unitType = 'Per Camera';
    else if (itemType === 'DVR_NVR' || itemType === 'STORAGE' || itemType === 'POWER_SUPPLY' || itemType === 'RACK') unitType = 'Per Unit';
    else unitType = 'Per Piece';
  }

  let normalizedBrand = docData.brand || docData.brandName || '';
  if (isDvr && (!normalizedBrand || normalizedBrand.toLowerCase() === 'proteq')) {
    normalizedBrand = extractDvrBrand(docData);
  }

  const normalizedCategory = isDvr ? 'CCTV' : category;
  const normalizedChannels = docData.channels || (isDvr ? extractDvrChannels(docData) : '') || '';
  const categoryId = docData.categoryId || (isDvr || normalizedCategory === 'CCTV' ? 'cat-cctv' : `cat-${String(normalizedCategory).toLowerCase().replace(/\s+/g, '')}`);

  // CP Plus WiFi Cameras Canonical Model & Resolution Normalization:
  // 2 MP = E28Q (CP-E28Q)
  // 3 MP = P34Q (CP-P34Q)
  // 4 MP = 243Q (CP-243Q)
  const isCpPlus = normalizedBrand.toLowerCase().includes('cp') || id.includes('cpplus');
  const isCpPlusWiFiCamera =
    isCpPlus &&
    (String(productType || subCategory || docData.cameraType || docData.category || '').toLowerCase().includes('wifi') ||
     id.includes('wifi') ||
     String(docData.name || docData.productName || '').toLowerCase().includes('wifi') ||
     String(docData.name || docData.productName || '').toLowerCase().includes('ezykam'));

  let normalizedModel = docData.model || '';
  let normalizedSku = docData.sku || '';
  let normalizedResolution = docData.resolution || '';

  if (isCpPlusWiFiCamera) {
    if (!normalizedResolution) {
      if (id === 'cpplus-wifi-camera-2mp-pt') normalizedResolution = '2 MP';
      else if (id === 'cpplus-wifi-camera-3mp-pt') normalizedResolution = '3 MP';
      else if (id === 'cpplus-wifi-camera-4mp-outdoor') normalizedResolution = '4 MP';
    }
    if (!normalizedModel) {
      if (id === 'cpplus-wifi-camera-2mp-pt' || normalizedResolution.includes('2')) normalizedModel = 'CP-E28Q';
      else if (id === 'cpplus-wifi-camera-3mp-pt' || normalizedResolution.includes('3')) normalizedModel = 'CP-P34Q';
      else if (id === 'cpplus-wifi-camera-4mp-outdoor' || normalizedResolution.includes('4')) normalizedModel = 'CP-243Q';
      else normalizedModel = id;
    }
    if (!normalizedSku) {
      normalizedSku = normalizedModel;
    }
  } else {
    if (!normalizedModel) normalizedModel = id;
    if (!normalizedSku) normalizedSku = normalizedModel;
  }

  let normalizedName = docData.productName || docData.name || 'Smart Device';
  if (isCpPlusWiFiCamera) {
    if (normalizedResolution === '3 MP') {
      normalizedName = normalizedName.replace(/E28Q/gi, 'P34Q').replace(/E35A/gi, 'P34Q');
    } else if (normalizedResolution === '4 MP') {
      normalizedName = normalizedName.replace(/E28Q/gi, '243Q').replace(/V32G/gi, '243Q');
    } else if (normalizedResolution === '2 MP') {
      normalizedName = normalizedName.replace(/E25A/gi, 'E28Q');
    }
  }

  const rawStock = docData.stock !== undefined ? Number(docData.stock) : (docData.currentStock !== undefined ? Number(docData.currentStock) : 15);
  const stock = isNaN(rawStock) ? 0 : rawStock;
  const minStockLevel = Number(docData.minStockLevel ?? 5);
  const purchasePrice = docData.purchasePrice !== undefined ? Number(docData.purchasePrice) : productCost;
  const sellingPrice = docData.sellingPrice !== undefined ? Number(docData.sellingPrice) : finalCustomerPrice;
  const sku = normalizedSku;

  let stockStatus: 'In Stock' | 'Low Stock' | 'Out of Stock' = docData.stockStatus;
  if (!stockStatus) {
    if (stock <= 0) stockStatus = 'Out of Stock';
    else if (stock <= minStockLevel) stockStatus = 'Low Stock';
    else stockStatus = 'In Stock';
  }

  return {
    id: id,
    productId: id,
    itemType: itemType || 'CAMERA',
    category: normalizedCategory,
    categoryName: normalizedCategory,
    categoryId: categoryId,
    productType: productType || '',
    subCategory: subCategory || '',
    cameraType: productType || subCategory || '',
    resolution: normalizedResolution,
    indoorOutdoor: docData.indoorOutdoor || '',
    cameraStyle: docData.cameraStyle || '',
    brandId: docData.brandId || '',
    brand: normalizedBrand,
    name: normalizedName,
    productName: normalizedName,
    model: normalizedModel,
    variant: docData.variant || '',
    specification: docData.specifications || docData.specification || '',
    specifications: docData.specifications || docData.specification || '',
    productCost: productCost,
    profitAmount: profitAmount,
    price: finalCustomerPrice,
    basePrice: basePrice,
    unitType: unitType,
    gstRate: gstRate,
    gstPercent: gstRate,
    gstAmount: gstAmount,
    finalPrice: finalCustomerPrice,
    finalCustomerPrice: finalCustomerPrice,
    imageUrl: docData.imageUrl || '',
    imageUpdatedAt: docData.imageUpdatedAt || '',
    capacity: docData.capacity || '',
    hddType: docData.hddType || '',
    wireType: docData.wireType || '',
    channels: normalizedChannels,
    hasMissingImage: !docData.imageUrl || String(docData.imageUrl).trim() === '' || String(docData.imageUrl).includes('placeholder'),
    description: docData.description || '',
    active: active,
    isActive: active,
    sortOrder: docData.sortOrder ?? 0,
    stock: stock,
    currentStock: stock,
    minStockLevel: minStockLevel,
    purchasePrice: purchasePrice,
    sellingPrice: sellingPrice,
    sku: sku,
    serialNumbers: Array.isArray(docData.serialNumbers) ? docData.serialNumbers : [],
    stockStatus: stockStatus,
    createdAt: docData.createdAt || new Date().toISOString(),
    updatedAt: docData.updatedAt || docData.createdAt || new Date().toISOString()
  };
};

// ----------------------------------------------------
// 2. SERVICES NORMALIZATION & SERIALIZATION
// ----------------------------------------------------

export const formatServiceToFirestore = (s: Partial<ServiceItem>): Record<string, any> => {
  const now = new Date().toISOString();
  const base = Number(s.basePrice ?? s.pricePerUnit ?? s.servicePrice ?? s.price ?? 0);
  const gst = Number(s.gstRate ?? s.gstPercent ?? 18);
  const gstAmount = Math.round((base * gst) / 100);
  const final = Number(s.finalCustomerPrice ?? s.finalPrice ?? Math.round(base + gstAmount));
  const id = s.serviceId || s.id || `SRV-${Date.now()}`;
  const categoryStr = s.category || s.categoryName || 'CCTV';

  let categoryId = s.categoryId;
  if (!categoryId) {
    if (categoryStr === 'CCTV') categoryId = 'cat-cctv';
    else if (categoryStr === 'Door Lock') categoryId = 'cat-doorlock';
    else if (categoryStr === 'Home Security') categoryId = 'cat-security';
    else if (categoryStr === 'Home Automation') categoryId = 'cat-automation';
    else if (categoryStr === 'Motorized Gate') categoryId = 'cat-gate';
    else categoryId = 'cat-general';
  }

  const brandName = (s.brand || 'Universal').trim();
  const brandId = s.brandId || (brandName ? `brand-${brandName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}` : 'brand-universal');
  const variant = (s.variant || 'Standard Check-up').trim();
  const imageUrl = (s.imageUrl || '').trim();

  return {
    serviceId: id,
    id: id,
    categoryId: categoryId,
    category: categoryStr,
    categoryName: categoryStr,
    brand: brandName,
    brandId: brandId,
    variant: variant,
    variants: Array.isArray(s.variants) && s.variants.length > 0 ? s.variants : [variant],
    serviceName: s.serviceName || s.name || 'Service Check-Up',
    name: s.serviceName || s.name || 'Service Check-Up',
    unitType: s.unitType || 'Per Visit',
    basePrice: base,
    pricePerUnit: base,
    servicePrice: base,
    price: base,
    gstRate: gst,
    gstPercent: gst,
    gstAmount: gstAmount,
    finalPrice: final,
    finalCustomerPrice: final,
    imageUrl: imageUrl,
    hasMissingImage: !imageUrl || imageUrl.includes('placeholder') || imageUrl.includes('missing'),
    description: s.description || 'Technician inspection and check-up charge only.',
    active: s.active !== undefined ? s.active : (s.isActive !== undefined ? s.isActive : true),
    isActive: s.active !== undefined ? s.active : (s.isActive !== undefined ? s.isActive : true),
    estimatedDuration: s.estimatedDuration || '30 - 45 mins',
    isComplaintService: s.isComplaintService ?? true,
    createdAt: s.createdAt || now,
    updatedAt: now
  };
};

export const normalizeServiceFromFirestore = (docData: any, docId: string): ServiceItem => {
  const id = docData.serviceId || docData.id || docId;
  const base = Number(docData.basePrice ?? docData.pricePerUnit ?? docData.servicePrice ?? docData.price ?? 0);
  const gst = Number(docData.gstRate ?? docData.gstPercent ?? 18);
  const gstAmount = Number(docData.gstAmount ?? Math.round((base * gst) / 100));
  const final = Number(docData.finalCustomerPrice ?? docData.finalPrice ?? Math.round(base + gstAmount));
  const active = docData.active !== undefined ? docData.active : (docData.isActive !== undefined ? docData.isActive : true);
  const brand = docData.brand || 'Universal';
  const brandId = docData.brandId || `brand-${brand.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  const variant = docData.variant || 'Standard Check-up';
  const imageUrl = docData.imageUrl || '';

  return {
    id: id,
    serviceId: id,
    category: docData.category || docData.categoryName || 'CCTV',
    categoryName: docData.category || docData.categoryName || 'CCTV',
    categoryId: docData.categoryId || `cat-${String(docData.category).toLowerCase().replace(/\s+/g, '')}`,
    brand: brand,
    brandId: brandId,
    variant: variant,
    variants: Array.isArray(docData.variants) ? docData.variants : [variant],
    serviceName: docData.serviceName || docData.name || 'Service Check-Up',
    name: docData.serviceName || docData.name || 'Service Check-Up',
    unitType: docData.unitType || 'Per Visit',
    basePrice: base,
    pricePerUnit: base,
    servicePrice: base,
    price: base,
    gstRate: gst,
    gstPercent: gst,
    gstAmount: gstAmount,
    finalPrice: final,
    finalCustomerPrice: final,
    imageUrl: imageUrl,
    hasMissingImage: !imageUrl || imageUrl.includes('placeholder') || imageUrl.includes('missing'),
    description: docData.description || 'Technician inspection and check-up charge only.',
    active: active,
    isActive: active,
    estimatedDuration: docData.estimatedDuration || '30 - 45 mins',
    isComplaintService: docData.isComplaintService ?? true,
    createdAt: docData.createdAt || new Date().toISOString(),
    updatedAt: docData.updatedAt || docData.createdAt || new Date().toISOString()
  };
};

// ----------------------------------------------------
// 2.1 CUSTOMERS & CUSTOMER ACTIVITY NORMALIZATION
// ----------------------------------------------------

export function parseFirestoreTimestamp(val: any): string {
  if (val === null || val === undefined || val === '') return '';
  const d = parseAnyDate(val);
  if (d) return d.toISOString();
  return typeof val === 'string' ? val : '';
}

export function normalizeCustomerFromFirestore(docData: any, docId: string): Customer {
  const canonicalId = (docData?.uid || docData?.userId || docData?.id || docId || '').trim();
  const rawPhone = String(docData?.phoneNumber || docData?.phone || '').trim();
  const rawName = String(docData?.fullName || docData?.name || docData?.displayName || '').trim();
  const displayName = rawName || (rawPhone ? `Customer (${rawPhone})` : `Customer ${canonicalId.slice(0, 8)}`);

  const rawStatus = String(docData?.accountStatus || docData?.status || 'Active').trim();
  let normalizedStatus: CustomerAccountStatus = 'Active';
  if (rawStatus.toUpperCase() === 'BLOCKED') {
    normalizedStatus = 'Blocked';
  } else if (rawStatus.toUpperCase() === 'INACTIVE' || rawStatus === 'false') {
    normalizedStatus = 'Inactive';
  } else {
    normalizedStatus = 'Active';
  }

  const createdAt = parseFirestoreTimestamp(docData?.createdAt || docData?.registeredDate || docData?.joinedDate) || new Date().toISOString();
  const updatedAt = parseFirestoreTimestamp(docData?.updatedAt) || createdAt;
  const lastLoginAt = parseFirestoreTimestamp(docData?.lastLoginAt);
  const lastActiveAt = parseFirestoreTimestamp(docData?.lastActiveAt) || lastLoginAt;

  // Extract address info
  const primaryAddress = String(docData?.address || docData?.serviceAddress || docData?.fullAddress || '').trim();
  const city = String(docData?.city || '').trim();
  const state = String(docData?.state || '').trim();
  const pincode = String(docData?.pincode || docData?.pinCode || docData?.postalCode || '').trim();

  // Normalize addresses array if available
  let addresses = Array.isArray(docData?.addresses) ? docData.addresses : [];
  if (addresses.length === 0 && primaryAddress) {
    addresses = [{
      id: 'addr-primary',
      address: primaryAddress,
      city: city || 'Bengaluru',
      state: state || 'Karnataka',
      pincode: pincode,
      type: 'Primary',
      isDefault: true
    }];
  }

  return {
    id: canonicalId,
    uid: canonicalId,
    userId: canonicalId,
    name: displayName,
    fullName: rawName,
    phone: rawPhone,
    phoneNumber: rawPhone,
    email: String(docData?.email || '').trim(),
    address: primaryAddress,
    city: city || (primaryAddress ? 'Bengaluru' : ''),
    state: state || (primaryAddress ? 'Karnataka' : ''),
    pincode: pincode,
    addresses: addresses,
    totalOrders: Number(docData?.totalOrders || docData?.ordersCount || 0),
    totalSpent: Number(docData?.totalSpent || docData?.lifetimeSpend || 0),
    status: normalizedStatus,
    accountStatus: normalizedStatus,
    registeredDate: createdAt,
    createdAt: createdAt,
    updatedAt: updatedAt,
    lastLoginAt: lastLoginAt,
    lastActiveAt: lastActiveAt,
    appVersion: String(docData?.appVersion || docData?.version || '').trim(),
    devicePlatform: (docData?.devicePlatform || docData?.platform || 'Android') as any,
    loginRegion: String(docData?.loginRegion || docData?.coarseLocation || docData?.lastLoginCity || '').trim(),
    isOtpAuthenticated: docData?.isOtpAuthenticated !== undefined ? Boolean(docData.isOtpAuthenticated) : Boolean(canonicalId || rawPhone),
    notes: String(docData?.notes || '').trim()
  };
}

export function normalizeCustomerActivityFromFirestore(docData: any, docId: string): CustomerActivity {
  const timestamp = parseFirestoreTimestamp(docData?.timestamp || docData?.createdAt) || new Date().toISOString();
  const eventType = docData?.activityType || docData?.eventType || 'LOGIN_SUCCESS';

  return {
    id: docId,
    activityId: docId,
    customerId: String(docData?.customerId || docData?.uid || docData?.userId || '').trim(),
    customerPhone: String(docData?.customerPhone || docData?.phoneNumber || docData?.phone || '').trim(),
    customerName: String(docData?.customerName || docData?.fullName || docData?.name || '').trim(),
    activityType: eventType,
    eventType: eventType,
    description: String(docData?.description || '').trim(),
    timestamp: timestamp,
    createdAt: timestamp,
    appVersion: String(docData?.appVersion || '').trim(),
    devicePlatform: String(docData?.devicePlatform || docData?.platform || '').trim(),
    relatedOrderId: String(docData?.relatedOrderId || docData?.orderId || '').trim(),
    metadata: typeof docData?.metadata === 'object' && docData?.metadata !== null ? docData.metadata : {}
  };
}

export function normalizeOrderFromFirestore(docData: any, docId: string): Order {
  const id = (docData?.orderId || docData?.id || docData?.order_id || docId || '').trim();
  const rawHistory = Array.isArray(docData?.history) ? docData.history : [];
  const normalizedHistory = rawHistory.map((h: any) => ({
    timestamp: parseFirestoreTimestamp(h?.timestamp) || (typeof h?.timestamp === 'string' ? h.timestamp : new Date().toISOString()),
    action: String(h?.action || ''),
    actor: String(h?.actor || 'System')
  }));

  const rawItems = Array.isArray(docData?.items) ? docData.items : [];
  const normalizedItems = rawItems.map((item: any) => {
    if (!item || typeof item !== 'object') {
      return {
        name: 'Item details unavailable',
        quantity: 1,
        unitPrice: 0,
        price: 0,
        totalPrice: 0
      };
    }

    // Support existing item field aliases safely:
    // name, itemName, productName, title, description, serviceName, accessoryName, variantName
    const candidates = [
      item.productName,
      item.itemName,
      item.name,
      item.title,
      item.serviceName,
      item.accessoryName,
      item.variantName,
      item.description
    ];

    let resolvedName = '';
    for (const cand of candidates) {
      if (cand !== undefined && cand !== null) {
        const trimmed = String(cand).trim();
        if (trimmed && trimmed !== 'undefined' && trimmed !== 'null') {
          if (trimmed === 'Service Item' || trimmed === 'Item') {
            if (!resolvedName) resolvedName = trimmed;
            continue;
          }
          resolvedName = trimmed;
          break;
        }
      }
    }

    const unitPrice = Number(item.unitPrice ?? item.price ?? 0);
    const quantity = Number(item.quantity ?? 1);
    const totalPrice = Number(item.totalPrice ?? (unitPrice * quantity));

    return {
      ...item,
      name: resolvedName || 'Item details unavailable',
      title: item.title || resolvedName || undefined,
      productName: item.productName || resolvedName || undefined,
      quantity,
      unitPrice,
      price: unitPrice,
      totalPrice
    };
  });

  const totalAmount = Number(docData?.totalAmount || 0);
  const advancePaid = Number(docData?.advancePaid ?? docData?.totalReceived ?? 0);
  const balanceAmount = Number(docData?.balanceAmount ?? docData?.remainingDue ?? Math.max(0, totalAmount - advancePaid));

  // --- RESOLVE STATUS (Requirement 3 & 4) ---
  // Status priority:
  // 1. Cancelled/Refunded terminal first
  // 2. Completed / Installation Completed => INSTALLATION_COMPLETED (Stage 4)
  // 3. Active stages (In Progress, Technician Assigned, Confirmed, Pending)
  // Completed must NEVER remain Engineer Assigned because old orderStatus/currentStep is stale.
  const rawServerStatus = (docData?.status !== undefined && docData?.status !== null ? String(docData.status) : '').trim();
  const rawOrderStatus = (docData?.orderStatus !== undefined && docData?.orderStatus !== null ? String(docData.orderStatus) : '').trim();
  const rawCurrentStep = (docData?.currentStep !== undefined && docData?.currentStep !== null ? String(docData.currentStep) : '').trim();

  const lowerServerStatus = rawServerStatus.toLowerCase();
  const lowerOrderStatus = rawOrderStatus.toLowerCase();

  let normalizedStatus: OrderStatus = 'Pending';

  // 1. Cancelled/Refunded terminal first
  if (
    lowerServerStatus === 'cancelled' || lowerServerStatus === 'canceled' || lowerServerStatus === 'refunded' ||
    lowerOrderStatus === 'cancelled' || lowerOrderStatus === 'canceled' || lowerOrderStatus === 'refunded'
  ) {
    normalizedStatus = 'Cancelled';
  }
  // 2. Completed / Installation Completed => Completed (INSTALLATION_COMPLETED)
  // Server field 'status' takes priority over stale 'orderStatus' or 'currentStep'
  else if (
    lowerServerStatus === 'completed' || lowerServerStatus === 'installation completed' || lowerServerStatus === 'installation_completed' || lowerServerStatus === 'closed' || lowerServerStatus === 'resolved' ||
    lowerOrderStatus === 'completed' || lowerOrderStatus === 'installation completed' || lowerOrderStatus === 'installation_completed'
  ) {
    normalizedStatus = 'Completed';
  }
  // 3. Active stages (only if NOT terminal and NOT completed)
  else if (
    lowerServerStatus === 'in progress' || lowerServerStatus === 'in_progress' || lowerServerStatus === 'inprogress' ||
    lowerOrderStatus === 'in progress' || lowerOrderStatus === 'in_progress'
  ) {
    normalizedStatus = 'In Progress';
  }
  else {
    const rawTechId = docData?.technicianId;
    const isTechCleared =
      !rawTechId ||
      rawTechId === 'none' ||
      rawTechId === 'null' ||
      String(rawTechId).trim() === '' ||
      rawTechId === null ||
      rawTechId === undefined;

    if (
      !isTechCleared ||
      lowerServerStatus === 'technician assigned' || lowerServerStatus === 'technician_assigned' || lowerServerStatus === 'assigned' || lowerServerStatus === 'engineer assigned' || lowerServerStatus === 'dispatched' ||
      lowerOrderStatus === 'technician assigned' || lowerOrderStatus === 'technician_assigned' || lowerOrderStatus === 'assigned' || lowerOrderStatus === 'engineer assigned' || lowerOrderStatus === 'dispatched'
    ) {
      if (isTechCleared && lowerServerStatus !== 'technician assigned' && lowerServerStatus !== 'technician_assigned') {
        normalizedStatus = lowerServerStatus === 'confirmed' ? 'Confirmed' : 'Pending';
      } else {
        normalizedStatus = 'Technician Assigned';
      }
    } else if (
      lowerServerStatus === 'confirmed' || lowerServerStatus === 'booking_received' || lowerServerStatus === 'booking received' ||
      lowerOrderStatus === 'confirmed' || lowerOrderStatus === 'booking_received'
    ) {
      normalizedStatus = 'Confirmed';
    } else {
      normalizedStatus = 'Pending';
    }
  }

  // --- RESOLVE PAYMENT (Requirement 5) ---
  // Read latest paymentStatus / bookingPaymentStatus.
  // Do NOT retain previous PAID value when Firestore now says Partially Paid.
  const rawPaymentField = (
    docData?.paymentStatus !== undefined && docData?.paymentStatus !== null && String(docData.paymentStatus).trim() !== ''
      ? String(docData.paymentStatus).trim()
      : (docData?.bookingPaymentStatus !== undefined && docData?.bookingPaymentStatus !== null ? String(docData.bookingPaymentStatus).trim() : '')
  );

  let normalizedPaymentStatus: 'Pending' | 'Partially Paid' | 'Paid' | 'Refunded' = 'Pending';
  const lowerPayment = rawPaymentField.toLowerCase();
  if (lowerPayment === 'partially paid' || lowerPayment === 'partially_paid' || lowerPayment === 'partial' || lowerPayment === 'partiallypaid') {
    normalizedPaymentStatus = 'Partially Paid';
  } else if (lowerPayment === 'paid') {
    normalizedPaymentStatus = 'Paid';
  } else if (lowerPayment === 'refunded') {
    normalizedPaymentStatus = 'Refunded';
  } else if (lowerPayment === 'pending') {
    normalizedPaymentStatus = 'Pending';
  } else {
    if (advancePaid > 0 && advancePaid < totalAmount) {
      normalizedPaymentStatus = 'Partially Paid';
    } else if (advancePaid > 0 && advancePaid >= totalAmount) {
      normalizedPaymentStatus = 'Paid';
    } else {
      normalizedPaymentStatus = 'Pending';
    }
  }

  // --- RESOLVE TECHNICIAN (Requirement 6) ---
  // If current snapshot has no technicianId/name/phone,
  // CLEAR old technician state immediately.
  // Do NOT retain DEMO.01 from cache/previous snapshot.
  const rawTechId = docData?.technicianId;
  const rawTechName = docData?.technicianName;
  const rawTechPhone = docData?.technicianPhone;
  const rawTechPhoto = docData?.technicianPhotoUrl || docData?.technicianAvatarUrl;
  const rawTechAssignedAt = docData?.technicianAssignedAt;

  const isTechCleared =
    !rawTechId ||
    rawTechId === 'none' ||
    rawTechId === 'null' ||
    String(rawTechId).trim() === '' ||
    rawTechId === null ||
    rawTechId === undefined;

  const technicianId = isTechCleared ? undefined : String(rawTechId).trim();
  const technicianName = (isTechCleared || !rawTechName || String(rawTechName).trim() === '' || rawTechName === 'none' || rawTechName === 'null')
    ? undefined
    : String(rawTechName).trim();
  const technicianPhone = (isTechCleared || !rawTechPhone || String(rawTechPhone).trim() === '' || rawTechPhone === 'none')
    ? undefined
    : String(rawTechPhone).trim();
  const technicianPhotoUrl = isTechCleared ? undefined : (rawTechPhoto || undefined);
  const technicianAssignedAt = isTechCleared ? undefined : (parseFirestoreTimestamp(rawTechAssignedAt) || rawTechAssignedAt || undefined);

  // --- TIMELINE STAGE RESOLUTION (Requirement 3 & 8) ---
  const timelineStage = normalizedStatus === 'Cancelled'
    ? 'CANCELLED'
    : normalizedStatus === 'Completed'
    ? 'INSTALLATION_COMPLETED'
    : normalizedStatus === 'In Progress'
    ? 'IN_PROGRESS'
    : normalizedStatus === 'Technician Assigned'
    ? 'ENGINEER_ASSIGNED'
    : 'BOOKING_RECEIVED';

  // --- LOG FOR EXACT ORDER HMTZ-872445 (Requirement 8) ---
  const isTargetOrder = id === 'HMTZ-872445' || 
                        id.includes('872445') || 
                        docId === 'HMTZ-872445' || 
                        docId.includes('872445') ||
                        docData?.id === 'HMTZ-872445' ||
                        docData?.orderId === 'HMTZ-872445';

  if (isTargetOrder) {
    console.log(`RAW SNAPSHOT:
status=${rawServerStatus}
orderStatus=${rawOrderStatus}
currentStep=${rawCurrentStep}
paymentStatus=${docData?.paymentStatus !== undefined && docData?.paymentStatus !== null ? String(docData.paymentStatus) : ''}
bookingPaymentStatus=${docData?.bookingPaymentStatus !== undefined && docData?.bookingPaymentStatus !== null ? String(docData.bookingPaymentStatus) : ''}
technicianId=${rawTechId !== undefined && rawTechId !== null ? String(rawTechId) : ''}
technicianName=${rawTechName !== undefined && rawTechName !== null ? String(rawTechName) : ''}

RESOLVED UI:
status=${normalizedStatus}
timelineStage=${timelineStage}
payment=${normalizedPaymentStatus}
technician=${technicianName || 'none'}`);
  }

  return sanitizeFirestoreTimestamps<Order>({
    id,
    customerId: docData?.customerId || docData?.userId || undefined,
    userId: docData?.userId || docData?.customerId || undefined,
    customerName: String(docData?.customerName || docData?.name || 'Valued Customer'),
    customerPhone: String(docData?.customerPhone || docData?.phone || ''),
    customerEmail: String(docData?.customerEmail || docData?.email || ''),
    customerAddress: docData?.customerAddress || docData?.serviceAddress || docData?.address || '',
    serviceAddress: docData?.serviceAddress || docData?.customerAddress || docData?.address || '',
    category: (docData?.category || 'CCTV') as ProductCategory,
    serviceName: String(docData?.serviceName || 'Smart Security Installation & Service'),
    items: normalizedItems,
    itemSummary: docData?.itemSummary || (normalizedItems.length ? normalizedItems.map((i: any) => `${i.quantity}x ${i.name}`).join(', ') : 'Smart Security System Service'),
    totalAmount,
    finalAmount: docData?.finalAmount !== undefined ? Number(docData.finalAmount) : totalAmount,
    advancePaid,
    balanceAmount,
    cashReceived: Number(docData?.cashReceived || 0),
    onlineReceived: Number(docData?.onlineReceived || 0),
    totalReceived: Number(docData?.totalReceived ?? advancePaid),
    remainingDue: Number(docData?.remainingDue ?? balanceAmount),
    bookingDate: parseFirestoreTimestamp(docData?.bookingDate) || String(docData?.bookingDate || new Date().toISOString().split('T')[0]),
    preferredSlot: String(docData?.preferredSlot || '10:00 AM - 01:00 PM'),
    technicianId,
    technicianName,
    technicianPhone,
    technicianPhotoUrl,
    technicianAssignedAt,
    status: normalizedStatus,
    paymentStatus: normalizedPaymentStatus,
    paymentMethod: (docData?.paymentMethod || 'Cash on Service') as any,
    notes: docData?.notes || '',
    isTest: docData?.isTest === true || docData?.orderType === 'Test',
    orderType: docData?.orderType || (docData?.isTest ? 'Test' : 'Standard'),
    createdAt: parseFirestoreTimestamp(docData?.createdAt) || (typeof docData?.createdAt === 'string' ? docData.createdAt : undefined) || parseFirestoreTimestamp(docData?.createTime) || (docData?.bookingDate ? `${docData.bookingDate}T00:00:00.000Z` : new Date().toISOString()),
    updatedAt: parseFirestoreTimestamp(docData?.updatedAt) || (typeof docData?.updatedAt === 'string' ? docData.updatedAt : undefined) || new Date().toISOString(),
    history: normalizedHistory,
    subtotal: docData?.subtotal !== undefined ? Number(docData.subtotal) : undefined,
    discountPercent: docData?.discountPercent !== undefined ? Number(docData.discountPercent) : undefined,
    discountAmount: docData?.discountAmount !== undefined ? Number(docData.discountAmount) : undefined,
    modificationHistory: Array.isArray(docData?.modificationHistory) ? docData.modificationHistory : undefined,
    lastModifiedAt: docData?.lastModifiedAt || undefined,
    lastModifiedBy: docData?.lastModifiedBy || undefined,
    extraAmountPayable: docData?.extraAmountPayable !== undefined ? Number(docData.extraAmountPayable) : undefined,
    refundDue: docData?.refundDue !== undefined ? Number(docData.refundDue) : undefined
  });
}

export function normalizeTechnicianFromFirestore(docData: any, docId: string): Technician {
  const id = (docData?.id || docId || '').trim();
  const rawSpecialization = docData?.specialization;
  let normalizedSpecs: ProductCategory[] = ['CCTV'];
  if (Array.isArray(rawSpecialization)) {
    normalizedSpecs = rawSpecialization.filter(Boolean);
  } else if (typeof rawSpecialization === 'string' && rawSpecialization.trim()) {
    normalizedSpecs = [rawSpecialization.trim() as ProductCategory];
  }
  if (normalizedSpecs.length === 0) normalizedSpecs = ['CCTV'];

  return sanitizeFirestoreTimestamps<Technician>({
    id,
    name: String(docData?.name || 'Technician').trim(),
    phone: String(docData?.phone || '').trim(),
    email: String(docData?.email || '').trim(),
    specialization: normalizedSpecs,
    experienceYears: Number(docData?.experienceYears || 1),
    assignedOrdersCount: Number(docData?.assignedOrdersCount || 0),
    currentStatus: (docData?.currentStatus || 'Available') as TechnicianStatus,
    isActive: docData?.isActive !== undefined ? Boolean(docData.isActive) : true,
    rating: Number(docData?.rating || 5.0),
    completedJobsCount: Number(docData?.completedJobsCount || 0),
    joiningDate: parseFirestoreTimestamp(docData?.joiningDate) || String(docData?.joiningDate || new Date().toISOString().split('T')[0]),
    currentLocation: docData?.currentLocation || '',
    serviceArea: docData?.serviceArea || '',
    photoUrl: docData?.photoUrl || docData?.avatarUrl || '',
    avatarUrl: docData?.avatarUrl || docData?.photoUrl || '',
    availability: docData?.availability || 'Full-Time',
    currentAssignedOrderId: docData?.currentAssignedOrderId || undefined,
    lastActiveAt: parseFirestoreTimestamp(docData?.lastActiveAt) || undefined,
    emergencyPhone: docData?.emergencyPhone || '',
    address: docData?.address || '',
    idProofNumber: docData?.idProofNumber || '',
    notes: docData?.notes || '',
    createdAt: parseFirestoreTimestamp(docData?.createdAt) || undefined,
    updatedAt: parseFirestoreTimestamp(docData?.updatedAt) || undefined
  });
}

export function normalizeExpenseFromFirestore(docData: any, docId: string): Expense {
  const clean = sanitizeFirestoreTimestamps<any>(docData || {});
  const id = (docId || clean.id || clean.expenseId || `EXP-${Date.now()}`).trim();
  const rawAmt = Number(clean.amount ?? 0);
  const amount = isNaN(rawAmt) ? 0 : Math.max(0, rawAmt);
  const date = clean.date || (clean.createdAt ? String(clean.createdAt).split('T')[0] : new Date().toISOString().split('T')[0]);

  return {
    id,
    expenseId: id,
    date,
    category: clean.category || 'Miscellaneous',
    amount,
    paymentMode: clean.paymentMode || 'Cash',
    description: clean.description || '',
    vendorPayee: clean.vendorPayee || clean.vendor || clean.payee || '',
    receiptUrl: clean.receiptUrl || clean.receipt || '',
    receiptFileName: clean.receiptFileName || '',
    createdByUid: clean.createdByUid || '',
    createdByName: clean.createdByName || '',
    createdByEmail: clean.createdByEmail || '',
    createdAt: clean.createdAt || new Date().toISOString(),
    updatedAt: clean.updatedAt || clean.createdAt || new Date().toISOString(),
    updatedByUid: clean.updatedByUid || undefined,
    updatedByName: clean.updatedByName || undefined,
    notes: clean.notes || '',
    referenceNumber: clean.referenceNumber || clean.invoiceNumber || ''
  };
}

// ----------------------------------------------------
// 3. FIREBASE CLOUD STORAGE IMAGE PIPELINE
// ----------------------------------------------------

export interface CompressedImageResult {
  blob: Blob;
  dataUrl: string;
  size: number;
  mimeType: string;
}

export type StorageProgressStep = 'compressing' | 'uploading' | 'upload_complete';

/**
 * Parses and formats Firebase Storage error codes into user-actionable descriptions.
 */
export function formatFirebaseStorageError(error: any, bucketName: string, path: string): string {
  const code = error?.code || '';
  const status = error?.status_ || error?.statusCode || 0;
  const rawMsg = error?.message || String(error);

  if (code === 'storage/unauthorized' || status === 403) {
    return `[Firebase Storage Error (storage/unauthorized)]: Access denied to bucket "${bucketName}". Ensure you are signed in with an active Admin role.`;
  }
  if (code === 'storage/bucket-not-found' || status === 404 || rawMsg.includes('404') || rawMsg.includes('Not Found')) {
    return `[Firebase Storage Error (storage/unknown HTTP 404)]: Storage bucket "${bucketName}" was not found or has not been initialized in the Firebase project. Verify Cloud Storage is enabled in the Firebase Console.`;
  }
  if (code === 'storage/retry-limit-exceeded') {
    return `[Firebase Storage Error (storage/retry-limit-exceeded)]: Network retry limit exceeded while uploading to "${bucketName}". Check your internet connection and CORS settings.`;
  }
  if (code === 'storage/object-not-found') {
    return `[Firebase Storage Error (storage/object-not-found)]: Target storage object was not found at path "${path}".`;
  }
  if (code === 'storage/invalid-argument') {
    return `[Firebase Storage Error (storage/invalid-argument)]: Invalid storage path or null reference passed to ref("${path}").`;
  }
  if (code === 'storage/canceled') {
    return `[Firebase Storage Error (storage/canceled)]: Upload operation was canceled by the client.`;
  }
  if (rawMsg.includes('TIMEOUT')) {
    return `[Firebase Storage Error (TIMEOUT)]: Storage upload timed out after 15 seconds while uploading to "${bucketName}/${path}".`;
  }

  return `[Firebase Storage Error (${code || 'storage/unknown'})]: ${rawMsg}`;
}

/**
 * Safely compresses image file or base64 data to web-optimized dimensions (<1200px)
 * ensuring file size remains small (<100KB) and returns a validated Blob with supported MIME type.
 * Includes a 5000ms safety timeout to prevent stalling on corrupted images.
 */
export async function compressImageFile(
  fileOrBase64: File | Blob | string,
  maxWidth = 1200,
  maxHeight = 1200,
  quality = 0.82
): Promise<CompressedImageResult> {
  return new Promise((resolve) => {
    let resolved = false;
    let objectUrlToRevoke: string | null = null;

    const safeResolve = (res: CompressedImageResult) => {
      if (resolved) return;
      resolved = true;
      clearTimeout(timer);
      if (objectUrlToRevoke) {
        try {
          URL.revokeObjectURL(objectUrlToRevoke);
        } catch {
          // ignore
        }
      }
      resolve(res);
    };

    const fallbackRaw = () => {
      if (typeof fileOrBase64 === 'string') {
        const rawBlob = new Blob([fileOrBase64], { type: 'image/jpeg' });
        safeResolve({
          blob: rawBlob,
          dataUrl: fileOrBase64,
          size: rawBlob.size,
          mimeType: 'image/jpeg'
        });
      } else {
        const rawBlob = fileOrBase64 as Blob;
        const mimeType = rawBlob.type || 'image/jpeg';
        const reader = new FileReader();
        reader.onloadend = () => {
          safeResolve({
            blob: rawBlob,
            dataUrl: (reader.result as string) || '',
            size: rawBlob.size || 0,
            mimeType
          });
        };
        reader.onerror = () => {
          safeResolve({
            blob: rawBlob,
            dataUrl: '',
            size: rawBlob.size || 0,
            mimeType
          });
        };
        try {
          reader.readAsDataURL(rawBlob);
        } catch {
          safeResolve({
            blob: rawBlob,
            dataUrl: '',
            size: rawBlob.size || 0,
            mimeType
          });
        }
      }
    };

    // Safety timeout: guaranteed resolution within 5000ms
    const timer = setTimeout(() => {
      if (!resolved) {
        resolved = true;
        fallbackRaw();
      }
    }, 5000);

    try {
      if (typeof window === 'undefined') {
        fallbackRaw();
        return;
      }

      const img = new Image();
      img.crossOrigin = 'anonymous';

      img.onload = () => {
        try {
          let width = img.naturalWidth || img.width;
          let height = img.naturalHeight || img.height;

          if (width <= 0 || height <= 0) {
            fallbackRaw();
            return;
          }

          if (width > maxWidth || height > maxHeight) {
            if (width > height) {
              height = Math.round((height * maxWidth) / width);
              width = maxWidth;
            } else {
              width = Math.round((width * maxHeight) / height);
              height = maxHeight;
            }
          }

          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, width);
          canvas.height = Math.max(1, height);
          const ctx = canvas.getContext('2d');
          
          if (!ctx) {
            fallbackRaw();
            return;
          }

          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

          const dataUrl = canvas.toDataURL('image/jpeg', quality);
          canvas.toBlob(
            (blob) => {
              if (blob && blob.size > 0) {
                safeResolve({
                  blob,
                  dataUrl,
                  size: blob.size,
                  mimeType: 'image/jpeg'
                });
              } else {
                fallbackRaw();
              }
            },
            'image/jpeg',
            quality
          );
        } catch {
          fallbackRaw();
        }
      };

      img.onerror = () => {
        fallbackRaw();
      };

      if (typeof fileOrBase64 === 'string') {
        img.src = fileOrBase64;
      } else {
        objectUrlToRevoke = URL.createObjectURL(fileOrBase64);
        img.src = objectUrlToRevoke;
      }
    } catch {
      fallbackRaw();
    }
  });
}

/**
 * Uploads an image file or base64 data string to Firebase Cloud Storage.
 * Generates storage path: products/{productId}/{safeFileName} or {folderPath}/{cleanFileName}
 * Returns public HTTPS download URL or throws formatted error with complete trace.
 */
export async function uploadImageToFirebaseStorage(
  fileOrBase64: File | Blob | string,
  folderPath: 'products' | 'services' | 'categories' | 'brands' | 'uploads',
  customFileName?: string,
  subFolderId?: string,
  onStepProgress?: (step: StorageProgressStep) => void
): Promise<string> {
  const bucketName = storage.app.options.storageBucket || 'homotoz.firebasestorage.app';

  // 1. Step: Compression
  if (onStepProgress) onStepProgress('compressing');
  console.log(`[HOMOTOZ Storage] Step 1/3: Compressing asset for folder "${folderPath}"...`);

  const compressionResult = await compressImageFile(fileOrBase64);
  const { blob: compressedBlob, size, mimeType } = compressionResult;

  if (!compressedBlob || size <= 0) {
    throw new Error('Image compression produced an empty or invalid image Blob.');
  }

  // Validate supported image MIME type
  const validMimes = ['image/jpeg', 'image/png', 'image/webp'];
  const effectiveMime = validMimes.includes(mimeType) ? mimeType : 'image/jpeg';

  console.log(`[HOMOTOZ Storage] Compressed Blob ready: ${size} bytes, type: ${effectiveMime}`);

  // 2. Build sanitized storage reference path (e.g. products/{productId}/{safeFileName})
  const baseName = customFileName || `${folderPath}_${Date.now()}_${Math.random().toString(36).substring(2, 8)}.jpg`;
  const cleanFileName = baseName.replace(/[^a-zA-Z0-9._-]/g, '_');
  
  let fullUploadPath = '';
  if (subFolderId && subFolderId.trim()) {
    const cleanSubId = subFolderId.trim().replace(/[^a-zA-Z0-9._-]/g, '_');
    fullUploadPath = `${folderPath}/${cleanSubId}/${cleanFileName}`;
  } else {
    fullUploadPath = `${folderPath}/${cleanFileName}`;
  }

  console.log(`[HOMOTOZ Storage] Step 2/3: Uploading to bucket: "${bucketName}", path: "${fullUploadPath}"`);
  if (onStepProgress) onStepProgress('uploading');

  const storageRef = ref(storage, fullUploadPath);
  const metadata = {
    contentType: effectiveMime,
    customMetadata: {
      uploadedAt: new Date().toISOString(),
      app: 'HOMOTOZ Admin'
    }
  };

  try {
    // 3. Perform upload with 15-second timeout guard to prevent indefinite hanging
    const uploadPromise = uploadBytes(storageRef, compressedBlob, metadata);
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => {
        reject(new Error(`TIMEOUT_15S: Firebase Cloud Storage upload timed out after 15 seconds on path "${fullUploadPath}".`));
      }, 15000);
    });

    const snapshot = await Promise.race([uploadPromise, timeoutPromise]);
    console.log(`[HOMOTOZ Storage] Step 3/3: Upload successful to ref: "${snapshot.ref.fullPath}". Fetching download URL...`);

    const downloadUrl = await getDownloadURL(snapshot.ref);
    console.log(`[HOMOTOZ Storage] Public Download URL obtained: ${downloadUrl}`);

    if (onStepProgress) onStepProgress('upload_complete');
    return downloadUrl;
  } catch (error: any) {
    const formattedErrorMsg = formatFirebaseStorageError(error, bucketName, fullUploadPath);
    console.error(`[HOMOTOZ Storage Error Trace]:`, {
      code: error?.code,
      status: error?.status_,
      rawMessage: error?.message,
      bucket: bucketName,
      targetPath: fullUploadPath,
      formatted: formattedErrorMsg
    });

    // Create rich error with properties preserved for UI display
    const enrichedError: any = new Error(formattedErrorMsg);
    enrichedError.code = error?.code || 'storage/unknown';
    enrichedError.status_ = error?.status_ || 404;
    enrichedError.storageBucket = bucketName;
    enrichedError.uploadPath = fullUploadPath;
    enrichedError.isStorageError = true;
    enrichedError.fallbackDataUrl = compressionResult.dataUrl;

    throw enrichedError;
  }
}

/**
 * Deletes an old image from Firebase Cloud Storage if replacing.
 */
export async function deleteImageFromFirebaseStorage(imageUrl: string): Promise<void> {
  try {
    if (!imageUrl || !imageUrl.includes('firebasestorage.googleapis.com')) return;
    const imageRef = ref(storage, imageUrl);
    await deleteObject(imageRef);
  } catch (e) {
    console.warn('Could not delete old storage asset (may have been moved or external):', e);
  }
}

// ----------------------------------------------------
// 4. REAL-TIME FIRESTORE SUBSCRIPTIONS (onSnapshot)
// ----------------------------------------------------

export function subscribeToBrands(
  onData: (brands: Brand[]) => void,
  onError?: (err: any) => void
): Unsubscribe {
  const colRef = collection(db, COLLECTIONS.BRANDS);
  return onSnapshot(
    colRef,
    (snapshot) => {
      const items = snapshot.docs.map((d) => {
        const data = d.data();
        const categoryId = data.categoryId || (data.category ? `cat-${String(data.category).toLowerCase().replace(/\s+/g, '')}` : '');
        return {
          brandId: d.id,
          name: data.name || '',
          category: data.category || '',
          categoryId: categoryId,
          categoryIds: data.categoryIds || (categoryId ? [categoryId] : []),
          active: data.active !== undefined ? data.active : true,
          sortOrder: data.sortOrder ?? 0,
          logoUrl: data.logoUrl || '',
          createdAt: data.createdAt,
          updatedAt: data.updatedAt
        } as Brand;
      });
      items.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.name.localeCompare(b.name));
      onData(items);
    },
    (err) => {
      console.warn('Brands onSnapshot notice:', err?.message || err);
      if (onError) onError(err);
    }
  );
}

export const CANONICAL_DVR_CATALOG: Product[] = [
  // CP Plus DVRs
  {
    id: 'cpplus-hd-dvr-4ch',
    productId: 'cpplus-hd-dvr-4ch',
    name: 'CP Plus 4CH DVR',
    productName: 'CP Plus 4CH DVR',
    brand: 'CP Plus',
    brandId: 'brand-cp-plus',
    category: 'CCTV',
    categoryName: 'CCTV',
    categoryId: 'cat-cctv',
    itemType: 'DVR_NVR',
    productType: 'DVR',
    subCategory: 'DVR',
    cameraType: '',
    channels: '4CH',
    model: 'CP-UVR-0401E1-CS',
    sku: 'CP-UVR-0401E1-CS',
    variant: '4 Channel HD DVR',
    unitType: 'Per Unit',
    productCost: 2100,
    profitAmount: 600,
    gstRate: 18,
    gstPercent: 18,
    gstAmount: 108,
    basePrice: 2700,
    price: 2808,
    finalPrice: 2808,
    finalCustomerPrice: 2808,
    active: true,
    isActive: true,
    stock: 20,
    currentStock: 20,
    minStockLevel: 5,
    stockStatus: 'In Stock',
    imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80',
    description: 'CP Plus 4 Channel Full HD Digital Video Recorder (CP-UVR-0401E1-CS) with H.265+ compression, 1080p real-time recording, HDMI & VGA output, and mobile app surveillance.',
    specifications: '4-Channel Video Recording, 1080p Lite / 720p Support, H.265+ Video Compression, 1 SATA Port up to 6TB, HDMI & VGA Simultaneous Output, Mobile App Live View',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z'
  },
  {
    id: 'cpplus-hd-dvr-8ch',
    productId: 'cpplus-hd-dvr-8ch',
    name: 'CP Plus 8CH DVR',
    productName: 'CP Plus 8CH DVR',
    brand: 'CP Plus',
    brandId: 'brand-cp-plus',
    category: 'CCTV',
    categoryName: 'CCTV',
    categoryId: 'cat-cctv',
    itemType: 'DVR_NVR',
    productType: 'DVR',
    subCategory: 'DVR',
    channels: '8CH',
    model: 'CP-UVR-0801E1-CS',
    sku: 'CP-UVR-0801E1-CS',
    variant: '8 Channel HD DVR',
    unitType: 'Per Unit',
    productCost: 2900,
    profitAmount: 800,
    gstRate: 18,
    gstPercent: 18,
    gstAmount: 144,
    basePrice: 3700,
    price: 3844,
    finalPrice: 3844,
    finalCustomerPrice: 3844,
    active: true,
    isActive: true,
    stock: 20,
    currentStock: 20,
    minStockLevel: 5,
    stockStatus: 'In Stock',
    imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80',
    description: 'CP Plus 8 Channel Full HD Digital Video Recorder (CP-UVR-0801E1-CS) with H.265+ compression, 1080p real-time recording, HDMI & VGA output, and mobile app surveillance.',
    specifications: '8-Channel Video Recording, 1080p Lite / 720p Support, H.265+ Video Compression, 1 SATA Port up to 6TB, HDMI & VGA Simultaneous Output, Mobile App Live View',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z'
  },
  {
    id: 'cpplus-hd-dvr-16ch',
    productId: 'cpplus-hd-dvr-16ch',
    name: 'CP Plus 16CH DVR',
    productName: 'CP Plus 16CH DVR',
    brand: 'CP Plus',
    brandId: 'brand-cp-plus',
    category: 'CCTV',
    categoryName: 'CCTV',
    categoryId: 'cat-cctv',
    itemType: 'DVR_NVR',
    productType: 'DVR',
    subCategory: 'DVR',
    channels: '16CH',
    model: 'CP-UVR-1601E1-CS',
    sku: 'CP-UVR-1601E1-CS',
    variant: '16 Channel HD DVR',
    unitType: 'Per Unit',
    productCost: 5200,
    profitAmount: 1400,
    gstRate: 18,
    gstPercent: 18,
    gstAmount: 252,
    basePrice: 6600,
    price: 6852,
    finalPrice: 6852,
    finalCustomerPrice: 6852,
    active: true,
    isActive: true,
    stock: 15,
    currentStock: 15,
    minStockLevel: 5,
    stockStatus: 'In Stock',
    imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80',
    description: 'CP Plus 16 Channel Full HD Digital Video Recorder (CP-UVR-1601E1-CS) with H.265+ compression, 1080p real-time recording, HDMI & VGA output, and mobile app surveillance.',
    specifications: '16-Channel Video Recording, 1080p Lite / 720p Support, H.265+ Video Compression, 2 SATA Ports up to 16TB, HDMI & VGA Simultaneous Output, Mobile App Live View',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z'
  },
  // Hikvision DVRs
  {
    id: 'hikvision-hd-dvr-4ch',
    productId: 'hikvision-hd-dvr-4ch',
    name: 'Hikvision 4CH DVR',
    productName: 'Hikvision 4CH DVR',
    brand: 'Hikvision',
    brandId: 'brand-hikvision',
    category: 'CCTV',
    categoryName: 'CCTV',
    categoryId: 'cat-cctv',
    itemType: 'DVR_NVR',
    productType: 'DVR',
    subCategory: 'DVR',
    cameraType: '',
    channels: '4CH',
    model: 'DS-7204HGHI-M1',
    sku: 'DS-7204HGHI-M1',
    variant: '4 Channel HD DVR',
    unitType: 'Per Unit',
    productCost: 2300,
    profitAmount: 650,
    gstRate: 18,
    gstPercent: 18,
    gstAmount: 117,
    basePrice: 2950,
    price: 3067,
    finalPrice: 3067,
    finalCustomerPrice: 3067,
    active: true,
    isActive: true,
    stock: 20,
    currentStock: 20,
    minStockLevel: 5,
    stockStatus: 'In Stock',
    imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80',
    description: 'Hikvision Turbo HD 4-Channel DVR (DS-7204HGHI-M1) with H.265 Pro+ compression, motion detection 2.0, HDMI/VGA output, and Hik-Connect mobile app live view.',
    specifications: '4-Channel Video Recording, 1080p Lite @ 15fps, H.265 Pro+ Compression, 1 SATA Interface up to 4TB, HDMI & VGA Output, Hik-Connect Cloud P2P',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z'
  },
  {
    id: 'hikvision-hd-dvr-8ch',
    productId: 'hikvision-hd-dvr-8ch',
    name: 'Hikvision 8CH DVR',
    productName: 'Hikvision 8CH DVR',
    brand: 'Hikvision',
    brandId: 'brand-hikvision',
    category: 'CCTV',
    categoryName: 'CCTV',
    categoryId: 'cat-cctv',
    itemType: 'DVR_NVR',
    productType: 'DVR',
    subCategory: 'DVR',
    cameraType: '',
    channels: '8CH',
    model: 'DS-7208HGHI-M1',
    sku: 'DS-7208HGHI-M1',
    variant: '8 Channel HD DVR',
    unitType: 'Per Unit',
    productCost: 3200,
    profitAmount: 900,
    gstRate: 18,
    gstPercent: 18,
    gstAmount: 162,
    basePrice: 4100,
    price: 4262,
    finalPrice: 4262,
    finalCustomerPrice: 4262,
    active: true,
    isActive: true,
    stock: 20,
    currentStock: 20,
    minStockLevel: 5,
    stockStatus: 'In Stock',
    imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80',
    description: 'Hikvision Turbo HD 8-Channel DVR (DS-7208HGHI-M1) with H.265 Pro+ compression, smart search, audio over coaxial cable, and Hik-Connect remote monitoring.',
    specifications: '8-Channel Video Recording, 1080p Lite Support, H.265 Pro+ Compression, 1 SATA Interface up to 4TB, HDMI/VGA Simultaneous Output, Audio via Coax',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z'
  },
  {
    id: 'hikvision-hd-dvr-16ch',
    productId: 'hikvision-hd-dvr-16ch',
    name: 'Hikvision 16CH DVR',
    productName: 'Hikvision 16CH DVR',
    brand: 'Hikvision',
    brandId: 'brand-hikvision',
    category: 'CCTV',
    categoryName: 'CCTV',
    categoryId: 'cat-cctv',
    itemType: 'DVR_NVR',
    productType: 'DVR',
    subCategory: 'DVR',
    cameraType: '',
    channels: '16CH',
    model: 'DS-7216HGHI-M1',
    sku: 'DS-7216HGHI-M1',
    variant: '16 Channel HD DVR',
    unitType: 'Per Unit',
    productCost: 5800,
    profitAmount: 1500,
    gstRate: 18,
    gstPercent: 18,
    gstAmount: 270,
    basePrice: 7300,
    price: 7570,
    finalPrice: 7570,
    finalCustomerPrice: 7570,
    active: true,
    isActive: true,
    stock: 15,
    currentStock: 15,
    minStockLevel: 5,
    stockStatus: 'In Stock',
    imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80',
    description: 'Hikvision Turbo HD 16-Channel DVR (DS-7216HGHI-M1) with high-efficiency H.265 Pro+ encoding, 16-ch synchronous playback, and multi-user remote access.',
    specifications: '16-Channel Video Recording, 1080p Lite @ 15fps, H.265 Pro+ Compression, 1 SATA Interface up to 10TB, Full HD HDMI & VGA Output, Hik-Connect App Sync',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z'
  },
  // Cat6 Network Cable
  {
    id: 'proteq-hd-cable-cat6',
    productId: 'proteq-hd-cable-cat6',
    name: 'Cat6 Pure Copper Network Cable',
    productName: 'Cat6 Pure Copper Network Cable',
    brand: 'Prama',
    brandId: 'brand-prama',
    category: 'CCTV',
    categoryName: 'CCTV',
    categoryId: 'cat-cctv',
    itemType: 'CABLE',
    productType: 'CABLE',
    subCategory: 'CABLE',
    cameraType: '',
    channels: '',
    model: 'PRA-CBL-CAT6-CU',
    sku: 'PRA-CBL-CAT6-CU',
    variant: 'Cat6 4-Pair Pure Copper Cable',
    unitType: 'Per Meter',
    productCost: 20,
    profitAmount: 6,
    gstRate: 18,
    gstPercent: 18,
    gstAmount: 1,
    basePrice: 26,
    price: 27,
    finalPrice: 27,
    finalCustomerPrice: 27,
    active: true,
    isActive: true,
    stock: 500,
    currentStock: 500,
    minStockLevel: 50,
    stockStatus: 'In Stock',
    imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80',
    description: 'Prama High Performance Cat6 Pure Copper UTP Network Cable for IP Cameras and NVR Gigabit connectivity.',
    specifications: '4-Pair 23 AWG Solid Bare Copper Conductors, Gigabit Data & PoE Transmission, HDPE Insulation, Weatherproof PVC Jacket, Category 6 (Cat6)',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z'
  }
];

export const CANONICAL_CP_PLUS_4CH_DVR_ID = 'cpplus-hd-dvr-4ch';
export const CANONICAL_CP_PLUS_4CH_DVR: Product = CANONICAL_DVR_CATALOG[0];

export function isDvrProduct(p: Partial<Product>): boolean {
  const it = String(p.itemType || '').toUpperCase();
  const pt = String(p.productType || '').toUpperCase();
  const sc = String(p.subCategory || '').toUpperCase();
  const name = String(p.name || p.productName || '').toUpperCase();
  const model = String(p.model || '').toUpperCase();

  return (
    it === 'DVR_NVR' ||
    it === 'DVR' ||
    it === 'NVR' ||
    it === 'RECORDER' ||
    pt === 'DVR' ||
    pt === 'NVR' ||
    pt === 'RECORDER' ||
    sc === 'DVR' ||
    sc === 'NVR' ||
    name.includes('DVR') ||
    name.includes('NVR') ||
    name.includes('RECORDER') ||
    model.includes('DVR') ||
    model.includes('UVR') ||
    model.includes('7204') ||
    model.includes('7208') ||
    model.includes('7216')
  );
}

export function extractDvrChannels(p: Partial<Product>): string {
  if (p.channels) return String(p.channels).toUpperCase().replace(/\s+/g, '');
  const str = `${p.name || ''} ${p.productName || ''} ${p.model || ''} ${p.variant || ''}`.toUpperCase();
  if (/16\s*(CH|CHANNEL)/i.test(str) || /1601/i.test(str) || /7216/i.test(str)) return '16CH';
  if (/8\s*(CH|CHANNEL)/i.test(str) || /0801/i.test(str) || /7208/i.test(str)) return '8CH';
  if (/4\s*(CH|CHANNEL)/i.test(str) || /0401/i.test(str) || /7204/i.test(str)) return '4CH';
  return '';
}

export function extractDvrBrand(p: Partial<Product>): string {
  const b = String(p.brand || '').toLowerCase();
  const id = String(p.id || p.productId || '').toLowerCase();
  if (b.includes('cp') || id.includes('cpplus') || id.includes('cp-plus')) return 'CP Plus';
  if (b.includes('hik') || id.includes('hikvision')) return 'Hikvision';
  if (b.includes('prama') || b.includes('proteq') || id.includes('prama') || id.includes('proteq')) return 'Prama';
  return p.brand || '';
}

export function ensureDvrCatalogInList(items: Product[]): Product[] {
  // Return items directly from Firestore without injecting synthetic/hardcoded fallback prices
  return items;
}

export function ensureCpPlusDvrInList(items: Product[]): Product[] {
  return ensureDvrCatalogInList(items);
}

export function subscribeToProducts(
  onData: (products: Product[]) => void,
  onError?: (err: any) => void
): Unsubscribe {
  const colRef = collection(db, COLLECTIONS.PRODUCTS);
  return onSnapshot(
    colRef,
    (snapshot) => {
      const items = snapshot.docs.map((d) => normalizeProductFromFirestore(d.data(), d.id));
      onData(ensureCpPlusDvrInList(items));
    },
    (err) => {
      console.warn('Products onSnapshot notice:', err?.message || err);
      if (onError) onError(err);
    }
  );
}

export function subscribeToServices(
  onData: (services: ServiceItem[]) => void,
  onError?: (err: any) => void
): Unsubscribe {
  const colRef = collection(db, COLLECTIONS.SERVICES);
  return onSnapshot(
    colRef,
    (snapshot) => {
      const items = snapshot.docs.map((d) => normalizeServiceFromFirestore(d.data(), d.id));
      onData(items);
    },
    (err) => {
      console.warn('Services onSnapshot notice:', err?.message || err);
      if (onError) onError(err);
    }
  );
}

export async function checkTargetOrderDirectDoc(orderId: string = 'HMTZ-ORD-1789814421183'): Promise<{ exists: boolean; order: Order | null; rawData: any | null }> {
  try {
    const singleSnap = await getDoc(doc(db, COLLECTIONS.ORDERS, orderId));
    if (singleSnap.exists()) {
      const order = normalizeOrderFromFirestore(singleSnap.data(), singleSnap.id);
      return { exists: true, order, rawData: singleSnap.data() };
    }
    return { exists: false, order: null, rawData: null };
  } catch (err: any) {
    console.warn(`[firestoreService] Direct getDoc error for ${orderId}:`, err?.code, err?.message || err);
    return { exists: false, order: null, rawData: null };
  }
}

export function subscribeToOrders(
  onData: (orders: Order[]) => void,
  onError?: (err: any) => void
): Unsubscribe {
  const projectId = firebaseConfig.projectId || 'homotoz';
  const collectionPath = COLLECTIONS.ORDERS;
  const TARGET_ORDER_ID = 'HMTZ-ORD-1789814421183';

  let isCleanedUp = false;
  let activeSnapshotUnsub: Unsubscribe | null = null;
  let authUnsub: Unsubscribe | null = null;
  let idTokenUnsub: Unsubscribe | null = null;
  let retryTimer: any = null;
  let cachedOrders: Order[] = [];

  const logDiagnostics = (
    listenerAttached: boolean,
    snapshotSize: number,
    directDocExists: boolean,
    targetOrderFound: boolean,
    contextLabel: string = 'Active'
  ) => {
    const authEmail = auth?.currentUser?.email || null;
    const authUid = auth?.currentUser?.uid || null;

    // Explicitly required format
    console.log(`[Self-Healing Orders Diagnostics - ${contextLabel}]
auth email: ${authEmail}
auth uid: ${authUid}
listener attached true/false: ${listenerAttached}
snapshot size: ${snapshotSize}
direct getDoc exists true/false: ${directDocExists}
target order found true/false: ${targetOrderFound}`);

    console.log(`[Self-Healing Orders JSON - ${contextLabel}]`, {
      'auth email': authEmail,
      'auth uid': authUid,
      'listener attached true/false': listenerAttached,
      'snapshot size': snapshotSize,
      'direct getDoc exists true/false': directDocExists,
      'target order found true/false': targetOrderFound
    });
  };

  const cleanupAll = () => {
    isCleanedUp = true;
    if (activeSnapshotUnsub) {
      activeSnapshotUnsub();
      activeSnapshotUnsub = null;
    }
    if (authUnsub) {
      authUnsub();
      authUnsub = null;
    }
    if (idTokenUnsub) {
      idTokenUnsub();
      idTokenUnsub = null;
    }
    if (retryTimer) {
      clearTimeout(retryTimer);
      retryTimer = null;
    }
  };

  const scheduleAutoRetry = (delayMs: number = 2500) => {
    if (isCleanedUp) return;
    if (retryTimer) clearTimeout(retryTimer);
    console.log(`[firestoreService] Scheduling automatic /orders self-healing retry in ${delayMs}ms once auth becomes valid...`);
    retryTimer = setTimeout(async () => {
      if (isCleanedUp) return;
      if (auth?.currentUser) {
        try {
          // Refresh user auth token if possible to overcome stale permission denials
          await auth.currentUser.getIdToken(true);
        } catch (tokenErr) {
          console.warn('[firestoreService] Token refresh check:', tokenErr);
        }
        console.log(`[firestoreService] Auto-retrying /orders subscription with auth user: ${auth.currentUser.email} (${auth.currentUser.uid})`);
        attachSnapshotListener();
      } else {
        console.warn(`[firestoreService] Auto-retry deferred: auth.currentUser is still null. Waiting for auth resolution.`);
      }
    }, delayMs);
  };

  const attachSnapshotListener = async () => {
    if (isCleanedUp) return;
    if (activeSnapshotUnsub) {
      activeSnapshotUnsub();
      activeSnapshotUnsub = null;
    }

    const currentStaff = auth?.currentUser;

    // Do not subscribe until Firebase Auth is fully ready
    if (!currentStaff) {
      console.warn(`[firestoreService] subscribeToOrders() DEFERRED: auth.currentUser is null. Waiting for Firebase Auth to be fully ready.`);
      const direct = await checkTargetOrderDirectDoc(TARGET_ORDER_ID);
      logDiagnostics(false, 0, direct.exists, !!direct.order, 'Auth Not Ready');
      if (direct.exists && direct.order) {
        onData([direct.order]);
      }
      return;
    }

    const colRef = collection(db, collectionPath);

    try {
      activeSnapshotUnsub = onSnapshot(
        colRef,
        async (snapshot) => {
          if (isCleanedUp) return;
          const snapshotSize = snapshot.size ?? snapshot.docs.length;

          // Also run getDoc on /orders/HMTZ-ORD-1789814421183
          const direct = await checkTargetOrderDirectDoc(TARGET_ORDER_ID);

          // Check if TARGET_ORDER_ID exists in snapshot documents
          const targetDocInSnapshot = snapshot.docs.find((d) => {
            const data = d.data();
            return (
              d.id === TARGET_ORDER_ID ||
              data?.id === TARGET_ORDER_ID ||
              data?.orderId === TARGET_ORDER_ID ||
              data?.order_id === TARGET_ORDER_ID
            );
          });
          const targetOrderFound = !!targetDocInSnapshot || direct.exists;

          // Required diagnostics log
          logDiagnostics(true, snapshotSize, direct.exists, targetOrderFound, 'Snapshot Received');

          let docsToProcess = [...snapshot.docs];

          // If direct getDoc succeeds but snapshot documents did not include it, inject it into the batch
          if (!targetDocInSnapshot && direct.exists && direct.order) {
            console.log(`[firestoreService] Direct getDoc found ${TARGET_ORDER_ID}! Injecting into Orders UI:`, TARGET_ORDER_ID);
            const singleSnap = await getDoc(doc(db, collectionPath, TARGET_ORDER_ID));
            if (singleSnap.exists()) {
              docsToProcess.push(singleSnap);
            }
          }

          const rawOrders = docsToProcess.map((d) => normalizeOrderFromFirestore(d.data(), d.id));
          const filteredOrders = filterOutDeletedOrders(rawOrders);
          cachedOrders = filteredOrders;
          onData(filteredOrders);
        },
        async (err: any) => {
          if (isCleanedUp) return;
          console.error(`[firestoreService] subscribeToOrders onSnapshot listener error callback:`, err?.code, err?.message || err);

          if (onError) onError(err);

          // Also run getDoc on: /orders/HMTZ-ORD-1789814421183
          const direct = await checkTargetOrderDirectDoc(TARGET_ORDER_ID);
          const targetOrderFound = direct.exists;

          // Log required items when snapshot fails
          logDiagnostics(false, 0, direct.exists, targetOrderFound, 'Snapshot Failed');

          // If direct getDoc succeeds but snapshot fails, add the order to UI temporarily and retry listener
          if (direct.exists && direct.order) {
            console.log(`[firestoreService] Direct getDoc SUCCEEDED for ${TARGET_ORDER_ID} while snapshot failed! Adding order to UI temporarily and retrying listener...`);
            const ordersWithDirect = cachedOrders.length > 0
              ? (cachedOrders.some(o => o.id === TARGET_ORDER_ID) ? cachedOrders : [direct.order, ...cachedOrders])
              : [direct.order];
            cachedOrders = ordersWithDirect;
            onData(ordersWithDirect);
          } else if (cachedOrders.length > 0) {
            // Do not keep orders=[] after a temporary auth failure!
            console.log(`[firestoreService] Preserving ${cachedOrders.length} cached orders during temporary listener failure.`);
            onData(cachedOrders);
          }

          // Automatically retry subscription once auth.currentUser becomes valid
          const isPermissionDenied = err?.code === 'permission-denied' || String(err?.message || '').toLowerCase().includes('permission');
          if (isPermissionDenied) {
            console.warn(`[firestoreService] /orders listener got permission-denied! Preserving state and scheduling auto-retry...`);
            scheduleAutoRetry(2500);
          } else {
            scheduleAutoRetry(3500);
          }
        }
      );
    } catch (syncErr: any) {
      console.error(`[firestoreService] Exception calling onSnapshot:`, syncErr);
      if (onError) onError(syncErr);
      const direct = await checkTargetOrderDirectDoc(TARGET_ORDER_ID);
      logDiagnostics(false, 0, direct.exists, direct.exists, 'Synchronous Exception');
      if (direct.exists && direct.order) {
        onData([direct.order]);
      }
      scheduleAutoRetry(2500);
    }
  };

  // Do not subscribe until Firebase Auth is fully ready
  if (auth?.currentUser) {
    attachSnapshotListener();
  } else if (auth) {
    console.log(`[firestoreService] subscribeToOrders: auth.currentUser is null. Waiting for Firebase Auth ready...`);
    checkTargetOrderDirectDoc(TARGET_ORDER_ID).then((direct) => {
      logDiagnostics(false, 0, direct.exists, direct.exists, 'Pre-Auth Inspection');
      if (direct.exists && direct.order) {
        onData([direct.order]);
      }
    });

    authUnsub = onAuthStateChanged(auth, (user) => {
      if (user && !isCleanedUp) {
        console.log(`[firestoreService] onAuthStateChanged resolved valid user: ${user.email} (${user.uid}). Attaching /orders listener...`);
        attachSnapshotListener();
      }
    });
  }

  // After login/session restore, force a fresh subscribeToOrders()
  if (auth) {
    idTokenUnsub = onIdTokenChanged(auth, (user) => {
      if (user && !isCleanedUp) {
        console.log(`[firestoreService] onIdTokenChanged fired for ${user.email}. Re-attaching fresh /orders listener...`);
        attachSnapshotListener();
      }
    });
  }

  return cleanupAll;
}

export function subscribeToCustomers(
  onData: (customers: Customer[]) => void,
  onError?: (err: any) => void
): Unsubscribe {
  const colRef = collection(db, COLLECTIONS.CUSTOMERS);
  return onSnapshot(
    colRef,
    (snapshot) => {
      const items = snapshot.docs.map((d) => sanitizeFirestoreTimestamps<Customer>(normalizeCustomerFromFirestore(d.data(), d.id)));
      onData(items);
    },
    (err) => {
      console.warn('Customers onSnapshot notice:', err?.message || err);
      if (onError) onError(err);
    }
  );
}

export function subscribeToCustomerActivity(
  onData: (activities: CustomerActivity[]) => void,
  onError?: (err: any) => void
): Unsubscribe {
  const colRef = collection(db, COLLECTIONS.CUSTOMER_ACTIVITY);
  return onSnapshot(
    colRef,
    (snapshot) => {
      const items = snapshot.docs.map((d) => sanitizeFirestoreTimestamps<CustomerActivity>(normalizeCustomerActivityFromFirestore(d.data(), d.id)));
      items.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      onData(items);
    },
    (err) => {
      console.warn('Customer Activity onSnapshot notice:', err?.message || err);
      if (onError) onError(err);
    }
  );
}

export function subscribeToTechnicians(
  onData: (technicians: Technician[]) => void,
  onError?: (err: any) => void
): Unsubscribe {
  const colRef = collection(db, COLLECTIONS.TECHNICIANS);
  return onSnapshot(
    colRef,
    (snapshot) => {
      const items = snapshot.docs.map((d) => normalizeTechnicianFromFirestore(d.data(), d.id));
      onData(items);
    },
    (err) => {
      console.warn('Technicians onSnapshot notice:', err?.message || err);
      if (onError) onError(err);
    }
  );
}

export function subscribeToComplaints(
  onData: (complaints: ServiceComplaintRequest[]) => void,
  onError?: (err: any) => void
): Unsubscribe {
  const colRef = collection(db, COLLECTIONS.COMPLAINTS);
  return onSnapshot(
    colRef,
    (snapshot) => {
      const items = snapshot.docs.map((d) => sanitizeFirestoreTimestamps<ServiceComplaintRequest>({ ...(d.data() as ServiceComplaintRequest), id: d.id }));
      onData(items);
    },
    (err) => {
      console.warn('Complaints onSnapshot notice:', err?.message || err);
      if (onError) onError(err);
    }
  );
}

export function subscribeToPayments(
  onData: (payments: Payment[]) => void,
  onError?: (err: any) => void
): Unsubscribe {
  const colRef = collection(db, COLLECTIONS.PAYMENTS);
  return onSnapshot(
    colRef,
    (snapshot) => {
      const items = snapshot.docs.map((d) => sanitizeFirestoreTimestamps<Payment>({ ...(d.data() as Payment), id: d.id }));
      onData(items);
    },
    (err) => {
      console.warn('Payments onSnapshot notice:', err?.message || err);
      if (onError) onError(err);
    }
  );
}

export function subscribeToExpenses(
  onData: (expenses: Expense[]) => void,
  onError?: (err: any) => void
): Unsubscribe {
  const colRef = collection(db, COLLECTIONS.EXPENSES);
  return onSnapshot(
    colRef,
    (snapshot) => {
      const items = snapshot.docs.map((d) => normalizeExpenseFromFirestore(d.data(), d.id));
      items.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime() || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      onData(items);
    },
    (err) => {
      console.warn('Expenses onSnapshot notice:', err?.message || err);
      if (onError) onError(err);
    }
  );
}

export function subscribeToSettings(
  onData: (settings: CompanySettings) => void,
  onError?: (err: any) => void
): Unsubscribe {
  const docRef = doc(db, COLLECTIONS.APP_SETTINGS, 'global');
  return onSnapshot(
    docRef,
    (snapshot) => {
      if (snapshot.exists()) {
        onData(sanitizeFirestoreTimestamps<CompanySettings>({ ...INITIAL_SETTINGS, ...(snapshot.data() as CompanySettings) }));
      } else {
        onData(INITIAL_SETTINGS);
      }
    },
    (err) => {
      console.warn('Settings onSnapshot notice:', err?.message || err);
      if (onError) onError(err);
    }
  );
}

// ----------------------------------------------------
// 5. PRODUCT & SERVICE CRUD IN FIRESTORE
// ----------------------------------------------------

export async function fetchProductsFromFirestore(): Promise<Product[]> {
  try {
    const colRef = collection(db, COLLECTIONS.PRODUCTS);
    const snap = await getDocs(colRef);
    if (snap.empty) {
      return CANONICAL_DVR_CATALOG;
    }
    const items = snap.docs.map((d) => normalizeProductFromFirestore(d.data(), d.id));
    return ensureDvrCatalogInList(items);
  } catch (error) {
    console.error('Error fetching products:', error);
    return CANONICAL_DVR_CATALOG;
  }
}

export async function saveProductToFirestore(product: Partial<Product>): Promise<Product> {
  const formatted = formatProductToFirestore(product);
  const docRef = doc(db, COLLECTIONS.PRODUCTS, formatted.productId);
  await setDoc(docRef, sanitizeForFirestore(formatted), { merge: true });
  return normalizeProductFromFirestore(formatted, formatted.productId);
}

export async function updateProductPriceAndGstInFirestore(
  productId: string, 
  price: number, 
  gstRate: number,
  costProfitPricing?: CostProfitPricing
): Promise<void> {
  const finalPrice = Math.max(0, Number(price) || 0);
  const effectiveGstRate = Math.max(0, Number(gstRate) || 18);
  const pricing: CostProfitPricing = costProfitPricing || {
    productCost: finalPrice,
    profitAmount: 0,
    gstRate: effectiveGstRate,
    gstAmount: 0,
    finalCustomerPrice: finalPrice
  };
  const docRef = doc(db, COLLECTIONS.PRODUCTS, productId);
  await updateDoc(docRef, {
    productCost: pricing.productCost,
    profitAmount: pricing.profitAmount,
    basePrice: pricing.productCost + pricing.profitAmount,
    gstRate: pricing.gstRate,
    gstPercent: pricing.gstRate,
    gstAmount: pricing.gstAmount,
    price: pricing.finalCustomerPrice,
    finalPrice: pricing.finalCustomerPrice,
    finalCustomerPrice: pricing.finalCustomerPrice,
    updatedAt: new Date().toISOString()
  });
}

export async function updateProductImageInFirestore(productId: string, imageUrl: string): Promise<void> {
  const docRef = doc(db, COLLECTIONS.PRODUCTS, productId);
  await updateDoc(docRef, {
    imageUrl: imageUrl,
    hasMissingImage: !imageUrl || imageUrl.includes('placeholder') || imageUrl.includes('missing'),
    updatedAt: new Date().toISOString()
  });
}

export async function toggleProductActiveInFirestore(productId: string, active: boolean): Promise<void> {
  const docRef = doc(db, COLLECTIONS.PRODUCTS, productId);
  await updateDoc(docRef, {
    active: active,
    isActive: active,
    updatedAt: new Date().toISOString()
  });
}

export async function deleteProductFromFirestore(productId: string): Promise<void> {
  const docRef = doc(db, COLLECTIONS.PRODUCTS, productId);
  await deleteDoc(docRef);
}

export async function fetchServicesFromFirestore(): Promise<ServiceItem[]> {
  try {
    const colRef = collection(db, COLLECTIONS.SERVICES);
    const snap = await getDocs(colRef);
    if (snap.empty) {
      return [];
    }
    return snap.docs.map((d) => normalizeServiceFromFirestore(d.data(), d.id));
  } catch (error) {
    console.error('Error fetching services:', error);
    return [];
  }
}

export async function saveServiceToFirestore(service: Partial<ServiceItem>): Promise<ServiceItem> {
  const formatted = formatServiceToFirestore(service);
  const docRef = doc(db, COLLECTIONS.SERVICES, formatted.serviceId);
  await setDoc(docRef, sanitizeForFirestore(formatted), { merge: true });
  return normalizeServiceFromFirestore(formatted, formatted.serviceId);
}

export async function updateServicePriceInFirestore(serviceId: string, basePrice: number, gstRate: number): Promise<void> {
  const gstAmount = Math.round((basePrice * gstRate) / 100);
  const finalPrice = Math.round(basePrice + gstAmount);
  const docRef = doc(db, COLLECTIONS.SERVICES, serviceId);
  await updateDoc(docRef, {
    basePrice: basePrice,
    pricePerUnit: basePrice,
    servicePrice: basePrice,
    price: basePrice,
    gstRate: gstRate,
    gstPercent: gstRate,
    gstAmount: gstAmount,
    finalPrice: finalPrice,
    finalCustomerPrice: finalPrice,
    updatedAt: new Date().toISOString()
  });
}

export async function updateServiceImageInFirestore(serviceId: string, imageUrl: string): Promise<void> {
  const docRef = doc(db, COLLECTIONS.SERVICES, serviceId);
  await updateDoc(docRef, {
    imageUrl: imageUrl,
    hasMissingImage: !imageUrl || imageUrl.includes('placeholder') || imageUrl.includes('missing'),
    updatedAt: new Date().toISOString()
  });
}

export async function toggleServiceActiveInFirestore(serviceId: string, active: boolean): Promise<void> {
  const docRef = doc(db, COLLECTIONS.SERVICES, serviceId);
  await updateDoc(docRef, {
    active: active,
    isActive: active,
    updatedAt: new Date().toISOString()
  });
}

export async function deleteServiceFromFirestore(serviceId: string): Promise<void> {
  const docRef = doc(db, COLLECTIONS.SERVICES, serviceId);
  await deleteDoc(docRef);
}

// ----------------------------------------------------
// 6. CATEGORIES & BRANDS CRUD
// ----------------------------------------------------

export async function fetchBrandsFromFirestore(): Promise<Brand[]> {
  try {
    const colRef = collection(db, COLLECTIONS.BRANDS);
    const snap = await getDocs(colRef);
    if (snap.empty) return [];
    const items = snap.docs.map((d) => {
      const data = d.data();
      const categoryId = data.categoryId || (data.category ? `cat-${String(data.category).toLowerCase().replace(/\s+/g, '')}` : '');
      return {
        brandId: d.id,
        name: data.name || '',
        category: data.category || '',
        categoryId: categoryId,
        categoryIds: data.categoryIds || (categoryId ? [categoryId] : []),
        active: data.active !== undefined ? data.active : true,
        sortOrder: data.sortOrder ?? 0,
        logoUrl: data.logoUrl || '',
        createdAt: data.createdAt,
        updatedAt: data.updatedAt
      } as Brand;
    });
    items.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.name.localeCompare(b.name));
    return items;
  } catch (e) {
    console.error('Error fetching brands:', e);
    return [];
  }
}

export async function saveCategoryToFirestore(category: Category): Promise<void> {
  const docRef = doc(db, COLLECTIONS.CATEGORIES, category.categoryId);
  await setDoc(docRef, sanitizeForFirestore(category), { merge: true });
}

export async function saveBrandToFirestore(brand: Partial<Brand>): Promise<Brand> {
  const rawName = (brand.name || 'Brand').trim();
  const slug = rawName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  const id = brand.brandId || `brand-${slug || Date.now()}`;
  const now = new Date().toISOString();
  const categoryStr = brand.category || 'CCTV';
  const categoryId = brand.categoryId || `cat-${categoryStr.toLowerCase().replace(/\s+/g, '')}`;

  const formatted: Brand = {
    brandId: id,
    name: rawName,
    category: categoryStr,
    categoryId: categoryId,
    categoryIds: brand.categoryIds && brand.categoryIds.length > 0 ? brand.categoryIds : [categoryId],
    active: brand.active !== undefined ? brand.active : true,
    sortOrder: Number(brand.sortOrder ?? 0),
    logoUrl: brand.logoUrl || '',
    createdAt: brand.createdAt || now,
    updatedAt: now
  };

  const docRef = doc(db, COLLECTIONS.BRANDS, id);
  await setDoc(docRef, sanitizeForFirestore(formatted), { merge: true });
  return formatted;
}

export async function toggleBrandActiveInFirestore(brandId: string, active: boolean): Promise<void> {
  const docRef = doc(db, COLLECTIONS.BRANDS, brandId);
  await updateDoc(docRef, {
    active: active,
    updatedAt: new Date().toISOString()
  });
}

export async function deleteBrandFromFirestore(brandId: string): Promise<void> {
  const docRef = doc(db, COLLECTIONS.BRANDS, brandId);
  await deleteDoc(docRef);
}

// ----------------------------------------------------
// 7. ORDERS, CUSTOMERS, TECHNICIANS, COMPLAINTS, PAYMENTS
// ----------------------------------------------------

export async function fetchOrdersFromFirestore(): Promise<Order[]> {
  try {
    console.log('[firestoreService] fetchOrdersFromFirestore: reading live /orders from project homotoz...');
    const colRef = collection(db, COLLECTIONS.ORDERS);
    const snap = await getDocs(colRef);
    const rawCount = snap.docs.length;
    const rawOrders = snap.docs.map((d) => normalizeOrderFromFirestore(d.data(), d.id));
    const filteredOrders = filterOutDeletedOrders(rawOrders);
    console.log(`[firestoreService] fetchOrdersFromFirestore: rawCount=${rawCount}, filteredCount=${filteredOrders.length}`);
    const TARGET_ORDER_ID = 'HMTZ-ORD-1789814421183';
    const target = rawOrders.find((o) => o.id === TARGET_ORDER_ID || (o as any).orderId === TARGET_ORDER_ID);
    if (target) {
      console.log(`[firestoreService] fetchOrdersFromFirestore: target ${TARGET_ORDER_ID} found with status="${target.status}", isTest=${target.isTest}`);
    } else {
      console.log(`[firestoreService] fetchOrdersFromFirestore: target ${TARGET_ORDER_ID} not in collection result.`);
    }
    return filteredOrders;
  } catch (e: any) {
    console.warn('[firestoreService] Notice loading orders from Firestore collection:', e?.message || e);
    try {
      const TARGET_ORDER_ID = 'HMTZ-ORD-1789814421183';
      const singleDoc = await getDoc(doc(db, COLLECTIONS.ORDERS, TARGET_ORDER_ID));
      if (singleDoc.exists()) {
        const item = normalizeOrderFromFirestore(singleDoc.data(), singleDoc.id);
        console.log(`[firestoreService] Direct fetch of ${TARGET_ORDER_ID} succeeded:`, item.id, item.status);
        return filterOutDeletedOrders([item]);
      }
    } catch (innerErr) {
      // ignore
    }
    return [];
  }
}

export async function saveOrderToFirestore(order: Order): Promise<void> {
  const docRef = doc(db, COLLECTIONS.ORDERS, order.id);
  const sanitized = sanitizeForFirestore(order);
  const payload: any = { ...sanitized };

  // Explicitly persist Firebase Auth UID ownership
  if (order.customerId || order.userId) {
    const authUid = String(order.customerId || order.userId).trim();
    payload.customerId = authUid;
    payload.userId = authUid;
  }

  // Explicitly manage all 5 technician fields on Firestore order document
  if (order.technicianId && order.technicianId.trim() !== '') {
    payload.technicianId = order.technicianId.trim();
    payload.technicianName = order.technicianName || 'Technician';
    payload.technicianPhone = order.technicianPhone || '';
    payload.technicianPhotoUrl = order.technicianPhotoUrl || '';
    payload.technicianAssignedAt = order.technicianAssignedAt || new Date().toISOString();
  } else {
    // When unassigning: completely clear all technician fields in Firestore
    payload.technicianId = deleteField();
    payload.technicianName = deleteField();
    payload.technicianPhone = deleteField();
    payload.technicianPhotoUrl = deleteField();
    payload.technicianAssignedAt = deleteField();
  }

  try {
    await setDoc(docRef, payload, { merge: true });
  } catch (setErr) {
    console.warn('[firestoreService] setDoc notice for order:', setErr);
  }

  // Also sync to backend server store so GET /api/admin/orders returns newly placed order immediately
  try {
    const origin = typeof window !== 'undefined' && window.location?.origin ? window.location.origin : '';
    await fetch(`${origin}/api/admin/orders/record`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ order })
    });
  } catch (_) {
    // Non-blocking
  }
}

export async function clearOrderTechnicianInFirestore(orderId: string, additionalUpdates: Partial<Order> = {}): Promise<void> {
  const docRef = doc(db, COLLECTIONS.ORDERS, orderId);
  const payload: any = {
    technicianId: deleteField(),
    technicianName: deleteField(),
    technicianPhone: deleteField(),
    technicianPhotoUrl: deleteField(),
    technicianAssignedAt: deleteField(),
    ...sanitizeForFirestore(additionalUpdates)
  };
  await updateDoc(docRef, payload);
}

export async function deleteOrderFromFirestore(orderId: string): Promise<void> {
  const docRef = doc(db, COLLECTIONS.ORDERS, orderId);
  await deleteDoc(docRef);
}

export async function saveCustomerToFirestore(customer: Customer): Promise<void> {
  const docRef = doc(db, COLLECTIONS.CUSTOMERS, customer.id);
  await setDoc(docRef, sanitizeForFirestore(customer), { merge: true });
}

export async function updateCustomerStatusInFirestore(
  customerId: string, 
  status: CustomerAccountStatus
): Promise<void> {
  const docRef = doc(db, COLLECTIONS.CUSTOMERS, customerId);
  const now = new Date().toISOString();
  await updateDoc(docRef, {
    status: status,
    accountStatus: status,
    updatedAt: now
  });
}

export async function updateCustomerNotesInFirestore(
  customerId: string, 
  notes: string
): Promise<void> {
  const docRef = doc(db, COLLECTIONS.CUSTOMERS, customerId);
  const now = new Date().toISOString();
  await updateDoc(docRef, {
    notes: notes,
    updatedAt: now
  });
}

export async function saveCustomerActivityToFirestore(activity: Partial<CustomerActivity>): Promise<void> {
  const actId = activity.id || activity.activityId || `ACT-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
  const now = activity.timestamp || new Date().toISOString();
  const docRef = doc(db, COLLECTIONS.CUSTOMER_ACTIVITY, actId);
  const record: CustomerActivity = {
    id: actId,
    activityId: actId,
    customerId: activity.customerId || '',
    customerPhone: activity.customerPhone || '',
    customerName: activity.customerName || '',
    activityType: activity.activityType || activity.eventType || 'LOGIN_SUCCESS',
    eventType: activity.eventType || activity.activityType || 'LOGIN_SUCCESS',
    description: activity.description || '',
    timestamp: now,
    createdAt: now,
    appVersion: activity.appVersion || '',
    devicePlatform: activity.devicePlatform || '',
    relatedOrderId: activity.relatedOrderId || '',
    metadata: activity.metadata || {}
  };
  await setDoc(docRef, sanitizeForFirestore(record), { merge: true });
}

export async function fetchTechniciansFromFirestore(): Promise<Technician[]> {
  try {
    const colRef = collection(db, COLLECTIONS.TECHNICIANS);
    const snap = await getDocs(colRef);
    if (snap.empty) {
      return [];
    }
    return snap.docs.map((d) => normalizeTechnicianFromFirestore(d.data(), d.id));
  } catch (e) {
    console.error('Error loading technicians from Firestore:', e);
    return [];
  }
}

export async function saveTechnicianToFirestore(technician: Technician): Promise<void> {
  const docRef = doc(db, COLLECTIONS.TECHNICIANS, technician.id);
  await setDoc(docRef, sanitizeForFirestore(technician), { merge: true });
}

export async function deleteTechnicianFromFirestore(technicianId: string): Promise<void> {
  const docRef = doc(db, COLLECTIONS.TECHNICIANS, technicianId);
  await deleteDoc(docRef);
}

export async function saveComplaintToFirestore(complaint: ServiceComplaintRequest): Promise<void> {
  const docRef = doc(db, COLLECTIONS.COMPLAINTS, complaint.id);
  await setDoc(docRef, sanitizeForFirestore(complaint), { merge: true });
}

export async function savePaymentToFirestore(payment: Payment): Promise<void> {
  const docRef = doc(db, COLLECTIONS.PAYMENTS, payment.id);
  await setDoc(docRef, sanitizeForFirestore(payment), { merge: true });
}

export async function voidPaymentInFirestore(
  paymentId: string, 
  voidData: { voidReason: string; voidedBy: string; voidedAt: string }
): Promise<void> {
  const docRef = doc(db, COLLECTIONS.PAYMENTS, paymentId);
  await updateDoc(docRef, {
    status: 'Voided',
    paymentStatus: 'Failed',
    isVoided: true,
    voidReason: voidData.voidReason,
    voidedBy: voidData.voidedBy,
    voidedAt: voidData.voidedAt,
    updatedAt: voidData.voidedAt
  });
}

export async function adjustPaymentInFirestore(
  paymentId: string, 
  adjustmentData: Partial<Payment>
): Promise<void> {
  const docRef = doc(db, COLLECTIONS.PAYMENTS, paymentId);
  await updateDoc(docRef, sanitizeForFirestore({
    ...adjustmentData,
    status: 'Adjusted',
    updatedAt: new Date().toISOString()
  }));
}

export async function fetchPaymentsByOrderIdFromFirestore(orderId: string): Promise<Payment[]> {
  try {
    const colRef = collection(db, COLLECTIONS.PAYMENTS);
    const q = query(colRef, where('orderId', '==', orderId));
    const snap = await getDocs(q);
    return snap.docs.map((d) => sanitizeFirestoreTimestamps<Payment>({ ...(d.data() as Payment), id: d.id }));
  } catch (err) {
    console.error('Error fetching payments for order:', err);
    return [];
  }
}

export async function saveSettingsToFirestore(settings: CompanySettings): Promise<void> {
  const docRef = doc(db, COLLECTIONS.APP_SETTINGS, 'global');
  await setDoc(docRef, sanitizeForFirestore(settings), { merge: true });
  // Also sync to 'settings' collection for backward compatibility
  const legacyRef = doc(db, COLLECTIONS.SETTINGS, 'company');
  await setDoc(legacyRef, sanitizeForFirestore(settings), { merge: true });
}

// ----------------------------------------------------
// 8. EXPENSES & PROFIT/LOSS DATA PERSISTENCE
// ----------------------------------------------------

export async function fetchExpensesFromFirestore(): Promise<Expense[]> {
  try {
    const colRef = collection(db, COLLECTIONS.EXPENSES);
    const snap = await getDocs(colRef);
    if (snap.empty) {
      return [];
    }
    const items = snap.docs.map((d) => normalizeExpenseFromFirestore(d.data(), d.id));
    items.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime() || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return items;
  } catch (e) {
    console.error('Error loading expenses from Firestore:', e);
    return [];
  }
}

export async function saveExpenseToFirestore(expense: Partial<Expense>): Promise<Expense> {
  const now = new Date().toISOString();
  const id = expense.id || expense.expenseId || `EXP-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
  const date = expense.date || now.split('T')[0];
  const rawAmt = Number(expense.amount ?? 0);
  const amount = isNaN(rawAmt) ? 0 : Math.max(0, rawAmt);

  const formatted: Expense = {
    id,
    expenseId: id,
    date,
    category: expense.category || 'Miscellaneous',
    amount,
    paymentMode: expense.paymentMode || 'Cash',
    description: (expense.description || '').trim(),
    vendorPayee: (expense.vendorPayee || expense.vendorPayee || '').trim(),
    receiptUrl: expense.receiptUrl || '',
    receiptFileName: expense.receiptFileName || '',
    createdByUid: expense.createdByUid || '',
    createdByName: expense.createdByName || '',
    createdByEmail: expense.createdByEmail || '',
    createdAt: expense.createdAt || now,
    updatedAt: now,
    updatedByUid: expense.updatedByUid,
    updatedByName: expense.updatedByName,
    notes: expense.notes || '',
    referenceNumber: (expense.referenceNumber || '').trim()
  };

  const docRef = doc(db, COLLECTIONS.EXPENSES, id);
  await setDoc(docRef, sanitizeForFirestore(formatted), { merge: true });
  return formatted;
}

export async function deleteExpenseFromFirestore(expenseId: string): Promise<void> {
  const docRef = doc(db, COLLECTIONS.EXPENSES, expenseId);
  await deleteDoc(docRef);
}

// ----------------------------------------------------
// 9. SUPPLIERS DIRECTORY PERSISTENCE
// ----------------------------------------------------

export const normalizeSupplierFromFirestore = (docData: any, docId: string): Supplier => {
  const id = docData.id || docData.supplierId || docId;
  const now = new Date().toISOString();
  return {
    id,
    supplierId: id,
    name: docData.name || 'Unnamed Supplier',
    phone: docData.phone || '',
    email: docData.email || '',
    gstin: (docData.gstin || '').toUpperCase().trim(),
    address: docData.address || '',
    contactPerson: docData.contactPerson || '',
    status: docData.status === 'Inactive' ? 'Inactive' : 'Active',
    totalPurchases: Number(docData.totalPurchases ?? 0),
    totalPaid: Number(docData.totalPaid ?? 0),
    totalDue: Number(docData.totalDue ?? 0),
    notes: docData.notes || '',
    createdAt: docData.createdAt || now,
    updatedAt: docData.updatedAt || now,
    createdByUid: docData.createdByUid,
    createdByName: docData.createdByName
  };
};

export async function fetchSuppliersFromFirestore(): Promise<Supplier[]> {
  try {
    const colRef = collection(db, COLLECTIONS.SUPPLIERS);
    const snap = await getDocs(colRef);
    if (snap.empty) {
      return [];
    }
    return snap.docs.map((d) => normalizeSupplierFromFirestore(d.data(), d.id));
  } catch (e) {
    console.error('Error fetching suppliers from Firestore:', e);
    return [];
  }
}

export async function saveSupplierToFirestore(supplier: Partial<Supplier>): Promise<Supplier> {
  const now = new Date().toISOString();
  const id = supplier.id || supplier.supplierId || `SUP-${Math.floor(100 + Math.random() * 900)}`;
  
  const formatted: Supplier = {
    id,
    supplierId: id,
    name: (supplier.name || '').trim(),
    phone: (supplier.phone || '').trim(),
    email: (supplier.email || '').trim(),
    gstin: (supplier.gstin || '').toUpperCase().trim(),
    address: (supplier.address || '').trim(),
    contactPerson: (supplier.contactPerson || '').trim(),
    status: supplier.status === 'Inactive' ? 'Inactive' : 'Active',
    totalPurchases: Number(supplier.totalPurchases ?? 0),
    totalPaid: Number(supplier.totalPaid ?? 0),
    totalDue: Number(supplier.totalDue ?? Math.max(0, Number(supplier.totalPurchases ?? 0) - Number(supplier.totalPaid ?? 0))),
    notes: supplier.notes || '',
    createdAt: supplier.createdAt || now,
    updatedAt: now,
    createdByUid: supplier.createdByUid,
    createdByName: supplier.createdByName
  };

  const docRef = doc(db, COLLECTIONS.SUPPLIERS, id);
  await setDoc(docRef, sanitizeForFirestore(formatted), { merge: true });
  return formatted;
}

export async function deleteSupplierFromFirestore(supplierId: string): Promise<void> {
  const docRef = doc(db, COLLECTIONS.SUPPLIERS, supplierId);
  await deleteDoc(docRef);
}

export function subscribeToSuppliers(
  onData: (suppliers: Supplier[]) => void,
  onError?: (err: any) => void
): Unsubscribe {
  const colRef = collection(db, COLLECTIONS.SUPPLIERS);
  return onSnapshot(
    colRef,
    (snapshot) => {
      const list = snapshot.docs.map((d) => normalizeSupplierFromFirestore(d.data(), d.id));
      list.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
      onData(list);
    },
    (err) => {
      console.warn('Suppliers onSnapshot notice:', err?.message || err);
      if (onError) onError(err);
    }
  );
}

// ----------------------------------------------------
// 10. PURCHASES & BILLS PERSISTENCE
// ----------------------------------------------------

export const normalizePurchaseFromFirestore = (docData: any, docId: string): Purchase => {
  const id = docData.id || docData.purchaseId || docId;
  const now = new Date().toISOString();
  
  let rawItems = docData.items;
  if (typeof rawItems === 'string') {
    try {
      rawItems = JSON.parse(rawItems);
    } catch {
      rawItems = [];
    }
  }
  const items: PurchaseItem[] = Array.isArray(rawItems)
    ? rawItems.map((item: any) => ({
        productId: item.productId || '',
        productName: item.productName || 'Item',
        sku: item.sku || '',
        model: item.model || '',
        category: item.category || '',
        quantity: Number(item.quantity ?? 1),
        purchasePrice: Number(item.purchasePrice ?? item.price ?? 0),
        gstRate: Number(item.gstRate ?? 18),
        gstAmount: Number(item.gstAmount ?? 0),
        discount: Number(item.discount ?? 0),
        totalPrice: Number(item.totalPrice ?? ((Number(item.quantity ?? 1) * Number(item.purchasePrice ?? 0)) - Number(item.discount ?? 0) + Number(item.gstAmount ?? 0))),
        serialNumbers: Array.isArray(item.serialNumbers) ? item.serialNumbers : []
      }))
    : [];

  const subTotal = Number(docData.subTotal ?? 0);
  const totalDiscount = Number(docData.totalDiscount ?? 0);
  const totalGst = Number(docData.totalGst ?? 0);
  const grandTotal = Number(docData.grandTotal ?? (subTotal - totalDiscount + totalGst));
  const amountPaid = Number(docData.amountPaid ?? 0);
  const balanceDue = Number(docData.balanceDue ?? Math.max(0, grandTotal - amountPaid));

  let paymentStatus: 'Paid' | 'Partially Paid' | 'Due' = docData.paymentStatus || 'Due';
  if (amountPaid >= grandTotal && grandTotal > 0) {
    paymentStatus = 'Paid';
  } else if (amountPaid > 0) {
    paymentStatus = 'Partially Paid';
  }

  return {
    id,
    purchaseId: id,
    billNumber: docData.billNumber || '',
    supplierId: docData.supplierId || '',
    supplierName: docData.supplierName || 'Unknown Supplier',
    supplierPhone: docData.supplierPhone || '',
    supplierGstin: docData.supplierGstin || '',
    purchaseDate: docData.purchaseDate || now.split('T')[0],
    items,
    subTotal,
    totalDiscount,
    totalGst,
    grandTotal,
    amountPaid,
    balanceDue,
    paymentStatus,
    paymentMode: docData.paymentMode || 'Bank Transfer',
    paymentReference: docData.paymentReference || '',
    invoiceUrl: docData.invoiceUrl || '',
    invoiceFileName: docData.invoiceFileName || '',
    status: docData.status || 'Received',
    stockUpdated: docData.stockUpdated !== undefined ? !!docData.stockUpdated : true,
    notes: docData.notes || '',
    createdByUid: docData.createdByUid,
    createdByName: docData.createdByName,
    createdByEmail: docData.createdByEmail,
    createdAt: docData.createdAt || now,
    updatedAt: docData.updatedAt || now
  };
};

export async function fetchPurchasesFromFirestore(): Promise<Purchase[]> {
  try {
    const colRef = collection(db, COLLECTIONS.PURCHASES);
    const snap = await getDocs(colRef);
    if (snap.empty) {
      return [];
    }
    const list = snap.docs.map((d) => normalizePurchaseFromFirestore(d.data(), d.id));
    list.sort((a, b) => new Date(b.purchaseDate).getTime() - new Date(a.purchaseDate).getTime() || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return list;
  } catch (e) {
    console.error('Error fetching purchases from Firestore:', e);
    return [];
  }
}

export async function savePurchaseToFirestore(purchase: Partial<Purchase>): Promise<Purchase> {
  const now = new Date().toISOString();
  const id = purchase.id || purchase.purchaseId || `PO-${Math.floor(1000 + Math.random() * 9000)}`;

  const subTotal = Number(purchase.subTotal ?? 0);
  const totalDiscount = Number(purchase.totalDiscount ?? 0);
  const totalGst = Number(purchase.totalGst ?? 0);
  const grandTotal = Number(purchase.grandTotal ?? Math.max(0, subTotal - totalDiscount + totalGst));
  const amountPaid = Number(purchase.amountPaid ?? 0);
  const balanceDue = Number(purchase.balanceDue ?? Math.max(0, grandTotal - amountPaid));

  let paymentStatus: 'Paid' | 'Partially Paid' | 'Due' = purchase.paymentStatus || 'Due';
  if (amountPaid >= grandTotal && grandTotal > 0) {
    paymentStatus = 'Paid';
  } else if (amountPaid > 0) {
    paymentStatus = 'Partially Paid';
  } else {
    paymentStatus = 'Due';
  }

  const formatted: Purchase = {
    id,
    purchaseId: id,
    billNumber: (purchase.billNumber || '').trim(),
    supplierId: purchase.supplierId || '',
    supplierName: (purchase.supplierName || '').trim(),
    supplierPhone: (purchase.supplierPhone || '').trim(),
    supplierGstin: (purchase.supplierGstin || '').trim(),
    purchaseDate: purchase.purchaseDate || now.split('T')[0],
    items: purchase.items || [],
    subTotal,
    totalDiscount,
    totalGst,
    grandTotal,
    amountPaid,
    balanceDue,
    paymentStatus,
    paymentMode: purchase.paymentMode || 'Bank Transfer',
    paymentReference: (purchase.paymentReference || '').trim(),
    invoiceUrl: purchase.invoiceUrl || '',
    invoiceFileName: purchase.invoiceFileName || '',
    status: purchase.status || 'Received',
    stockUpdated: purchase.stockUpdated !== undefined ? purchase.stockUpdated : true,
    notes: purchase.notes || '',
    createdByUid: purchase.createdByUid,
    createdByName: purchase.createdByName,
    createdByEmail: purchase.createdByEmail,
    createdAt: purchase.createdAt || now,
    updatedAt: now
  };

  const docRef = doc(db, COLLECTIONS.PURCHASES, id);
  await setDoc(docRef, sanitizeForFirestore(formatted), { merge: true });
  return formatted;
}

export async function deletePurchaseFromFirestore(purchaseId: string): Promise<void> {
  const docRef = doc(db, COLLECTIONS.PURCHASES, purchaseId);
  await deleteDoc(docRef);
}

export function subscribeToPurchases(
  onData: (purchases: Purchase[]) => void,
  onError?: (err: any) => void
): Unsubscribe {
  const colRef = collection(db, COLLECTIONS.PURCHASES);
  return onSnapshot(
    colRef,
    (snapshot) => {
      const list = snapshot.docs.map((d) => normalizePurchaseFromFirestore(d.data(), d.id));
      list.sort((a, b) => new Date(b.purchaseDate).getTime() - new Date(a.purchaseDate).getTime() || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      onData(list);
    },
    (err) => {
      console.warn('Purchases onSnapshot notice:', err?.message || err);
      if (onError) onError(err);
    }
  );
}

// ----------------------------------------------------
// 11. INVENTORY STOCK TRANSACTIONS & MOVEMENT LEDGER
// ----------------------------------------------------

export const normalizeStockTransactionFromFirestore = (docData: any, docId: string): StockTransaction => {
  const id = docData.id || docData.transactionId || docId;
  const now = new Date().toISOString();
  return {
    id,
    transactionId: id,
    productId: docData.productId || '',
    productName: docData.productName || 'Product',
    sku: docData.sku || '',
    model: docData.model || '',
    category: docData.category || '',
    type: docData.type || 'MANUAL_IN',
    quantity: Number(docData.quantity ?? 0),
    previousStock: Number(docData.previousStock ?? 0),
    newStock: Number(docData.newStock ?? 0),
    unitCost: docData.unitCost !== undefined ? Number(docData.unitCost) : undefined,
    referenceType: docData.referenceType || 'MANUAL',
    referenceId: docData.referenceId || '',
    reason: docData.reason || 'Inventory adjustment',
    serialNumbers: Array.isArray(docData.serialNumbers) ? docData.serialNumbers : [],
    actorUid: docData.actorUid || '',
    actorName: docData.actorName || 'System Admin',
    actorEmail: docData.actorEmail || '',
    timestamp: docData.timestamp || now
  };
};

export async function fetchStockTransactionsFromFirestore(): Promise<StockTransaction[]> {
  try {
    const colRef = collection(db, COLLECTIONS.STOCK_TRANSACTIONS);
    const snap = await getDocs(colRef);
    if (snap.empty) {
      return [];
    }
    const list = snap.docs.map((d) => normalizeStockTransactionFromFirestore(d.data(), d.id));
    list.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    return list;
  } catch (e) {
    console.error('Error fetching stock transactions from Firestore:', e);
    return [];
  }
}

export async function saveStockTransactionToFirestore(transaction: Partial<StockTransaction>): Promise<StockTransaction> {
  const now = new Date().toISOString();
  const id = transaction.id || transaction.transactionId || `STX-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
  
  const formatted: StockTransaction = {
    id,
    transactionId: id,
    productId: transaction.productId || '',
    productName: transaction.productName || '',
    sku: transaction.sku || '',
    model: transaction.model || '',
    category: transaction.category || '',
    type: transaction.type || 'MANUAL_IN',
    quantity: Math.abs(Number(transaction.quantity ?? 0)),
    previousStock: Number(transaction.previousStock ?? 0),
    newStock: Number(transaction.newStock ?? 0),
    unitCost: transaction.unitCost !== undefined ? Number(transaction.unitCost) : undefined,
    referenceType: transaction.referenceType || 'MANUAL',
    referenceId: transaction.referenceId || '',
    reason: transaction.reason || 'Stock update',
    serialNumbers: Array.isArray(transaction.serialNumbers) ? transaction.serialNumbers : [],
    actorUid: transaction.actorUid || '',
    actorName: transaction.actorName || 'Admin',
    actorEmail: transaction.actorEmail || '',
    timestamp: transaction.timestamp || now
  };

  const docRef = doc(db, COLLECTIONS.STOCK_TRANSACTIONS, id);
  await setDoc(docRef, sanitizeForFirestore(formatted), { merge: true });
  return formatted;
}

export function subscribeToStockTransactions(
  onData: (txs: StockTransaction[]) => void,
  onError?: (err: any) => void
): Unsubscribe {
  const colRef = collection(db, COLLECTIONS.STOCK_TRANSACTIONS);
  return onSnapshot(
    colRef,
    (snapshot) => {
      const list = snapshot.docs.map((d) => normalizeStockTransactionFromFirestore(d.data(), d.id));
      list.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      onData(list);
    },
    (err) => {
      console.warn('Stock transactions onSnapshot notice:', err?.message || err);
      if (onError) onError(err);
    }
  );
}

export async function updateProductStockInFirestore(
  productId: string, 
  newStock: number, 
  minStockLevel?: number,
  stockStatus?: 'In Stock' | 'Low Stock' | 'Out of Stock'
): Promise<void> {
  const finalMinStock = minStockLevel !== undefined ? minStockLevel : 5;
  let finalStatus = stockStatus;
  if (!finalStatus) {
    if (newStock <= 0) finalStatus = 'Out of Stock';
    else if (newStock <= finalMinStock) finalStatus = 'Low Stock';
    else finalStatus = 'In Stock';
  }

  const docRef = doc(db, COLLECTIONS.PRODUCTS, productId);
  await updateDoc(docRef, sanitizeForFirestore({
    stock: newStock,
    currentStock: newStock,
    stockStatus: finalStatus,
    updatedAt: new Date().toISOString()
  }));
}

// ----------------------------------------------------
// AMC & SUBSCRIPTIONS SYSTEM
// ----------------------------------------------------

export const INITIAL_AMC_PLANS: AMCPlan[] = [
  {
    id: 'PLAN-CCTV-ANNUAL',
    planId: 'PLAN-CCTV-ANNUAL',
    name: 'CCTV Comprehensive Annual Care',
    category: 'CCTV',
    categoryId: 'cat-cctv',
    description: 'Complete annual maintenance covering camera sensor calibration, lens cleaning, DVR/NVR health, power supply testing, and connector integrity.',
    validityMonths: 12,
    totalVisits: 4,
    routineServiceFrequencyMonths: 3,
    breakdownVisitsIncluded: 2,
    basePrice: 3999,
    gstRate: 18,
    finalPrice: 4719,
    features: [
      '4 Scheduled Preventive Quarterly Maintenance Visits',
      '2 Priority Breakdown & Emergency Callouts Included',
      'Lens Cleaning & Camera Focus Calibration',
      'Hard Disk Health, Recording Log & Storage Optimization',
      'BNC / RJ45 Connector Re-crimping & Power Adapter Check',
      'Priority 4-Hour Response Time for Service Complaints'
    ],
    active: true,
    sortOrder: 1,
    createdAt: new Date().toISOString()
  },
  {
    id: 'PLAN-DOORLOCK-GOLD',
    planId: 'PLAN-DOORLOCK-GOLD',
    name: 'Smart Door Lock Gold Care',
    category: 'Door Lock',
    categoryId: 'cat-doorlock',
    description: 'Comprehensive digital lock servicing including biometric optical cleaning, mortise lubrication, firmware updates, and battery replacement audits.',
    validityMonths: 12,
    totalVisits: 3,
    routineServiceFrequencyMonths: 4,
    breakdownVisitsIncluded: 1,
    basePrice: 2499,
    gstRate: 18,
    finalPrice: 2949,
    features: [
      '3 Routine Preventive Servicing Visits per Year',
      '1 Free Emergency Lockout Assistance Visit',
      'Biometric Fingerprint Scanner Recalibration',
      'Deadbolt & Latch Alignment and Lubrication',
      'WiFi Bridge / Zigbee Connectivity Diagnostics',
      'Firmware Updates & Free Alkaline Battery Testing'
    ],
    active: true,
    sortOrder: 2,
    createdAt: new Date().toISOString()
  },
  {
    id: 'PLAN-FULL-SECURITY-PRO',
    planId: 'PLAN-FULL-SECURITY-PRO',
    name: 'Full Home Security & Automation Pro',
    category: 'Home Security',
    categoryId: 'cat-security',
    description: 'All-inclusive annual maintenance for Video Door Phones, smart alarm panels, motion PIR sensors, and motorized smart gates.',
    validityMonths: 12,
    totalVisits: 6,
    routineServiceFrequencyMonths: 2,
    breakdownVisitsIncluded: 3,
    basePrice: 7999,
    gstRate: 18,
    finalPrice: 9439,
    features: [
      '6 Routine Bi-Monthly Inspection & Cleaning Visits',
      '3 Dedicated Emergency Breakdown Callouts',
      'VDP Outdoor Camera & Indoor Intercom Screen Diagnostics',
      'Siren, Magnetic Door Contacts & PIR Sensor RF Testing',
      'Motorized Gate Rack, Pinion Lubrication & Limit Switch Calibration',
      '24/7 Dedicated Operations Dispatch SLA'
    ],
    active: true,
    sortOrder: 3,
    createdAt: new Date().toISOString()
  }
];

export const normalizeAMCPlanFromFirestore = (data: any, docId: string): AMCPlan => {
  const basePrice = Number(data.basePrice ?? data.price ?? 0);
  const gstRate = Number(data.gstRate ?? 18);
  const finalPrice = Number(data.finalPrice ?? Math.round(basePrice + (basePrice * gstRate) / 100));

  return {
    id: docId || data.id || data.planId || `PLAN-${Date.now()}`,
    planId: docId || data.planId || data.id,
    name: data.name || 'Unnamed AMC Plan',
    category: data.category || 'CCTV',
    categoryId: data.categoryId || '',
    description: data.description || '',
    validityMonths: Number(data.validityMonths ?? 12),
    totalVisits: Number(data.totalVisits ?? 4),
    routineServiceFrequencyMonths: Number(data.routineServiceFrequencyMonths ?? 3),
    breakdownVisitsIncluded: Number(data.breakdownVisitsIncluded ?? 2),
    basePrice,
    gstRate,
    finalPrice,
    features: Array.isArray(data.features) ? data.features : [],
    active: data.active !== false,
    sortOrder: Number(data.sortOrder ?? 1),
    createdAt: data.createdAt ? parseAnyDate(data.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: data.updatedAt ? parseAnyDate(data.updatedAt).toISOString() : undefined
  };
};

export const formatAMCPlanToFirestore = (plan: Partial<AMCPlan>): Record<string, any> => {
  const basePrice = Number(plan.basePrice ?? 0);
  const gstRate = Number(plan.gstRate ?? 18);
  const finalPrice = Number(plan.finalPrice ?? Math.round(basePrice + (basePrice * gstRate) / 100));
  const id = plan.id || plan.planId || `PLAN-${Date.now()}`;

  return {
    id,
    planId: id,
    name: plan.name || 'AMC Plan',
    category: plan.category || 'CCTV',
    categoryId: plan.categoryId || '',
    description: plan.description || '',
    validityMonths: Number(plan.validityMonths ?? 12),
    totalVisits: Number(plan.totalVisits ?? 4),
    routineServiceFrequencyMonths: Number(plan.routineServiceFrequencyMonths ?? 3),
    breakdownVisitsIncluded: Number(plan.breakdownVisitsIncluded ?? 0),
    basePrice,
    gstRate,
    finalPrice,
    features: Array.isArray(plan.features) ? plan.features : [],
    active: plan.active !== false,
    sortOrder: Number(plan.sortOrder ?? 1),
    updatedAt: new Date().toISOString(),
    createdAt: plan.createdAt || new Date().toISOString()
  };
};

export const normalizeAMCSubscriptionFromFirestore = (data: any, docId: string): AMCSubscription => {
  const totalVisits = Number(data.totalVisits ?? 4);
  const visitsUsed = Number(data.visitsUsed ?? 0);
  const visitsRemaining = data.visitsRemaining !== undefined 
    ? Number(data.visitsRemaining) 
    : Math.max(0, totalVisits - visitsUsed);

  const planPrice = Number(data.planPrice ?? data.basePrice ?? 0);
  const gstRate = Number(data.gstRate ?? 18);
  const totalAmount = Number(data.totalAmount ?? data.finalPrice ?? Math.round(planPrice + (planPrice * gstRate) / 100));
  const amountPaid = Number(data.amountPaid ?? 0);
  const balanceDue = Number(data.balanceDue ?? Math.max(0, totalAmount - amountPaid));

  // Determine renewalDue flag based on expiration date (if <= 30 days remaining or expired)
  const expiry = data.expiryDate ? new Date(data.expiryDate) : null;
  const now = new Date();
  const isExpiringSoon = expiry ? (expiry.getTime() - now.getTime()) <= (30 * 24 * 60 * 60 * 1000) : false;
  const renewalDue = data.renewalDue !== undefined ? Boolean(data.renewalDue) : isExpiringSoon;

  return {
    id: docId || data.id || `AMC-${Date.now()}`,
    subscriptionNumber: data.subscriptionNumber || docId || data.id,
    customerId: data.customerId || '',
    customerName: data.customerName || 'Customer',
    customerPhone: data.customerPhone || '',
    customerEmail: data.customerEmail || '',
    serviceAddress: data.serviceAddress || '',
    category: data.category || 'CCTV',
    categoryId: data.categoryId || '',
    planId: data.planId || '',
    planName: data.planName || 'AMC Plan',
    startDate: data.startDate || new Date().toISOString().split('T')[0],
    expiryDate: data.expiryDate || new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    totalVisits,
    visitsUsed,
    visitsRemaining,
    routineFrequencyMonths: Number(data.routineFrequencyMonths ?? 3),
    nextServiceDue: data.nextServiceDue || '',
    status: (data.status as AMCSubscriptionStatus) || 'Active',
    paymentStatus: (data.paymentStatus as AMCPaymentStatus) || 'Paid',
    planPrice,
    gstRate,
    totalAmount,
    amountPaid,
    balanceDue,
    paymentMethod: data.paymentMethod || 'Online / UPI',
    paymentId: data.paymentId || '',
    renewalDue,
    autoRenew: Boolean(data.autoRenew),
    notes: data.notes || '',
    assignedTechnicianId: data.assignedTechnicianId || '',
    assignedTechnicianName: data.assignedTechnicianName || '',
    assignedTechnicianPhone: data.assignedTechnicianPhone || '',
    previousSubscriptionId: data.previousSubscriptionId || '',
    renewedSubscriptionId: data.renewedSubscriptionId || '',
    createdAt: data.createdAt ? parseAnyDate(data.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: data.updatedAt ? parseAnyDate(data.updatedAt).toISOString() : undefined,
    createdByUid: data.createdByUid || '',
    createdByName: data.createdByName || ''
  };
};

export const formatAMCSubscriptionToFirestore = (sub: Partial<AMCSubscription>): Record<string, any> => {
  const id = sub.id || `AMC-${Date.now()}`;
  const totalVisits = Number(sub.totalVisits ?? 4);
  const visitsUsed = Number(sub.visitsUsed ?? 0);
  const visitsRemaining = Math.max(0, totalVisits - visitsUsed);

  const planPrice = Number(sub.planPrice ?? 0);
  const gstRate = Number(sub.gstRate ?? 18);
  const totalAmount = Number(sub.totalAmount ?? Math.round(planPrice + (planPrice * gstRate) / 100));
  const amountPaid = Number(sub.amountPaid ?? totalAmount);
  const balanceDue = Number(sub.balanceDue ?? Math.max(0, totalAmount - amountPaid));

  return {
    id,
    subscriptionNumber: sub.subscriptionNumber || id,
    customerId: sub.customerId || '',
    customerName: sub.customerName || '',
    customerPhone: sub.customerPhone || '',
    customerEmail: sub.customerEmail || '',
    serviceAddress: sub.serviceAddress || '',
    category: sub.category || 'CCTV',
    categoryId: sub.categoryId || '',
    planId: sub.planId || '',
    planName: sub.planName || '',
    startDate: sub.startDate || new Date().toISOString().split('T')[0],
    expiryDate: sub.expiryDate || '',
    totalVisits,
    visitsUsed,
    visitsRemaining,
    routineFrequencyMonths: Number(sub.routineFrequencyMonths ?? 3),
    nextServiceDue: sub.nextServiceDue || '',
    status: sub.status || 'Active',
    paymentStatus: sub.paymentStatus || 'Paid',
    planPrice,
    gstRate,
    totalAmount,
    amountPaid,
    balanceDue,
    paymentMethod: sub.paymentMethod || 'Online / UPI',
    paymentId: sub.paymentId || '',
    renewalDue: Boolean(sub.renewalDue),
    autoRenew: Boolean(sub.autoRenew),
    notes: sub.notes || '',
    assignedTechnicianId: sub.assignedTechnicianId || '',
    assignedTechnicianName: sub.assignedTechnicianName || '',
    assignedTechnicianPhone: sub.assignedTechnicianPhone || '',
    previousSubscriptionId: sub.previousSubscriptionId || '',
    renewedSubscriptionId: sub.renewedSubscriptionId || '',
    createdAt: sub.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    createdByUid: sub.createdByUid || '',
    createdByName: sub.createdByName || ''
  };
};

export const normalizeAMCVisitFromFirestore = (data: any, docId: string): AMCVisit => {
  return {
    id: docId || data.id || `VISIT-${Date.now()}`,
    subscriptionId: data.subscriptionId || '',
    subscriptionNumber: data.subscriptionNumber || data.subscriptionId || '',
    customerId: data.customerId || '',
    customerName: data.customerName || 'Customer',
    customerPhone: data.customerPhone || '',
    serviceAddress: data.serviceAddress || '',
    category: data.category || 'CCTV',
    planName: data.planName || '',
    visitType: (data.visitType as AMCVisitType) || 'Routine Service',
    scheduledDate: data.scheduledDate || new Date().toISOString().split('T')[0],
    completedDate: data.completedDate ? parseAnyDate(data.completedDate).toISOString() : undefined,
    technicianId: data.technicianId || '',
    technicianName: data.technicianName || '',
    technicianPhone: data.technicianPhone || '',
    status: (data.status as AMCVisitStatus) || 'Scheduled',
    checklist: Array.isArray(data.checklist) ? data.checklist : [],
    notes: data.notes || '',
    technicianRemarks: data.technicianRemarks || '',
    customerSignatureUrl: data.customerSignatureUrl || '',
    createdAt: data.createdAt ? parseAnyDate(data.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: data.updatedAt ? parseAnyDate(data.updatedAt).toISOString() : undefined,
    createdByUid: data.createdByUid || '',
    createdByName: data.createdByName || ''
  };
};

export const formatAMCVisitToFirestore = (visit: Partial<AMCVisit>): Record<string, any> => {
  const id = visit.id || `VISIT-${Date.now()}`;
  return {
    id,
    subscriptionId: visit.subscriptionId || '',
    subscriptionNumber: visit.subscriptionNumber || visit.subscriptionId || '',
    customerId: visit.customerId || '',
    customerName: visit.customerName || '',
    customerPhone: visit.customerPhone || '',
    serviceAddress: visit.serviceAddress || '',
    category: visit.category || 'CCTV',
    planName: visit.planName || '',
    visitType: visit.visitType || 'Routine Service',
    scheduledDate: visit.scheduledDate || new Date().toISOString().split('T')[0],
    completedDate: visit.completedDate || '',
    technicianId: visit.technicianId || '',
    technicianName: visit.technicianName || '',
    technicianPhone: visit.technicianPhone || '',
    status: visit.status || 'Scheduled',
    checklist: Array.isArray(visit.checklist) ? visit.checklist : [],
    notes: visit.notes || '',
    technicianRemarks: visit.technicianRemarks || '',
    customerSignatureUrl: visit.customerSignatureUrl || '',
    createdAt: visit.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    createdByUid: visit.createdByUid || '',
    createdByName: visit.createdByName || ''
  };
};

// ----------------------------------------------------
// AMC FIRESTORE SUBSCRIPTION & CRUD METHODS
// ----------------------------------------------------

export function subscribeToAMCPlans(
  onData: (plans: AMCPlan[]) => void,
  onError?: (err: any) => void
): Unsubscribe {
  const colRef = collection(db, COLLECTIONS.AMC_PLANS);
  return onSnapshot(
    colRef,
    (snapshot) => {
      const plans = snapshot.docs.map((d) => normalizeAMCPlanFromFirestore(d.data(), d.id));
      plans.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
      onData(plans);
    },
    (err) => {
      console.warn('AMC plans onSnapshot notice:', err?.message || err);
      if (onError) onError(err);
    }
  );
}

export async function fetchAMCPlansFromFirestore(): Promise<AMCPlan[]> {
  try {
    const colRef = collection(db, COLLECTIONS.AMC_PLANS);
    const snap = await getDocs(colRef);
    const plans = snap.docs.map((d) => normalizeAMCPlanFromFirestore(d.data(), d.id));
    plans.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
    return plans;
  } catch (err) {
    console.error('Error fetching AMC plans:', err);
    return [];
  }
}

export async function saveAMCPlanToFirestore(plan: Partial<AMCPlan>): Promise<AMCPlan> {
  const id = plan.id || plan.planId || `PLAN-${Date.now()}`;
  const docRef = doc(db, COLLECTIONS.AMC_PLANS, id);
  const formatted = formatAMCPlanToFirestore({ ...plan, id });
  await setDoc(docRef, sanitizeForFirestore(formatted), { merge: true });
  return normalizeAMCPlanFromFirestore(formatted, id);
}

export async function deleteAMCPlanFromFirestore(planId: string): Promise<void> {
  const docRef = doc(db, COLLECTIONS.AMC_PLANS, planId);
  await deleteDoc(docRef);
}

export async function seedInitialAMCPlansIfEmpty(): Promise<void> {
  try {
    const snap = await getDocs(collection(db, COLLECTIONS.AMC_PLANS));
    if (snap.empty) {
      console.log('Seeding initial AMC Plans catalog into Firestore...');
      const batch = writeBatch(db);
      for (const p of INITIAL_AMC_PLANS) {
        const docRef = doc(db, COLLECTIONS.AMC_PLANS, p.id);
        batch.set(docRef, sanitizeForFirestore(formatAMCPlanToFirestore(p)));
      }
      await batch.commit();
      console.log('AMC Plans catalog seeded successfully.');
    }
  } catch (err) {
    console.warn('Notice seeding AMC plans:', err);
  }
}

export async function seedInitialTechniciansIfEmpty(): Promise<void> {
  try {
    const snap = await getDocs(collection(db, COLLECTIONS.TECHNICIANS));
    if (snap.empty) {
      console.log('Seeding initial certified technicians roster into Firestore...');
      const batch = writeBatch(db);
      for (const tech of INITIAL_TECHNICIANS) {
        const docRef = doc(db, COLLECTIONS.TECHNICIANS, tech.id);
        batch.set(docRef, sanitizeForFirestore(tech));
      }
      await batch.commit();
      console.log('Technicians roster seeded successfully.');
    }
  } catch (err) {
    console.warn('Notice seeding technicians:', err);
  }
}

export async function seedInitialOrdersIfEmpty(): Promise<void> {
  // Stale/mock/demo fallback data seeding completely removed to maintain strict Firestore live integrity
  markOrdersSeedInitialized();
}

export async function seedInitialProductsIfEmpty(): Promise<void> {
  try {
    const snap = await getDocs(collection(db, COLLECTIONS.PRODUCTS));
    const existingIds = new Set(snap.docs.map((d) => d.id));

    // STRICT RULE: Existing Firestore product data is MASTER.
    // If product doc exists -> DO NOT overwrite admin-edited price/image.
    // Only create defaults when document does NOT exist.
    const batch = writeBatch(db);
    let needsCommit = false;

    for (const item of RAW_PRAMA_CCTV_MASTER_DEFINITIONS) {
      if (!existingIds.has(item.productId)) {
        const docRef = doc(db, COLLECTIONS.PRODUCTS, item.productId);
        const effectiveGst = 18;
        const pricing = getInitialCostAndProfit(null, { basePrice: item.basePrice });
        const formatted = formatProductToFirestore({
          productId: item.productId,
          id: item.productId,
          categoryId: 'cat-cctv',
          categoryName: 'CCTV',
          category: 'CCTV',
          itemType: item.itemType,
          productType: item.cameraType || item.itemType,
          subCategory: item.cameraType || item.itemType,
          cameraType: item.cameraType,
          resolution: item.resolution,
          indoorOutdoor: item.indoorOutdoor,
          cameraStyle: item.cameraStyle,
          brand: item.brand,
          brandId: 'brand-prama',
          model: item.model,
          variant: item.variant,
          name: item.name,
          productName: item.name,
          specification: item.specifications,
          specifications: item.specifications,
          description: item.description,
          productCost: pricing.productCost,
          profitAmount: pricing.profitAmount,
          basePrice: pricing.productCost + pricing.profitAmount,
          price: pricing.finalCustomerPrice,
          unitType: item.unitType,
          gstRate: effectiveGst,
          gstPercent: effectiveGst,
          gstAmount: pricing.gstAmount,
          finalPrice: pricing.finalCustomerPrice,
          finalCustomerPrice: pricing.finalCustomerPrice,
          imageUrl: item.imageUrl || '',
          active: true,
          isActive: true,
          stock: 15,
          currentStock: 15,
          minStockLevel: 5,
          stockStatus: 'In Stock'
        });
        batch.set(docRef, sanitizeForFirestore(formatted), { merge: true });
        existingIds.add(item.productId);
        needsCommit = true;
      }
    }

    for (const item of RAW_YASHICOM_AUDIO_DOOR_PHONE_MASTER_DEFINITIONS) {
      if (!existingIds.has(item.productId)) {
        const docRef = doc(db, COLLECTIONS.PRODUCTS, item.productId);
        const effectiveGst = 18;
        const pricing = item.basePrice > 0 ? getInitialCostAndProfit(null, { basePrice: item.basePrice }) : calculateCostProfitPricing(0, 0, 18);
        const formatted = formatProductToFirestore({
          productId: item.productId,
          id: item.productId,
          categoryId: 'cat-homesecurity',
          categoryName: 'Home Security',
          category: 'Home Security',
          subCategory: 'Audio Door Phone',
          productType: 'Single Floor Kit',
          itemType: item.itemType,
          brand: item.brand,
          brandId: 'brand-yashicom',
          name: item.name,
          productName: item.name,
          model: item.model,
          variant: item.variant,
          specification: item.specifications,
          specifications: item.specifications,
          description: item.description,
          productCost: pricing.productCost,
          profitAmount: pricing.profitAmount,
          basePrice: pricing.productCost + pricing.profitAmount,
          price: pricing.finalCustomerPrice,
          unitType: item.unitType,
          gstRate: effectiveGst,
          gstPercent: effectiveGst,
          gstAmount: pricing.gstAmount,
          finalPrice: pricing.finalCustomerPrice,
          finalCustomerPrice: pricing.finalCustomerPrice,
          imageUrl: item.imageUrl || '',
          active: true,
          isActive: true,
          stock: 15,
          currentStock: 15,
          minStockLevel: 5,
          stockStatus: 'In Stock'
        });
        batch.set(docRef, sanitizeForFirestore(formatted), { merge: true });
        existingIds.add(item.productId);
        needsCommit = true;
      }
    }

    if (needsCommit) {
      await batch.commit();
      console.log('Missing catalog products safely seeded into Cloud Firestore.');
    }

    // Ensure full CCTV Form Factor catalog (Proteq, CP Plus, Hikvision) and Brands exist in Firestore
    await ensureCctvFormFactorCatalogInFirestore();

    // Ensure Surveillance HDD Catalog (Refurbished, WD, Seagate) exists in Firestore
    await ensureHddCatalogInFirestore();

    // Ensure canonical CP Plus 4CH DVR exists in Firestore
    await ensureCpPlusDvrInFirestore();

    // Ensure canonical PoE Switches (POE 4CH & POE 8CH) exist in Firestore
    await ensurePoeCatalogInFirestore();
  } catch (err) {
    console.warn('Notice seeding catalog products:', err);
  }
}

/**
 * Ensures the CCTV Form Factor master catalog (Proteq, CP Plus, Hikvision)
 * and all 3 brand documents exist in Firestore with BOTH Bullet and Dome form factors.
 * CRITICAL RULE: Uses merge: true only for missing defaults, NEVER overwrites existing custom values.
 */
export async function ensureCctvFormFactorCatalogInFirestore(): Promise<void> {
  try {
    const batch = writeBatch(db);
    let needsCommit = false;

    // 1. Ensure all 3 CCTV Brands exist in Firestore (Prama, CP Plus, Hikvision)
    const requiredBrands = [
      { id: 'brand-prama', name: 'Prama', sortOrder: 1 },
      { id: 'brand-cp-plus', name: 'CP Plus', sortOrder: 2 },
      { id: 'brand-hikvision', name: 'Hikvision', sortOrder: 3 }
    ];

    for (const b of requiredBrands) {
      const brandRef = doc(db, COLLECTIONS.BRANDS, b.id);
      const brandSnap = await getDoc(brandRef);
      if (!brandSnap.exists()) {
        batch.set(brandRef, sanitizeForFirestore({
          brandId: b.id,
          name: b.name,
          category: 'CCTV',
          categoryId: 'cat-cctv',
          categoryIds: ['cat-cctv'],
          active: true,
          sortOrder: b.sortOrder,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }), { merge: true });
        needsCommit = true;
      }
    }

    // 1.1 Migrate any legacy brand-proteq document to brand-prama and delete brand-proteq
    try {
      const proteqBrandRef = doc(db, COLLECTIONS.BRANDS, 'brand-proteq');
      const proteqBrandSnap = await getDoc(proteqBrandRef);
      if (proteqBrandSnap.exists()) {
        batch.delete(proteqBrandRef);
        needsCommit = true;
      }
    } catch (e) {
      console.warn('Notice removing brand-proteq:', e);
    }

    // 1.2 Data Migration: Update any existing Firestore products using brand = "Proteq" to "Prama"
    try {
      const prodSnap = await getDocs(collection(db, COLLECTIONS.PRODUCTS));
      for (const pDoc of prodSnap.docs) {
        const p = pDoc.data();
        const isProteq = 
          (p.brand && String(p.brand).toLowerCase() === 'proteq') ||
          (p.brandId && String(p.brandId).toLowerCase() === 'brand-proteq');

        if (isProteq) {
          const now = new Date().toISOString();
          if (p.itemType === 'STORAGE' || p.category === 'STORAGE' || pDoc.id.includes('hdd')) {
            const hddType = p.hddType || (pDoc.id.includes('wd') ? 'WD' : pDoc.id.includes('seagate') ? 'Seagate' : 'Refurbished');
            batch.update(doc(db, COLLECTIONS.PRODUCTS, pDoc.id), {
              brand: hddType,
              brandId: `brand-${hddType.toLowerCase()}`,
              hddType: hddType,
              updatedAt: now
            });
            needsCommit = true;
          } else {
            const updates: Record<string, any> = {
              brand: 'Prama',
              brandId: 'brand-prama',
              updatedAt: now
            };
            if (p.name && typeof p.name === 'string') {
              updates.name = p.name.replace(/proteq/gi, (m: string) => m === 'PROTEQ' ? 'PRAMA' : 'Prama');
            }
            if (p.productName && typeof p.productName === 'string') {
              updates.productName = p.productName.replace(/proteq/gi, (m: string) => m === 'PROTEQ' ? 'PRAMA' : 'Prama');
            }
            if (p.description && typeof p.description === 'string') {
              updates.description = p.description.replace(/proteq/gi, 'Prama');
            }
            batch.update(doc(db, COLLECTIONS.PRODUCTS, pDoc.id), updates);
            needsCommit = true;
          }
        }
      }
    } catch (e) {
      console.warn('Notice checking legacy Proteq products in Firestore:', e);
    }

    // 2. Ensure each CCTV Camera item (HD, IP, WiFi, PTZ) exists in Firestore without overwriting custom edits
    for (const item of ALL_CCTV_CAMERA_CATALOG) {
      const docRef = doc(db, COLLECTIONS.PRODUCTS, item.productId);
      const docSnap = await getDoc(docRef);

      if (!docSnap.exists()) {
        // Check if there is an existing legacy doc (e.g. cpplus-hd-camera-2.4mp-basic without -bullet suffix)
        // to inherit any previously saved custom prices/images
        let inheritedBasePrice = item.basePrice;
        let inheritedGst = 18;
        let inheritedImageUrl = item.imageUrl;
        let inheritedActive = true;

        if (item.legacyAliasIds && item.legacyAliasIds.length > 0) {
          for (const aliasId of item.legacyAliasIds) {
            if (aliasId !== item.productId) {
              const legacySnap = await getDoc(doc(db, COLLECTIONS.PRODUCTS, aliasId));
              if (legacySnap.exists()) {
                const legData = legacySnap.data();
                if (legData?.basePrice || legData?.price) {
                  inheritedBasePrice = Number(legData.basePrice ?? legData.price);
                }
                if (legData?.gstRate || legData?.gstPercent) {
                  inheritedGst = Number(legData.gstRate ?? legData.gstPercent);
                }
                if (legData?.imageUrl) {
                  inheritedImageUrl = String(legData.imageUrl);
                }
                if (legData?.active !== undefined) {
                  inheritedActive = Boolean(legData.active);
                }
                break;
              }
            }
          }
        }

        const pricing = getInitialCostAndProfit(null, { basePrice: inheritedBasePrice });
        const formatted = formatProductToFirestore({
          productId: item.productId,
          id: item.productId,
          categoryId: 'cat-cctv',
          categoryName: 'CCTV',
          category: 'CCTV',
          itemType: item.itemType,
          productType: item.cameraType,
          subCategory: item.cameraType,
          cameraType: item.cameraType,
          resolution: item.resolution,
          indoorOutdoor: item.indoorOutdoor,
          cameraStyle: item.cameraStyle,
          brand: item.brand,
          brandId: item.brandId,
          model: item.model,
          variant: item.variant,
          name: item.name,
          productName: item.name,
          specification: item.specifications,
          specifications: item.specifications,
          description: item.description,
          productCost: pricing.productCost,
          profitAmount: pricing.profitAmount,
          basePrice: pricing.productCost + pricing.profitAmount,
          price: pricing.finalCustomerPrice,
          unitType: item.unitType,
          gstRate: inheritedGst,
          gstPercent: inheritedGst,
          gstAmount: pricing.gstAmount,
          finalPrice: pricing.finalCustomerPrice,
          finalCustomerPrice: pricing.finalCustomerPrice,
          imageUrl: inheritedImageUrl,
          active: inheritedActive,
          isActive: inheritedActive,
          stock: 20,
          currentStock: 20,
          minStockLevel: 5,
          stockStatus: 'In Stock'
        });

        batch.set(docRef, sanitizeForFirestore(formatted), { merge: true });
        needsCommit = true;
      }
    }

    if (needsCommit) {
      await batch.commit();
      console.log('Expanded CCTV Camera catalog (HD, IP, WiFi, PTZ) verified/seeded into Firestore.');
    }

    // Ensure CP Plus 4CH DVR exists in Firestore
    await ensureCpPlusDvrInFirestore();
  } catch (err) {
    console.warn('Notice ensuring CCTV form factor catalog in Firestore:', err);
  }
}

/**
 * Ensures the canonical CP Plus, Hikvision, and Prama DVR product documents exist in Firestore.
 * AUDIT & DEDUPLICATION RULES:
 * 1. Checks if a valid DVR record already exists in Firestore by ID or by Brand + Channels + DVR Type.
 * 2. If it already exists: preserves same productId, never duplicates, never overwrites custom prices/images.
 * 3. If no record exists: creates canonical DVR catalog items.
 */
export async function ensureDvrCatalogInFirestore(): Promise<void> {
  try {
    const snap = await getDocs(collection(db, COLLECTIONS.PRODUCTS));
    const existingDocs = snap.docs.map(d => ({ id: d.id, ...d.data() } as Product));

    for (const canonical of CANONICAL_DVR_CATALOG) {
      const canonicalBrand = extractDvrBrand(canonical);
      const canonicalChannels = extractDvrChannels(canonical);

      const exists = existingDocs.some((p) => {
        if (p.id === canonical.id || p.productId === canonical.id) return true;
        if (!isDvrProduct(p)) return false;
        const pBrand = extractDvrBrand(p);
        const pChannels = extractDvrChannels(p);
        return (
          pBrand.toLowerCase() === canonicalBrand.toLowerCase() &&
          pChannels === canonicalChannels
        );
      });

      if (!exists) {
        const docRef = doc(db, COLLECTIONS.PRODUCTS, canonical.id);
        const formatted = formatProductToFirestore(canonical);
        await setDoc(docRef, sanitizeForFirestore(formatted), { merge: true });
        console.log(`[DVR Catalog]: Successfully provisioned canonical ${canonical.name} (${canonical.id}) into Firestore.`);
      }
    }
  } catch (err) {
    console.warn('[DVR Catalog]: Notice ensuring DVR catalog in Firestore:', err);
  }
}

export const ensureCpPlusDvrInFirestore = ensureDvrCatalogInFirestore;

/**
 * Canonical 9 NVR Products across CP Plus, Prama, and Hikvision.
 */
export const CANONICAL_NVR_CATALOG: Product[] = CANONICAL_NVR_PRESETS.map((preset) => {
  const pricing = calculateCostProfitPricing(preset.productCost, preset.profitAmount, preset.gstRate || 18);
  return {
    id: preset.productId,
    productId: preset.productId,
    name: preset.name,
    productName: preset.name,
    brand: preset.brand,
    brandId: preset.brand === 'CP Plus' ? 'brand-cp-plus' : preset.brand === 'Hikvision' ? 'brand-hikvision' : 'brand-prama',
    category: 'CCTV',
    categoryName: 'CCTV',
    categoryId: 'cat-cctv',
    itemType: 'DVR_NVR',
    productType: 'NVR',
    subCategory: 'NVR',
    recorderType: 'NVR',
    recordingType: 'NVR',
    channels: preset.channels,
    model: preset.model,
    sku: preset.sku,
    variant: preset.variant,
    unitType: preset.unitType || 'Per Unit',
    productCost: pricing.productCost,
    profitAmount: pricing.profitAmount,
    gstRate: pricing.gstRate,
    gstPercent: pricing.gstRate,
    gstAmount: pricing.gstAmount,
    basePrice: pricing.productCost + pricing.profitAmount,
    price: pricing.finalCustomerPrice,
    finalPrice: pricing.finalCustomerPrice,
    finalCustomerPrice: pricing.finalCustomerPrice,
    active: preset.active,
    isActive: preset.active,
    stock: 20,
    currentStock: 20,
    minStockLevel: 5,
    stockStatus: 'In Stock',
    imageUrl: preset.imageUrl,
    description: preset.description,
    specifications: preset.specifications,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z'
  } as Product;
});

/**
 * Ensures the 9 canonical NVR catalog products exist in Firestore.
 * Rules:
 * 1. Checks Firestore for existing NVR records matching productId or (brand + channels + NVR type).
 * 2. If it already exists: preserves same productId, never duplicates, never overwrites custom prices/images.
 * 3. If no record exists: provisions canonical NVR items into Firestore.
 */
export async function ensureNvrCatalogInFirestore(): Promise<void> {
  try {
    const snap = await getDocs(collection(db, COLLECTIONS.PRODUCTS));
    const existingDocs = snap.docs.map(d => ({ id: d.id, ...d.data() } as Product));

    for (const canonical of CANONICAL_NVR_CATALOG) {
      const canonicalBrand = canonical.brand;
      const canonicalChannels = canonical.channels;

      const exists = existingDocs.some((p) => {
        if (p.id === canonical.id || p.productId === canonical.id) return true;
        const pType = classifyRecorderType(p);
        if (pType !== 'NVR') return false;
        const pBrand = getRecorderBrand(p);
        const pChannels = extractRecorderChannels(p);
        return (
          pBrand.toLowerCase() === canonicalBrand.toLowerCase() &&
          pChannels === canonicalChannels
        );
      });

      if (!exists) {
        const docRef = doc(db, COLLECTIONS.PRODUCTS, canonical.id);
        const formatted = formatProductToFirestore(canonical);
        await setDoc(docRef, sanitizeForFirestore(formatted), { merge: true });
        console.log(`[NVR Catalog]: Successfully provisioned canonical ${canonical.name} (${canonical.id}) into Firestore.`);
      }
    }
  } catch (err) {
    console.warn('[NVR Catalog]: Notice ensuring NVR catalog in Firestore:', err);
  }
}

/**
 * Backward compatibility alias for ensureCpPlusVariantsInFirestore
 */
export async function ensureCpPlusVariantsInFirestore(): Promise<void> {
  return ensureCctvFormFactorCatalogInFirestore();
}

/**
 * Ensures the 13 Surveillance HDD variants (Refurbished, WD, Seagate) exist in Firestore.
 * CRITICAL RULES:
 * - Preserves existing document IDs (e.g. proteq-hd-hdd-500gb, proteq-hd-hdd-1tb, etc.)
 * - Zero duplicates
 * - Uses setDoc with merge: true without overwriting custom prices, custom images, or active state
 */
export async function ensureHddCatalogInFirestore(): Promise<void> {
  try {
    const batch = writeBatch(db);
    let needsCommit = false;

    for (const item of ALL_HDD_CATALOG) {
      const docRef = doc(db, COLLECTIONS.PRODUCTS, item.productId);
      const docSnap = await getDoc(docRef);

      if (!docSnap.exists()) {
        // Inherit from legacy aliases if available
        let inheritedBasePrice = item.basePrice;
        let inheritedGst = item.gstRate;
        let inheritedImageUrl = item.imageUrl;
        let inheritedActive = item.active;

        if (item.legacyAliasIds && item.legacyAliasIds.length > 0) {
          for (const aliasId of item.legacyAliasIds) {
            if (aliasId !== item.productId) {
              const legacySnap = await getDoc(doc(db, COLLECTIONS.PRODUCTS, aliasId));
              if (legacySnap.exists()) {
                const legData = legacySnap.data();
                if (legData?.basePrice || legData?.price) {
                  inheritedBasePrice = Number(legData.basePrice ?? legData.price);
                }
                if (legData?.gstRate || legData?.gstPercent) {
                  inheritedGst = Number(legData.gstRate ?? legData.gstPercent);
                }
                if (legData?.imageUrl) {
                  inheritedImageUrl = String(legData.imageUrl);
                }
                if (legData?.active !== undefined) {
                  inheritedActive = Boolean(legData.active);
                }
                break;
              }
            }
          }
        }

        const pricing = getInitialCostAndProfit(null, { basePrice: inheritedBasePrice });
        const now = new Date().toISOString();
        const formatted = formatProductToFirestore({
          productId: item.productId,
          id: item.productId,
          categoryId: 'cat-cctv',
          categoryName: 'CCTV',
          category: 'CCTV',
          itemType: 'STORAGE',
          productType: 'STORAGE',
          subCategory: 'STORAGE',
          brand: item.brand,
          brandId: item.brandId,
          model: item.model,
          variant: item.variant,
          name: item.name,
          productName: item.name,
          capacity: item.capacity,
          hddType: item.hddType,
          sku: item.sku,
          specification: item.specifications,
          specifications: item.specifications,
          description: item.description,
          productCost: pricing.productCost,
          profitAmount: pricing.profitAmount,
          basePrice: pricing.productCost + pricing.profitAmount,
          price: pricing.finalCustomerPrice,
          unitType: item.unitType,
          gstRate: inheritedGst,
          gstPercent: inheritedGst,
          gstAmount: pricing.gstAmount,
          finalPrice: pricing.finalCustomerPrice,
          finalCustomerPrice: pricing.finalCustomerPrice,
          imageUrl: inheritedImageUrl,
          imageUpdatedAt: inheritedImageUrl ? now : '',
          active: inheritedActive,
          isActive: inheritedActive,
          stock: 20,
          currentStock: 20,
          minStockLevel: 5,
          stockStatus: 'In Stock'
        });

        batch.set(docRef, sanitizeForFirestore(formatted), { merge: true });
        needsCommit = true;
      } else {
        // Doc exists: safely backfill capacity, hddType, and subCategory if missing without overwriting custom prices/images
        const existing = docSnap.data();
        const updatesToBackfill: Record<string, any> = {};
        if (!existing.capacity) updatesToBackfill.capacity = item.capacity;
        if (!existing.hddType) updatesToBackfill.hddType = item.hddType;
        if (!existing.sku && item.sku) updatesToBackfill.sku = item.sku;
        if (!existing.itemType) updatesToBackfill.itemType = 'STORAGE';
        if (!existing.category) updatesToBackfill.category = 'CCTV';

        if (Object.keys(updatesToBackfill).length > 0) {
          batch.set(docRef, sanitizeForFirestore(updatesToBackfill), { merge: true });
          needsCommit = true;
        }
      }
    }

    if (needsCommit) {
      await batch.commit();
      console.log('Surveillance HDD Catalog (13 variants) verified/seeded into Firestore.');
    }
  } catch (err) {
    console.warn('Notice ensuring HDD catalog in Firestore:', err);
  }
}

/**
 * Ensures the 3 Canonical Wire Catalog products (CP Plus, D-Link, Alloy Wire) exist in Firestore.
 * CRITICAL RULES:
 * - Preserves existing compatible product IDs (cpplus-cctv-wire-meter, dlink-cctv-wire-meter, alloy-cctv-wire-meter)
 * - Zero duplicates
 * - Uses setDoc with merge: true without overwriting custom prices, custom images, or active state
 * - Canonical fields: productId, itemType='WIRE', brand, wireType, unitType='Per Meter', productCost, profitAmount, gstRate, gstAmount, finalCustomerPrice, imageUrl, imageUpdatedAt, active, updatedAt
 */
export async function ensureWireCatalogInFirestore(): Promise<void> {
  try {
    const snap = await getDocs(collection(db, COLLECTIONS.PRODUCTS));
    const existingDocs = snap.docs.map(d => ({ id: d.id, ...d.data() } as Product));

    for (const canonical of CANONICAL_WIRE_CATALOG) {
      const live = findWireInLiveProducts(canonical, existingDocs);
      if (!live) {
        const pricing = calculateCostProfitPricing(canonical.productCost, canonical.profitAmount, canonical.gstRate);
        const docRef = doc(db, COLLECTIONS.PRODUCTS, canonical.productId);
        const now = new Date().toISOString();
        const formatted = formatProductToFirestore({
          id: canonical.productId,
          productId: canonical.productId,
          name: canonical.name,
          productName: canonical.productName,
          brand: canonical.brand,
          brandId: canonical.brandId,
          wireType: canonical.wireType,
          itemType: 'WIRE',
          category: 'CCTV',
          categoryName: 'CCTV',
          productType: 'WIRE',
          subCategory: 'WIRE',
          model: canonical.model,
          sku: canonical.sku,
          variant: canonical.variant,
          unitType: canonical.unitType,
          productCost: canonical.productCost,
          profitAmount: canonical.profitAmount,
          basePrice: canonical.productCost + canonical.profitAmount,
          gstRate: canonical.gstRate,
          gstPercent: canonical.gstRate,
          gstAmount: pricing.gstAmount,
          price: pricing.finalCustomerPrice,
          finalPrice: pricing.finalCustomerPrice,
          finalCustomerPrice: pricing.finalCustomerPrice,
          imageUrl: canonical.imageUrl,
          imageUpdatedAt: now,
          specifications: canonical.specifications,
          specification: canonical.specifications,
          description: canonical.description,
          active: canonical.active,
          isActive: canonical.active,
          stock: 500,
          currentStock: 500,
          minStockLevel: 50,
          stockStatus: 'In Stock',
          createdAt: now,
          updatedAt: now
        });
        await setDoc(docRef, sanitizeForFirestore(formatted), { merge: true });
        console.log(`[Wire Catalog]: Provisioned canonical ${canonical.name} (${canonical.productId}) into Firestore.`);
      } else {
        // Document exists: ensure wireType and itemType='WIRE' are safely backfilled if missing
        const targetId = live.id || live.productId || canonical.productId;
        const updates: Record<string, any> = {};
        if (!live.wireType) updates.wireType = canonical.wireType;
        if (!live.itemType || live.itemType === 'CABLE') updates.itemType = 'WIRE';
        if (!live.unitType) updates.unitType = canonical.unitType;
        if (Object.keys(updates).length > 0) {
          await setDoc(doc(db, COLLECTIONS.PRODUCTS, targetId), sanitizeForFirestore(updates), { merge: true });
        }
      }
    }
  } catch (err) {
    console.warn('[Wire Catalog]: Notice ensuring wire catalog in Firestore:', err);
  }
}

/**
 * Ensures the canonical PoE Network Switches (POE 4 Channel & POE 8 Channel) exist in Firestore.
 * AUDIT & DEDUPLICATION RULES:
 * 1. Checks if a valid PoE record already exists in Firestore by ID or by PoE product matching and channel count.
 * 2. If it already exists: preserves same productId, never duplicates, never overwrites custom prices/images/active status.
 * 3. If no record exists: provisions canonical PoE catalog items with canonical pricing:
 *    gstAmount = profitAmount * 0.18
 *    finalCustomerPrice = productCost + profitAmount + gstAmount
 */
export async function ensurePoeCatalogInFirestore(): Promise<void> {
  try {
    const snap = await getDocs(collection(db, COLLECTIONS.PRODUCTS));
    const existingDocs = snap.docs.map(d => ({ id: d.id, ...d.data() } as Product));

    for (const canonical of CANONICAL_POE_PRESETS) {
      const live = findPoeInLiveProducts(canonical, existingDocs);
      if (!live) {
        const pricing = calculateCostProfitPricing(canonical.productCost, canonical.profitAmount, canonical.gstRate);
        const docRef = doc(db, COLLECTIONS.PRODUCTS, canonical.productId);
        const now = new Date().toISOString();
        const formatted = formatProductToFirestore({
          id: canonical.productId,
          productId: canonical.productId,
          name: canonical.name,
          productName: canonical.name,
          brand: canonical.brand,
          brandId: canonical.brandId,
          itemType: 'POWER_SUPPLY',
          category: 'CCTV',
          categoryName: 'CCTV',
          categoryId: 'cat-cctv',
          subCategory: 'IP',
          productType: 'POE Switch',
          channels: canonical.channels,
          model: canonical.model,
          sku: canonical.sku,
          variant: canonical.variant,
          unitType: canonical.unitType,
          productCost: canonical.productCost,
          profitAmount: canonical.profitAmount,
          basePrice: canonical.productCost + canonical.profitAmount,
          gstRate: canonical.gstRate,
          gstPercent: canonical.gstRate,
          gstAmount: pricing.gstAmount,
          price: pricing.finalCustomerPrice,
          finalPrice: pricing.finalCustomerPrice,
          finalCustomerPrice: pricing.finalCustomerPrice,
          imageUrl: canonical.imageUrl,
          imageUpdatedAt: now,
          specifications: canonical.specifications,
          specification: canonical.specifications,
          description: canonical.description,
          active: canonical.active,
          isActive: canonical.active,
          stock: 25,
          currentStock: 25,
          minStockLevel: 5,
          stockStatus: 'In Stock',
          createdAt: now,
          updatedAt: now
        });
        await setDoc(docRef, sanitizeForFirestore(formatted), { merge: true });
        console.log(`[PoE Catalog]: Provisioned canonical ${canonical.name} (${canonical.productId}) into Firestore.`);
      } else {
        // Document exists: safely backfill channels, subCategory='IP', productType='POE Switch', and itemType='POWER_SUPPLY' if missing
        const targetId = live.id || live.productId || canonical.productId;
        const updates: Record<string, any> = {};
        if (!live.channels) updates.channels = canonical.channels;
        if (!live.subCategory) updates.subCategory = 'IP';
        if (!live.productType) updates.productType = 'POE Switch';
        if (!live.itemType) updates.itemType = 'POWER_SUPPLY';
        if (!live.category) updates.category = 'CCTV';
        if (Object.keys(updates).length > 0) {
          await setDoc(doc(db, COLLECTIONS.PRODUCTS, targetId), sanitizeForFirestore(updates), { merge: true });
          console.log(`[PoE Catalog]: Backfilled missing metadata for existing doc (${targetId}).`);
        }
      }
    }
  } catch (err) {
    console.warn('[PoE Catalog]: Notice ensuring PoE catalog in Firestore:', err);
  }
}



export function subscribeToAMCSubscriptions(
  onData: (subscriptions: AMCSubscription[]) => void,
  onError?: (err: any) => void
): Unsubscribe {
  const colRef = collection(db, COLLECTIONS.AMC_SUBSCRIPTIONS);
  return onSnapshot(
    colRef,
    (snapshot) => {
      const list = snapshot.docs.map((d) => normalizeAMCSubscriptionFromFirestore(d.data(), d.id));
      list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      onData(list);
    },
    (err) => {
      console.warn('AMC Subscriptions onSnapshot notice:', err?.message || err);
      if (onError) onError(err);
    }
  );
}

export async function fetchAMCSubscriptionsFromFirestore(): Promise<AMCSubscription[]> {
  try {
    const colRef = collection(db, COLLECTIONS.AMC_SUBSCRIPTIONS);
    const snap = await getDocs(colRef);
    const list = snap.docs.map((d) => normalizeAMCSubscriptionFromFirestore(d.data(), d.id));
    list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return list;
  } catch (err) {
    console.error('Error fetching AMC subscriptions:', err);
    return [];
  }
}

export async function saveAMCSubscriptionToFirestore(sub: Partial<AMCSubscription>): Promise<AMCSubscription> {
  const id = sub.id || `AMC-${Date.now()}`;
  const docRef = doc(db, COLLECTIONS.AMC_SUBSCRIPTIONS, id);
  const formatted = formatAMCSubscriptionToFirestore({ ...sub, id });
  await setDoc(docRef, sanitizeForFirestore(formatted), { merge: true });
  return normalizeAMCSubscriptionFromFirestore(formatted, id);
}

export async function updateAMCSubscriptionStatusInFirestore(
  subId: string, 
  status: AMCSubscriptionStatus,
  notes?: string
): Promise<void> {
  const docRef = doc(db, COLLECTIONS.AMC_SUBSCRIPTIONS, subId);
  const updateData: Record<string, any> = {
    status,
    updatedAt: new Date().toISOString()
  };
  if (notes !== undefined) {
    updateData.notes = notes;
  }
  await updateDoc(docRef, sanitizeForFirestore(updateData));
}

export function subscribeToAMCVisits(
  onData: (visits: AMCVisit[]) => void,
  onError?: (err: any) => void
): Unsubscribe {
  const colRef = collection(db, COLLECTIONS.AMC_VISITS);
  return onSnapshot(
    colRef,
    (snapshot) => {
      const list = snapshot.docs.map((d) => normalizeAMCVisitFromFirestore(d.data(), d.id));
      list.sort((a, b) => new Date(b.scheduledDate).getTime() - new Date(a.scheduledDate).getTime());
      onData(list);
    },
    (err) => {
      console.warn('AMC Visits onSnapshot notice:', err?.message || err);
      if (onError) onError(err);
    }
  );
}

export async function fetchAMCVisitsFromFirestore(): Promise<AMCVisit[]> {
  try {
    const colRef = collection(db, COLLECTIONS.AMC_VISITS);
    const snap = await getDocs(colRef);
    const list = snap.docs.map((d) => normalizeAMCVisitFromFirestore(d.data(), d.id));
    list.sort((a, b) => new Date(b.scheduledDate).getTime() - new Date(a.scheduledDate).getTime());
    return list;
  } catch (err) {
    console.error('Error fetching AMC visits:', err);
    return [];
  }
}

export async function saveAMCVisitToFirestore(visit: Partial<AMCVisit>): Promise<AMCVisit> {
  const id = visit.id || `VISIT-${Date.now()}`;
  const docRef = doc(db, COLLECTIONS.AMC_VISITS, id);
  const formatted = formatAMCVisitToFirestore({ ...visit, id });
  await setDoc(docRef, sanitizeForFirestore(formatted), { merge: true });
  return normalizeAMCVisitFromFirestore(formatted, id);
}

export async function completeAMCVisitInFirestore(
  visitId: string,
  completionDetails: {
    technicianRemarks?: string;
    checklist?: { item: string; done: boolean }[];
    completedDate?: string;
  },
  subscription?: AMCSubscription
): Promise<{ updatedVisit: AMCVisit; updatedSubscription?: AMCSubscription }> {
  const completedDate = completionDetails.completedDate || new Date().toISOString();
  const visitRef = doc(db, COLLECTIONS.AMC_VISITS, visitId);
  
  const visitSnap = await getDoc(visitRef);
  const existingVisitData = visitSnap.exists() ? normalizeAMCVisitFromFirestore(visitSnap.data(), visitId) : null;

  const updateVisitData: Record<string, any> = {
    status: 'Completed',
    completedDate,
    technicianRemarks: completionDetails.technicianRemarks || 'Service inspection completed successfully.',
    checklist: completionDetails.checklist || [],
    updatedAt: new Date().toISOString()
  };

  await updateDoc(visitRef, sanitizeForFirestore(updateVisitData));

  const updatedVisit: AMCVisit = existingVisitData
    ? { ...existingVisitData, ...updateVisitData }
    : {
        id: visitId,
        subscriptionId: subscription?.id || '',
        customerId: subscription?.customerId || '',
        customerName: subscription?.customerName || '',
        customerPhone: subscription?.customerPhone || '',
        serviceAddress: subscription?.serviceAddress || '',
        category: subscription?.category || 'CCTV',
        visitType: 'Routine Service',
        scheduledDate: completedDate.split('T')[0],
        status: 'Completed',
        completedDate,
        technicianRemarks: updateVisitData.technicianRemarks,
        checklist: updateVisitData.checklist,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

  let updatedSubscription: AMCSubscription | undefined = undefined;

  // Resolve target subscription if not passed
  let targetSub = subscription;
  if (!targetSub && updatedVisit.subscriptionId) {
    const subSnap = await getDoc(doc(db, COLLECTIONS.AMC_SUBSCRIPTIONS, updatedVisit.subscriptionId));
    if (subSnap.exists()) {
      targetSub = normalizeAMCSubscriptionFromFirestore(subSnap.data(), updatedVisit.subscriptionId);
    }
  }

  // Auto-update Subscription visits quota & next routine service due date
  if (targetSub && targetSub.id) {
    const newVisitsUsed = (targetSub.visitsUsed || 0) + 1;
    const newVisitsRemaining = Math.max(0, (targetSub.totalVisits || 0) - newVisitsUsed);
    
    // Calculate next service due date: add frequency months to completedDate
    const freqMonths = targetSub.routineFrequencyMonths || targetSub.routineServiceFrequencyMonths || 3;
    const nextDueDate = new Date(completedDate);
    nextDueDate.setMonth(nextDueDate.getMonth() + freqMonths);
    const nextServiceDueStr = nextDueDate.toISOString().split('T')[0];

    const subRef = doc(db, COLLECTIONS.AMC_SUBSCRIPTIONS, targetSub.id);
    const subUpdates = {
      visitsUsed: newVisitsUsed,
      visitsRemaining: newVisitsRemaining,
      nextServiceDue: nextServiceDueStr,
      updatedAt: new Date().toISOString()
    };
    await updateDoc(subRef, sanitizeForFirestore(subUpdates));

    updatedSubscription = {
      ...targetSub,
      ...subUpdates
    };
  }

  return { updatedVisit, updatedSubscription };
}



