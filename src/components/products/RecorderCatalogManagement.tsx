import React, { useState, useMemo, useRef } from 'react';
import { useAdminData } from '../../context/AdminDataContext';
import { useAuth } from '../../context/AuthContext';
import { Product } from '../../types';
import { calculateCostProfitPricing, CostProfitPricing } from '../../utils/pricingUtils';
import {
  isRecorderProduct,
  getRecorderBrand,
  classifyRecorderType,
  extractRecorderChannels,
  RecorderClassification,
  RecorderBrand
} from '../../utils/recorderClassifier';
import {
  CANONICAL_DVR_PRESETS,
  CANONICAL_NVR_PRESETS,
  RecorderPresetDefinition
} from '../../data/recorderCatalogPresets';
import { saveProductToFirestore } from '../../services/firestoreService';
import {
  HardDrive,
  Network,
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
  Tag,
  Check,
  Zap,
  ShieldCheck,
  Layers,
  Sparkles,
  ArrowLeft,
  Camera,
  AlertTriangle,
  HelpCircle
} from 'lucide-react';

interface RecorderCatalogManagementProps {
  initialType?: 'DVR' | 'NVR';
  initialBrand?: RecorderBrand | 'All';
  onBack?: () => void;
  onOpenProductInModal?: (product: Product) => void;
  onSwitchSection?: (section: 'DVR' | 'NVR') => void;
}

