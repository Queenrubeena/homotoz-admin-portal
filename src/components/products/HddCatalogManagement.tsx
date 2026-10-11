import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useAdminData } from '../../context/AdminDataContext';
import { useAuth } from '../../context/AuthContext';
import { Product } from '../../types';
import { calculateCostProfitPricing, getInitialCostAndProfit, CostProfitPricing } from '../../utils/pricingUtils';
import {
  RAW_REFURBISHED_HDD_CATALOG,
  RAW_WD_HDD_CATALOG,
  RAW_SEAGATE_HDD_CATALOG,
  ALL_HDD_CATALOG,
  HDDCatalogItemDefinition,
  HDDType,
  findHddInLiveProducts
} from '../../data/hddCatalogPresets';
import { ensureHddCatalogInFirestore, saveProductToFirestore, uploadImageToFirebaseStorage } from '../../services/firestoreService';
import {
  HardDrive,
  Search,
  CheckCircle2,
  AlertCircle,
  Eye,
  Edit2,
  Save,
  X,
  Upload,
  RefreshCw,
  DollarSign,
  ChevronRight,
  Database,
  ArrowUpDown,
  Tag,
  Check
} from 'lucide-react';

export type HddTabGroup = 'ALL' | 'REFURBISHED' | 'WD' | 'SEAGATE';

interface HddCatalogManagementProps {
  onBack?: () => void;
  initialTab?: HddTabGroup;
}

