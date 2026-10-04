import React, { useState, useMemo, useRef } from 'react';
import { useAdminData } from '../../context/AdminDataContext';
import { useAuth } from '../../context/AuthContext';
import { Product } from '../../types';
import { calculateCostProfitPricing, CostProfitPricing } from '../../utils/pricingUtils';
import {
  CANONICAL_CP_PLUS_NVR_CATALOG,
  CANONICAL_PRAMA_NVR_CATALOG,
  NvrCatalogItemDefinition,
  findNvrInLiveProducts
} from '../../data/nvrCatalogPresets';
import { saveProductToFirestore } from '../../services/firestoreService';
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
  Tag,
  Check,
  Zap,
  ShieldCheck,
  Layers,
  Sparkles,
  ArrowLeft,
  Camera,
  Layers as LayersIcon
} from 'lucide-react';

interface NvrCatalogManagementProps {
  initialBrand?: 'CP Plus' | 'Prama';
  onBack?: () => void;
  onOpenProductInModal?: (product: Product) => void;
}

export const NvrCatalogManagement: React.FC<NvrCatalogManagementProps> = ({
  initialBrand = 'CP Plus',
  onBack,
  onOpenProductInModal
}) => {
  const { products, updateProduct, addToast } = useAdminData();
  const { isSuperAdmin, hasPermission } = useAuth();
  const canEdit = isSuperAdmin || hasPermission('products', 'edit') || hasPermission('products', 'create');

  const [activeBrandTab, setActiveBrandTab] = useState<'CP Plus' | 'Prama'>(initialBrand);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingDef, setEditingDef] = useState<NvrCatalogItemDefinition | null>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [saveLoading, setSaveLoading] = useState(false);

  // Form states for editing
  const [formName, setFormName] = useState('');
  const [formBrand, setFormBrand] = useState<'CP Plus' | 'Prama'>('CP Plus');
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

  // Active canonical catalog for currently selected brand tab (strictly separated!)
  const canonicalList = useMemo(() => {
    return activeBrandTab === 'CP Plus'
      ? CANONICAL_CP_PLUS_NVR_CATALOG
      : CANONICAL_PRAMA_NVR_CATALOG;
  }, [activeBrandTab]);

  // Compute live mapped NVR catalog items for the active brand
  const mappedCatalog = useMemo(() => {
    return canonicalList.map((def) => {
      const live = findNvrInLiveProducts(def, products);

      const cost = live?.productCost !== undefined ? live.productCost : def.productCost;
      const profit = live?.profitAmount !== undefined ? live.profitAmount : def.profitAmount;
      const gstRate = Number(live?.gstRate ?? live?.gstPercent ?? def.gstRate ?? 18);
      const computed = calculateCostProfitPricing(cost, profit, gstRate);

      // Sanitize display name so Proteq is never visible
      const rawName = live?.name || live?.productName || def.name;
      const displayName = rawName.replace(/\bProteq\b/gi, 'Prama');

      return {
        def,
        live,
        isPersisted: !!live,
        effectiveProduct: live || ({
          ...def,
          id: def.productId,
          productId: def.productId,
          brand: def.brand,
          name: displayName,
          productName: displayName,
          itemType: 'DVR_NVR',
          channels: def.channels,
          model: def.model,
          sku: def.sku,
          variant: def.variant,
          unitType: def.unitType,
          productCost: cost,
          profitAmount: profit,
          gstRate,
          gstAmount: computed.gstAmount,
          finalCustomerPrice: computed.finalCustomerPrice,
          basePrice: cost + profit,
          price: computed.finalCustomerPrice,
          imageUrl: def.imageUrl,
          active: def.active
        } as unknown as Product),
        displayName,
        productCost: cost,
        profitAmount: profit,
        basePrice: cost + profit,
        gstRate,
        gstAmount: live?.gstAmount !== undefined ? live.gstAmount : computed.gstAmount,
        finalCustomerPrice: live?.finalCustomerPrice !== undefined && live.finalCustomerPrice > 0
          ? live.finalCustomerPrice
          : computed.finalCustomerPrice,
        imageUrl: live?.imageUrl || def.imageUrl,
        isActive: live?.active !== undefined ? live.active : (live?.isActive !== undefined ? live.isActive : def.active)
      };
    });
  }, [canonicalList, products]);

  // Filtered by local search query
  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return mappedCatalog;
    return mappedCatalog.filter((item) => {
      return (
        item.displayName.toLowerCase().includes(q) ||
        item.def.channels.toLowerCase().includes(q) ||
        item.def.model.toLowerCase().includes(q) ||
        item.def.sku.toLowerCase().includes(q) ||
        item.def.productId.toLowerCase().includes(q) ||
        item.def.brand.toLowerCase().includes(q)
      );
    });
  }, [mappedCatalog, searchQuery]);

  // Pricing preview in Edit modal
  const computedFormPricing: CostProfitPricing = useMemo(() => {
    return calculateCostProfitPricing(formProductCost, formProfitAmount, formGstRate);
  }, [formProductCost, formProfitAmount, formGstRate]);

  // Open Edit Modal for a specific NVR
  const handleOpenEdit = (item: typeof mappedCatalog[0]) => {
    setEditingDef(item.def);
    setEditingProduct(item.live || item.effectiveProduct);
    setFormName(item.displayName);
    setFormBrand(item.def.brand);
    setFormChannels(item.def.channels);
    setFormModel(item.live?.model || item.def.model);
    setFormSku(item.live?.sku || item.def.sku);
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

  // Save NVR details with real-time live sync
  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDef) return;

    setSaveLoading(true);
    try {
      const targetId = editingProduct?.id || editingDef.productId;

      const updates: Partial<Product> = {
        name: formName.trim() || editingDef.name,
        productName: formName.trim() || editingDef.name,
        brand: formBrand,
        brandId: formBrand === 'CP Plus' ? 'brand-cp-plus' : 'brand-prama',
        category: 'CCTV',
        categoryName: 'CCTV',
        categoryId: 'cat-cctv',
        itemType: 'DVR_NVR',
        channels: formChannels,
        model: formModel.trim() || editingDef.model,
        sku: formSku.trim() || editingDef.sku,
        variant: `${formChannels} Network Video Recorder`,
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
        `${formBrand} NVR Updated`,
        `${formName || targetId} synchronized live with ₹${computedFormPricing.finalCustomerPrice.toLocaleString('en-IN')} final price.`
      );
      setIsEditModalOpen(false);
    } catch (err: any) {
      console.error('Failed to save NVR product:', err);
      addToast('error', 'Save Failed', err?.message || 'Could not update NVR product.');
    } finally {
      setSaveLoading(false);
    }
  };

  // Toggle active state directly from card
  const handleToggleActive = async (item: typeof mappedCatalog[0]) => {
    try {
      const targetId = item.live?.id || item.def.productId;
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
      {/* Header Banner */}
      <div className="p-6 bg-gradient-to-r from-slate-900 via-blue-950 to-indigo-950 rounded-3xl border border-blue-900/50 shadow-md text-white flex flex-col md:flex-row md:items-center justify-between gap-4">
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
            <span className="p-2 bg-blue-500/20 text-blue-300 border border-blue-400/30 rounded-xl">
              <HardDrive className="w-5 h-5" />
            </span>
            <h1 className="text-xl font-bold tracking-tight">NVR Recorders Catalog</h1>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/30 text-blue-200 border border-blue-400/30">
              Separated by Brand
            </span>
          </div>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Manage Network Video Recorders separated strictly by brand. Prices calculate automatically via{' '}
            <strong className="text-white">Cost + Profit + (Profit × 18% GST)</strong> and synchronize in realtime with the Android customer app.
          </p>
        </div>

        {/* Brand Metrics */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="px-3.5 py-2 rounded-2xl bg-white/5 border border-white/10 text-center">
            <div className="text-[10px] text-slate-400 uppercase font-bold">CP Plus NVR</div>
            <div className="text-lg font-extrabold text-blue-400">3 Channels</div>
          </div>
          <div className="px-3.5 py-2 rounded-2xl bg-white/5 border border-white/10 text-center">
            <div className="text-[10px] text-slate-400 uppercase font-bold">Prama NVR</div>
            <div className="text-lg font-extrabold text-purple-400">3 Channels</div>
          </div>
        </div>
      </div>

      {/* Brand Tabs — STRICT SEPARATION: CP Plus NVR vs Prama NVR */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-white p-3 rounded-2xl border border-slate-200/80 shadow-xs">
        <div className="flex items-center gap-2 p-1 bg-slate-100 rounded-xl border border-slate-200">
          <button
            type="button"
            onClick={() => {
              setActiveBrandTab('CP Plus');
              setSearchQuery('');
            }}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeBrandTab === 'CP Plus'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>CP Plus NVR</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                activeBrandTab === 'CP Plus' ? 'bg-blue-500 text-white' : 'bg-slate-200 text-slate-700'
              }`}
            >
              3 Products
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveBrandTab('Prama');
              setSearchQuery('');
            }}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeBrandTab === 'Prama'
                ? 'bg-purple-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Prama NVR</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                activeBrandTab === 'Prama' ? 'bg-purple-500 text-white' : 'bg-slate-200 text-slate-700'
              }`}
            >
              3 Products
            </span>
          </button>
        </div>

        {/* Local Search Input */}
        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder={`Search ${activeBrandTab} NVR...`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-8 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* Brand Section Information Banner */}
      <div
        className={`p-3.5 rounded-2xl border flex items-center justify-between text-xs ${
          activeBrandTab === 'CP Plus'
            ? 'bg-blue-50/70 border-blue-200 text-blue-900'
            : 'bg-purple-50/70 border-purple-200 text-purple-900'
        }`}
      >
        <div className="flex items-center gap-2">
          <span
            className={`p-1.5 rounded-lg text-white font-bold text-xs ${
              activeBrandTab === 'CP Plus' ? 'bg-blue-600' : 'bg-purple-600'
            }`}
          >
            {activeBrandTab}
          </span>
          <div>
            <span className="font-bold">Currently Viewing {activeBrandTab} NVR Recorders</span>
            <div className="text-[11px] opacity-80">
              Showing 4 Channel, 8 Channel, and 16 Channel models strictly isolated for {activeBrandTab}.
            </div>
          </div>
        </div>
        <span className="text-[11px] font-mono font-bold bg-white/70 px-2 py-0.5 rounded-md border border-slate-200">
          Zero Brand Mixing
        </span>
      </div>

      {/* Products Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredItems.map((item) => {
          return (
            <div
              key={item.def.productId}
              className={`bg-white rounded-2xl border transition-all hover:shadow-md flex flex-col justify-between overflow-hidden ${
                item.isActive ? 'border-slate-200/90' : 'border-slate-200/60 opacity-75 bg-slate-50/50'
              }`}
            >
              {/* Card Header & Image */}
              <div className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                        item.def.brand === 'CP Plus'
                          ? 'bg-blue-50 text-blue-700 border border-blue-200'
                          : 'bg-purple-50 text-purple-700 border border-purple-200'
                      }`}
                    >
                      {item.def.brand}
                    </span>
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                      {item.def.channels}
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
                      Model: {item.live?.model || item.def.model}
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono">
                      SKU: {item.live?.sku || item.def.sku}
                    </div>
                  </div>
                </div>

                {/* Specifications Snippet */}
                <p className="text-[11px] text-slate-600 line-clamp-2 bg-slate-50 p-2 rounded-xl border border-slate-100 font-mono">
                  {item.live?.specifications || item.def.specifications}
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
                <span className="font-mono text-[10px] text-slate-500 truncate max-w-[140px]" title={item.def.productId}>
                  ID: {item.def.productId.startsWith('proteq-') ? item.def.productId.replace(/^proteq-/, 'prama-') : item.def.productId}
                </span>

                <button
                  type="button"
                  onClick={() => handleOpenEdit(item)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer shadow-xs"
                >
                  <Edit2 className="w-3 h-3" />
                  <span>Edit NVR</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Edit NVR Modal */}
      {isEditModalOpen && editingDef && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-fadeIn">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-xl w-full p-6 space-y-5 animate-scaleUp">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <span className="p-2 bg-blue-50 text-blue-600 rounded-xl">
                  <HardDrive className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Edit {formBrand} {formChannels} NVR
                  </h3>
                  <p className="text-[11px] text-slate-500 font-mono">
                    Document ID: {editingDef.productId} • Live App Sync
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsEditModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100"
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

              {/* Brand & Channels */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Brand
                  </label>
                  <input
                    type="text"
                    disabled
                    value={formBrand}
                    className="w-full px-3 py-2 text-xs bg-slate-100 border border-slate-200 rounded-xl text-slate-700 font-bold cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Recorder Channels
                  </label>
                  <select
                    value={formChannels}
                    onChange={(e) => setFormChannels(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 font-medium"
                  >
                    <option value="4CH">4 Channel (4CH)</option>
                    <option value="8CH">8 Channel (8CH)</option>
                    <option value="16CH">16 Channel (16CH)</option>
                    <option value="32CH">32 Channel (32CH)</option>
                  </select>
                </div>
              </div>

              {/* Model & SKU */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Model Number
                  </label>
                  <input
                    type="text"
                    value={formModel}
                    onChange={(e) => setFormModel(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    SKU Code
                  </label>
                  <input
                    type="text"
                    value={formSku}
                    onChange={(e) => setFormSku(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 font-mono"
                  />
                </div>
              </div>

              {/* Cost + Profit + GST Pricing Breakdown */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                <div className="text-xs font-bold text-slate-900 flex items-center justify-between">
                  <span>Price Calculation (Cost + Profit + GST)</span>
                  <span className="text-[10px] text-blue-600 font-mono font-bold">Formula Enforced</span>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Product Cost (₹)
                    </label>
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
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Profit Amount (₹)
                    </label>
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
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      GST Rate (%)
                    </label>
                    <select
                      value={formGstRate}
                      onChange={(e) => setFormGstRate(Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-xl font-bold text-slate-800"
                    >
                      <option value="18">18% (Hardware)</option>
                      <option value="12">12%</option>
                      <option value="5">5%</option>
                      <option value="0">0%</option>
                    </select>
                  </div>
                </div>

                {/* Real-time Computed Banner */}
                <div className="pt-2 border-t border-slate-200/80 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-slate-500">GST on Profit ({formGstRate}%): </span>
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
                  <div className="text-[11px] text-slate-500">When active, this NVR is selected in Android CCTV packages.</div>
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
                      <span>Save & Sync to Android</span>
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
