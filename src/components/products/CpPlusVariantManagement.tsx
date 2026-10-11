import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useAdminData } from '../../context/AdminDataContext';
import { useAuth } from '../../context/AuthContext';
import { Product } from '../../types';
import { RAW_CP_PLUS_2_4_MP_VARIANTS, CPPlus24MPVariantDefinition } from '../../data/cctvCatalogPresets';
import { calculateCostProfitPricing, getInitialCostAndProfit } from '../../utils/pricingUtils';
import {
  Camera,
  CheckCircle2,
  AlertCircle,
  Upload,
  Image as ImageIcon,
  Sparkles,
  ArrowLeft,
  Loader2,
  Save,
  RotateCcw,
  Check,
  Shield,
  Layers,
  ChevronRight,
  ExternalLink,
  Tag
} from 'lucide-react';

interface CpPlusVariantManagementProps {
  onBack?: () => void;
}

type VariantType = 'Basic' | 'Mic' | 'Colour View + Mic';

interface VariantEditorCardProps {
  variantType: VariantType;
  defaultDef: CPPlus24MPVariantDefinition;
  product?: Product;
  canEdit: boolean;
  onSaveVariant: (
    productId: string,
    updates: Partial<Product>,
    imageFile?: File | null
  ) => Promise<void>;
}

