import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useAdminData } from '../../context/AdminDataContext';
import { useAuth } from '../../context/AuthContext';
import { Product, ProductUnitType } from '../../types';
import { calculateCostProfitPricing, CostProfitPricing } from '../../utils/pricingUtils';
import {
  CANONICAL_WIRE_CATALOG,
  WireCatalogItemDefinition,
  findWireInLiveProducts
} from '../../data/wireCatalogPresets';
import { ensureWireCatalogInFirestore, saveProductToFirestore } from '../../services/firestoreService';
import {
  Cable,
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
  Sparkles
} from 'lucide-react';

interface WireCatalogManagementProps {
  onBack?: () => void;
  onOpenProductInModal?: (product: Product) => void;
}

export const WireCatalogManagement: React.FC<WireCatalogManagementProps> = ({
  onBack,
  onOpenProductInModal
}) => {
  const { products, updateProduct, addToast } = useAdminData();
  const { user } = useAuth();

  const [searchQuery, setSearchQuery] = useState('');
  const [editingDef, setEditingDef] = useState<WireCatalogItemDefinition | null>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [saveLoading, setSaveLoading] = useState(false);

  // Form states for editing
  const [formName, setFormName] = useState('');
  const [formBrand, setFormBrand] = useState('CP Plus');
  const [formWireType, setFormWireType] = useState<'Branded' | 'Non-Branded'>('Branded');
  const [formSku, setFormSku] = useState('');
  const [formUnitType, setFormUnitType] = useState<ProductUnitType>('Per Meter');
  const [formProductCost, setFormProductCost] = useState<number>(18);
  const [formProfitAmount, setFormProfitAmount] = useState<number>(6);
  const [formGstRate, setFormGstRate] = useState<number>(18);
  const [formImageUrl, setFormImageUrl] = useState('');
  const [formActive, setFormActive] = useState(true);
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Auto-verify and seed canonical wire items on first mount
  useEffect(() => {
    let isMounted = true;
    const verifyWireCatalog = async () => {
      try {
        await ensureWireCatalogInFirestore();
      } catch (err) {
        console.warn('Notice verifying Wire catalog:', err);
      }
    };
    verifyWireCatalog();
    return () => {
      isMounted = false;
    };
  }, []);

  // Compute live mapped wire catalog items
  const mappedCatalog = useMemo(() => {
    return CANONICAL_WIRE_CATALOG.map((def) => {
      const live = findWireInLiveProducts(def, products);
      
      const cost = live?.productCost !== undefined ? live.productCost : def.productCost;
      const profit = live?.profitAmount !== undefined ? live.profitAmount : def.profitAmount;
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
          itemType: 'WIRE',
          wireType: def.wireType,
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
        productCost: cost,
        profitAmount: profit,
        basePrice: cost + profit,
        gstRate,
        gstAmount: live?.gstAmount !== undefined ? live.gstAmount : computed.gstAmount,
        finalCustomerPrice: live?.finalCustomerPrice ?? live?.finalPrice ?? computed.finalCustomerPrice,
        imageUrl: live?.imageUrl || def.imageUrl,
        imageUpdatedAt: live?.imageUpdatedAt || '',
        active: live?.active !== undefined ? live.active : (live?.isActive !== undefined ? live.isActive : def.active),
        sku: live?.sku || def.sku,
        wireType: (live?.wireType as 'Branded' | 'Non-Branded') || def.wireType,
        brand: live?.brand || def.brand,
        name: live?.name || live?.productName || def.name,
        unitType: (live?.unitType as ProductUnitType) || def.unitType,
        updatedAt: live?.updatedAt || ''
      };
    });
  }, [products]);

  // Filtered list by local search query
  const filteredItems = useMemo(() => {
    if (!searchQuery.trim()) return mappedCatalog;
    const q = searchQuery.toLowerCase().trim();
    return mappedCatalog.filter(
      item =>
        item.name.toLowerCase().includes(q) ||
        item.brand.toLowerCase().includes(q) ||
        item.wireType.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        'wire'.includes(q)
    );
  }, [mappedCatalog, searchQuery]);

  // Handle open edit modal
  const handleOpenEdit = (item: (typeof mappedCatalog)[0]) => {
    setEditingDef(item.def);
    setEditingProduct(item.effectiveProduct);
    setFormName(item.name);
    setFormBrand(item.brand);
    setFormWireType(item.wireType);
    setFormSku(item.sku);
    setFormUnitType(item.unitType || 'Per Meter');
    setFormProductCost(item.productCost);
    setFormProfitAmount(item.profitAmount);
    setFormGstRate(item.gstRate);
    setFormImageUrl(item.imageUrl);
    setImagePreviewUrl(item.imageUrl);
    setSelectedImageFile(null);
    setFormActive(item.active);
    setIsEditModalOpen(true);
  };

  // Live pricing preview in edit form
  const modalPricing: CostProfitPricing = useMemo(() => {
    return calculateCostProfitPricing(formProductCost, formProfitAmount, formGstRate);
  }, [formProductCost, formProfitAmount, formGstRate]);

  // Handle image file selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        addToast('error', 'Invalid File', 'Please select an image file (PNG, JPG, WEBP).');
        return;
      }
      setSelectedImageFile(file);
      const reader = new FileReader();
      reader.onload = () => {
        setImagePreviewUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Handle save changes
  const handleSaveItem = async () => {
    if (!editingDef) return;

    if (formProductCost < 0) {
      addToast('error', 'Invalid Cost', 'Product cost cannot be negative.');
      return;
    }
    if (formProfitAmount < 0) {
      addToast('error', 'Invalid Profit', 'Profit amount cannot be negative.');
      return;
    }
    if (formGstRate < 0 || formGstRate > 100) {
      addToast('error', 'Invalid GST', 'GST percentage must be between 0 and 100.');
      return;
    }

    setSaveLoading(true);
    try {
      const targetId = editingProduct?.id || editingDef.productId;
      const brandId = formBrand.toLowerCase().includes('cp') 
        ? 'brand-cp-plus' 
        : formBrand.toLowerCase().includes('dlink') || formBrand.toLowerCase().includes('d-link')
        ? 'brand-dlink'
        : 'brand-alloy';

      const updates: Partial<Product> = {
        name: formName.trim() || editingDef.name,
        productName: formName.trim() || editingDef.name,
        brand: formBrand.trim(),
        brandId,
        wireType: formWireType,
        itemType: 'WIRE',
        category: 'CCTV',
        categoryName: 'CCTV',
        productType: 'WIRE',
        subCategory: 'WIRE',
        sku: formSku.trim() || editingDef.sku,
        unitType: formUnitType,
        productCost: modalPricing.productCost,
        profitAmount: modalPricing.profitAmount,
        basePrice: modalPricing.productCost + modalPricing.profitAmount,
        price: modalPricing.finalCustomerPrice,
        gstRate: modalPricing.gstRate,
        gstPercent: modalPricing.gstRate,
        gstAmount: modalPricing.gstAmount,
        finalPrice: modalPricing.finalCustomerPrice,
        finalCustomerPrice: modalPricing.finalCustomerPrice,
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
        const fullItem: Product = {
          ...editingDef,
          ...updates,
          id: targetId,
          productId: targetId,
          stock: 500,
          currentStock: 500,
          stockStatus: 'In Stock',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        } as Product;
        await saveProductToFirestore(fullItem);
      }

      addToast(
        'success',
        'Wire Catalog Updated',
        `Successfully updated ${updates.productName} in Firestore. Changes sync live with Android app.`
      );
      setIsEditModalOpen(false);
    } catch (err: any) {
      console.error('[Wire Catalog Update Error]:', err);
      addToast('error', 'Update Failed', err?.message || 'Failed to update wire item in Firestore.');
    } finally {
      setSaveLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-3xl p-6 text-white shadow-xl border border-indigo-900/50 relative overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 flex items-center gap-1">
                <Cable className="w-3 h-3 text-indigo-400" />
                Live CCTV Wiring Master
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                Live Android Sync
              </span>
            </div>
            <h1 className="text-2xl font-black tracking-tight text-white flex items-center gap-2">
              Wire Catalog Management
            </h1>
            <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
              Official catalog master for CCTV 3+1 and coaxial wiring cables. Configure real-time procurement cost,
              profit margin, and 18% GST on profit with instantaneous live propagation to the customer mobile app.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-800/80 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors shadow-sm"
              >
                Back to All Products
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Control bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search CP Plus, D-Link, Alloy Wire..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all text-slate-900"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="text-xs text-slate-500 font-medium">
          Showing <span className="font-bold text-slate-900">{filteredItems.length}</span> of{' '}
          <span className="font-bold text-slate-900">{mappedCatalog.length}</span> Wire Products
        </div>
      </div>

      {/* Wire Product Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {filteredItems.map((item) => {
          const isBranded = item.wireType === 'Branded';
          return (
            <div
              key={item.def.productId}
              className={`group bg-white rounded-3xl border transition-all duration-200 overflow-hidden flex flex-col justify-between shadow-sm hover:shadow-md ${
                item.active ? 'border-slate-200 hover:border-indigo-300' : 'border-slate-200 opacity-75 bg-slate-50/50'
              }`}
            >
              {/* Top Section */}
              <div>
                {/* Image & Badges */}
                <div className="relative aspect-[16/10] bg-slate-100 overflow-hidden border-b border-slate-100">
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src =
                        'https://images.unsplash.com/photo-1544725176-7c40e5a71c5e?w=600&auto=format&fit=crop&q=80';
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-black/20" />

                  <div className="absolute top-3 left-3 flex items-center gap-1.5 flex-wrap">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wide uppercase shadow-sm ${
                        isBranded
                          ? 'bg-indigo-600 text-white'
                          : 'bg-amber-600 text-white'
                      }`}
                    >
                      {item.wireType}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white/90 text-slate-800 shadow-sm backdrop-blur-sm">
                      {item.brand}
                    </span>
                  </div>

                  <div className="absolute top-3 right-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold shadow-sm flex items-center gap-1 ${
                        item.active
                          ? 'bg-emerald-500 text-white'
                          : 'bg-rose-500 text-white'
                      }`}
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                      {item.active ? 'Active' : 'Inactive'}
                    </span>
                  </div>

                  <div className="absolute bottom-2.5 left-3 right-3 text-white">
                    <div className="text-xs font-mono font-medium text-indigo-200">
                      SKU: {item.sku}
                    </div>
                    <div className="font-bold text-sm leading-tight drop-shadow-sm truncate">
                      {item.name}
                    </div>
                  </div>
                </div>

                {/* Body Details */}
                <div className="p-4 space-y-3.5">
                  <div className="flex items-center justify-between text-xs border-b border-slate-100 pb-2.5">
                    <span className="text-slate-500 font-medium">Unit Classification</span>
                    <span className="font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded-md text-[11px]">
                      {item.unitType}
                    </span>
                  </div>

                  {/* Pricing Matrix */}
                  <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500">Procurement Cost:</span>
                      <span className="font-mono font-semibold text-slate-800">
                        ₹{item.productCost.toFixed(2)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500">Profit Margin:</span>
                      <span className="font-mono font-semibold text-emerald-700">
                        +₹{item.profitAmount.toFixed(2)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>GST (18% on Profit):</span>
                      <span className="font-mono font-semibold text-indigo-700">
                        +₹{item.gstAmount.toFixed(2)}
                      </span>
                    </div>
                    <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900">Final Customer Rate:</span>
                      <div className="text-right">
                        <span className="text-base font-black text-slate-900 font-mono">
                          ₹{item.finalCustomerPrice.toFixed(2)}
                        </span>
                        <span className="text-[10px] text-slate-500 block -mt-0.5">
                          / {item.unitType}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom Actions */}
              <div className="p-4 pt-0">
                <button
                  type="button"
                  onClick={() => handleOpenEdit(item)}
                  className="w-full py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white text-xs font-bold transition-colors flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  Edit Wire Product & Price
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Edit Wire Product Modal */}
      {isEditModalOpen && editingDef && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-indigo-50 border border-indigo-100 text-indigo-600 rounded-xl">
                  <Cable className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">
                    Edit {formName || editingDef.name}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    SKU: {formSku} | Firestore ID: {editingProduct?.id || editingDef.productId}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsEditModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
              {/* Product Name */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Product Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g. CP Plus Wire"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 font-medium"
                />
              </div>

              {/* Brand and Wire Type */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Brand / Manufacturer
                  </label>
                  <input
                    type="text"
                    value={formBrand}
                    onChange={(e) => setFormBrand(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 font-medium"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Wire Type
                  </label>
                  <select
                    value={formWireType}
                    onChange={(e) => setFormWireType(e.target.value as 'Branded' | 'Non-Branded')}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 font-medium"
                  >
                    <option value="Branded">Branded Wire</option>
                    <option value="Non-Branded">Non-Branded (Economy Alloy)</option>
                  </select>
                </div>
              </div>

              {/* SKU & Unit Type */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    SKU Identifier
                  </label>
                  <input
                    type="text"
                    value={formSku}
                    onChange={(e) => setFormSku(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Unit Type
                  </label>
                  <input
                    type="text"
                    value={formUnitType}
                    onChange={(e) => setFormUnitType(e.target.value as ProductUnitType)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 font-medium"
                  />
                </div>
              </div>

              {/* Image Preview & Upload */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700">
                  Product Photograph
                </label>
                <div className="flex items-center gap-3">
                  <div className="w-16 h-16 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0">
                    <img
                      src={imagePreviewUrl || formImageUrl}
                      alt="Preview"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src =
                          'https://images.unsplash.com/photo-1544725176-7c40e5a71c5e?w=600&auto=format&fit=crop&q=80';
                      }}
                    />
                  </div>
                  <div className="flex-1 space-y-1.5">
                    <input
                      type="text"
                      value={formImageUrl}
                      onChange={(e) => {
                        setFormImageUrl(e.target.value);
                        setImagePreviewUrl(e.target.value);
                      }}
                      placeholder="Image URL or upload file below"
                      className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-mono"
                    />
                    <div className="flex items-center gap-2">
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
                        className="px-2.5 py-1 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-[11px] font-bold rounded-lg transition-colors flex items-center gap-1 border border-indigo-200/60"
                      >
                        <Upload className="w-3 h-3" />
                        Upload New Photo
                      </button>
                      {selectedImageFile && (
                        <span className="text-[10px] text-emerald-600 font-medium truncate">
                          {selectedImageFile.name}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Pricing Section (Strictly Cost + Profit Formula) */}
              <div className="p-4 bg-indigo-50/50 rounded-2xl border border-indigo-100 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-indigo-950 flex items-center gap-1">
                    <DollarSign className="w-3.5 h-3.5 text-indigo-600" />
                    Canonical Cost + Profit Pricing
                  </span>
                  <span className="text-[10px] text-indigo-700 font-medium bg-indigo-100/70 px-2 py-0.5 rounded-full">
                    GST on Profit only (18%)
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Cost (₹)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={formProductCost}
                      onChange={(e) => setFormProductCost(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-lg text-slate-900 font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Profit (₹)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={formProfitAmount}
                      onChange={(e) => setFormProfitAmount(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-lg text-emerald-700 font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      GST Rate (%)
                    </label>
                    <input
                      type="number"
                      step="1"
                      min="0"
                      max="100"
                      value={formGstRate}
                      onChange={(e) => setFormGstRate(Number(e.target.value) || 18)}
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-lg text-slate-900 font-bold"
                    />
                  </div>
                </div>

                {/* Calculation Breakdown Preview */}
                <div className="p-3 bg-white rounded-xl border border-indigo-100/80 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between text-slate-500">
                    <span>GST Amount ({formGstRate}% of Profit ₹{formProfitAmount}):</span>
                    <span className="font-mono font-bold text-indigo-700">₹{modalPricing.gstAmount.toFixed(2)}</span>
                  </div>
                  <div className="flex items-center justify-between pt-1 border-t border-slate-100 font-bold text-slate-900">
                    <span>Final Customer Rate:</span>
                    <span className="font-mono text-sm font-black text-slate-900">
                      ₹{modalPricing.finalCustomerPrice.toFixed(2)} / {formUnitType}
                    </span>
                  </div>
                </div>
              </div>

              {/* Active / Inactive Toggle */}
              <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200">
                <div>
                  <div className="text-xs font-bold text-slate-800">Catalog Visibility</div>
                  <div className="text-[10px] text-slate-500">
                    Enable or disable this wire product for Android app and quotations.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setFormActive(!formActive)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    formActive ? 'bg-emerald-500' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                      formActive ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setIsEditModalOpen(false)}
                className="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saveLoading}
                onClick={handleSaveItem}
                className="px-4 py-2 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl transition-colors shadow-sm flex items-center gap-1.5 disabled:opacity-50"
              >
                {saveLoading ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    Saving to Firestore...
                  </>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5" />
                    Save & Sync Live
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