export const HddCatalogManagement: React.FC<HddCatalogManagementProps> = ({
  onBack,
  initialTab = 'REFURBISHED'
}) => {
  const { products, updateProduct, addToast } = useAdminData();
  const { user } = useAuth();

  const [activeGroup, setActiveGroup] = useState<HddTabGroup>(initialTab);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingDef, setEditingDef] = useState<HDDCatalogItemDefinition | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isInitializing, setIsInitializing] = useState(false);
  const [saveLoading, setSaveLoading] = useState(false);

  // Edit form state
  const [formName, setFormName] = useState('');
  const [formCapacity, setFormCapacity] = useState('1 TB');
  const [formSku, setFormSku] = useState('');
  const [formProductCost, setFormProductCost] = useState<number>(1800);
  const [formProfitAmount, setFormProfitAmount] = useState<number>(500);
  const [formGstRate, setFormGstRate] = useState<number>(18);
  const [formImageUrl, setFormImageUrl] = useState('');
  const [formActive, setFormActive] = useState(true);
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Auto-verify and seed any missing HDD definitions on first load
  useEffect(() => {
    let isMounted = true;
    const verifyHddCatalog = async () => {
      try {
        await ensureHddCatalogInFirestore();
      } catch (err) {
        console.warn('Notice verifying HDD catalog:', err);
      }
    };
    verifyHddCatalog();
    return () => {
      isMounted = false;
    };
  }, []);

  // Compute live mapped item for each definition
  const mappedCatalog = useMemo(() => {
    return ALL_HDD_CATALOG.map((def) => {
      const live = findHddInLiveProducts(def, products);
      const pricing = getInitialCostAndProfit(live || (def as unknown as Product), {
        basePrice: def.basePrice
      });
      const cost = live?.productCost !== undefined ? live.productCost : pricing.productCost;
      const profit = live?.profitAmount !== undefined ? live.profitAmount : pricing.profitAmount;
      const gstRate = Number(live?.gstRate ?? live?.gstPercent ?? pricing.gstRate);
      const computed = calculateCostProfitPricing(cost, profit, gstRate);

      return {
        def,
        live,
        isPersisted: !!live,
        effectiveProduct: live || (def as unknown as Product),
        productCost: cost,
        profitAmount: profit,
        basePrice: cost + profit,
        gstRate: gstRate,
        gstAmount: live?.gstAmount !== undefined ? live.gstAmount : computed.gstAmount,
        finalPrice: live?.finalCustomerPrice ?? live?.finalPrice ?? computed.finalCustomerPrice,
        imageUrl: live?.imageUrl || def.imageUrl,
        imageUpdatedAt: live?.imageUpdatedAt || '',
        active: live?.active !== undefined ? live.active : def.active,
        sku: live?.sku || def.sku,
        capacity: live?.capacity || def.capacity,
        hddType: (live?.hddType as HDDType) || def.hddType,
        name: live?.name || live?.productName || def.name,
        updatedAt: live?.updatedAt || ''
      };
    });
  }, [products]);

  // Filtered definitions
  const filteredCatalog = useMemo(() => {
    return mappedCatalog.filter((item) => {
      // Group filter
      if (activeGroup === 'REFURBISHED' && item.def.hddType !== 'Refurbished') return false;
      if (activeGroup === 'WD' && item.def.hddType !== 'WD') return false;
      if (activeGroup === 'SEAGATE' && item.def.hddType !== 'Seagate') return false;

      // Search filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = item.name.toLowerCase().includes(q);
        const matchesSku = item.sku.toLowerCase().includes(q);
        const matchesCapacity = item.capacity.toLowerCase().includes(q);
        const matchesId = item.def.productId.toLowerCase().includes(q);
        return matchesName || matchesSku || matchesCapacity || matchesId;
      }

      return true;
    });
  }, [mappedCatalog, activeGroup, searchQuery]);

  // Grouped items
  const refurbishedItems = useMemo(
    () => filteredCatalog.filter((i) => i.def.hddType === 'Refurbished'),
    [filteredCatalog]
  );
  const wdItems = useMemo(
    () => filteredCatalog.filter((i) => i.def.hddType === 'WD'),
    [filteredCatalog]
  );
  const seagateItems = useMemo(
    () => filteredCatalog.filter((i) => i.def.hddType === 'Seagate'),
    [filteredCatalog]
  );

  // Open edit modal for an item
  const handleOpenEdit = (item: (typeof mappedCatalog)[0]) => {
    setEditingDef(item.def);
    setFormName(item.name);
    setFormCapacity(item.capacity);
    setFormSku(item.sku);
    setFormProductCost(item.productCost);
    setFormProfitAmount(item.profitAmount);
    setFormGstRate(item.gstRate);
    setFormImageUrl(item.imageUrl);
    setFormActive(item.active);
    setSelectedImageFile(null);
    setImagePreviewUrl('');
    setIsEditModalOpen(true);
  };

  // Close modal
  const handleCloseEdit = () => {
    setIsEditModalOpen(false);
    setEditingDef(null);
    setSelectedImageFile(null);
    setImagePreviewUrl('');
  };

  // Cost + Profit Calculation for Edit Modal Form
  const formPricingResult = useMemo(() => {
    return calculateCostProfitPricing(formProductCost, formProfitAmount, formGstRate);
  }, [formProductCost, formProfitAmount, formGstRate]);

  // Handle local file selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedImageFile(file);
      const preview = URL.createObjectURL(file);
      setImagePreviewUrl(preview);
    }
  };

  // Save changes
  const handleSaveProduct = async () => {
    if (!editingDef) return;

    if (formProductCost < 0 || isNaN(formProductCost)) {
      addToast('error', 'Validation Error', 'Product Cost cannot be negative.');
      return;
    }
    if (formProfitAmount < 0 || isNaN(formProfitAmount)) {
      addToast('error', 'Validation Error', 'Profit cannot be negative.');
      return;
    }

    setSaveLoading(true);
    const now = new Date().toISOString();
    const pricing = calculateCostProfitPricing(formProductCost, formProfitAmount, formGstRate);

    try {
      let finalImg = formImageUrl;
      let imgUpdatedTimestamp: string | undefined = undefined;

      // 1. Upload new image file if provided
      if (selectedImageFile) {
        try {
          finalImg = await uploadImageToFirebaseStorage(
            selectedImageFile,
            'products'
          );
          imgUpdatedTimestamp = now;
        } catch (uploadErr) {
          console.warn('Notice uploading HDD image to Firebase Storage, using base64 preview:', uploadErr);
          const dataUrl = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onload = (ev) => resolve(ev.target?.result as string);
            reader.readAsDataURL(selectedImageFile);
          });
          finalImg = dataUrl;
          imgUpdatedTimestamp = now;
        }
      } else if (formImageUrl !== editingDef.imageUrl) {
        imgUpdatedTimestamp = now;
      }

      // Check if product document already exists in live products
      const targetId = editingDef.productId;
      const liveMatch = findHddInLiveProducts(editingDef, products);

      const productPayload: Partial<Product> = {
        name: formName.trim() || editingDef.name,
        productName: formName.trim() || editingDef.name,
        hddType: editingDef.hddType,
        brand: editingDef.hddType, // Hardware storage brand (Refurbished, WD, Seagate)
        brandId: `brand-${editingDef.hddType.toLowerCase()}`,
        capacity: formCapacity.trim() || editingDef.capacity,
        variant: `${formCapacity.trim() || editingDef.capacity} ${
          editingDef.hddType === 'WD'
            ? 'WD Purple'
            : editingDef.hddType === 'Seagate'
            ? 'Seagate SkyHawk'
            : 'Refurbished'
        } Surveillance HDD`,
        sku: formSku.trim() || editingDef.sku,
        model: formSku.trim() || editingDef.model,
        // Canonical Cost + Profit fields
        productCost: pricing.productCost,
        profitAmount: pricing.profitAmount,
        gstRate: pricing.gstRate,
        gstPercent: pricing.gstRate,
        gstAmount: pricing.gstAmount,
        finalCustomerPrice: pricing.finalCustomerPrice,
        finalPrice: pricing.finalCustomerPrice,
        price: pricing.finalCustomerPrice,
        basePrice: pricing.productCost + pricing.profitAmount,
        active: formActive,
        isActive: formActive,
        imageUrl: finalImg,
        hasMissingImage: !finalImg || finalImg.trim() === '',
        itemType: 'STORAGE',
        productType: 'STORAGE',
        subCategory: 'STORAGE',
        category: 'CCTV',
        categoryName: 'CCTV',
        categoryId: 'cat-cctv',
        unitType: 'Per Unit',
        updatedAt: now
      };

      if (imgUpdatedTimestamp) {
        productPayload.imageUpdatedAt = imgUpdatedTimestamp;
      }

      if (liveMatch) {
        // Update existing document in Firestore
        await updateProduct(liveMatch.id, productPayload);
        addToast(
          'success',
          'HDD Variant Updated',
          `Saved ${productPayload.name} (₹${pricing.finalCustomerPrice.toLocaleString('en-IN')}) to live catalog.`
        );
      } else {
        // Create product document with stable unique ID
        await saveProductToFirestore({
          ...productPayload,
          id: targetId,
          productId: targetId,
          specifications: editingDef.specifications,
          description: editingDef.description,
          stock: 20,
          currentStock: 20,
          minStockLevel: 5,
          stockStatus: 'In Stock',
          createdAt: now
        });
        addToast(
          'success',
          'HDD Variant Provisioned',
          `Created ${productPayload.name} in Firestore products collection.`
        );
      }

      handleCloseEdit();
    } catch (err: any) {
      console.error('Error saving HDD product:', err);
      addToast('error', 'Save Failed', err?.message || 'Could not update HDD variant.');
    } finally {
      setSaveLoading(false);
    }
  };

  // Quick toggle active status
  const handleQuickToggleActive = async (item: (typeof mappedCatalog)[0]) => {
    const newActive = !item.active;
    const now = new Date().toISOString();
    try {
      if (item.live) {
        await updateProduct(item.live.id, { active: newActive, isActive: newActive, updatedAt: now });
      } else {
        await saveProductToFirestore({
          id: item.def.productId,
          productId: item.def.productId,
          name: item.name,
          productName: item.name,
          hddType: item.hddType,
          brand: item.hddType,
          brandId: `brand-${item.hddType.toLowerCase()}`,
          capacity: item.capacity,
          sku: item.sku,
          productCost: item.productCost,
          profitAmount: item.profitAmount,
          basePrice: item.productCost + item.profitAmount,
          price: item.finalPrice,
          gstRate: item.gstRate,
          gstPercent: item.gstRate,
          gstAmount: item.gstAmount,
          finalPrice: item.finalPrice,
          finalCustomerPrice: item.finalPrice,
          imageUrl: item.imageUrl,
          active: newActive,
          isActive: newActive,
          itemType: 'STORAGE',
          category: 'CCTV',
          updatedAt: now
        });
      }
      addToast('info', 'Status Updated', `${item.name} is now ${newActive ? 'Active' : 'Inactive'}.`);
    } catch (err: any) {
      addToast('error', 'Update Failed', err?.message || 'Failed to toggle status.');
    }
  };

  // Re-sync all 13 HDD items in Firestore
  const handleManualSyncAll = async () => {
    setIsInitializing(true);
    try {
      await ensureHddCatalogInFirestore();
      addToast('success', 'Catalog Synchronized', 'All 13 HDD variants verified in Firestore.');
    } catch (err: any) {
      addToast('error', 'Sync Failed', err?.message || 'Error synchronizing HDD catalog.');
    } finally {
      setIsInitializing(false);
    }
  };

  const renderVariantTable = (
    title: string,
    subtitle: string,
    badgeColor: string,
    items: typeof mappedCatalog
  ) => {
    if (items.length === 0) return null;

    return (
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden transition-all">
        {/* Section Header */}
        <div className="p-4 sm:px-6 bg-slate-50/80 border-b border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center border ${badgeColor}`}>
              <HardDrive className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-slate-900">{title}</h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold font-mono bg-slate-200/80 text-slate-700">
                  {items.length} {items.length === 1 ? 'Capacity' : 'Capacities'}
                </span>
              </div>
              <p className="text-xs text-slate-500">{subtitle}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Products / CCTV Accessories</span>
          </div>
        </div>

        {/* Table layout with capacity-specific edit button */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500 bg-slate-50/40">
                <th className="py-3 px-4 sm:px-6">Capacity</th>
                <th className="py-3 px-4">Photo / Product Name</th>
                <th className="py-3 px-4">SKU / Model</th>
                <th className="py-3 px-4 text-right">Unit Price (₹)</th>
                <th className="py-3 px-4 text-center">GST Rate</th>
                <th className="py-3 px-4 text-right">Final Customer Price</th>
                <th className="py-3 px-4 text-center">App Status</th>
                <th className="py-3 px-4">Image Status</th>
                <th className="py-3 px-4 sm:px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {items.map((item) => {
                const isItemActive = item.active;
                return (
                  <tr
                    key={item.def.productId}
                    className={`hover:bg-slate-50/80 transition-colors ${
                      !isItemActive ? 'bg-slate-50/50 opacity-75' : ''
                    }`}
                  >
                    {/* Capacity Badge */}
                    <td className="py-3.5 px-4 sm:px-6">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black font-mono bg-slate-900 text-white shadow-2xs">
                        <HardDrive className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                        <span>{item.capacity}</span>
                      </span>
                    </td>

                    {/* Product Photo & Name */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="relative shrink-0">
                          <img
                            src={item.imageUrl}
                            alt={item.name}
                            className="w-12 h-12 object-cover rounded-xl border border-slate-200 bg-slate-100 shadow-2xs"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src =
                                'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?w=600&auto=format&fit=crop&q=80';
                            }}
                          />
                          {item.imageUpdatedAt && (
                            <span
                              title={`Image updated: ${new Date(item.imageUpdatedAt).toLocaleString('en-IN')}`}
                              className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-blue-600 rounded-full border border-white flex items-center justify-center text-[8px] text-white"
                            >
                              ✓
                            </span>
                          )}
                        </div>
                        <div className="min-w-0 max-w-[200px] sm:max-w-xs">
                          <div className="font-bold text-slate-900 truncate" title={item.name}>
                            {item.name}
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono truncate">
                            ID: {item.def.productId}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* SKU / Model */}
                    <td className="py-3.5 px-4">
                      <span className="font-mono text-[11px] font-medium text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                        {item.sku}
                      </span>
                    </td>

                    {/* Base Price */}
                    <td className="py-3.5 px-4 text-right">
                      <span className="font-mono font-bold text-slate-900 text-sm">
                        ₹{item.basePrice.toLocaleString('en-IN')}
                      </span>
                    </td>

                    {/* GST Rate */}
                    <td className="py-3.5 px-4 text-center">
                      <span className="inline-block px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {item.gstRate}%
                      </span>
                    </td>

                    {/* Final Price */}
                    <td className="py-3.5 px-4 text-right">
                      <div className="font-mono font-black text-emerald-600 text-sm">
                        ₹{item.finalPrice.toLocaleString('en-IN')}
                      </div>
                      <span className="text-[9px] text-slate-400">incl. GST</span>
                    </td>

                    {/* Active / Inactive Status */}
                    <td className="py-3.5 px-4 text-center">
                      <button
                        type="button"
                        onClick={() => handleQuickToggleActive(item)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold transition-all cursor-pointer ${
                          isItemActive
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                            : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                        }`}
                        title="Click to toggle Active status"
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isItemActive ? 'bg-emerald-600' : 'bg-slate-500'
                          }`}
                        />
                        {isItemActive ? 'Active' : 'Inactive'}
                      </button>
                    </td>

                    {/* Image Status & Timestamps */}
                    <td className="py-3.5 px-4">
                      <div className="text-[10px] text-slate-500 font-mono">
                        {item.imageUpdatedAt ? (
                          <span className="text-blue-600 font-medium">Uploaded</span>
                        ) : (
                          <span className="text-slate-400">Default Catalog</span>
                        )}
                      </div>
                      <div className="text-[9px] text-slate-400 font-mono">
                        {item.updatedAt ? new Date(item.updatedAt).toLocaleDateString('en-IN') : 'Live Sync'}
                      </div>
                    </td>

                    {/* Actions: Capacity-Specific Edit Button */}
                    <td className="py-3.5 px-4 sm:px-6 text-right">
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(item)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-2xs border border-blue-200 hover:border-blue-600"
                        title={`Edit image, price, GST, SKU, and status for ${item.capacity}`}
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                        <span>Edit Image & Price</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* BREADCRUMB & HEADER */}
      <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 px-1">
        <button
          type="button"
          onClick={onBack}
          className="hover:text-blue-600 transition-colors cursor-pointer"
        >
          Products
        </button>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span className="text-slate-700 font-bold">CCTV Accessories</span>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span className="text-blue-600 font-bold">HDD Catalog Management</span>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 via-slate-850 to-blue-950 p-6 rounded-3xl text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-80 bg-blue-500/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 space-y-1">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30 font-mono uppercase tracking-wider">
              Products / CCTV Accessories
            </span>
            <span className="text-[10px] text-emerald-400 font-mono font-bold flex items-center gap-1 bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-500/30">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
              Android Live Sync Active
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white flex items-center gap-2.5">
            <HardDrive className="w-6 h-6 text-blue-400" />
            <span>HDD Catalog Management</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
            Manage the 13 surveillance hard drive variants across Refurbished HDD, WD HDD, and Seagate HDD.
            Each capacity can be independently configured with custom pricing and images, syncing live to
            customer quotations.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={handleManualSyncAll}
            disabled={isInitializing}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 text-white rounded-xl text-xs font-bold transition-all border border-slate-700 shadow-md cursor-pointer disabled:opacity-50"
            title="Verify all 13 HDD variants exist in Firestore without duplicate products"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isInitializing ? 'animate-spin' : ''}`} />
            <span>{isInitializing ? 'Verifying...' : 'Verify Firestore Catalog'}</span>
          </button>

          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition-all shadow-md cursor-pointer"
            >
              <span>Back to Products</span>
            </button>
          )}
        </div>
      </div>

      {/* CLEAR GROUP NAVIGATION: Refurbished HDD | WD HDD | Seagate HDD */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-2xs">
        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          <button
            type="button"
            onClick={() => setActiveGroup('REFURBISHED')}
            id="tab-group-refurbished"
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-2 ${
              activeGroup === 'REFURBISHED'
                ? 'bg-amber-600 text-white shadow-xs shadow-amber-600/25 ring-2 ring-amber-600/30'
                : 'text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200'
            }`}
          >
            <HardDrive className="w-3.5 h-3.5" />
            <span>Refurbished HDD (3)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveGroup('WD')}
            id="tab-group-wd"
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-2 ${
              activeGroup === 'WD'
                ? 'bg-purple-600 text-white shadow-xs shadow-purple-600/25 ring-2 ring-purple-600/30'
                : 'text-purple-800 bg-purple-50 hover:bg-purple-100 border border-purple-200'
            }`}
          >
            <HardDrive className="w-3.5 h-3.5" />
            <span>WD HDD (5)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveGroup('SEAGATE')}
            id="tab-group-seagate"
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-2 ${
              activeGroup === 'SEAGATE'
                ? 'bg-cyan-700 text-white shadow-xs shadow-cyan-700/25 ring-2 ring-cyan-700/30'
                : 'text-cyan-800 bg-cyan-50 hover:bg-cyan-100 border border-cyan-200'
            }`}
          >
            <HardDrive className="w-3.5 h-3.5" />
            <span>Seagate HDD (5)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveGroup('ALL')}
            id="tab-group-all"
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-2 ${
              activeGroup === 'ALL'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            <span>All Groups (13)</span>
          </button>
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-72 shrink-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search capacity, SKU, name..."
            className="w-full pl-9 pr-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* GROUPED CATALOG TABLES */}
      <div className="space-y-6">
        {(activeGroup === 'ALL' || activeGroup === 'REFURBISHED') &&
          renderVariantTable(
            'Refurbished HDD',
            '500 GB • 1 TB • 2 TB (Economical Surveillance Grade)',
            'bg-amber-100 text-amber-800 border-amber-200',
            refurbishedItems
          )}

        {(activeGroup === 'ALL' || activeGroup === 'WD') &&
          renderVariantTable(
            'WD HDD (Western Digital Purple)',
            '1 TB • 2 TB • 4 TB • 6 TB • 8 TB (24/7 AllFrame Surveillance)',
            'bg-purple-100 text-purple-800 border-purple-200',
            wdItems
          )}

        {(activeGroup === 'ALL' || activeGroup === 'SEAGATE') &&
          renderVariantTable(
            'Seagate HDD (Seagate SkyHawk)',
            '1 TB • 2 TB • 4 TB • 6 TB • 8 TB (ImagePerfect Surveillance Firmware)',
            'bg-cyan-100 text-cyan-800 border-cyan-200',
            seagateItems
          )}

        {filteredCatalog.length === 0 && (
          <div className="p-12 text-center bg-white rounded-2xl border border-slate-200">
            <HardDrive className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h4 className="text-base font-bold text-slate-800">No HDD variants found</h4>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              No surveillance drives match "{searchQuery}".
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setActiveGroup('REFURBISHED');
              }}
              className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        )}
      </div>

      {/* EDIT MODAL: Allows admin to edit Name, Capacity, Image, Price, GST, SKU, Active/Inactive */}
      {isEditModalOpen && editingDef && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-8 animate-fadeIn">
            {/* Modal Header */}
            <div className="p-5 sm:px-6 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-600/30 border border-blue-400/30 flex items-center justify-center text-blue-300">
                  <HardDrive className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Edit HDD Variant</h3>
                  <div className="flex items-center gap-2 text-[11px] text-slate-300">
                    <span className="font-bold text-blue-300">
                      {editingDef.hddType === 'Refurbished'
                        ? 'Refurbished HDD'
                        : editingDef.hddType === 'WD'
                        ? 'WD HDD'
                        : 'Seagate HDD'}
                    </span>
                    <span>•</span>
                    <span className="font-mono text-emerald-300 font-bold">{editingDef.capacity}</span>
                    <span>•</span>
                    <span className="font-mono text-slate-400">ID: {editingDef.productId}</span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCloseEdit}
                className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              {/* Product Name */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Product Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g. WD Purple 1 TB Surveillance HDD"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white"
                />
              </div>

              {/* Group & Capacity */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    HDD Group
                  </label>
                  <div className="px-3.5 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-xs font-bold text-slate-800">
                    {editingDef.hddType === 'Refurbished'
                      ? 'Refurbished HDD'
                      : editingDef.hddType === 'WD'
                      ? 'WD HDD (Western Digital Purple)'
                      : 'Seagate HDD (Seagate SkyHawk)'}
                  </div>
                  <span className="text-[10px] text-slate-400 mt-0.5 block">
                    Belongs strictly to CCTV Accessories / HDD
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Capacity <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formCapacity}
                    onChange={(e) => setFormCapacity(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white"
                  >
                    <option value="500 GB">500 GB</option>
                    <option value="1 TB">1 TB</option>
                    <option value="2 TB">2 TB</option>
                    <option value="4 TB">4 TB</option>
                    <option value="6 TB">6 TB</option>
                    <option value="8 TB">8 TB</option>
                  </select>
                </div>
              </div>

              {/* SKU / Model */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  SKU / Model Number <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formSku}
                  onChange={(e) => setFormSku(e.target.value)}
                  placeholder="e.g. WD10PURZ-1TB / ST1000VX005-1TB"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-semibold text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white"
                />
              </div>

              {/* Price & GST Architecture (Cost + Profit Engine) */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                <div className="flex items-center justify-between text-xs font-bold text-slate-800 border-b border-slate-200 pb-2">
                  <div className="flex items-center gap-1.5">
                    <DollarSign className="w-4 h-4 text-blue-600" />
                    <span>Cost + Profit Pricing Architecture</span>
                  </div>
                  <span className="text-[10px] text-blue-700 font-bold bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                    GST calculated ONLY on Profit ({formGstRate}%)
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Product Cost (₹) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={formProductCost}
                      onChange={(e) => setFormProductCost(Math.max(0, Number(e.target.value)))}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-blue-500"
                    />
                    <span className="text-[10px] text-slate-400 block mt-0.5">Admin cost</span>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Profit Margin (₹) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={formProfitAmount}
                      onChange={(e) => setFormProfitAmount(Math.max(0, Number(e.target.value)))}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-blue-500"
                    />
                    <span className="text-[10px] text-slate-400 block mt-0.5">Admin profit</span>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      GST Rate (%)
                    </label>
                    <select
                      value={formGstRate}
                      onChange={(e) => setFormGstRate(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-blue-500"
                    >
                      <option value="18">18% (Standard Hardware GST)</option>
                      <option value="12">12%</option>
                      <option value="5">5%</option>
                      <option value="0">0% (Nil / Exempt)</option>
                    </select>
                    <span className="text-[10px] text-slate-400 block mt-0.5">On profit only</span>
                  </div>
                </div>

                {/* Real-time Calculation Breakdown */}
                <div className="pt-2 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-mono">
                  <div className="text-slate-600 text-[11px]">
                    Cost ₹{formProductCost.toLocaleString('en-IN')} + Profit ₹{formProfitAmount.toLocaleString('en-IN')} + GST ₹{formPricingResult.gstAmount.toFixed(2)}
                  </div>
                  <div className="sm:text-right">
                    <span className="text-slate-500 text-[11px] mr-1">Final Customer Price:</span>
                    <span className="font-black text-blue-700 text-sm">
                      ₹{formPricingResult.finalCustomerPrice.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              </div>

              {/* Image Upload & Preview */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                <label className="block text-xs font-bold text-slate-700">
                  Product Image (imageUrl & imageUpdatedAt)
                </label>

                <div className="flex items-start gap-4">
                  <div className="relative shrink-0">
                    <img
                      src={imagePreviewUrl || formImageUrl || 'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?w=600&auto=format&fit=crop&q=80'}
                      alt="Preview"
                      className="w-20 h-20 object-cover rounded-2xl border border-slate-300 bg-white shadow-xs"
                    />
                    {imagePreviewUrl && (
                      <span className="absolute -top-1 -right-1 bg-emerald-500 text-white text-[9px] px-1.5 py-0.2 rounded-full font-bold">
                        New
                      </span>
                    )}
                  </div>

                  <div className="flex-1 space-y-2">
                    <div>
                      <input
                        type="file"
                        ref={fileInputRef}
                        accept="image/*"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-800 rounded-xl text-xs font-bold border border-slate-300 shadow-2xs transition-all cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5 text-blue-600" />
                        <span>Upload New Image</span>
                      </button>
                      <span className="text-[10px] text-slate-400 block mt-1">
                        Uploads directly to Firebase Storage (products/...)
                      </span>
                    </div>

                    <div>
                      <input
                        type="text"
                        value={formImageUrl}
                        onChange={(e) => {
                          setFormImageUrl(e.target.value);
                          setImagePreviewUrl('');
                          setSelectedImageFile(null);
                        }}
                        placeholder="Or enter direct image URL (https://...)"
                        className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-xl text-[11px] font-mono text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Active / Inactive Status */}
              <div className="flex items-center justify-between p-3.5 bg-slate-50 rounded-2xl border border-slate-200">
                <div>
                  <div className="text-xs font-bold text-slate-900">App Visibility Status</div>
                  <div className="text-[11px] text-slate-500">
                    Active HDD options appear in Android customer quotations
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formActive}
                    onChange={(e) => setFormActive(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600" />
                  <span className="ml-2 text-xs font-bold text-slate-700">
                    {formActive ? 'Active' : 'Inactive'}
                  </span>
                </label>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 sm:px-6 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={handleCloseEdit}
                disabled={saveLoading}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveProduct}
                disabled={saveLoading}
                className="inline-flex items-center gap-1.5 px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-blue-600/25 cursor-pointer disabled:opacity-50"
              >
                {saveLoading ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Saving to Firestore...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5" />
                    <span>Save Changes</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
