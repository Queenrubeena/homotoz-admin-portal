import React, { useState, useEffect, useMemo } from 'react';
import { useAdminData } from '../../context/AdminDataContext';
import { useAuth } from '../../context/AuthContext';
import { 
  Product, 
  ProductCategory, 
  CCTVItemGroup, 
  ProductUnitType, 
  CCTV_ITEM_GROUPS,
  CatalogReadinessFilter,
  CatalogItemAudit 
} from '../../types';
import { Badge } from '../common/Badge';
import { Modal } from '../common/Modal';
import { BrandManagementModal } from '../products/BrandManagementModal';
import { CCTVItemGroupFilter } from '../products/CCTVItemGroupFilter';
import { ProductFormModal } from '../products/ProductFormModal';
import { ProductDetailsModal } from '../products/ProductDetailsModal';
import { QuickPriceModal } from '../products/QuickPriceModal';
import { QuickImageReplaceModal } from '../catalog/QuickImageReplaceModal';
import { CatalogReadinessAudit } from '../catalog/CatalogReadinessAudit';
import { useCatalogReadiness, isItemMissingPrice, isItemMissingImage, isItemMissingCategoryOrVariant } from '../../hooks/useCatalogReadiness';
import { PramaCatalogImportModal } from '../products/PramaCatalogImportModal';
import { AudioDoorPhoneCatalogImportModal } from '../products/AudioDoorPhoneCatalogImportModal';
import { CpPlusVariantManagement } from '../products/CpPlusVariantManagement';
import { CctvFormFactorManagement, CCTVTabType } from '../products/CctvFormFactorManagement';
import { HddCatalogManagement, HddTabGroup } from '../products/HddCatalogManagement';
import { WireCatalogManagement } from '../products/WireCatalogManagement';
import { PoeCatalogManagement } from '../products/PoeCatalogManagement';
import { RecorderCatalogManagement } from '../products/RecorderCatalogManagement';
import { PramaCatalogItemTemplate } from '../../data/cctvCatalogPresets';
import { 
  RAW_YASHICOM_AUDIO_DOOR_PHONE_MASTER_DEFINITIONS,
  YashicomAudioDoorPhoneMasterTemplate 
} from '../../data/homeSecurityPresets';
import { 
  calculateCostProfitPricing, 
  getInitialCostAndProfit, 
  CostProfitPricing 
} from '../../utils/pricingUtils';
import { matchProductSearch, highlightMatch } from '../../utils/productSearchUtils';
import { 
  ensureDvrCatalogInFirestore, 
  ensureNvrCatalogInFirestore,
  ensureWireCatalogInFirestore,
  ensurePoeCatalogInFirestore,
  isDvrProduct,
  isPoeProduct
} from '../../services/firestoreService';
import { isRecorderProduct, classifyRecorderType } from '../../utils/recorderClassifier';
import {
  Plus,
  Search,
  Eye,
  Edit2,
  Trash2,
  Package,
  Layers,
  Image as ImageIcon,
  Tag,
  DollarSign,
  X,
  LayoutGrid,
  List,
  Shield,
  Lock,
  Camera,
  Cpu,
  ArrowUpDown,
  AlertCircle,
  AlertTriangle,
  Database,
  Sparkles,
  Phone,
  Percent,
  Video,
  HardDrive,
  Network,
  Cable,
  Zap
} from 'lucide-react';

const MAIN_CATEGORIES: ProductCategory[] = [
  'CCTV',
  'Door Lock',
  'Home Security',
  'Home Automation',
  'Motorized Gate'
];

const CATEGORY_ICONS: Record<ProductCategory, React.ElementType> = {
  CCTV: Camera,
  'Door Lock': Lock,
  'Home Security': Shield,
  'Home Automation': Cpu,
  'Motorized Gate': Layers
};

// 10 Duplicate/legacy product IDs confirmed safe to hide from normal Admin UI
export const CONFIRMED_HIDDEN_DUPLICATE_IDS: ReadonlySet<string> = new Set([
  'PRD-202',
  'PRD-616',
  'PRD-629',
  'PRD-654',
  'PRD-703',
  'PRD-944',
  'cpplus-hd-camera-2.4mp-basic',
  'cpplus-hd-camera-2.4mp-mic',
  'cpplus-hd-camera-2.4mp-colour-view-mic',
  'proteq-hd-cable-cat6'
]);

interface ProductsPageProps {
  isAddModalOpenFromOutside?: boolean;
  onCloseAddModalOutside?: () => void;
}