const VariantEditorCard: React.FC<VariantEditorCardProps> = ({
  variantType,
  defaultDef,
  product,
  canEdit,
  onSaveVariant
}) => {
  const currentProduct = product || (defaultDef as unknown as Product);
  const effectiveId = currentProduct.id || currentProduct.productId || defaultDef.productId;

  // Local editable form fields
  const initialPricing = useMemo(() => {
    return getInitialCostAndProfit(currentProduct, { basePrice: defaultDef.basePrice });
  }, [currentProduct, defaultDef]);

  const [productName, setProductName] = useState<string>(
    currentProduct.name || currentProduct.productName || defaultDef.name
  );
  const [model, setModel] = useState<string>(
    currentProduct.model || currentProduct.sku || defaultDef.model
  );
  const [productCost, setProductCost] = useState<number>(initialPricing.productCost);
  const [profitAmount, setProfitAmount] = useState<number>(initialPricing.profitAmount);
  const [gstRate, setGstRate] = useState<number>(
    Number(currentProduct.gstRate ?? currentProduct.gstPercent ?? initialPricing.gstRate ?? 18)
  );
  const [isActive, setIsActive] = useState<boolean>(
    currentProduct.active !== undefined
      ? currentProduct.active
      : currentProduct.isActive !== undefined
      ? currentProduct.isActive
      : true
  );

  // Image handling
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>(
    currentProduct.imageUrl || defaultDef.imageUrl || ''
  );
  const [imageUrlInput, setImageUrlInput] = useState<string>('');
  const [isUrlMode, setIsUrlMode] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Submission state
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [saveStep, setSaveStep] = useState<string>('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Sync state whenever underlying product changes (e.g. from Firestore snapshot)
  useEffect(() => {
    if (product) {
      setProductName(product.name || product.productName || defaultDef.name);
      setModel(product.model || product.sku || defaultDef.model);
      const pPricing = getInitialCostAndProfit(product, { basePrice: defaultDef.basePrice });
      setProductCost(pPricing.productCost);
      setProfitAmount(pPricing.profitAmount);
      setGstRate(Number(product.gstRate ?? product.gstPercent ?? pPricing.gstRate ?? 18));
      setIsActive(
        product.active !== undefined
          ? product.active
          : product.isActive !== undefined
          ? product.isActive
          : true
      );
      if (!selectedFile) {
        setPreviewUrl(product.imageUrl || defaultDef.imageUrl || '');
      }
    }
  }, [product, defaultDef, selectedFile]);

  // Derived canonical calculations: GST ONLY on Profit!
  const pricingResult = useMemo(() => {
    return calculateCostProfitPricing(productCost, profitAmount, gstRate);
  }, [productCost, profitAmount, gstRate]);

  // Handle local file selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setFeedback({ type: 'error', message: 'Please select a valid image file (JPEG, PNG, WebP).' });
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setFeedback({ type: 'error', message: 'Image size exceeds 10MB limit.' });
      return;
    }

    setSelectedFile(file);
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
    setFeedback(null);
  };

  // Revert new image back to existing saved image
  const handleRevertImage = () => {
    setSelectedFile(null);
    setImageUrlInput('');
    setPreviewUrl(currentProduct.imageUrl || defaultDef.imageUrl || '');
    if (fileInputRef.current) fileInputRef.current.value = '';
    setFeedback(null);
  };

  // Handle direct image URL input
  const handleApplyUrl = () => {
    if (!imageUrlInput.trim()) {
      setFeedback({ type: 'error', message: 'Please provide a valid image URL.' });
      return;
    }
    setSelectedFile(null);
    setPreviewUrl(imageUrlInput.trim());
    setIsUrlMode(false);
    setFeedback(null);
  };

  // Handle Save
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) {
      setFeedback({ type: 'error', message: 'Permission restricted. Only SUPER_ADMIN can edit catalog variants.' });
      return;
    }

    if (productCost < 0) {
      setFeedback({ type: 'error', message: 'Product cost cannot be negative.' });
      return;
    }
    if (profitAmount < 0) {
      setFeedback({ type: 'error', message: 'Profit amount cannot be negative.' });
      return;
    }

    setIsSaving(true);
    setFeedback(null);
    setSaveStep(selectedFile ? 'Uploading photo to Firebase Storage...' : 'Updating Firestore catalog document...');

    try {
      const updates: Partial<Product> = {
        name: productName.trim(),
        productName: productName.trim(),
        model: model.trim(),
        sku: model.trim(),
        variant: variantType,
        brand: 'CP Plus',
        brandId: 'brand-cp-plus',
        category: 'CCTV',
        categoryName: 'CCTV',
        categoryId: 'cat-cctv',
        cameraType: 'HD Camera',
        productType: 'HD Camera',
        subCategory: 'HD Camera',
        resolution: '2.4 MP',
        productCost: pricingResult.productCost,
        profitAmount: pricingResult.profitAmount,
        basePrice: pricingResult.productCost + pricingResult.profitAmount,
        price: pricingResult.finalCustomerPrice,
        gstRate: pricingResult.gstRate,
        gstPercent: pricingResult.gstRate,
        gstAmount: pricingResult.gstAmount,
        finalPrice: pricingResult.finalCustomerPrice,
        finalCustomerPrice: pricingResult.finalCustomerPrice,
        active: isActive,
        isActive: isActive,
        unitType: 'Per Piece'
      };

      // If user provided a direct URL without uploading a file
      if (!selectedFile && previewUrl && previewUrl !== currentProduct.imageUrl) {
        updates.imageUrl = previewUrl;
      }

      await onSaveVariant(effectiveId, updates, selectedFile);

      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setFeedback({
        type: 'success',
        message: `${variantType} variant saved live! Updated in Firestore & Android Customer App.`
      });
    } catch (err: any) {
      console.error(`Error saving variant ${variantType}:`, err);
      setFeedback({
        type: 'error',
        message: err?.message || 'Failed to update variant in Firestore.'
      });
    } finally {
      setIsSaving(false);
      setSaveStep('');
    }
  };

  // Variant badges & theme styling
  const variantBadgeConfig = {
    Basic: {
      bg: 'bg-blue-50 text-blue-700 border-blue-200',
      tag: 'Standard IR Vision',
      color: 'blue'
    },
    Mic: {
      bg: 'bg-purple-50 text-purple-700 border-purple-200',
      tag: 'Built-in Audio Mic',
      color: 'purple'
    },
    'Colour View + Mic': {
      bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      tag: '24/7 Color Night Vision + Mic',
      color: 'emerald'
    }
  }[variantType];

  return (
    <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm hover:shadow-md transition-all flex flex-col overflow-hidden">
      {/* CARD HEADER */}
      <div className="p-4 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className={`px-2.5 py-1 rounded-xl text-xs font-black border ${variantBadgeConfig.bg}`}>
            {variantType}
          </span>
          <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-slate-200/80 text-slate-700 font-mono flex items-center gap-1">
            <Shield className="w-3 h-3 text-slate-500" />
            <span>2.4 MP (Fixed)</span>
          </span>
        </div>

        {/* Active / Inactive switch */}
        <button
          type="button"
          disabled={!canEdit || isSaving}
          onClick={() => setIsActive(!isActive)}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            isActive
              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
              : 'bg-slate-100 text-slate-500 border border-slate-200 hover:bg-slate-200'
          }`}
          title={isActive ? 'Click to make inactive in customer app' : 'Click to activate in customer app'}
        >
          <span
            className={`w-2 h-2 rounded-full ${isActive ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`}
          />
          <span>{isActive ? 'Active (Live in App)' : 'Inactive'}</span>
        </button>
      </div>

      {/* FEEDBACK BANNER */}
      {feedback && (
        <div
          className={`p-3 mx-4 mt-4 rounded-xl text-xs flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-rose-50 text-rose-800 border border-rose-200'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span className="flex-1 font-medium">{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-[10px] font-bold hover:underline opacity-80"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* FORM BODY */}
      <form onSubmit={handleSave} className="p-5 space-y-4 flex-1 flex flex-col justify-between">
        <div className="space-y-4">
          {/* IMAGE SECTION */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <ImageIcon className="w-3.5 h-3.5 text-slate-500" />
                <span>Product / Variant Image</span>
              </label>
              <div className="flex items-center gap-2">
                {selectedFile && (
                  <button
                    type="button"
                    onClick={handleRevertImage}
                    className="text-[10px] font-bold text-rose-600 hover:underline flex items-center gap-0.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Revert</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsUrlMode(!isUrlMode)}
                  className="text-[10px] font-bold text-blue-600 hover:underline cursor-pointer"
                >
                  {isUrlMode ? 'Upload File' : 'Paste URL'}
                </button>
              </div>
            </div>

            {/* Image Preview & Upload Container */}
            <div className="relative group/photo rounded-2xl overflow-hidden border-2 border-dashed border-slate-200 hover:border-blue-400 bg-slate-50/50 p-2 transition-all">
              <div className="w-full h-44 rounded-xl overflow-hidden bg-slate-900 flex items-center justify-center relative shadow-inner">
                {previewUrl ? (
                  <img
                    src={previewUrl}
                    alt={productName}
                    className="w-full h-full object-cover group-hover/photo:scale-105 transition-transform duration-300"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center text-slate-500 p-4 text-center">
                    <Camera className="w-8 h-8 mb-1 opacity-40 text-slate-400" />
                    <span className="text-xs font-semibold">No Image Available</span>
                  </div>
                )}

                {/* Unsaved image badge overlay */}
                {selectedFile && (
                  <div className="absolute top-2 left-2 bg-amber-500 text-slate-950 font-black text-[10px] px-2 py-0.5 rounded-md shadow-md flex items-center gap-1">
                    <Sparkles className="w-3 h-3" />
                    <span>New Preview (Unsaved)</span>
                  </div>
                )}

                {/* Upload Action Overlay */}
                <div className="absolute inset-0 bg-slate-950/60 opacity-0 group-hover/photo:opacity-100 flex flex-col items-center justify-center text-white transition-opacity p-4 gap-2">
                  <button
                    type="button"
                    disabled={!canEdit || isSaving}
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3.5 py-1.5 bg-white hover:bg-slate-100 text-slate-900 font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-lg transition-transform active:scale-95 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-blue-600" />
                    <span>Change Image</span>
                  </button>
                  <span className="text-[10px] text-slate-300">Firebase Storage / products path</span>
                </div>
              </div>

              {/* Hidden file input */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="hidden"
                disabled={!canEdit || isSaving}
              />
            </div>

            {/* Direct Image URL mode modal/input */}
            {isUrlMode && (
              <div className="mt-2 p-2 bg-slate-100 rounded-xl flex items-center gap-2 text-xs">
                <input
                  type="url"
                  placeholder="https://images.unsplash.com/..."
                  value={imageUrlInput}
                  onChange={(e) => setImageUrlInput(e.target.value)}
                  className="flex-1 px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
                <button
                  type="button"
                  onClick={handleApplyUrl}
                  className="px-3 py-1.5 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Apply
                </button>
              </div>
            )}
          </div>

          {/* PRODUCT NAME & SKU */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Product Name</label>
              <input
                type="text"
                required
                value={productName}
                disabled={!canEdit || isSaving}
                onChange={(e) => setProductName(e.target.value)}
                className="w-full px-3 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Model / SKU</label>
              <input
                type="text"
                required
                value={model}
                disabled={!canEdit || isSaving}
                onChange={(e) => setModel(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono font-semibold bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900"
              />
            </div>
          </div>

          {/* COST, PROFIT & GST RATE */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Product Cost (₹)
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">₹</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={productCost}
                  disabled={!canEdit || isSaving}
                  onChange={(e) => setProductCost(Math.max(0, Number(e.target.value)))}
                  className="w-full pl-7 pr-3 py-2 text-xs font-bold bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Profit Margin (₹)
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">₹</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={profitAmount}
                  disabled={!canEdit || isSaving}
                  onChange={(e) => setProfitAmount(Math.max(0, Number(e.target.value)))}
                  className="w-full pl-7 pr-3 py-2 text-xs font-bold bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">GST Rate (%)</label>
              <select
                value={gstRate}
                disabled={!canEdit || isSaving}
                onChange={(e) => setGstRate(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 cursor-pointer"
              >
                <option value={18}>18% (Standard on Profit)</option>
                <option value={12}>12% (Telecom)</option>
                <option value={5}>5% (Concessional)</option>
                <option value={0}>0% (Tax Exempt)</option>
              </select>
            </div>
          </div>

          {/* FINAL CUSTOMER PRICE BREAKDOWN */}
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between text-xs">
            <div>
              <div className="text-[10px] text-slate-500 font-medium">Customer Invoicing Rate (App)</div>
              <div className="text-base font-black text-emerald-600 font-mono mt-0.5">
                ₹{pricingResult.finalCustomerPrice.toLocaleString('en-IN')}
                <span className="text-[10px] font-normal text-slate-400 ml-1">all incl.</span>
              </div>
            </div>
            <div className="text-right text-[10px] text-slate-500 space-y-0.5 font-mono">
              <div>Cost: ₹{pricingResult.productCost.toLocaleString('en-IN')} + Profit: ₹{pricingResult.profitAmount.toLocaleString('en-IN')}</div>
              <div>+ GST ({gstRate}% on Profit): ₹{pricingResult.gstAmount.toFixed(2)}</div>
            </div>
          </div>
        </div>

        {/* SAVE BUTTON */}
        <div className="pt-4 border-t border-slate-100">
          <button
            type="submit"
            disabled={!canEdit || isSaving}
            className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer ${
              canEdit && !isSaving
                ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-600/20 active:scale-[0.98]'
                : 'bg-slate-200 text-slate-400 cursor-not-allowed'
            }`}
          >
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-white" />
                <span>{saveStep || 'Saving...'}</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Save {variantType} Changes</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export const CpPlusVariantManagement: React.FC<CpPlusVariantManagementProps> = ({ onBack }) => {
  const { products, updateProduct, addToast } = useAdminData();
  const { isSuperAdmin, hasPermission } = useAuth();
  const canEditProduct = isSuperAdmin || hasPermission('products', 'edit') || hasPermission('products', 'create');

  // Find existing Firestore documents for the 3 CP Plus variants
  const basicProduct = useMemo(() => {
    return products.find(
      (p) =>
        (p.id === 'cpplus-hd-camera-2.4mp-basic' || p.productId === 'cpplus-hd-camera-2.4mp-basic') ||
        (p.brand?.toLowerCase() === 'cp plus' && p.variant === 'Basic')
    );
  }, [products]);

  const micProduct = useMemo(() => {
    return products.find(
      (p) =>
        (p.id === 'cpplus-hd-camera-2.4mp-mic' || p.productId === 'cpplus-hd-camera-2.4mp-mic') ||
        (p.brand?.toLowerCase() === 'cp plus' && p.variant === 'Mic')
    );
  }, [products]);

  const colourProduct = useMemo(() => {
    return products.find(
      (p) =>
        (p.id === 'cpplus-hd-camera-2.4mp-colour-view-mic' || p.productId === 'cpplus-hd-camera-2.4mp-colour-view-mic') ||
        (p.brand?.toLowerCase() === 'cp plus' &&
          (p.variant === 'Colour View + Mic' || p.variant?.toLowerCase().includes('colour')))
    );
  }, [products]);

  const defaultBasicDef = RAW_CP_PLUS_2_4_MP_VARIANTS[0];
  const defaultMicDef = RAW_CP_PLUS_2_4_MP_VARIANTS[1];
  const defaultColourDef = RAW_CP_PLUS_2_4_MP_VARIANTS[2];

  // Handler to update a single variant in Firestore
  const handleSaveVariant = async (
    productId: string,
    updates: Partial<Product>,
    imageFile?: File | null
  ) => {
    await updateProduct(productId, updates, imageFile || undefined);
    addToast(
      'success',
      'Variant Updated Live',
      `${updates.variant || 'CP Plus'} variant updated in Firestore. Android app syncs immediately without APK rebuild.`
    );
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* BREADCRUMBS & NAVIGATION HEADER */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200/90 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            {/* Breadcrumb path */}
            <nav className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 overflow-x-auto no-scrollbar">
              {onBack ? (
                <button
                  type="button"
                  onClick={onBack}
                  className="hover:text-blue-600 transition-colors flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Products</span>
                </button>
              ) : (
                <span>Products</span>
              )}
              <ChevronRight className="w-3 h-3 text-slate-400" />
              <span className="text-slate-700">CCTV</span>
              <ChevronRight className="w-3 h-3 text-slate-400" />
              <span className="text-slate-700">CP Plus</span>
              <ChevronRight className="w-3 h-3 text-slate-400" />
              <span className="text-slate-700">HD Camera</span>
              <ChevronRight className="w-3 h-3 text-slate-400" />
              <span className="text-blue-600 font-bold bg-blue-50 px-2 py-0.5 rounded-lg border border-blue-200/60">
                2.4 MP
              </span>
            </nav>

            <h1 className="text-xl font-black text-slate-900 flex items-center gap-2.5">
              <span>CP Plus 2.4 MP HD Camera — Variant Management</span>
              <span className="px-2.5 py-0.5 text-xs font-bold bg-blue-100 text-blue-800 rounded-full border border-blue-200">
                3 Variants
              </span>
            </h1>

            <p className="text-xs text-slate-500 max-w-2xl">
              Authoritative management of the 3 fixed 2.4 MP camera models streamed to the Customer Android App.
              Updates modify existing Firestore documents directly with zero duplicate records and reflect without APK rebuild.
            </p>
          </div>

          {/* Quick info / sync status badge */}
          <div className="flex items-center gap-3">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer border border-slate-200"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Return to Catalog</span>
              </button>
            )}

            <div className="p-3 bg-blue-50/70 border border-blue-200/80 rounded-2xl flex items-center gap-2.5 text-blue-900 text-xs">
              <Sparkles className="w-4 h-4 text-blue-600 shrink-0" />
              <div className="leading-tight">
                <div className="font-bold">Real-Time Sync Active</div>
                <div className="text-[10px] text-blue-600">Firestore ➔ Android App</div>
              </div>
            </div>
          </div>
        </div>

        {/* METADATA PILLS */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 text-xs text-slate-600">
          <span className="text-[11px] font-bold text-slate-400">Specifications:</span>
          <span className="px-2 py-0.5 bg-slate-100 rounded-md font-mono text-[11px]">Brand: CP Plus</span>
          <span className="px-2 py-0.5 bg-slate-100 rounded-md font-mono text-[11px]">System: HD Coaxial</span>
          <span className="px-2 py-0.5 bg-blue-100 text-blue-800 rounded-md font-mono font-bold text-[11px]">
            Fixed Resolution: 2.4 MP (All 3 Variants)
          </span>
          <span className="px-2 py-0.5 bg-slate-100 rounded-md font-mono text-[11px]">Category: CCTV</span>
          <span className="px-2 py-0.5 bg-slate-100 rounded-md font-mono text-[11px]">Storage: products/ path</span>
        </div>
      </div>

      {/* EXACTLY 3 VARIANT CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* CARD 1: BASIC */}
        <VariantEditorCard
          variantType="Basic"
          defaultDef={defaultBasicDef}
          product={basicProduct}
          canEdit={canEditProduct}
          onSaveVariant={handleSaveVariant}
        />

        {/* CARD 2: MIC */}
        <VariantEditorCard
          variantType="Mic"
          defaultDef={defaultMicDef}
          product={micProduct}
          canEdit={canEditProduct}
          onSaveVariant={handleSaveVariant}
        />

        {/* CARD 3: COLOUR VIEW + MIC */}
        <VariantEditorCard
          variantType="Colour View + Mic"
          defaultDef={defaultColourDef}
          product={colourProduct}
          canEdit={canEditProduct}
          onSaveVariant={handleSaveVariant}
        />
      </div>
    </div>
  );
};