export const RecorderCatalogManagement: React.FC<RecorderCatalogManagementProps> = ({
  initialType = 'DVR',
  initialBrand = 'All',
  onBack,
  onOpenProductInModal,
  onSwitchSection
}) => {
  const { products, updateProduct, addToast } = useAdminData();
  const { isSuperAdmin, hasPermission } = useAuth();
  const canEdit = isSuperAdmin || hasPermission('products', 'edit') || hasPermission('products', 'create');

  // Top Section: DVR or NVR (STRICTLY SEPARATED)
  const [activeSection, setActiveSection] = useState<'DVR' | 'NVR'>(initialType);
  // Brand Filter inside section: All, CP Plus, Prama, Hikvision
  const [selectedBrandFilter, setSelectedBrandFilter] = useState<RecorderBrand | 'All'>(initialBrand);

  React.useEffect(() => {
    setActiveSection(initialType);
    setSelectedBrandFilter(initialBrand || 'All');
  }, [initialType, initialBrand]);

  const handleSwitchSection = (newSection: 'DVR' | 'NVR') => {
    setActiveSection(newSection);
    setSelectedBrandFilter('All');
    onSwitchSection?.(newSection);
  };

  const [searchQuery, setSearchQuery] = useState('');

  // Editing state
  const [editingPreset, setEditingPreset] = useState<RecorderPresetDefinition | null>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [saveLoading, setSaveLoading] = useState(false);

  // Form states for modal
  const [formName, setFormName] = useState('');
  const [formBrand, setFormBrand] = useState<RecorderBrand>('CP Plus');
  const [formRecorderType, setFormRecorderType] = useState<'DVR' | 'NVR'>('DVR');
  const [formChannels, setFormChannels] = useState<'4CH' | '8CH' | '16CH' | '32CH'>('4CH');
  const [formModel, setFormModel] = useState('');
  const [formSku, setFormSku] = useState('');
  const [formProductCost, setFormProductCost] = useState<number>(2300);
  const [formProfitAmount, setFormProfitAmount] = useState<number>(650);
  const [formGstRate, setFormGstRate] = useState<number>(18);
  const [formImageUrl, setFormImageUrl] = useState('');
  const [formActive, setFormActive] = useState(true);
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Live recorder products from Firestore
  const liveRecorders = useMemo(() => {
    return products.filter((p) => isRecorderProduct(p));
  }, [products]);

  // Ambiguous products flagged for admin review
  const ambiguousRecorders = useMemo(() => {
    return liveRecorders.filter((p) => classifyRecorderType(p) === 'AMBIGUOUS');
  }, [liveRecorders]);

  // Current canonical preset list based on active section
  const currentPresets = useMemo(() => {
    return activeSection === 'DVR' ? CANONICAL_DVR_PRESETS : CANONICAL_NVR_PRESETS;
  }, [activeSection]);

  // Map products for current section
  const sectionItems = useMemo(() => {
    return currentPresets.map((preset) => {
      // Find matching live product in Firestore
      const live = liveRecorders.find((p) => {
        // Direct ID match
        if (p.id === preset.productId || p.productId === preset.productId) return true;
        // Legacy alias match
        if (preset.legacyAliasIds && (preset.legacyAliasIds.includes(p.id) || preset.legacyAliasIds.includes(p.productId))) return true;
        // Exact brand + channels + classified type match
        const pBrand = getRecorderBrand(p);
        const pType = classifyRecorderType(p);
        const pChannels = extractRecorderChannels(p);
        return pBrand === preset.brand && pType === preset.recorderType && pChannels === preset.channels;
      });

      const cost = live?.productCost !== undefined ? live.productCost : preset.productCost;
      const profit = live?.profitAmount !== undefined ? live.profitAmount : preset.profitAmount;
      const gstRate = Number(live?.gstRate ?? live?.gstPercent ?? preset.gstRate ?? 18);
      const computed = calculateCostProfitPricing(cost, profit, gstRate);

      const rawName = live?.name || live?.productName || preset.name;
      const displayName = rawName.replace(/\bProteq\b/gi, 'Prama');

      return {
        preset,
        live,
        isPersisted: !!live,
        effectiveProduct: live || ({
          ...preset,
          id: preset.productId,
          productId: preset.productId,
          brand: preset.brand,
          name: displayName,
          productName: displayName,
          itemType: 'DVR_NVR',
          recorderType: preset.recorderType,
          recordingType: preset.recorderType,
          channels: preset.channels,
          model: preset.model,
          sku: preset.sku,
          variant: preset.variant,
          unitType: preset.unitType,
          productCost: cost,
          profitAmount: profit,
          gstRate,
          gstAmount: computed.gstAmount,
          finalCustomerPrice: computed.finalCustomerPrice,
          basePrice: cost + profit,
          price: computed.finalCustomerPrice,
          imageUrl: preset.imageUrl,
          active: preset.active
        } as unknown as Product),
        displayName,
        brand: preset.brand,
        recorderType: preset.recorderType,
        channels: preset.channels,
        productCost: cost,
        profitAmount: profit,
        basePrice: cost + profit,
        gstRate,
        gstAmount: live?.gstAmount !== undefined ? live.gstAmount : computed.gstAmount,
        finalCustomerPrice: live?.finalCustomerPrice !== undefined && live.finalCustomerPrice > 0
          ? live.finalCustomerPrice
          : computed.finalCustomerPrice,
        imageUrl: live?.imageUrl || preset.imageUrl,
        isActive: live?.active !== undefined ? live.active : (live?.isActive !== undefined ? live.isActive : preset.active)
      };
    });
  }, [activeSection, currentPresets, liveRecorders]);

  // Filtered by brand sub-tab and local search
  const filteredItems = useMemo(() => {
    let list = sectionItems;

    // Filter by Brand inside section
    if (selectedBrandFilter !== 'All') {
      list = list.filter((item) => item.brand === selectedBrandFilter);
    }

    // Filter by search query
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter((item) => {
        return (
          item.displayName.toLowerCase().includes(q) ||
          item.channels.toLowerCase().includes(q) ||
          item.preset.model.toLowerCase().includes(q) ||
          item.preset.sku.toLowerCase().includes(q) ||
          item.preset.productId.toLowerCase().includes(q) ||
          item.brand.toLowerCase().includes(q)
        );
      });
    }

    return list;
  }, [sectionItems, selectedBrandFilter, searchQuery]);

  // Pricing preview in Edit modal
  const computedFormPricing: CostProfitPricing = useMemo(() => {
    return calculateCostProfitPricing(formProductCost, formProfitAmount, formGstRate);
  }, [formProductCost, formProfitAmount, formGstRate]);

  // Open Edit Modal for a specific recorder
  const handleOpenEdit = (item: typeof sectionItems[0]) => {
    setEditingPreset(item.preset);
    setEditingProduct(item.live || item.effectiveProduct);
    setFormName(item.displayName);
    setFormBrand(item.brand);
    setFormRecorderType(item.recorderType);
    setFormChannels(item.channels);
    setFormModel(item.live?.model || item.preset.model);
    setFormSku(item.live?.sku || item.preset.sku);
    setFormProductCost(item.productCost);
    setFormProfitAmount(item.profitAmount);
    setFormGstRate(item.gstRate);
    setFormImageUrl(item.imageUrl || '');
    setFormActive(item.isActive);
    setSelectedImageFile(null);
    setImagePreviewUrl(item.imageUrl || '');
    setIsEditModalOpen(true);
  };

  // Image Selection Handler
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (!file.type.startsWith('image/')) {
        addToast('error', 'Invalid File', 'Please upload a valid image (PNG, JPG, WEBP).');
        return;
      }
      setSelectedImageFile(file);
      const reader = new FileReader();
      reader.onload = (event) => {
        setImagePreviewUrl(event.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Save changes with real-time live sync
  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPreset) return;

    setSaveLoading(true);
    try {
      const targetId = editingProduct?.id || editingPreset.productId;

      const updates: Partial<Product> = {
        name: formName.trim() || editingPreset.name,
        productName: formName.trim() || editingPreset.name,
        brand: formBrand,
        brandId: formBrand === 'CP Plus' ? 'brand-cp-plus' : formBrand === 'Hikvision' ? 'brand-hikvision' : 'brand-prama',
        category: 'CCTV',
        categoryName: 'CCTV',
        categoryId: 'cat-cctv',
        itemType: 'DVR_NVR',
        recorderType: formRecorderType,
        recordingType: formRecorderType,
        channels: formChannels,
        model: formModel.trim() || editingPreset.model,
        sku: formSku.trim() || editingPreset.sku,
        variant: `${formChannels} ${formRecorderType === 'NVR' ? 'Network Video Recorder' : 'HD DVR'}`,
        productCost: computedFormPricing.productCost,
        profitAmount: computedFormPricing.profitAmount,
        basePrice: computedFormPricing.productCost + computedFormPricing.profitAmount,
        gstRate: computedFormPricing.gstRate,
        gstPercent: computedFormPricing.gstRate,
        gstAmount: computedFormPricing.gstAmount,
        price: computedFormPricing.finalCustomerPrice,
        finalPrice: computedFormPricing.finalCustomerPrice,
        finalCustomerPrice: computedFormPricing.finalCustomerPrice,
        active: formActive,
        isActive: formActive,
        imageUrl: formImageUrl.trim(),
        imageUpdatedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      const existingInLive = products.find(p => p.id === targetId || p.productId === targetId);

      if (existingInLive) {
        await updateProduct(targetId, updates, selectedImageFile || undefined);
      } else {
        await saveProductToFirestore({
          id: targetId,
          productId: targetId,
          ...updates,
          createdAt: new Date().toISOString()
        } as unknown as Product);
      }

      addToast(
        'success',
        `${formBrand} ${formRecorderType} Updated`,
        `${formName || targetId} synchronized live with ₹${computedFormPricing.finalCustomerPrice.toLocaleString('en-IN')} final price.`
      );
      setIsEditModalOpen(false);
    } catch (err: any) {
      console.error('Failed to save recorder product:', err);
      addToast('error', 'Save Failed', err?.message || 'Could not update recorder product.');
    } finally {
      setSaveLoading(false);
    }
  };

  // Quick Resolve Ambiguous Product (1-click confirmation)
  const handleResolveAmbiguous = async (prod: Product, targetType: 'DVR' | 'NVR') => {
    try {
      await updateProduct(prod.id, {
        recorderType: targetType,
        recordingType: targetType,
        updatedAt: new Date().toISOString()
      });
      addToast('success', 'Classification Saved', `${prod.name || prod.id} confirmed as ${targetType}.`);
    } catch (err: any) {
      addToast('error', 'Error', 'Failed to resolve classification.');
    }
  };

  // Toggle active status
  const handleToggleActive = async (item: typeof sectionItems[0]) => {
    try {
      const targetId = item.live?.id || item.preset.productId;
      const newActive = !item.isActive;
      await updateProduct(targetId, {
        active: newActive,
        isActive: newActive,
        updatedAt: new Date().toISOString()
      });
      addToast('info', 'Status Updated', `${item.displayName} is now ${newActive ? 'Active' : 'Inactive'}.`);
    } catch (err: any) {
      addToast('error', 'Error', 'Failed to toggle product status.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="p-6 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-3xl border border-indigo-900/50 shadow-md text-white flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="p-1.5 bg-white/10 hover:bg-white/20 text-white rounded-xl transition-colors cursor-pointer mr-1"
                title="Back to Catalog"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <span className="p-2 bg-indigo-500/20 text-indigo-300 border border-indigo-400/30 rounded-xl">
              {activeSection === 'DVR' ? <HardDrive className="w-5 h-5" /> : <Network className="w-5 h-5" />}
            </span>
            <h1 className="text-xl font-bold tracking-tight">
              {activeSection === 'DVR' ? 'Digital Video Recorders (DVR)' : 'Network Video Recorders (NVR)'}
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/30 text-indigo-200 border border-indigo-400/30">
              Canonical Classification
            </span>
          </div>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            DVR and NVR recorders are separated into distinct catalog sections and grouped strictly by brand.
            All price edits follow the <strong className="text-white">Cost + Profit + (Profit × 18% GST)</strong> formula and stream live to Android.
          </p>
        </div>

        {/* Section Metrics */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="px-3.5 py-2 rounded-2xl bg-white/5 border border-white/10 text-center">
            <div className="text-[10px] text-slate-400 uppercase font-bold">DVR Catalog</div>
            <div className="text-lg font-extrabold text-blue-400">9 Products</div>
          </div>
          <div className="px-3.5 py-2 rounded-2xl bg-white/5 border border-white/10 text-center">
            <div className="text-[10px] text-slate-400 uppercase font-bold">NVR Catalog</div>
            <div className="text-lg font-extrabold text-emerald-400">9 Products</div>
          </div>
        </div>
      </div>

      {/* AMBIGUOUS RECORDER REVIEW BANNER (IF ANY DETECTED) */}
      {ambiguousRecorders.length > 0 && (
        <div className="p-4 bg-amber-50 border border-amber-300 rounded-2xl space-y-3 animate-fadeIn">
          <div className="flex items-center gap-2 text-amber-900 font-bold text-xs">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>Ambiguous Recorder Type Flagged for Review ({ambiguousRecorders.length})</span>
          </div>
          <p className="text-[11px] text-amber-800 leading-relaxed">
            The following product(s) could not be definitively classified as DVR or NVR by metadata.
            In compliance with strict safety rules, they were not guessed or automatically moved. Please confirm their canonical recording type:
          </p>
          <div className="divide-y divide-amber-200/80 bg-white rounded-xl border border-amber-200 p-2 space-y-2">
            {ambiguousRecorders.map((prod) => (
              <div key={prod.id} className="pt-2 first:pt-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div>
                  <div className="font-bold text-slate-900">{prod.name || prod.productName}</div>
                  <div className="text-[10px] text-slate-500 font-mono">
                    ID: {prod.id} • Model: {prod.model || '-'} • Brand: {getRecorderBrand(prod)}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleResolveAmbiguous(prod, 'DVR')}
                    className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-[11px] font-bold transition-colors cursor-pointer"
                  >
                    Confirm as DVR
                  </button>
                  <button
                    type="button"
                    onClick={() => handleResolveAmbiguous(prod, 'NVR')}
                    className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold transition-colors cursor-pointer"
                  >
                    Confirm as NVR
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TOP LEVEL NAVIGATION: 1. DVR vs 2. NVR */}
      <div className="bg-white p-3 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* DVR vs NVR Main Mode Selector */}
        <div className="flex items-center gap-2 p-1 bg-slate-100 rounded-xl border border-slate-200">
          <button
            type="button"
            onClick={() => handleSwitchSection('DVR')}
            id="tab-dvr-section"
            className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeSection === 'DVR'
                ? 'bg-blue-600 text-white shadow-xs shadow-blue-600/25'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
            }`}
          >
            <HardDrive className="w-4 h-4" />
            <span>1. DVR Section</span>
            <span
              className={`px-2 py-0.2 rounded-full text-[10px] font-mono ${
                activeSection === 'DVR' ? 'bg-blue-500 text-white' : 'bg-slate-200 text-slate-700'
              }`}
            >
              Coaxial / HD
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleSwitchSection('NVR')}
            id="tab-nvr-section"
            className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeSection === 'NVR'
                ? 'bg-emerald-600 text-white shadow-xs shadow-emerald-600/25'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
            }`}
          >
            <Network className="w-4 h-4" />
            <span>2. NVR Section</span>
            <span
              className={`px-2 py-0.2 rounded-full text-[10px] font-mono ${
                activeSection === 'NVR' ? 'bg-emerald-500 text-white' : 'bg-slate-200 text-slate-700'
              }`}
            >
              IP / Network
            </span>
          </button>
        </div>

        {/* Local Search Input */}
        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder={`Search ${activeSection} catalog...`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-8 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 font-medium"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* BRAND SUB-FILTERS (INSIDE EACH SECTION: CP Plus, Prama, Hikvision) */}
      <div className="bg-white p-3 rounded-2xl border border-slate-200/80 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mr-1">
            {activeSection} Brand Groups:
          </span>

          <button
            type="button"
            onClick={() => setSelectedBrandFilter('All')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              selectedBrandFilter === 'All'
                ? activeSection === 'DVR' ? 'bg-blue-600 text-white' : 'bg-emerald-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            All Brands
          </button>

          <button
            type="button"
            onClick={() => setSelectedBrandFilter('CP Plus')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              selectedBrandFilter === 'CP Plus'
                ? 'bg-blue-700 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            CP Plus {activeSection}
          </button>

          <button
            type="button"
            onClick={() => setSelectedBrandFilter('Prama')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              selectedBrandFilter === 'Prama'
                ? 'bg-purple-700 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Prama {activeSection}
          </button>

          <button
            type="button"
            onClick={() => setSelectedBrandFilter('Hikvision')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              selectedBrandFilter === 'Hikvision'
                ? 'bg-red-700 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Hikvision {activeSection}
          </button>
        </div>

        <div className="text-xs text-slate-500 font-medium">
          Showing <strong className="text-slate-900">{filteredItems.length}</strong> {activeSection} products
        </div>
      </div>

      {/* Grid of Recorders */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredItems.map((item) => (
          <div
            key={item.preset.productId}
            className={`bg-white rounded-2xl border transition-all hover:shadow-md flex flex-col justify-between overflow-hidden ${
              item.isActive ? 'border-slate-200/90' : 'border-slate-200/60 opacity-75 bg-slate-50/50'
            }`}
          >
            {/* Card Content */}
            <div className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                      item.brand === 'CP Plus'
                        ? 'bg-blue-50 text-blue-700 border border-blue-200'
                        : item.brand === 'Prama'
                        ? 'bg-purple-50 text-purple-700 border border-purple-200'
                        : 'bg-red-50 text-red-700 border border-red-200'
                    }`}
                  >
                    {item.brand}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                      item.recorderType === 'NVR'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                    }`}
                  >
                    {item.recorderType}
                  </span>
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                    {item.channels}
                  </span>
                </div>

                {/* Active Toggle */}
                <button
                  type="button"
                  onClick={() => handleToggleActive(item)}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer transition-colors ${
                    item.isActive
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                      : 'bg-slate-100 text-slate-500 border border-slate-200 hover:bg-slate-200'
                  }`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${item.isActive ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                  <span>{item.isActive ? 'Active in App' : 'Inactive'}</span>
                </button>
              </div>

              {/* Product Thumbnail & Title */}
              <div className="flex gap-3 items-start">
                <div className="relative w-16 h-16 rounded-xl overflow-hidden border border-slate-200 bg-slate-50 shrink-0">
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.displayName}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-slate-400">
                      <Camera className="w-5 h-5 text-slate-300" />
                      <span className="text-[8px] font-bold mt-0.5">No Photo</span>
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <h3 className="text-xs font-bold text-slate-900 line-clamp-1" title={item.displayName}>
                    {item.displayName}
                  </h3>
                  <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                    Model: {item.live?.model || item.preset.model}
                  </div>
                  <div className="text-[10px] text-slate-400 font-mono">
                    SKU: {item.live?.sku || item.preset.sku}
                  </div>
                </div>
              </div>

              {/* Specifications */}
              <p className="text-[11px] text-slate-600 line-clamp-2 bg-slate-50 p-2 rounded-xl border border-slate-100 font-mono">
                {item.live?.specifications || item.preset.specifications}
              </p>

              {/* Pricing Breakdown Card */}
              <div className="p-3 bg-gradient-to-r from-blue-50/70 to-indigo-50/50 rounded-xl border border-blue-100/80 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Product Cost:</span>
                  <span className="font-semibold text-slate-800">₹{item.productCost.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Profit Amount:</span>
                  <span className="font-semibold text-emerald-700">+₹{item.profitAmount.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">GST ({item.gstRate}% on Profit):</span>
                  <span className="font-semibold text-slate-700">+₹{item.gstAmount.toLocaleString('en-IN')}</span>
                </div>
                <div className="pt-1.5 border-t border-blue-200/80 flex items-center justify-between">
                  <div>
                    <div className="text-[9px] uppercase font-bold text-slate-500 tracking-wider">
                      Final Customer Price
                    </div>
                    <div className="text-base font-extrabold text-blue-700">
                      ₹{item.finalCustomerPrice.toLocaleString('en-IN')}
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[9px] font-extrabold uppercase bg-blue-100 text-blue-800 border border-blue-200">
                    Live in App
                  </span>
                </div>
              </div>
            </div>

            {/* Card Footer Actions */}
            <div className="p-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] text-slate-500 truncate max-w-[140px]" title={item.preset.productId}>
                ID: {item.preset.productId.startsWith('proteq-') ? item.preset.productId.replace(/^proteq-/, 'prama-') : item.preset.productId}
              </span>

              <button
                type="button"
                onClick={() => handleOpenEdit(item)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer shadow-xs"
              >
                <Edit2 className="w-3 h-3" />
                <span>Edit {item.recorderType}</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Edit Modal */}
      {isEditModalOpen && editingPreset && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-fadeIn">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-xl w-full p-6 space-y-5 animate-scaleUp">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <span className="p-2 bg-blue-50 text-blue-600 rounded-xl">
                  {formRecorderType === 'NVR' ? <Network className="w-5 h-5" /> : <HardDrive className="w-5 h-5" />}
                </span>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Edit {formBrand} {formRecorderType} ({formChannels})
                  </h3>
                  <p className="text-[11px] text-slate-500 font-mono">
                    Document ID: {editingPreset.productId} • Live Android Sync
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsEditModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveItem} className="space-y-4">
              {/* Product Name */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Product Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 font-medium"
                />
              </div>

              {/* Brand, Recording Type, Channels */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Brand</label>
                  <select
                    value={formBrand}
                    onChange={(e) => setFormBrand(e.target.value as RecorderBrand)}
                    className="w-full px-2.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900"
                  >
                    <option value="CP Plus">CP Plus</option>
                    <option value="Prama">Prama</option>
                    <option value="Hikvision">Hikvision</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Recording Type</label>
                  <select
                    value={formRecorderType}
                    onChange={(e) => setFormRecorderType(e.target.value as 'DVR' | 'NVR')}
                    className="w-full px-2.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900"
                  >
                    <option value="DVR">DVR (HD Analog)</option>
                    <option value="NVR">NVR (IP Network)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Channels</label>
                  <select
                    value={formChannels}
                    onChange={(e) => setFormChannels(e.target.value as any)}
                    className="w-full px-2.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900"
                  >
                    <option value="4CH">4CH</option>
                    <option value="8CH">8CH</option>
                    <option value="16CH">16CH</option>
                    <option value="32CH">32CH</option>
                  </select>
                </div>
              </div>

              {/* Model & SKU */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Model Number</label>
                  <input
                    type="text"
                    value={formModel}
                    onChange={(e) => setFormModel(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">SKU Code</label>
                  <input
                    type="text"
                    value={formSku}
                    onChange={(e) => setFormSku(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 font-mono"
                  />
                </div>
              </div>

              {/* Pricing Breakdown: Cost + Profit + 18% GST */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                <div className="text-xs font-bold text-slate-900 flex items-center justify-between">
                  <span>Price Calculation (Cost + Profit + GST)</span>
                  <span className="text-[10px] text-blue-600 font-mono font-bold">GST on Profit Only</span>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Product Cost (₹)</label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      required
                      value={formProductCost}
                      onChange={(e) => setFormProductCost(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-xl font-bold text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Profit Amount (₹)</label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      required
                      value={formProfitAmount}
                      onChange={(e) => setFormProfitAmount(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-xl font-bold text-emerald-700"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">GST Rate (%)</label>
                    <select
                      value={formGstRate}
                      onChange={(e) => setFormGstRate(Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-xl font-bold text-slate-800"
                    >
                      <option value="18">18% (Standard)</option>
                      <option value="12">12%</option>
                      <option value="5">5%</option>
                      <option value="0">0%</option>
                    </select>
                  </div>
                </div>

                {/* Live Computed Banner */}
                <div className="pt-2 border-t border-slate-200/80 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-slate-500">GST ({formGstRate}%): </span>
                    <strong className="text-slate-800">₹{computedFormPricing.gstAmount.toLocaleString('en-IN')}</strong>
                  </div>
                  <div className="text-right">
                    <span className="text-slate-500 text-[10px] block">Final App Invoiced Price</span>
                    <span className="text-base font-extrabold text-blue-700">
                      ₹{computedFormPricing.finalCustomerPrice.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              </div>

              {/* Image Upload & Sync */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700">
                  Product Image (Firebase Storage Upload & Live Sync)
                </label>

                <div className="flex items-center gap-3">
                  <div className="w-16 h-16 rounded-xl border border-slate-200 bg-slate-50 overflow-hidden shrink-0 flex items-center justify-center">
                    {imagePreviewUrl ? (
                      <img src={imagePreviewUrl} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                      <Camera className="w-5 h-5 text-slate-300" />
                    )}
                  </div>

                  <div className="flex-1 space-y-1.5">
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleFileChange}
                      accept="image/*"
                      className="hidden"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold cursor-pointer transition-colors inline-flex items-center gap-1.5"
                      >
                        <Upload className="w-3.5 h-3.5 text-slate-500" />
                        <span>Upload New Image</span>
                      </button>
                      {selectedImageFile && (
                        <span className="text-[10px] text-emerald-600 font-bold truncate">
                          {selectedImageFile.name}
                        </span>
                      )}
                    </div>
                    <input
                      type="url"
                      placeholder="Or enter image URL (https://...)"
                      value={formImageUrl}
                      onChange={(e) => {
                        setFormImageUrl(e.target.value);
                        if (!selectedImageFile) setImagePreviewUrl(e.target.value);
                      }}
                      className="w-full px-2.5 py-1 text-[11px] bg-slate-50 border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Active Toggle */}
              <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200">
                <div>
                  <div className="text-xs font-bold text-slate-800">Active in Customer App</div>
                  <div className="text-[11px] text-slate-500">When active, this {formRecorderType} is selected in Android CCTV packages.</div>
                </div>
                <input
                  type="checkbox"
                  checked={formActive}
                  onChange={(e) => setFormActive(e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500 cursor-pointer"
                />
              </div>

              {/* Submit Buttons */}
              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saveLoading}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer shadow-xs disabled:opacity-50"
                >
                  {saveLoading ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Saving to Cloud...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-3.5 h-3.5" />
                      <span>Save & Sync Live</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