export const ProductsPage: React.FC<ProductsPageProps> = ({
  isAddModalOpenFromOutside = false,
  onCloseAddModalOutside
}) => {
  const {
    products,
    brands,
    settings,
    addProduct,
    updateProduct,
    toggleProductActive,
    deleteProduct,
    searchQuery: globalSearchQuery,
    addToast
  } = useAdminData();

  const { isSuperAdmin, hasPermission } = useAuth();
  const canManageBrands = isSuperAdmin || hasPermission('brands', 'create') || hasPermission('products', 'create');
  const canEditProduct = isSuperAdmin || hasPermission('products', 'edit') || hasPermission('products', 'create');

  // Filter and Layout States
  const [catalogActiveTab, setCatalogActiveTab] = useState<'ALL' | 'CP_PLUS_2_4_MP' | 'CCTV_FORM_FACTORS' | 'HDD_CATALOG' | 'WIRE_CATALOG' | 'POE_CATALOG' | 'DVR_CATALOG' | 'NVR_CATALOG'>('ALL');
  const [cctvSubTab, setCctvSubTab] = useState<CCTVTabType>('HD');
  const [hddInitialGroup, setHddInitialGroup] = useState<HddTabGroup>('ALL');
  const [recorderInitialBrand, setRecorderInitialBrand] = useState<'All' | 'CP Plus' | 'Prama' | 'Hikvision'>('All');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedCCTVGroup, setSelectedCCTVGroup] = useState<'ALL' | CCTVItemGroup>('ALL');
  const [selectedBrand, setSelectedBrand] = useState<string>('All');
  const [selectedStatus, setSelectedStatus] = useState<string>('All');
  const [systemFilter, setSystemFilter] = useState<'All' | 'HD' | 'IP'>('All');
  const [poeFilterType, setPoeFilterType] = useState<'ALL' | 'POE' | 'SMPS'>('ALL');
  const [localSearch, setLocalSearch] = useState<string>('');
  const [debouncedSearch, setDebouncedSearch] = useState<string>('');

  // 250ms debounce for silky smooth typing and instant reactivity
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(localSearch.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [localSearch]);

  const effectiveQuery = (debouncedSearch || globalSearchQuery || '').toLowerCase().trim();
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [sortBy, setSortBy] = useState<'newest' | 'name-asc' | 'price-asc' | 'price-desc'>('newest');

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isBrandModalOpen, setIsBrandModalOpen] = useState(false);
  const [brandModalCategory, setBrandModalCategory] = useState<string>('All');
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isAudioDoorPhoneModalOpen, setIsAudioDoorPhoneModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [viewingProduct, setViewingProduct] = useState<Product | null>(null);
  const [quickPriceProduct, setQuickPriceProduct] = useState<Product | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // Ensure DVR, NVR, Wire, and PoE catalog are provisioned and present in catalog on mount
  React.useEffect(() => {
    ensureDvrCatalogInFirestore().catch(console.warn);
    ensureNvrCatalogInFirestore().catch(console.warn);
    ensureWireCatalogInFirestore().catch(console.warn);
    ensurePoeCatalogInFirestore().catch(console.warn);
  }, []);

  // Available camera / device brands list (Excludes HDD storage categories to prevent camera brand list pollution)
  const allBrands = useMemo(() => {
    const isHddBrand = (b?: string | null): boolean => {
      if (!b) return false;
      const lower = b.trim().toLowerCase();
      return (
        lower === 'wd' ||
        lower === 'western digital' ||
        lower === 'seagate' ||
        lower === 'refurbished' ||
        lower === 'refurbished hdd'
      );
    };

    const unique = Array.from(
      new Set([
        'Prama',
        'CP Plus',
        'Hikvision',
        ...products
          .filter((p) => p.itemType === 'CAMERA' || (!p.itemType && (p.category === 'CCTV' || p.categoryName === 'CCTV')))
          .map((p) => p.brand === 'Proteq' ? 'Prama' : p.brand)
          .filter((b): b is string => Boolean(b) && !isHddBrand(b) && b.toLowerCase() !== 'proteq')
      ])
    );
    return ['All', ...unique.sort()];
  }, [products]);

  // Catalog Readiness filter state
  const [readinessFilter, setReadinessFilter] = useState<CatalogReadinessFilter>('all');
  const [quickImageProduct, setQuickImageProduct] = useState<Product | null>(null);

  // Catalog Readiness Audit Hook
  const { productStats, productAudits, filterItems } = useCatalogReadiness(products, []);
  const flaggedProducts = useMemo(() => productAudits.filter((a) => !a.isReady), [productAudits]);

  // Filtered Products
  const filteredProducts = useMemo(() => {
    const query = effectiveQuery;

    if (query) {
      // Search takes absolute priority! Search across products while keeping confirmed duplicates hidden unless explicitly searched by exact ID
      const matched = products.filter((p) => {
        if (CONFIRMED_HIDDEN_DUPLICATE_IDS.has(p.id) && query !== p.id.toLowerCase()) {
          return false;
        }
        return matchProductSearch(p, query);
      });
      return matched.sort((a, b) => {
        // Direct name match sorted first, then newest
        const aName = (a.name || a.productName || '').toLowerCase();
        const bName = (b.name || b.productName || '').toLowerCase();
        if (aName.startsWith(query) && !bName.startsWith(query)) return -1;
        if (!aName.startsWith(query) && bName.startsWith(query)) return 1;
        return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
      });
    }

    const list = products.filter((p) => {
      // Filter out confirmed duplicates from normal Admin UI
      if (CONFIRMED_HIDDEN_DUPLICATE_IDS.has(p.id)) {
        return false;
      }

      const isDvr = isDvrProduct(p);
      const isCctv = p.category === 'CCTV' || p.categoryName === 'CCTV' || p.categoryId === 'cat-cctv' || isDvr;

      // Category matching
      const matchCat =
        selectedCategory === 'All' ||
        p.category === selectedCategory ||
        p.categoryName === selectedCategory ||
        (selectedCategory === 'CCTV' && isCctv);

      // CCTV Item Group matching
      let matchCctvGroup = true;
      if (selectedCategory === 'CCTV' || selectedCCTVGroup !== 'ALL') {
        if (selectedCCTVGroup !== 'ALL') {
          if (selectedCCTVGroup === 'DVR') {
            matchCctvGroup = isRecorderProduct(p) && classifyRecorderType(p) === 'DVR';
          } else if (selectedCCTVGroup === 'NVR') {
            matchCctvGroup = isRecorderProduct(p) && classifyRecorderType(p) === 'NVR';
          } else if (selectedCCTVGroup === 'DVR_NVR') {
            matchCctvGroup = isDvr;
          } else {
            matchCctvGroup = isCctv && p.itemType === selectedCCTVGroup;
          }
        }
      }

      // Brand matching (case-insensitive, handling Proteq -> Prama)
      const pBrand = ((p.brand === 'Proteq' || p.brandId === 'brand-proteq') ? 'Prama' : (p.brand || '')).trim().toLowerCase();
      const sBrand = selectedBrand.trim().toLowerCase();
      const matchBrand =
        selectedBrand === 'All' ||
        pBrand === sBrand ||
        (sBrand === 'prama' && (pBrand === 'proteq' || p.id.includes('proteq'))) ||
        (sBrand === 'cp plus' && (pBrand.includes('cp') || p.id.includes('cpplus'))) ||
        (sBrand === 'hikvision' && (pBrand.includes('hik') || p.id.includes('hikvision')));

      // Status matching
      const isItemActive = p.active !== undefined ? p.active : (p.isActive !== undefined ? p.isActive : true);
      const matchStatus =
        selectedStatus === 'All' ||
        (selectedStatus === 'Active' && isItemActive) ||
        (selectedStatus === 'Inactive' && !isItemActive);

      // CCTV Architecture System (HD vs IP) matching
      let matchSystem = true;
      if (systemFilter !== 'All' && isCctv) {
        const isPoe = isPoeProduct(p);
        const isNvr = isRecorderProduct(p) && classifyRecorderType(p) === 'NVR';
        const isDvrItem = isRecorderProduct(p) && classifyRecorderType(p) === 'DVR';
        const text = `${p.id || ''} ${p.productId || ''} ${p.name || ''} ${p.subCategory || ''} ${p.productType || ''} ${p.cameraType || ''} ${p.variant || ''}`.toLowerCase();
        const isIp = isPoe || isNvr || p.subCategory === 'IP' || p.cameraType === 'IP Camera' || text.includes('cat6') || text.includes('lan cable') || p.id.includes('-ip-');
        const isHd = isDvrItem || (!isPoe && (text.includes('smps') || text.includes('3+1') || p.cameraType === 'HD Camera' || p.id.includes('-hd-')));

        if (systemFilter === 'IP') {
          matchSystem = isIp;
        } else if (systemFilter === 'HD') {
          matchSystem = isHd;
        }
      }

      // Power Supply sub-type filter (HD SMPS vs IP PoE Switches)
      let matchPowerType = true;
      if (selectedCCTVGroup === 'POWER_SUPPLY' && poeFilterType !== 'ALL') {
        const isPoe = isPoeProduct(p);
        if (poeFilterType === 'POE') {
          matchPowerType = isPoe;
        } else if (poeFilterType === 'SMPS') {
          matchPowerType = !isPoe;
        }
      }

      return matchCat && matchCctvGroup && matchBrand && matchStatus && matchSystem && matchPowerType;
    });

    // Apply Catalog Production Readiness Filter
    const readinessFiltered = filterItems(list, readinessFilter, 'product');

    // Sorting
    return readinessFiltered.sort((a, b) => {
      if (sortBy === 'name-asc') {
        return (a.name || a.productName || '').localeCompare(b.name || b.productName || '');
      }
      if (sortBy === 'price-asc') {
        const priceA = a.finalCustomerPrice || a.finalPrice || a.basePrice || a.price || 0;
        const priceB = b.finalCustomerPrice || b.finalPrice || b.basePrice || b.price || 0;
        return priceA - priceB;
      }
      if (sortBy === 'price-desc') {
        const priceA = a.finalCustomerPrice || a.finalPrice || a.basePrice || a.price || 0;
        const priceB = b.finalCustomerPrice || b.finalPrice || b.basePrice || b.price || 0;
        return priceB - priceA;
      }
      // 'newest' default
      return new Date(b.createdAt || '').getTime() - new Date(a.createdAt || '').getTime();
    });
  }, [products, selectedCategory, selectedCCTVGroup, selectedBrand, selectedStatus, systemFilter, poeFilterType, effectiveQuery, sortBy, readinessFilter, filterItems]);

  // Overall catalog metrics
  const catalogStats = useMemo(() => {
    const visible = products.filter((p) => !CONFIRMED_HIDDEN_DUPLICATE_IDS.has(p.id));
    const total = visible.length;
    const active = visible.filter((p) => (p.active !== undefined ? p.active : (p.isActive !== undefined ? p.isActive : true))).length;
    const cctvCount = visible.filter((p) => p.category === 'CCTV' || p.categoryName === 'CCTV').length;
    const totalInventoryValue = visible.reduce((acc, curr) => acc + (curr.finalCustomerPrice || curr.finalPrice || curr.basePrice || curr.price || 0), 0);
    return { total, active, cctvCount, totalInventoryValue };
  }, [products]);

  // Quick Price Update Handler - Saves directly to Firestore
  const handleQuickPriceUpdate = async (
    productId: string, 
    newBasePrice: number, 
    newGstPercent: number, 
    newUnitType: ProductUnitType,
    pricingUpdates?: CostProfitPricing
  ) => {
    const existing = products.find(p => p.id === productId || p.productId === productId);
    if (!existing) return;

    let pricing: CostProfitPricing;
    if (pricingUpdates) {
      pricing = pricingUpdates;
    } else {
      const initial = getInitialCostAndProfit(existing, { basePrice: newBasePrice });
      pricing = calculateCostProfitPricing(initial.productCost, initial.profitAmount, newGstPercent);
    }

    await updateProduct(
      existing.id,
      {
        productCost: pricing.productCost,
        profitAmount: pricing.profitAmount,
        gstRate: pricing.gstRate,
        gstPercent: pricing.gstRate,
        gstAmount: pricing.gstAmount,
        finalCustomerPrice: pricing.finalCustomerPrice,
        finalPrice: pricing.finalCustomerPrice,
        price: pricing.finalCustomerPrice,
        basePrice: pricing.productCost + pricing.profitAmount,
        unitType: newUnitType,
        updatedAt: new Date().toISOString()
      }
    );
  };

  // Quick GST Update Handler - Saves directly to Firestore
  const handleQuickGstUpdate = async (productId: string, newGstPercent: number) => {
    const existing = products.find(p => p.id === productId || p.productId === productId);
    if (!existing) return;

    const initial = getInitialCostAndProfit(existing);
    const pricing = calculateCostProfitPricing(initial.productCost, initial.profitAmount, newGstPercent);

    await updateProduct(
      existing.id,
      {
        productCost: pricing.productCost,
        profitAmount: pricing.profitAmount,
        gstRate: pricing.gstRate,
        gstPercent: pricing.gstRate,
        gstAmount: pricing.gstAmount,
        finalCustomerPrice: pricing.finalCustomerPrice,
        finalPrice: pricing.finalCustomerPrice,
        price: pricing.finalCustomerPrice,
        basePrice: pricing.productCost + pricing.profitAmount,
        updatedAt: new Date().toISOString()
      }
    );
    addToast('success', 'GST Rate Updated', `${existing.name || existing.productName} GST set to ${newGstPercent}% (Customer Price: ₹${pricing.finalCustomerPrice.toLocaleString('en-IN')})`);
  };

  // Quick Image Save Handler - Supports File or Image URL directly to Firestore
  const handleQuickImageSave = async (productId: string, fileOrUrl: File | string) => {
    const existing = products.find(p => p.id === productId || p.productId === productId);
    const targetId = existing ? existing.id : productId;
    if (typeof fileOrUrl === 'string') {
      await updateProduct(targetId, { imageUrl: fileOrUrl });
    } else {
      await updateProduct(targetId, {}, fileOrUrl);
    }
  };

  // Bulk Import Single Item Handler with canonical Cost + Profit pricing
  const handleImportSingleItem = async (item: PramaCatalogItemTemplate) => {
    const hardwareGstRate = Number(settings?.defaultHardwareGst ?? 18);
    const serviceGstRate = Number(settings?.defaultServiceGst ?? 18);
    const effectiveGst = item.itemType === 'INSTALLATION' ? serviceGstRate : hardwareGstRate;
    const pricing = getInitialCostAndProfit(null, { basePrice: item.basePrice });

    await addProduct({
      productId: item.productId,
      categoryId: 'cat-cctv',
      categoryName: 'CCTV',
      category: 'CCTV',
      itemType: item.itemType,
      productType: item.itemType === 'CAMERA' ? (item.cameraType || 'HD Camera') : item.itemType,
      subCategory: item.itemType === 'CAMERA' ? (item.cameraType || 'HD Camera') : item.itemType,
      cameraType: item.itemType === 'CAMERA' ? item.cameraType : undefined,
      resolution: item.resolution,
      indoorOutdoor: item.indoorOutdoor,
      cameraStyle: item.cameraStyle,
      brandId: 'brand-prama',
      brand: 'Prama',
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
      stockStatus: 'In Stock'
    });
  };

  // Import Yashicom Audio Door Phone Single Item Handler (preserves manual Admin edits)
  const handleImportSingleAudioDoorPhoneItem = async (item: YashicomAudioDoorPhoneMasterTemplate) => {
    const hardwareGstRate = Number(settings?.defaultHardwareGst ?? 18);
    const serviceGstRate = Number(settings?.defaultServiceGst ?? 18);
    const effectiveGst = item.itemType === 'INSTALLATION' ? serviceGstRate : hardwareGstRate;

    const existing = products.find(
      (p) =>
        p.id === item.productId ||
        p.productId === item.productId ||
        (p.category === 'Home Security' && (p.name || '').toLowerCase() === (item.name || '').toLowerCase())
    );

    if (existing) {
      // PRESERVE manual Admin changes (all price fields, image, name, active, unit)
      const imageUrl = existing.imageUrl || item.imageUrl || '';
      const name = existing.name || existing.productName || item.name;
      const unitType = existing.unitType || item.unitType;
      const active = existing.active !== undefined ? existing.active : (existing.isActive !== undefined ? existing.isActive : true);

      await updateProduct(existing.id, {
        ...existing,
        name,
        productName: name,
        category: 'Home Security',
        categoryName: 'Home Security',
        subCategory: 'Audio Door Phone',
        productType: 'Single Floor Kit',
        itemType: item.itemType,
        brand: existing.brand || item.brand,
        brandId: existing.brandId || 'brand-yashicom',
        model: existing.model || item.model,
        variant: existing.variant || item.variant,
        specifications: existing.specifications || existing.specification || item.specifications,
        specification: existing.specifications || existing.specification || item.specifications,
        description: existing.description || item.description,
        // Preserve exact existing pricing fields byte-for-byte
        productCost: existing.productCost,
        profitAmount: existing.profitAmount,
        basePrice: existing.basePrice,
        price: existing.finalCustomerPrice ?? existing.price,
        unitType,
        gstRate: existing.gstRate ?? effectiveGst,
        gstPercent: existing.gstPercent ?? effectiveGst,
        gstAmount: existing.gstAmount,
        finalPrice: existing.finalCustomerPrice ?? existing.finalPrice,
        finalCustomerPrice: existing.finalCustomerPrice,
        imageUrl,
        active,
        isActive: active
      });
    } else {
      const pricing = item.basePrice > 0 ? getInitialCostAndProfit(null, { basePrice: item.basePrice }) : calculateCostProfitPricing(0, 0, effectiveGst);
      await addProduct({
        productId: item.productId,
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
        stockStatus: 'In Stock'
      });
    }
  };

  // Import All Yashicom Audio Door Phone Items Handler
  const handleImportAllAudioDoorPhoneItems = async (items: YashicomAudioDoorPhoneMasterTemplate[]) => {
    for (const item of items) {
      await handleImportSingleAudioDoorPhoneItem(item);
    }
  };

  // Open brand manager helper
  const openBrandManagement = (catName?: string) => {
    setBrandModalCategory(catName || selectedCategory || 'All');
    setIsBrandModalOpen(true);
  };

  return (
    <div className="space-y-5 max-w-7xl mx-auto pb-12">
      {/* Top Header Card */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">CCTV Catalog Master & Inventory</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
              {catalogStats.total} Total SKUs
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              {catalogStats.active} Active
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200">
              {catalogStats.cctvCount} CCTV Items
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Official Firestore Master controlling cameras, DVRs, HDDs, SMPS, wiring, racks, labor charges, and Android Customer App quotations.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Quick Sync Yashicom Audio Door Phone Kit */}
          <button
            type="button"
            onClick={() => setIsAudioDoorPhoneModalOpen(true)}
            id="btn-sync-yashicom-adp"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-gradient-to-r from-blue-50 to-cyan-50 hover:from-blue-100 hover:to-cyan-100 text-blue-800 text-xs font-bold rounded-xl border border-blue-200 transition-all cursor-pointer shadow-2xs"
            title="Import or sync Yashicom Audio Door Phone Single Floor Kit items into Firestore"
          >
            <Phone className="w-4 h-4 text-blue-600" />
            <span>Audio Door Phone Kit</span>
          </button>

          {/* Quick Sync Prama Master Catalog - SUPER_ADMIN ONLY */}
          <button
            type="button"
            onClick={() => {
              if (!isSuperAdmin) {
                addToast('warning', 'Super Admin Only', 'Only SUPER_ADMIN has permission to trigger the Prama Catalog sync.');
                return;
              }
              setIsImportModalOpen(true);
            }}
            id="btn-sync-prama-master"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-gradient-to-r from-blue-50 to-indigo-50 hover:from-blue-100 hover:to-indigo-100 text-blue-700 text-xs font-bold rounded-xl border border-blue-200/90 transition-all cursor-pointer shadow-2xs"
            title="Import or sync 21 Prama CCTV Master items into Firestore"
          >
            <Sparkles className="w-4 h-4 text-blue-600" />
            <span>Sync Prama Catalog</span>
          </button>

          {/* CCTV Camera Management (HD, IP, WiFi, PTZ) */}
          <button
            type="button"
            onClick={() => {
              setCctvSubTab('HD');
              setCatalogActiveTab(catalogActiveTab === 'CCTV_FORM_FACTORS' ? 'ALL' : 'CCTV_FORM_FACTORS');
            }}
            id="btn-cctv-form-factors"
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer shadow-2xs ${
              catalogActiveTab === 'CCTV_FORM_FACTORS'
                ? 'bg-blue-600 text-white border-blue-600 shadow-blue-600/30'
                : 'bg-gradient-to-r from-emerald-50 to-teal-50 hover:from-emerald-100 hover:to-teal-100 text-emerald-800 border-emerald-200'
            }`}
            title="Manage HD, IP, WiFi, and PTZ Cameras across Prama, CP Plus, and Hikvision"
          >
            <Camera className="w-4 h-4 text-emerald-600" />
            <span>CCTV Cameras (HD / IP / WiFi / PTZ)</span>
          </button>

          {/* CP Plus 2.4 MP Variant Management */}
          <button
            type="button"
            onClick={() => setCatalogActiveTab(catalogActiveTab === 'CP_PLUS_2_4_MP' ? 'ALL' : 'CP_PLUS_2_4_MP')}
            id="btn-cpplus-variant-mgr"
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer shadow-2xs ${
              catalogActiveTab === 'CP_PLUS_2_4_MP'
                ? 'bg-blue-600 text-white border-blue-600 shadow-blue-600/30'
                : 'bg-gradient-to-r from-blue-50 to-indigo-50 hover:from-blue-100 hover:to-indigo-100 text-blue-800 border-blue-200'
            }`}
            title="Manage CP Plus 2.4 MP fixed variants (Basic, Mic, Colour View + Mic)"
          >
            <Video className="w-4 h-4 text-blue-600" />
            <span>CP Plus 2.4 MP</span>
          </button>

          {/* CCTV Accessories: HDD Management */}
          <button
            type="button"
            onClick={() => {
              setHddInitialGroup('REFURBISHED');
              setCatalogActiveTab(catalogActiveTab === 'HDD_CATALOG' ? 'ALL' : 'HDD_CATALOG');
            }}
            id="btn-hdd-catalog-mgr"
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer shadow-2xs ${
              catalogActiveTab === 'HDD_CATALOG'
                ? 'bg-blue-600 text-white border-blue-600 shadow-blue-600/30'
                : 'bg-gradient-to-r from-cyan-50 to-sky-50 hover:from-cyan-100 hover:to-sky-100 text-cyan-900 border-cyan-200'
            }`}
            title="Manage CCTV Accessories: Surveillance HDD Catalog (Refurbished, WD Purple, Seagate SkyHawk - 13 Models)"
          >
            <HardDrive className="w-4 h-4 text-cyan-700" />
            <span>CCTV Accessories: HDD (13 Models)</span>
          </button>

          {/* Manage Brands */}
          <button
            type="button"
            onClick={() => openBrandManagement()}
            id="btn-manage-brands"
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition-all cursor-pointer border border-slate-200"
          >
            <Tag className="w-3.5 h-3.5 text-slate-500" />
            <span>Brands ({brands.length})</span>
          </button>

          {/* Add New Product */}
          <button
            type="button"
            onClick={() => {
              setEditingProduct(null);
              setIsAddModalOpen(true);
            }}
            id="btn-add-product"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-xs font-semibold rounded-xl shadow-xs shadow-blue-600/25 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Item</span>
          </button>
        </div>
      </div>

      {/* CATALOG VIEW NAVIGATION TABS */}
      <div className="flex items-center gap-2 border-b border-slate-200/80 pb-2 flex-wrap">
        <button
          type="button"
          onClick={() => setCatalogActiveTab('ALL')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
            catalogActiveTab === 'ALL'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>All Products Catalog</span>
          <span
            className={`px-1.5 py-0.2 rounded-md text-[10px] font-bold ${
              catalogActiveTab === 'ALL' ? 'bg-slate-800 text-slate-200' : 'bg-slate-200 text-slate-700'
            }`}
          >
            {products.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setCctvSubTab('HD');
            setCatalogActiveTab('CCTV_FORM_FACTORS');
          }}
          id="tab-cctv-form-factors"
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
            catalogActiveTab === 'CCTV_FORM_FACTORS'
              ? 'bg-emerald-600 text-white shadow-xs shadow-emerald-600/25'
              : 'text-slate-600 hover:bg-emerald-50 hover:text-emerald-700'
          }`}
        >
          <Camera className="w-4 h-4" />
          <span>CCTV Cameras (HD • IP • WiFi • PTZ)</span>
          <span
            className={`px-2 py-0.2 rounded-full text-[10px] font-mono font-bold ${
              catalogActiveTab === 'CCTV_FORM_FACTORS' ? 'bg-emerald-500 text-white' : 'bg-emerald-100 text-emerald-800'
            }`}
          >
            Prama • CP Plus • Hikvision
          </span>
        </button>

        {/* Sub-tabs for quick direct access to IP, WiFi, PTZ */}
        {(['HD', 'IP', 'WiFi', 'PTZ'] as CCTVTabType[]).map((tabType) => (
          <button
            key={tabType}
            type="button"
            onClick={() => {
              setCctvSubTab(tabType);
              setCatalogActiveTab('CCTV_FORM_FACTORS');
            }}
            id={`btn-quick-cctv-${tabType.toLowerCase()}`}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border flex items-center gap-1 ${
              catalogActiveTab === 'CCTV_FORM_FACTORS' && cctvSubTab === tabType
                ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
            }`}
          >
            <span>{tabType}</span>
          </button>
        ))}

        <button
          type="button"
          onClick={() => setCatalogActiveTab('CP_PLUS_2_4_MP')}
          id="tab-cpplus-24mp"
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
            catalogActiveTab === 'CP_PLUS_2_4_MP'
              ? 'bg-blue-600 text-white shadow-xs shadow-blue-600/25'
              : 'text-slate-600 hover:bg-blue-50 hover:text-blue-700'
          }`}
        >
          <Video className="w-4 h-4" />
          <span>CP Plus 2.4 MP</span>
          <span
            className={`px-2 py-0.2 rounded-full text-[10px] font-mono font-bold ${
              catalogActiveTab === 'CP_PLUS_2_4_MP' ? 'bg-blue-500 text-white' : 'bg-blue-100 text-blue-800'
            }`}
          >
            3 Variants
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setHddInitialGroup('REFURBISHED');
            setCatalogActiveTab('HDD_CATALOG');
          }}
          id="tab-hdd-catalog"
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
            catalogActiveTab === 'HDD_CATALOG'
              ? 'bg-cyan-700 text-white shadow-xs shadow-cyan-700/25'
              : 'text-slate-600 hover:bg-cyan-50 hover:text-cyan-800'
          }`}
        >
          <HardDrive className="w-4 h-4" />
          <span>CCTV Accessories: HDD Catalog</span>
          <span
            className={`px-2 py-0.2 rounded-full text-[10px] font-mono font-bold ${
              catalogActiveTab === 'HDD_CATALOG' ? 'bg-cyan-600 text-white' : 'bg-cyan-100 text-cyan-900'
            }`}
          >
            13 Variants
          </span>
        </button>

        <button
          type="button"
          onClick={() => setCatalogActiveTab('WIRE_CATALOG')}
          id="tab-wire-catalog"
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
            catalogActiveTab === 'WIRE_CATALOG'
              ? 'bg-indigo-700 text-white shadow-xs shadow-indigo-700/25'
              : 'text-slate-600 hover:bg-indigo-50 hover:text-indigo-800'
          }`}
        >
          <Cable className="w-4 h-4" />
          <span>CCTV Accessories: Wire Catalog</span>
          <span
            className={`px-2 py-0.2 rounded-full text-[10px] font-mono font-bold ${
              catalogActiveTab === 'WIRE_CATALOG' ? 'bg-indigo-600 text-white' : 'bg-indigo-100 text-indigo-900'
            }`}
          >
            3 Products
          </span>
        </button>

        <button
          type="button"
          onClick={() => setCatalogActiveTab('POE_CATALOG')}
          id="tab-poe-catalog"
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
            catalogActiveTab === 'POE_CATALOG'
              ? 'bg-amber-700 text-white shadow-xs shadow-amber-700/25'
              : 'text-slate-600 hover:bg-amber-50 hover:text-amber-800'
          }`}
        >
          <Zap className="w-4 h-4" />
          <span>CCTV Accessories: PoE Switches</span>
          <span
            className={`px-2 py-0.2 rounded-full text-[10px] font-mono font-bold ${
              catalogActiveTab === 'POE_CATALOG' ? 'bg-amber-600 text-white' : 'bg-amber-100 text-amber-900'
            }`}
          >
            2 Products
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setRecorderInitialBrand('All');
            setCatalogActiveTab('DVR_CATALOG');
          }}
          id="tab-dvr-catalog"
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
            catalogActiveTab === 'DVR_CATALOG'
              ? 'bg-blue-700 text-white shadow-xs shadow-blue-700/25'
              : 'text-slate-600 hover:bg-blue-50 hover:text-blue-800'
          }`}
        >
          <HardDrive className="w-4 h-4" />
          <span>1. DVR Recorders</span>
          <span
            className={`px-2 py-0.2 rounded-full text-[10px] font-mono font-bold ${
              catalogActiveTab === 'DVR_CATALOG' ? 'bg-blue-600 text-white' : 'bg-blue-100 text-blue-900'
            }`}
          >
            3 Brands
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setRecorderInitialBrand('All');
            setCatalogActiveTab('NVR_CATALOG');
          }}
          id="tab-nvr-catalog"
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
            catalogActiveTab === 'NVR_CATALOG'
              ? 'bg-emerald-700 text-white shadow-xs shadow-emerald-700/25'
              : 'text-slate-600 hover:bg-emerald-50 hover:text-emerald-800'
          }`}
        >
          <Network className="w-4 h-4" />
          <span>2. NVR Recorders</span>
          <span
            className={`px-2 py-0.2 rounded-full text-[10px] font-mono font-bold ${
              catalogActiveTab === 'NVR_CATALOG' ? 'bg-emerald-600 text-white' : 'bg-emerald-100 text-emerald-900'
            }`}
          >
            3 Brands
          </span>
        </button>
      </div>

      {!effectiveQuery && catalogActiveTab === 'CCTV_FORM_FACTORS' ? (
        <CctvFormFactorManagement initialTab={cctvSubTab} onBack={() => setCatalogActiveTab('ALL')} />
      ) : !effectiveQuery && catalogActiveTab === 'CP_PLUS_2_4_MP' ? (
        <CctvFormFactorManagement initialTab="HD" initialBrand="CP Plus" onBack={() => setCatalogActiveTab('ALL')} />
      ) : !effectiveQuery && catalogActiveTab === 'HDD_CATALOG' ? (
        <HddCatalogManagement initialTab={hddInitialGroup} onBack={() => setCatalogActiveTab('ALL')} />
      ) : !effectiveQuery && catalogActiveTab === 'WIRE_CATALOG' ? (
        <WireCatalogManagement onBack={() => setCatalogActiveTab('ALL')} onOpenProductInModal={setEditingProduct} />
      ) : !effectiveQuery && catalogActiveTab === 'POE_CATALOG' ? (
        <PoeCatalogManagement onBack={() => setCatalogActiveTab('ALL')} onOpenProductInModal={setEditingProduct} />
      ) : !effectiveQuery && catalogActiveTab === 'DVR_CATALOG' ? (
        <RecorderCatalogManagement
          initialType="DVR"
          initialBrand={recorderInitialBrand}
          onBack={() => setCatalogActiveTab('ALL')}
          onOpenProductInModal={setEditingProduct}
          onSwitchSection={(sec) => setCatalogActiveTab(sec === 'DVR' ? 'DVR_CATALOG' : 'NVR_CATALOG')}
        />
      ) : !effectiveQuery && catalogActiveTab === 'NVR_CATALOG' ? (
        <RecorderCatalogManagement
          initialType="NVR"
          initialBrand={recorderInitialBrand}
          onBack={() => setCatalogActiveTab('ALL')}
          onOpenProductInModal={setEditingProduct}
          onSwitchSection={(sec) => setCatalogActiveTab(sec === 'DVR' ? 'DVR_CATALOG' : 'NVR_CATALOG')}
        />
      ) : (
        <>
          {/* CP Plus Quick Filter Banner */}
          {selectedBrand === 'CP Plus' && (
            <div className="p-3.5 bg-blue-50/80 border border-blue-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-blue-900 animate-fadeIn">
              <div className="flex items-center gap-2">
                <span className="p-1.5 bg-blue-600 text-white rounded-lg">
                  <Video className="w-4 h-4" />
                </span>
                <div>
                  <div className="font-bold">Viewing CP Plus Catalog</div>
                  <div className="text-[11px] text-blue-700">
                    You can manage the 3 fixed 2.4 MP variants (Basic, Mic, Colour View + Mic) in the dedicated variant manager.
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCatalogActiveTab('CP_PLUS_2_4_MP')}
                className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer shrink-0 shadow-xs"
              >
                Open 3-Variant Manager
              </button>
            </div>
          )}

      {/* Production Launch Catalog Readiness Audit */}
      <CatalogReadinessAudit
        stats={productStats}
        currentFilter={readinessFilter}
        onFilterChange={setReadinessFilter}
        title="Production Catalog Launch Readiness"
        subtitle="Verification of final customer prices, GST rates, cloud photos, and variants before rollout"
        onQuickFixPrice={(audit) => {
          const prod = products.find((p) => p.id === audit.id);
          if (prod) setQuickPriceProduct(prod);
        }}
        onQuickFixImage={(audit) => {
          const prod = products.find((p) => p.id === audit.id);
          if (prod) setQuickImageProduct(prod);
        }}
        flaggedItems={flaggedProducts}
      />

      {/* Main Categories Selector Bar */}
      <div className="bg-white p-2 rounded-2xl border border-slate-200/80 shadow-xs">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
          <button
            type="button"
            onClick={() => setSelectedCategory('All')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              selectedCategory === 'All'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>All Categories</span>
            <span
              className={`ml-1 px-1.5 py-0.2 rounded-md text-[10px] font-bold ${
                selectedCategory === 'All' ? 'bg-blue-500/40 text-white' : 'bg-slate-100 text-slate-600'
              }`}
            >
              {products.length}
            </span>
          </button>

          {MAIN_CATEGORIES.map((category) => {
            const Icon = CATEGORY_ICONS[category];
            const count = products.filter((p) => p.category === category || p.categoryName === category).length;
            const isSelected = selectedCategory === category;

            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{category}</span>
                <span
                  className={`ml-1 px-1.5 py-0.2 rounded-md text-[10px] font-bold ${
                    isSelected ? 'bg-blue-500/40 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* CCTV ITEM GROUPS SUB-NAVIGATION (VISIBLE WHEN CCTV OR ALL SELECTED) */}
      {(selectedCategory === 'CCTV' || selectedCategory === 'All') && (
        <CCTVItemGroupFilter
          selectedGroup={selectedCCTVGroup}
          onSelectGroup={(grp) => {
            setSelectedCCTVGroup(grp);
            if (grp === 'STORAGE') {
              setHddInitialGroup('REFURBISHED');
              setCatalogActiveTab('HDD_CATALOG');
            } else if (grp === 'DVR') {
              setRecorderInitialBrand('All');
              setCatalogActiveTab('DVR_CATALOG');
            } else if (grp === 'NVR') {
              setRecorderInitialBrand('All');
              setCatalogActiveTab('NVR_CATALOG');
            } else if (grp === 'DVR_NVR') {
              setRecorderInitialBrand('All');
              setCatalogActiveTab('DVR_CATALOG');
            }
          }}
          products={products}
        />
      )}

      {/* POWER SUPPLY & POE FILTER BANNER (WHEN POWER_SUPPLY GROUP SELECTED) */}
      {selectedCCTVGroup === 'POWER_SUPPLY' && (
        <div className="p-3 bg-amber-50/90 border border-amber-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-950 animate-fadeIn">
          <div className="flex items-center gap-2.5">
            <span className="p-2 bg-amber-600 text-white rounded-xl shrink-0 shadow-xs">
              <Zap className="w-4 h-4" />
            </span>
            <div>
              <div className="font-bold text-amber-950 flex items-center gap-1.5">
                <span>Power Supply & PoE Switch Management</span>
                <span className="px-1.5 py-0.2 rounded-full text-[9px] font-mono font-bold bg-amber-200 text-amber-900">
                  Android Live Sync
                </span>
              </div>
              <div className="text-[11px] text-amber-800">
                Filter between HD SMPS power units and IP PoE network switches, or open the dedicated PoE manager.
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="inline-flex items-center p-0.5 bg-amber-200/60 rounded-xl border border-amber-300">
              <button
                type="button"
                onClick={() => setPoeFilterType('ALL')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                  poeFilterType === 'ALL' ? 'bg-amber-700 text-white shadow-xs' : 'text-amber-900 hover:text-amber-950'
                }`}
              >
                All ({products.filter(p => p.itemType === 'POWER_SUPPLY').length})
              </button>
              <button
                type="button"
                onClick={() => setPoeFilterType('POE')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                  poeFilterType === 'POE' ? 'bg-amber-700 text-white shadow-xs' : 'text-amber-900 hover:text-amber-950'
                }`}
              >
                PoE Switches ({products.filter(p => isPoeProduct(p)).length})
              </button>
              <button
                type="button"
                onClick={() => setPoeFilterType('SMPS')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                  poeFilterType === 'SMPS' ? 'bg-amber-700 text-white shadow-xs' : 'text-amber-900 hover:text-amber-950'
                }`}
              >
                HD SMPS ({products.filter(p => p.itemType === 'POWER_SUPPLY' && !isPoeProduct(p)).length})
              </button>
            </div>

            <button
              type="button"
              onClick={() => setCatalogActiveTab('POE_CATALOG')}
              className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer shrink-0 shadow-xs flex items-center gap-1.5"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Dedicated PoE Manager</span>
            </button>
          </div>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col gap-3">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          {/* Search Input with Instant Matching & Clear Button */}
          <div className="w-full lg:w-96 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by name, brand, model, SKU, 2MP, 4TB, wire..."
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              className="w-full pl-9 pr-9 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 placeholder:text-slate-400 font-medium transition-all"
            />
            {localSearch && (
              <button
                type="button"
                onClick={() => {
                  setLocalSearch('');
                  setDebouncedSearch('');
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 rounded-full hover:bg-slate-200/80 transition-colors cursor-pointer"
                title="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Filter Dropdowns */}
          <div className="flex flex-wrap items-center gap-2">
            {/* System Architecture Filter (HD vs IP) */}
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5">
              <span className="text-[11px] text-slate-500 font-medium whitespace-nowrap">System:</span>
              <select
                value={systemFilter}
                onChange={(e) => setSystemFilter(e.target.value as any)}
                className="text-xs font-semibold text-slate-800 bg-transparent focus:outline-none cursor-pointer"
              >
                <option value="All">All Systems</option>
                <option value="HD">HD Coaxial (SMPS & 3+1)</option>
                <option value="IP">IP Network (PoE & Cat6)</option>
              </select>
            </div>

            {/* Brand Filter */}
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5">
              <span className="text-[11px] text-slate-500 font-medium whitespace-nowrap">Brand:</span>
              <select
                value={selectedBrand}
                onChange={(e) => setSelectedBrand(e.target.value)}
                className="text-xs font-semibold text-slate-800 bg-transparent focus:outline-none cursor-pointer"
              >
                {allBrands.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>

            {/* Status Filter */}
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5">
              <span className="text-[11px] text-slate-500 font-medium whitespace-nowrap">Status:</span>
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="text-xs font-semibold text-slate-800 bg-transparent focus:outline-none cursor-pointer"
              >
                <option value="All">All Status</option>
                <option value="Active">Active Only</option>
                <option value="Inactive">Inactive Only</option>
              </select>
            </div>

            {/* Sort By */}
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5">
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="text-xs font-semibold text-slate-800 bg-transparent focus:outline-none cursor-pointer"
              >
                <option value="newest">Newest Added</option>
                <option value="name-asc">Name (A-Z)</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>

            {/* View Mode Toggle */}
            <div className="flex items-center p-0.5 bg-slate-100 rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                title="Table View"
                className={`p-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  viewMode === 'table' ? 'bg-white text-blue-600 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <List className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                title="Grid View"
                className={`p-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  viewMode === 'grid' ? 'bg-white text-blue-600 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Live Search Indicator & Result Count */}
        <div className="flex items-center justify-between text-xs px-0.5 pt-1 border-t border-slate-100">
          <div>
            {(effectiveQuery || localSearch.trim()) ? (
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-medium text-slate-600">Search results:</span>
                <span className="px-2 py-0.5 bg-blue-50 text-blue-700 font-bold rounded-lg border border-blue-200">
                  {filteredProducts.length} {filteredProducts.length === 1 ? 'product' : 'products'} found
                </span>
                <span className="text-slate-500">for &ldquo;<strong className="text-slate-900">{localSearch.trim() || globalSearchQuery}</strong>&rdquo;</span>
                <button
                  type="button"
                  onClick={() => {
                    setLocalSearch('');
                    setDebouncedSearch('');
                  }}
                  className="text-blue-600 hover:text-blue-800 font-bold text-xs underline cursor-pointer ml-1 inline-flex items-center gap-0.5"
                >
                  <X className="w-3 h-3" />
                  <span>Clear</span>
                </button>
              </div>
            ) : (
              <span className="text-slate-500 font-medium">
                Showing <strong>{filteredProducts.length}</strong> of <strong>{products.length}</strong> products
              </span>
            )}
          </div>
          <div className="hidden sm:block text-[11px] text-slate-400">
            Click product name or Edit to update details
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* PRODUCTS DISPLAY: TABLE VIEW */}
      {/* ========================================================================= */}
      {viewMode === 'table' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50/90 text-slate-500 uppercase text-[10px] font-bold tracking-wider border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3.5">Product & Photo</th>
                  <th className="px-4 py-3.5">Brand & Model</th>
                  <th className="px-4 py-3.5">Specifications</th>
                  <th className="px-4 py-3.5">Base Rate</th>
                  <th className="px-4 py-3.5">GST Rate</th>
                  <th className="px-4 py-3.5">Customer Price (App)</th>
                  <th className="px-4 py-3.5 text-center">App Status</th>
                  <th className="px-5 py-3.5 text-right">Quick Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProducts.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-6 py-16 text-center text-slate-400">
                      <div className="w-12 h-12 mx-auto mb-3 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400">
                        <Search className="w-5 h-5 text-slate-400 stroke-2" />
                      </div>
                      <p className="text-sm font-bold text-slate-800">
                        {localSearch.trim() ? `No products matching "${localSearch.trim()}"` : 'No items found in catalog'}
                      </p>
                      <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                        {localSearch.trim()
                          ? 'Try searching by brand (e.g. Prama, CP Plus), model (e.g. E28Q), capacity (e.g. 4TB), or camera type (e.g. WiFi, 2 MP).'
                          : 'Try adjusting your category/group filter or import Prama master presets.'}
                      </p>
                      {localSearch.trim() ? (
                        <div className="mt-4">
                          <button
                            type="button"
                            onClick={() => setLocalSearch('')}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer shadow-xs"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Clear Search</span>
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-center gap-2 mt-4">
                          <button
                            type="button"
                            onClick={() => setIsImportModalOpen(true)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg text-xs font-bold transition-colors cursor-pointer border border-blue-200"
                          >
                            <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                            Import Prama Presets
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingProduct(null);
                              setIsAddModalOpen(true);
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 text-white hover:bg-blue-700 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            Add Product
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ) : (
                  filteredProducts.map((product) => {
                    const pricing = getInitialCostAndProfit(product);
                    const productCost = product.productCost !== undefined ? product.productCost : pricing.productCost;
                    const profitAmount = product.profitAmount !== undefined ? product.profitAmount : pricing.profitAmount;
                    const gstPercent = product.gstRate ?? product.gstPercent ?? pricing.gstRate;
                    const computedPricing = calculateCostProfitPricing(productCost, profitAmount, gstPercent);
                    const basePrice = productCost + profitAmount;
                    const gstAmount = product.gstAmount !== undefined ? product.gstAmount : computedPricing.gstAmount;
                    const finalPrice = product.finalCustomerPrice ?? product.finalPrice ?? computedPricing.finalCustomerPrice;
                    const unitType = product.unitType || 'Per Piece';
                    const isItemActive = product.active !== undefined ? product.active : (product.isActive !== undefined ? product.isActive : true);
                    const itemGroupMeta = CCTV_ITEM_GROUPS.find(g => g.key === product.itemType);
                    const isMissingPrice = isItemMissingPrice(product);
                    const isMissingImg = isItemMissingImage(product);
                    const isMissingCatVar = isItemMissingCategoryOrVariant(product);

                    return (
                      <tr key={product.id} className="hover:bg-slate-50/80 transition-colors group">
                        {/* Product Image, Name, Group & Flags */}
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3.5">
                            {/* Current Image with click-to-replace & clear missing warning */}
                            <div
                              onClick={() => setQuickImageProduct(product)}
                              className={`relative w-13 h-13 rounded-xl overflow-hidden border shrink-0 transition-all cursor-pointer group/img shadow-2xs ${
                                isMissingImg
                                  ? 'border-dashed border-amber-400 bg-amber-50 hover:border-amber-500'
                                  : 'border-slate-200 bg-slate-100 hover:border-blue-400'
                              }`}
                              title={isMissingImg ? '⚠️ Missing photo - click to upload or paste URL' : 'Click to replace photo'}
                            >
                              {product.imageUrl && !isMissingImg ? (
                                <img
                                  src={product.imageUrl}
                                  alt={product.name}
                                  className="w-full h-full object-cover"
                                  referrerPolicy="no-referrer"
                                  loading="lazy"
                                />
                              ) : (
                                <div className="w-full h-full flex flex-col items-center justify-center text-amber-600 bg-amber-50">
                                  <ImageIcon className="w-5 h-5 opacity-70" />
                                  <span className="text-[8px] font-bold mt-0.5">No Photo</span>
                                </div>
                              )}
                              <div className="absolute inset-0 bg-slate-950/65 opacity-0 group-hover/img:opacity-100 flex items-center justify-center text-white transition-opacity">
                                <Camera className="w-4 h-4" />
                              </div>
                            </div>

                            <div className="min-w-0 max-w-xs">
                              {/* Click Product Name directly opens Edit Product Modal */}
                              <div
                                onClick={() => {
                                  setEditingProduct(product);
                                  setIsAddModalOpen(true);
                                }}
                                className="font-bold text-slate-900 truncate hover:text-blue-600 cursor-pointer text-xs"
                                title="Click to edit product"
                              >
                                {highlightMatch(product.name || product.productName, effectiveQuery)}
                              </div>

                              <div className="flex items-center gap-1.5 flex-wrap mt-1">
                                <span className="font-mono text-[10px] text-slate-500 bg-slate-100 px-1.5 py-0.2 rounded">
                                  {highlightMatch(product.id.startsWith('proteq-') ? product.id.replace(/^proteq-/, 'prama-') : product.id, effectiveQuery)}
                                </span>

                                {product.variant && (
                                  <span className="text-[10px] font-bold text-slate-700 bg-slate-100 border border-slate-200 px-1.5 py-0.2 rounded">
                                    {highlightMatch(product.variant, effectiveQuery)}
                                  </span>
                                )}

                                {product.itemType && (
                                  <span className="text-[10px] font-bold text-purple-700 bg-purple-50 border border-purple-200 px-1.5 py-0.2 rounded">
                                    {itemGroupMeta?.shortLabel || product.itemType}
                                  </span>
                                )}

                                {product.category === 'CCTV' && (
                                  product.cameraType || (product.productType && product.itemType === 'CAMERA') ? (
                                    <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-1.5 py-0.2 rounded flex items-center gap-0.5">
                                      <Camera className="w-2.5 h-2.5" />
                                      {product.cameraType || product.productType}
                                    </span>
                                  ) : null
                                )}

                                {/* Production Readiness Warning Badges */}
                                {isMissingPrice && (
                                  <button
                                    type="button"
                                    onClick={() => setQuickPriceProduct(product)}
                                    className="text-[9px] font-extrabold text-rose-800 bg-rose-100 border border-rose-300 px-2 py-0.5 rounded-md cursor-pointer hover:bg-rose-200 transition-colors inline-flex items-center gap-1 shadow-2xs"
                                    title="Click to set price (currently ₹0 in app)"
                                  >
                                    <AlertCircle className="w-2.5 h-2.5 text-rose-600" />
                                    <span>Missing Price (₹0)</span>
                                  </button>
                                )}
                                {isMissingImg && (
                                  <button
                                    type="button"
                                    onClick={() => setQuickImageProduct(product)}
                                    className="text-[9px] font-extrabold text-amber-800 bg-amber-100 border border-amber-300 px-2 py-0.5 rounded-md cursor-pointer hover:bg-amber-200 transition-colors inline-flex items-center gap-1 shadow-2xs"
                                    title="Click to upload or link image"
                                  >
                                    <Camera className="w-2.5 h-2.5 text-amber-600" />
                                    <span>Missing Photo</span>
                                  </button>
                                )}
                                {isMissingCatVar && (
                                  <span
                                    onClick={() => {
                                      setEditingProduct(product);
                                      setIsAddModalOpen(true);
                                    }}
                                    className="text-[9px] font-bold text-purple-700 bg-purple-50 border border-purple-200 px-1.5 py-0.2 rounded cursor-pointer"
                                  >
                                    ⚠️ No Variant
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Brand / Category & Model / SKU */}
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-slate-900">{highlightMatch(product.brand === 'Proteq' ? 'Prama' : (product.brand || 'Prama'), effectiveQuery)}</span>
                            <span className="text-[10px] text-blue-700 bg-blue-50 px-1.5 py-0.2 rounded font-semibold border border-blue-200">
                              {product.category || 'CCTV'}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-600 font-mono mt-0.5">
                            {highlightMatch(product.model || '-', effectiveQuery)}
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono">
                            SKU: {highlightMatch(product.sku || (product.id.startsWith('proteq-') ? product.id.replace(/^proteq-/, 'prama-') : product.id), effectiveQuery)}
                          </div>
                        </td>

                        {/* Specifications */}
                        <td className="px-4 py-3.5">
                          <p
                            className="text-xs text-slate-600 line-clamp-2 max-w-xs leading-relaxed font-mono"
                            title={product.specification || product.specifications || product.description}
                          >
                            {highlightMatch(product.specification || product.specifications || product.description || 'Standard specifications', effectiveQuery)}
                          </p>
                        </td>

                        {/* Base Rate / Unit (Click to quick edit price) */}
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          {isMissingPrice ? (
                            <button
                              type="button"
                              onClick={() => setQuickPriceProduct(product)}
                              className="text-left group/missing cursor-pointer"
                              title="Click to set base price"
                            >
                              <div className="font-bold text-rose-600 text-xs flex items-center gap-1">
                                <span>₹0 (Unpriced)</span>
                              </div>
                              <span className="inline-block mt-0.5 px-1.5 py-0.5 rounded text-[10px] font-extrabold bg-rose-50 text-rose-700 border border-rose-200 group-hover/missing:bg-rose-100 transition-colors">
                                Set Rate
                              </span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setQuickPriceProduct(product)}
                              className="text-left group/price cursor-pointer"
                              title="Click to quick-adjust pricing"
                            >
                              <div className="font-bold text-slate-900 text-xs flex items-center gap-1 group-hover/price:text-blue-600">
                                <span>₹{basePrice.toLocaleString('en-IN')}</span>
                                <Edit2 className="w-2.5 h-2.5 opacity-0 group-hover/price:opacity-100 text-blue-600 transition-opacity" />
                              </div>
                              <div className="text-[10px] font-bold text-slate-500">
                                {unitType}
                              </div>
                            </button>
                          )}
                        </td>

                        {/* GST % - Interactive Selector directly saves to Firestore */}
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="flex flex-col gap-1">
                            <select
                              value={gstPercent}
                              onChange={(e) => handleQuickGstUpdate(product.id, Number(e.target.value))}
                              className="text-xs font-bold text-slate-800 bg-slate-100 hover:bg-slate-200/80 border border-slate-300 rounded-lg px-2 py-1 cursor-pointer focus:outline-none focus:ring-1 focus:ring-blue-500 shadow-2xs transition-colors"
                              title="Adjust GST rate (saves live to Firestore)"
                            >
                              <option value={0}>0% (Exempt)</option>
                              <option value={5}>5% GST</option>
                              <option value={12}>12% GST</option>
                              <option value={18}>18% GST</option>
                              <option value={28}>28% GST</option>
                            </select>
                            <div className="text-[10px] text-slate-500 font-mono">
                              +₹{gstAmount.toLocaleString('en-IN')} tax
                            </div>
                          </div>
                        </td>

                        {/* Final Customer Price (Authoritative App Invoiced) */}
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <span className="font-extrabold text-blue-700 text-sm">
                              ₹{finalPrice.toLocaleString('en-IN')}
                            </span>
                            <span className="px-1.5 py-0.2 rounded text-[9px] font-extrabold uppercase bg-blue-50 text-blue-700 border border-blue-200 whitespace-nowrap">
                              App Price
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-500 mt-0.5">{unitType} • GST inc.</div>
                        </td>

                        {/* Active/Inactive Toggle Switch - Live Firestore & App reflection */}
                        <td className="px-4 py-3.5 text-center whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => toggleProductActive(product.id)}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11px] font-bold transition-all cursor-pointer border shadow-2xs ${
                              isItemActive
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                : 'bg-slate-100 text-slate-600 border-slate-300 hover:bg-slate-200'
                            }`}
                            title={`Click to ${isItemActive ? 'Deactivate (hide from Android app)' : 'Activate (show in Android app)'}`}
                          >
                            <span
                              className={`w-2 h-2 rounded-full ${
                                isItemActive ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                              }`}
                            />
                            <span>{isItemActive ? 'Active' : 'Inactive'}</span>
                          </button>
                        </td>

                        {/* Compact Actions Toolbar */}
                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {/* Compact Edit Price */}
                            <button
                              type="button"
                              onClick={() => setQuickPriceProduct(product)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-xs font-bold transition-all cursor-pointer shadow-2xs"
                              title="Edit Base Price, GST & Unit (Firestore Live)"
                            >
                              <DollarSign className="w-3.5 h-3.5" />
                              <span>Price</span>
                            </button>

                            {/* Compact Replace Image */}
                            <button
                              type="button"
                              onClick={() => setQuickImageProduct(product)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 rounded-lg text-xs font-bold transition-all cursor-pointer shadow-2xs"
                              title="Replace Product Image (File Upload or URL)"
                            >
                              <Camera className="w-3.5 h-3.5" />
                              <span>Image</span>
                            </button>

                            {/* More actions: View Specs */}
                            <button
                              type="button"
                              onClick={() => setViewingProduct(product)}
                              className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                              title="View Full Specifications"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>

                            {/* Edit Product Option - Direct Modal Open */}
                            <button
                              type="button"
                              onClick={() => {
                                setEditingProduct(product);
                                setIsAddModalOpen(true);
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition-all cursor-pointer shadow-2xs"
                              title="Edit Product (Name, Brand, Category, Variant, Price, GST, Image, Status)"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>

                            {/* Delete */}
                            <button
                              type="button"
                              onClick={() => setDeleteConfirmId(product.id)}
                              className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                              title="Delete from Catalog"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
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
      )}

      {/* ========================================================================= */}
      {/* PRODUCTS DISPLAY: GRID VIEW */}
      {/* ========================================================================= */}
      {viewMode === 'grid' && (
        filteredProducts.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-12 text-center text-slate-400">
            <div className="w-12 h-12 mx-auto mb-3 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400">
              <Search className="w-5 h-5 text-slate-400 stroke-2" />
            </div>
            <p className="text-sm font-bold text-slate-800">
              {localSearch.trim() ? `No products matching "${localSearch.trim()}"` : 'No items found in catalog'}
            </p>
            <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
              {localSearch.trim()
                ? 'Try searching by brand (e.g. Prama, CP Plus), model (e.g. E28Q), capacity (e.g. 4TB), or camera type (e.g. WiFi, 2 MP).'
                : 'Try adjusting your category/group filter or import catalog presets.'}
            </p>
            {localSearch.trim() && (
              <div className="mt-4">
                <button
                  type="button"
                  onClick={() => setLocalSearch('')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer shadow-xs"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Clear Search</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredProducts.map((product) => {
              const pricing = getInitialCostAndProfit(product);
              const productCost = product.productCost !== undefined ? product.productCost : pricing.productCost;
              const profitAmount = product.profitAmount !== undefined ? product.profitAmount : pricing.profitAmount;
              const gstPercent = product.gstRate ?? product.gstPercent ?? pricing.gstRate;
              const computedPricing = calculateCostProfitPricing(productCost, profitAmount, gstPercent);
              const basePrice = productCost + profitAmount;
              const gstAmount = product.gstAmount !== undefined ? product.gstAmount : computedPricing.gstAmount;
              const finalPrice = product.finalCustomerPrice ?? product.finalPrice ?? computedPricing.finalCustomerPrice;
              const unitType = product.unitType || 'Per Piece';
              const isItemActive = product.active !== undefined ? product.active : (product.isActive !== undefined ? product.isActive : true);
              const itemGroupMeta = CCTV_ITEM_GROUPS.find(g => g.key === product.itemType);
              const isMissingPrice = isItemMissingPrice(product);
              const isMissingImg = isItemMissingImage(product);
              const isMissingCatVar = isItemMissingCategoryOrVariant(product);

              return (
                <div
                  key={product.id}
                  className={`bg-white rounded-2xl border shadow-xs hover:shadow-md transition-all flex flex-col justify-between overflow-hidden group ${
                    isMissingPrice ? 'border-rose-300 ring-1 ring-rose-200' : (isMissingImg ? 'border-amber-300' : 'border-slate-200/90')
                  }`}
                >
                  <div className="p-4 space-y-3">
                    {/* Missing Price Alert Banner */}
                    {isMissingPrice && (
                      <div className="p-2 bg-rose-50 border border-rose-200 rounded-xl flex items-center justify-between gap-2 text-rose-800">
                        <div className="flex items-center gap-1.5 text-[11px] font-bold">
                          <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                          <span>Missing Price (₹0 in App)</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setQuickPriceProduct(product)}
                          className="px-2 py-0.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-[10px] font-bold cursor-pointer transition-colors shadow-2xs whitespace-nowrap"
                        >
                          Set Price
                        </button>
                      </div>
                    )}

                    {/* Missing Image Alert Banner */}
                    {isMissingImg && (
                      <div className="p-2 bg-amber-50 border border-amber-200 rounded-xl flex items-center justify-between gap-2 text-amber-800">
                        <div className="flex items-center gap-1.5 text-[11px] font-bold">
                          <Camera className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                          <span>Missing Photo</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setQuickImageProduct(product)}
                          className="px-2 py-0.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-[10px] font-bold cursor-pointer transition-colors shadow-2xs whitespace-nowrap"
                        >
                          Add Photo
                        </button>
                      </div>
                    )}

                    {/* Image & Header */}
                    <div className="flex items-start gap-3">
                      <div
                        onClick={() => setQuickImageProduct(product)}
                        className={`w-16 h-16 rounded-xl overflow-hidden border shrink-0 relative cursor-pointer group/cardimg shadow-2xs ${
                          isMissingImg
                            ? 'border-dashed border-amber-400 bg-amber-50 hover:border-amber-500'
                            : 'border-slate-200 bg-slate-50 hover:border-blue-400'
                        }`}
                        title="Click to replace image (File or URL)"
                      >
                        {product.imageUrl && !isMissingImg ? (
                          <img
                            src={product.imageUrl}
                            alt={product.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                            referrerPolicy="no-referrer"
                            loading="lazy"
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center text-amber-600 bg-amber-50">
                            <ImageIcon className="w-6 h-6 opacity-70" />
                            <span className="text-[8px] font-bold mt-0.5">No Photo</span>
                          </div>
                        )}
                        <div className="absolute inset-0 bg-slate-950/65 opacity-0 group-hover/cardimg:opacity-100 flex items-center justify-center text-white transition-opacity">
                          <Camera className="w-4 h-4" />
                        </div>
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap mb-1">
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                            {product.category}
                          </span>
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                            {product.brand === 'Proteq' ? 'Prama' : (product.brand || 'Prama')}
                          </span>
                          {product.variant && (
                            <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                              {product.variant}
                            </span>
                          )}
                          {product.itemType && (
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                              {itemGroupMeta?.shortLabel || product.itemType}
                            </span>
                          )}
                        </div>

                        {/* Click Product Name directly opens Edit Product Modal */}
                        <h3
                          onClick={() => {
                            setEditingProduct(product);
                            setIsAddModalOpen(true);
                          }}
                          className="text-xs font-bold text-slate-900 truncate hover:text-blue-600 cursor-pointer"
                          title="Click to edit product"
                        >
                          {product.name || product.productName}
                        </h3>
                        <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                          Model: {product.model || '-'} • SKU: {product.sku || (product.id.startsWith('proteq-') ? product.id.replace(/^proteq-/, 'prama-') : product.id)}
                        </div>
                      </div>
                    </div>

                    {/* Specs Snippet */}
                    <p className="text-xs text-slate-600 line-clamp-2 bg-slate-50 p-2 rounded-xl border border-slate-100 font-mono text-[11px]">
                      {product.specification || product.specifications || product.description || 'Standard specifications'}
                    </p>

                    {/* Price Banner with Direct GST Selector & Authoritative Final Price */}
                    <div className="p-3 bg-gradient-to-r from-blue-50/90 to-indigo-50/70 rounded-xl border border-blue-100 flex flex-col gap-2">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                            Final Customer Price
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-base font-extrabold text-blue-700">₹{finalPrice.toLocaleString('en-IN')}</span>
                            <span className="px-1.5 py-0.5 rounded text-[8px] font-extrabold uppercase bg-blue-100/90 text-blue-800">
                              App Invoiced
                            </span>
                          </div>
                        </div>
                        <span className="text-[10px] font-bold text-blue-700 bg-white px-2 py-1 rounded-md border border-blue-200 shadow-2xs">
                          {unitType}
                        </span>
                      </div>

                      <div className="pt-2 border-t border-blue-200/50 flex items-center justify-between text-[11px] text-slate-700">
                        <span>Base: <strong>₹{basePrice.toLocaleString('en-IN')}</strong></span>
                        <div className="flex items-center gap-1">
                          <span className="font-semibold text-slate-500 text-[10px]">GST:</span>
                          <select
                            value={gstPercent}
                            onChange={(e) => handleQuickGstUpdate(product.id, Number(e.target.value))}
                            className="text-xs font-bold bg-white border border-slate-300 rounded px-1.5 py-0.5 cursor-pointer text-slate-800 focus:outline-none shadow-2xs"
                            title="Change GST Rate (Saves directly to Firestore)"
                          >
                            <option value={0}>0%</option>
                            <option value={5}>5%</option>
                            <option value={12}>12%</option>
                            <option value={18}>18%</option>
                            <option value={28}>28%</option>
                          </select>
                          <span className="font-mono text-[10px] text-slate-500">(+₹{gstAmount})</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Card Actions Bar: Active/Inactive Toggle + Compact Buttons */}
                  <div className="p-3 bg-slate-50/90 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => toggleProductActive(product.id)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer border shadow-2xs ${
                        isItemActive
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                          : 'bg-slate-100 text-slate-600 border-slate-300 hover:bg-slate-200'
                      }`}
                      title={`Click to ${isItemActive ? 'Deactivate' : 'Activate'} (Saves live to Firestore)`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${
                          isItemActive ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                        }`}
                      />
                      <span>{isItemActive ? 'Active' : 'Inactive'}</span>
                    </button>

                    <div className="flex items-center gap-1.5">
                      {/* Compact Edit Price */}
                      <button
                        type="button"
                        onClick={() => setQuickPriceProduct(product)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-xs font-bold transition-all cursor-pointer shadow-2xs"
                        title="Quick Edit Price & GST"
                      >
                        <DollarSign className="w-3.5 h-3.5" />
                        <span>Price</span>
                      </button>

                      {/* Compact Replace Image */}
                      <button
                        type="button"
                        onClick={() => setQuickImageProduct(product)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 rounded-lg text-xs font-bold transition-all cursor-pointer shadow-2xs"
                        title="Replace Product Image (File or URL)"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        <span>Image</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setViewingProduct(product)}
                        className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-white rounded-lg transition-colors cursor-pointer"
                        title="View Details"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      {/* Edit Product Option - Direct Modal Open */}
                      <button
                        type="button"
                        onClick={() => {
                          setEditingProduct(product);
                          setIsAddModalOpen(true);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-2xs"
                        title="Edit Product"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteConfirmId(product.id)}
                        className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-white rounded-lg transition-colors cursor-pointer"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}
        </>
      )}

      {/* ========================================================================= */}
      {/* MODALS */}
      {/* ========================================================================= */}

      {/* Add / Edit Product Modal */}
      <ProductFormModal
        isOpen={isAddModalOpen || isAddModalOpenFromOutside}
        onClose={() => {
          setIsAddModalOpen(false);
          setEditingProduct(null);
          if (onCloseAddModalOutside) onCloseAddModalOutside();
        }}
        editingProduct={editingProduct}
        brands={brands}
        canManageBrands={canManageBrands}
        onOpenBrandManagement={openBrandManagement}
        onSubmitProduct={async (productData, rawFile, onProgress) => {
          if (editingProduct) {
            await updateProduct(editingProduct.id, productData, rawFile, onProgress as any);
          } else {
            await addProduct(productData as any, rawFile, onProgress as any);
          }
        }}
        addToast={addToast}
      />

      {/* Product Details Modal */}
      <ProductDetailsModal
        product={viewingProduct}
        onClose={() => setViewingProduct(null)}
        onEdit={(p) => {
          setViewingProduct(null);
          setEditingProduct(p);
          setIsAddModalOpen(true);
        }}
      />

      {/* Quick Price Update Modal */}
      <QuickPriceModal
        product={quickPriceProduct}
        onClose={() => setQuickPriceProduct(null)}
        onUpdatePrice={handleQuickPriceUpdate}
        addToast={addToast}
      />

      {/* Quick Image Replace Modal */}
      {quickImageProduct && (
        <QuickImageReplaceModal
          item={quickImageProduct}
          itemType="product"
          onClose={() => setQuickImageProduct(null)}
          onSaveImage={async (id, file) => {
            await handleQuickImageSave(id, file);
          }}
          addToast={addToast}
        />
      )}

      {/* Official Prama Catalog Master Sync Modal */}
      <PramaCatalogImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        existingProducts={products}
        onImportItem={handleImportSingleItem}
        addToast={addToast}
      />

      {/* Delete Confirmation Modal */}
      {deleteConfirmId && (
        <Modal
          isOpen={true}
          onClose={() => setDeleteConfirmId(null)}
          title="Remove Item from Catalog Master"
          subtitle="Are you sure you want to permanently remove this item from the active database?"
          maxWidth="sm"
        >
          <div className="space-y-4">
            <p className="text-xs text-slate-600 leading-relaxed">
              This action will remove the SKU from the mobile customer app catalog. Past quotation and service records will remain intact in audit history.
            </p>
            <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setDeleteConfirmId(null)}
                className="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await deleteProduct(deleteConfirmId);
                  setDeleteConfirmId(null);
                }}
                className="px-4 py-2 text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded-xl cursor-pointer shadow-xs"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Brand Master Management Modal */}
      <BrandManagementModal
        isOpen={isBrandModalOpen}
        onClose={() => setIsBrandModalOpen(false)}
        defaultCategory={brandModalCategory}
      />

      {/* Audio Door Phone Single Floor Kit Master Catalog Modal */}
      <AudioDoorPhoneCatalogImportModal
        isOpen={isAudioDoorPhoneModalOpen}
        onClose={() => setIsAudioDoorPhoneModalOpen(false)}
        onImportSingleItem={handleImportSingleAudioDoorPhoneItem}
        onImportAllItems={handleImportAllAudioDoorPhoneItems}
      />
    </div>
  );
};
