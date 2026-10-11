import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useAdminData } from '../../context/AdminDataContext';
import { useAuth } from '../../context/AuthContext';
import { Product, ProductUnitType } from '../../types';
import { calculateCostProfitPricing } from '../../utils/pricingUtils';
import {
  CANONICAL_POE_PRESETS,
  PoeCatalogItemDefinition,
  findPoeInLiveProducts,
  isPoeProduct
} from '../../data/poeCatalogPresets';
import { ensurePoeCatalogInFirestore, saveProductToFirestore } from '../../services/firestoreService';
import {
  Zap,
  Search,
  CheckCircle2,
  AlertCircle,
  Eye,
  Edit2,
  Save,
  X,
  Upload,
  RefreshCw,
  Tag,
  Check,
  ShieldCheck,
  Network,
  Sparkles,
  ArrowLeft,
  DollarSign
} from 'lucide-react';

interface PoeCatalogManagementProps {
  onBack?: () => void;
  onOpenProductInModal?: (product: Product) => void;
}

export const PoeCatalogManagement: React.FC<PoeCatalogManagementProps> = ({
  onBack,
  onOpenProductInModal
}) => {
  const { products, updateProduct, addToast } = useAdminData();
  const { user } = useAuth();

  const [searchQuery, setSearchQuery] = useState('');
  const [editingDef, setEditingDef] = useState<PoeCatalogItemDefinition | null>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [saveLoading, setSaveLoading] = useState(false);

  // Form states for editing
  const [formName, setFormName] = useState('');
  const [formBrand, setFormBrand] = useState('Prama');
  const [formSku, setFormSku] = useState('');
  const [formModel, setFormModel] = useState('');
  const [formUnitType, setFormUnitType] = useState<ProductUnitType>('Per Unit');
  const [formProductCost, setFormProductCost] = useState<number>(1450);
  const [formProfitAmount, setFormProfitAmount] = useState<number>(450);
  const [formGstRate, setFormGstRate] = useState<number>(18);
  const [formImageUrl, setFormImageUrl] = useState('');
  const [formActive, setFormActive] = useState(true);
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Auto-verify and provision canonical PoE items on first mount
  useEffect(() => {
    let isMounted = true;
    const verifyPoeCatalog = async () => {
      try {
        await ensurePoeCatalogInFirestore();
      } catch (err) {
        console.warn('Notice verifying PoE catalog:', err);
      }
    };
    verifyPoeCatalog();
    return () => {
      isMounted = false;
    };
  }, []);

  // Compute live mapped PoE catalog items
  const mappedCatalog = useMemo(() => {
    return CANONICAL_POE_PRESETS.map((def) => {
      const live = findPoeInLiveProducts(def, products);
      
      const cost = live?.productCost !== undefined ? Number(live.productCost) : def.productCost;
      const profit = live?.profitAmount !== undefined ? Number(live.profitAmount) : def.profitAmount;
      const gstRate = Number(live?.gstRate ?? live?.gstPercent ?? def.gstRate ?? 18);
      const computed = calculateCostProfitPricing(cost, profit, gstRate);

      return {
        def,
        live,
        isPersisted: !!live,
        effectiveProduct: live || ({
          ...def,
          id: def.productId,
          productId: def.productId,
          brand: def.brand,
          name: def.name,
          productName: def.name,
          category: 'CCTV',
          categoryName: 'CCTV',
          subCategory: 'IP',
          itemType: 'POWER_SUPPLY',
          productType: 'POE Switch',
          productCost: cost,
          profitAmount: profit,
          gstRate,
          gstAmount: computed.gstAmount,
          finalCustomerPrice: computed.finalCustomerPrice,
          basePrice: computed.productCost + computed.profitAmount,
          price: computed.finalCustomerPrice,
          finalPrice: computed.finalCustomerPrice,
          active: def.active,
          isActive: def.active,
          imageUrl: def.imageUrl
        } as Product),
        computedPricing: computed
      };
    });
  }, [products]);

  // Filtered catalog items
  const filteredItems = useMemo(() => {
    if (!searchQuery.trim()) return mappedCatalog;
    const q = searchQuery.toLowerCase().trim();
    return mappedCatalog.filter(({ def, live }) => {
      const name = (live?.name || def.name).toLowerCase();
      const sku = (live?.sku || def.sku || '').toLowerCase();
      const model = (live?.model || def.model || '').toLowerCase();
      const pid = (live?.id || def.productId).toLowerCase();
      return name.includes(q) || sku.includes(q) || model.includes(q) || pid.includes(q);
    });
  }, [mappedCatalog, searchQuery]);

  // Handle open quick edit modal
  const handleOpenEdit = (item: (typeof mappedCatalog)[0]) => {
    setEditingDef(item.def);
    setEditingProduct(item.effectiveProduct);
    
    setFormName(item.effectiveProduct.name || item.def.name);
    setFormBrand(item.effectiveProduct.brand || item.def.brand);
    setFormSku(item.effectiveProduct.sku || item.def.sku);
    setFormModel(item.effectiveProduct.model || item.def.model);
    setFormUnitType((item.effectiveProduct.unitType || item.def.unitType) as ProductUnitType);
    setFormProductCost(Number(item.effectiveProduct.productCost ?? item.def.productCost));
    setFormProfitAmount(Number(item.effectiveProduct.profitAmount ?? item.def.profitAmount));
    setFormGstRate(Number(item.effectiveProduct.gstRate ?? item.def.gstRate ?? 18));
    setFormImageUrl(item.effectiveProduct.imageUrl || item.def.imageUrl);
    const isActive = item.effectiveProduct.active !== undefined
      ? item.effectiveProduct.active
      : (item.effectiveProduct.isActive !== undefined ? item.effectiveProduct.isActive : true);
    setFormActive(isActive);
    setSelectedImageFile(null);
    setImagePreviewUrl('');
    setIsEditModalOpen(true);
  };

  // Pricing preview in modal
  const modalPricing = useMemo(() => {
    return calculateCostProfitPricing(formProductCost, formProfitAmount, formGstRate);
  }, [formProductCost, formProfitAmount, formGstRate]);

  // Handle image file selection
  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        addToast('error', 'File Too Large', 'Maximum image size is 5MB.');
        return;
      }
      setSelectedImageFile(file);
      const objectUrl = URL.createObjectURL(file);
      setImagePreviewUrl(objectUrl);
    }
  };

  // Handle Quick Toggle Status
  const handleToggleStatus = async (item: (typeof mappedCatalog)[0]) => {
    const currentActive = item.effectiveProduct.active !== undefined
      ? item.effectiveProduct.active
      : (item.effectiveProduct.isActive !== undefined ? item.effectiveProduct.isActive : true);
    const newActive = !currentActive;

    try {
      const targetId = item.live?.id || item.def.productId;
      const now = new Date().toISOString();
      await updateProduct(targetId, {
        active: newActive,
        isActive: newActive,
        updatedAt: now
      });
      addToast('success', 'Status Updated', `${item.def.name} is now ${newActive ? 'Active' : 'Hidden'} in Android app.`);
    } catch (err) {
      console.error('Error toggling status:', err);
      addToast('error', 'Update Failed', 'Could not update status. Please try again.');
    }
  };

  // Handle Save Edit Form
  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDef) return;

    if (!formName.trim()) {
      addToast('error', 'Validation Error', 'Product name is required.');
      return;
    }

    setSaveLoading(true);
    try {
      let finalImageUrl = formImageUrl.trim();
      const now = new Date().toISOString();

      if (selectedImageFile) {
        // Base64 upload for speed and instant offline preview
        const reader = new FileReader();
        const base64Promise = new Promise<string>((resolve, reject) => {
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = reject;
        });
        reader.readAsDataURL(selectedImageFile);
        finalImageUrl = await base64Promise;
      }

      const canonicalPricing = calculateCostProfitPricing(formProductCost, formProfitAmount, formGstRate);
      const targetId = editingProduct?.id || editingDef.productId;

      const productUpdates: Partial<Product> = {
        name: formName.trim(),
        productName: formName.trim(),
        brand: formBrand.trim(),
        brandId: formBrand.toLowerCase().includes('prama') ? 'brand-prama' : 'brand-universal',
        sku: formSku.trim(),
        model: formModel.trim() || formSku.trim(),
        unitType: formUnitType,
        itemType: 'POWER_SUPPLY',
        category: 'CCTV',
        categoryName: 'CCTV',
        subCategory: 'IP',
        productType: 'POE Switch',
        channels: editingDef.channels,
        productCost: canonicalPricing.productCost,
        profitAmount: canonicalPricing.profitAmount,
        basePrice: canonicalPricing.productCost + canonicalPricing.profitAmount,
        gstRate: canonicalPricing.gstRate,
        gstPercent: canonicalPricing.gstRate,
        gstAmount: canonicalPricing.gstAmount,
        finalCustomerPrice: canonicalPricing.finalCustomerPrice,
        price: canonicalPricing.finalCustomerPrice,
        finalPrice: canonicalPricing.finalCustomerPrice,
        imageUrl: finalImageUrl,
        imageUpdatedAt: finalImageUrl ? now : undefined,
        active: formActive,
        isActive: formActive,
        updatedAt: now
      };

      if (!editingProduct && !products.some(p => p.id === targetId || p.productId === targetId)) {
        await saveProductToFirestore({
          id: targetId,
          productId: targetId,
          ...editingDef,
          ...productUpdates
        } as Product);
      } else {
        await updateProduct(targetId, productUpdates);
      }
      addToast('success', 'PoE Switch Saved', `Updated ${formName} with customer price ₹${canonicalPricing.finalCustomerPrice.toLocaleString('en-IN')}.`);
      setIsEditModalOpen(false);
    } catch (err) {
      console.error('Error saving PoE product:', err);
      addToast('error', 'Save Failed', 'Failed to update PoE product in Firestore.');
    } finally {
      setSaveLoading(false);
    }
  };

  return (
    <div className="space-y-5 animate-fadeIn">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-amber-950/70 to-slate-900 p-5 rounded-2xl border border-amber-500/30 shadow-lg text-white">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-mono text-amber-300 flex-wrap">
              {onBack && (
                <button
                  type="button"
                  onClick={onBack}
                  className="flex items-center gap-1 hover:text-white transition-colors cursor-pointer mr-2"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Products</span>
                </button>
              )}
              <span className="bg-amber-950/80 px-2 py-0.5 rounded border border-amber-600/40 text-amber-300 font-bold">
                Category: CCTV Accessories / IP
              </span>
              <span className="bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-600/40 text-emerald-300 font-bold flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" />
                Live Firestore Master
              </span>
            </div>
            <h2 className="text-xl font-black tracking-tight flex items-center gap-2.5">
              <Zap className="w-6 h-6 text-amber-400" />
              <span>IP PoE Network Switches Management (4CH & 8CH)</span>
            </h2>
            <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
              Official Firestore master for IP CCTV power delivery. Configures authoritative pricing 
              (<code className="text-amber-300">GST = Profit × 18%</code>, <code className="text-amber-300">Customer Price = Cost + Profit + GST</code>), 
              SKU/models, and live images directly consumed by the Android IP CCTV quotation flow.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 text-right">
              <div className="text-[10px] text-slate-400 font-medium">Catalog Items</div>
              <div className="text-lg font-black text-white font-mono">2 PoE Models</div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Search & Summary Row */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3 rounded-xl border border-slate-200 shadow-xs">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search PoE switches by name, model or SKU..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium"
          />
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-600 font-medium">
          <span className="inline-block w-2 h-2 rounded-full bg-emerald-500" />
          <span>Synced directly to Android IP CCTV Configurator</span>
        </div>
      </div>

      {/* PoE Products Master Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filteredItems.map(({ def, live, isPersisted, effectiveProduct, computedPricing }) => {
          const finalPrice = computedPricing.finalCustomerPrice;
          const gstAmount = computedPricing.gstAmount;
          const cost = computedPricing.productCost;
          const profit = computedPricing.profitAmount;
          const isActive = effectiveProduct.active !== undefined
            ? effectiveProduct.active
            : (effectiveProduct.isActive !== undefined ? effectiveProduct.isActive : true);
          const currentImage = effectiveProduct.imageUrl || def.imageUrl;

          return (
            <div
              key={def.productId}
              className={`bg-white rounded-2xl border transition-all overflow-hidden shadow-sm hover:shadow-md flex flex-col justify-between ${
                isActive ? 'border-slate-200' : 'border-slate-200 opacity-75 bg-slate-50/50'
              }`}
            >
              <div>
                {/* Header Strip */}
                <div className="p-4 bg-gradient-to-r from-slate-50 to-amber-50/40 border-b border-slate-100 flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 overflow-hidden flex items-center justify-center shrink-0 shadow-xs">
                      {currentImage ? (
                        <img
                          src={currentImage}
                          alt={effectiveProduct.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Network className="w-6 h-6 text-amber-500" />
                      )}
                    </div>

                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] font-mono font-bold bg-amber-100 text-amber-900 border border-amber-300/60 px-2 py-0.5 rounded-full">
                          {def.channels} PoE
                        </span>
                        <span className="text-[10px] font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                          {effectiveProduct.sku || def.sku}
                        </span>
                        {isPersisted ? (
                          <span className="text-[10px] text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded font-semibold flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" />
                            Live Master
                          </span>
                        ) : (
                          <span className="text-[10px] text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.2 rounded font-semibold">
                            Auto-Seeding
                          </span>
                        )}
                      </div>

                      <h3 className="font-bold text-slate-900 text-sm mt-1">
                        {effectiveProduct.name || def.name}
                      </h3>
                      <div className="text-[11px] text-slate-500">
                        {effectiveProduct.brand || def.brand} • {effectiveProduct.model || def.model}
                      </div>
                    </div>
                  </div>

                  {/* Active / Inactive Badge & Quick Toggle */}
                  <button
                    type="button"
                    onClick={() => handleToggleStatus({ def, live, isPersisted, effectiveProduct, computedPricing })}
                    title={`Click to ${isActive ? 'deactivate' : 'activate'}`}
                    className={`px-2.5 py-1 rounded-full text-[10px] font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                      isActive
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300 hover:bg-emerald-200'
                        : 'bg-slate-200 text-slate-700 border border-slate-300 hover:bg-slate-300'
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-emerald-600' : 'bg-slate-500'}`} />
                    <span>{isActive ? 'Active' : 'Hidden'}</span>
                  </button>
                </div>

                {/* Pricing Breakdown Card */}
                <div className="p-4 space-y-3">
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80 space-y-2">
                    <div className="flex items-center justify-between text-xs pb-1.5 border-b border-slate-200">
                      <span className="font-bold text-slate-700 flex items-center gap-1.5">
                        <DollarSign className="w-3.5 h-3.5 text-amber-600" />
                        Canonical Cost + Profit Formula
                      </span>
                      <span className="text-[10px] text-slate-500 font-mono">
                        GST: {computedPricing.gstRate}%
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center pt-1">
                      <div className="bg-white p-2 rounded-lg border border-slate-200 shadow-2xs">
                        <div className="text-[10px] text-slate-500 font-semibold">Product Cost</div>
                        <div className="font-mono font-bold text-xs text-slate-900 mt-0.5">
                          ₹{cost.toLocaleString('en-IN')}
                        </div>
                      </div>

                      <div className="bg-white p-2 rounded-lg border border-slate-200 shadow-2xs">
                        <div className="text-[10px] text-slate-500 font-semibold">Profit Amount</div>
                        <div className="font-mono font-bold text-xs text-blue-700 mt-0.5">
                          +₹{profit.toLocaleString('en-IN')}
                        </div>
                      </div>

                      <div className="bg-white p-2 rounded-lg border border-slate-200 shadow-2xs">
                        <div className="text-[10px] text-slate-500 font-semibold">GST (18% on Profit)</div>
                        <div className="font-mono font-bold text-xs text-purple-700 mt-0.5">
                          +₹{gstAmount.toFixed(2)}
                        </div>
                      </div>

                      <div className="bg-amber-50 p-2 rounded-lg border border-amber-300 shadow-2xs">
                        <div className="text-[10px] text-amber-800 font-bold">Final Customer Price</div>
                        <div className="font-mono font-black text-xs text-amber-950 mt-0.5">
                          ₹{finalPrice.toLocaleString('en-IN')}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Specifications & Description */}
                  <div className="text-[11px] text-slate-600 bg-slate-50/70 p-2.5 rounded-lg border border-slate-100 space-y-1">
                    <div className="font-semibold text-slate-700 text-[10px] uppercase tracking-wider">Specifications</div>
                    <p className="line-clamp-2 text-slate-600 text-[11px]">{effectiveProduct.specifications || def.specifications}</p>
                  </div>

                  {/* Firestore Document ID Info */}
                  <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 px-1">
                    <span>ID: <code className="text-slate-600">{effectiveProduct.id || def.productId}</code></span>
                    <span>Unit: <span className="text-slate-600">{effectiveProduct.unitType || def.unitType}</span></span>
                  </div>
                </div>
              </div>

              {/* Actions Footer */}
              <div className="p-3 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
                {onOpenProductInModal && (
                  <button
                    type="button"
                    onClick={() => onOpenProductInModal(effectiveProduct)}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Full Product Modal</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleOpenEdit({ def, live, isPersisted, effectiveProduct, computedPricing })}
                  className="px-3.5 py-1.5 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 rounded-xl shadow-xs transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span>Edit PoE Item</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Edit PoE Switch Modal */}
      {isEditModalOpen && editingDef && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white w-full max-w-xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="p-4 bg-gradient-to-r from-slate-900 to-amber-950 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-amber-500/20 text-amber-400 rounded-xl">
                  <Zap className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm">Edit {formName || editingDef.name}</h3>
                  <div className="text-[11px] text-amber-200 font-mono">
                    ID: {editingProduct?.id || editingDef.productId}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsEditModalOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body Form */}
            <form onSubmit={handleSaveEdit} className="p-5 space-y-4 overflow-y-auto flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Product Name */}
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Product Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="e.g. POE 4 Channel"
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 font-semibold"
                  />
                </div>

                {/* SKU / Model */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    SKU / Model Number
                  </label>
                  <input
                    type="text"
                    value={formSku}
                    onChange={(e) => setFormSku(e.target.value)}
                    placeholder="e.g. POE-4CH-100M"
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                {/* Brand */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Brand Name
                  </label>
                  <input
                    type="text"
                    value={formBrand}
                    onChange={(e) => setFormBrand(e.target.value)}
                    placeholder="e.g. Prama"
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                {/* Product Cost */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Product Cost (₹)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs">₹</span>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      required
                      value={formProductCost}
                      onChange={(e) => setFormProductCost(Math.max(0, Number(e.target.value)))}
                      className="w-full pl-7 pr-3 py-2 text-xs font-mono border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 font-bold text-slate-900"
                    />
                  </div>
                </div>

                {/* Profit Amount */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Profit Amount (₹)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs">₹</span>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      required
                      value={formProfitAmount}
                      onChange={(e) => setFormProfitAmount(Math.max(0, Number(e.target.value)))}
                      className="w-full pl-7 pr-3 py-2 text-xs font-mono border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 font-bold text-blue-700"
                    />
                  </div>
                </div>
              </div>

              {/* Live Computed Pricing Card */}
              <div className="bg-amber-50/70 border border-amber-300 p-3.5 rounded-xl space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-amber-900">
                  <span>Canonical Pricing Calculations</span>
                  <span className="text-[10px] bg-amber-200/80 px-2 py-0.5 rounded font-mono">
                    GST on Profit @ 18%
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center pt-1 font-mono text-xs">
                  <div className="bg-white p-2 rounded-lg border border-amber-200">
                    <div className="text-[10px] text-slate-500 font-sans">Base Price</div>
                    <div className="font-bold text-slate-800 mt-0.5">
                      ₹{(formProductCost + formProfitAmount).toLocaleString('en-IN')}
                    </div>
                  </div>

                  <div className="bg-white p-2 rounded-lg border border-amber-200">
                    <div className="text-[10px] text-slate-500 font-sans">GST Amount</div>
                    <div className="font-bold text-purple-700 mt-0.5">
                      ₹{modalPricing.gstAmount.toFixed(2)}
                    </div>
                  </div>

                  <div className="bg-amber-100 p-2 rounded-lg border border-amber-400">
                    <div className="text-[10px] text-amber-900 font-bold font-sans">Customer Price</div>
                    <div className="font-black text-amber-950 mt-0.5">
                      ₹{modalPricing.finalCustomerPrice.toLocaleString('en-IN')}
                    </div>
                  </div>
                </div>
              </div>

              {/* Image URL or File Upload */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700">
                  Product Image
                </label>
                
                <div className="flex items-center gap-3">
                  <div className="w-16 h-16 rounded-xl border border-slate-200 overflow-hidden bg-slate-50 flex items-center justify-center shrink-0">
                    {imagePreviewUrl || formImageUrl ? (
                      <img
                        src={imagePreviewUrl || formImageUrl}
                        alt="Preview"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Network className="w-6 h-6 text-slate-400" />
                    )}
                  </div>

                  <div className="flex-1 space-y-2">
                    <input
                      type="text"
                      value={formImageUrl}
                      onChange={(e) => {
                        setFormImageUrl(e.target.value);
                        setImagePreviewUrl('');
                      }}
                      placeholder="Paste Image URL (https://...)"
                      className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />

                    <div className="flex items-center gap-2">
                      <input
                        type="file"
                        ref={fileInputRef}
                        accept="image/*"
                        onChange={handleImageFileChange}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="px-2.5 py-1 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg border border-slate-300 transition-colors cursor-pointer flex items-center gap-1.5"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload File</span>
                      </button>
                      {selectedImageFile && (
                        <span className="text-[11px] text-emerald-600 font-medium truncate">
                          {selectedImageFile.name}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Active Toggle */}
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-slate-800">Active in Quotation Flow</div>
                  <div className="text-[11px] text-slate-500">Show this PoE switch in Android customer quotations</div>
                </div>
                <input
                  type="checkbox"
                  checked={formActive}
                  onChange={(e) => setFormActive(e.target.checked)}
                  className="w-4 h-4 text-amber-600 rounded border-slate-300 focus:ring-amber-500 cursor-pointer"
                />
              </div>

              {/* Modal Actions */}
              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  disabled={saveLoading}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saveLoading}
                  className="px-5 py-2 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 disabled:opacity-50 rounded-xl shadow-xs transition-all cursor-pointer flex items-center gap-1.5"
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
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
