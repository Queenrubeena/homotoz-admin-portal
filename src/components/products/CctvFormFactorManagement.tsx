import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useAdminData } from '../../context/AdminDataContext';
import { useAuth } from '../../context/AuthContext';
import { Product } from '../../types';
import { 
  RAW_CCTV_FORM_FACTOR_CATALOG, 
  CCTVFormFactorVariantDefinition, 
  CCTVBrandName, 
  CCTVFormFactor 
} from '../../data/cctvCatalogPresets';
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
  Tag,
  Mic,
  Eye,
  Sliders,
  Maximize2
} from 'lucide-react';

interface CctvFormFactorManagementProps {
  initialBrand?: CCTVBrandName;
  onBack?: () => void;
}

interface FormFactorCardProps {
  def: CCTVFormFactorVariantDefinition;
  product?: Product;
  canEdit: boolean;
  onSaveVariant: (
    productId: string,
    updates: Partial<Product>,
    imageFile?: File | null
  ) => Promise<void>;
}

const FormFactorCard: React.FC<FormFactorCardProps> = ({
  def,
  product,
  canEdit,
  onSaveVariant
}) => {
  const currentProduct = product || (def as unknown as Product);
  const effectiveId = currentProduct.id || currentProduct.productId || def.productId;

  // Local state
  const [productName, setProductName] = useState<string>(
    currentProduct.name || currentProduct.productName || def.name
  );
  const [model, setModel] = useState<string>(
    currentProduct.model || currentProduct.sku || def.model
  );
  const [basePrice, setBasePrice] = useState<number>(
    Number(currentProduct.basePrice ?? currentProduct.price ?? def.basePrice)
  );
  const [gstRate, setGstRate] = useState<number>(
    Number(currentProduct.gstRate ?? currentProduct.gstPercent ?? 18)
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
    currentProduct.imageUrl || def.imageUrl || ''
  );
  const [imageUrlInput, setImageUrlInput] = useState<string>('');
  const [isUrlMode, setIsUrlMode] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Feedback & Saving
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Sync state if underlying Firestore product updates from real-time snapshot
  useEffect(() => {
    if (product) {
      setProductName(product.name || product.productName || def.name);
      setModel(product.model || product.sku || def.model);
      setBasePrice(Number(product.basePrice ?? product.price ?? def.basePrice));
      setGstRate(Number(product.gstRate ?? product.gstPercent ?? 18));
      setIsActive(
        product.active !== undefined
          ? product.active
          : product.isActive !== undefined
          ? product.isActive
          : true
      );
      if (!selectedFile && !isUrlMode) {
        setPreviewUrl(product.imageUrl || def.imageUrl || '');
      }
    }
  }, [product, def, selectedFile, isUrlMode]);

  // Derived financial calculation
  const calculatedGst = useMemo(() => Math.round((basePrice * gstRate) / 100), [basePrice, gstRate]);
  const calculatedFinalPrice = useMemo(() => basePrice + calculatedGst, [basePrice, calculatedGst]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (!file.type.startsWith('image/')) {
        setFeedback({ type: 'error', message: 'Only image files (PNG, JPG, WebP) are allowed.' });
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        setFeedback({ type: 'error', message: 'Image must be smaller than 5MB.' });
        return;
      }
      setSelectedFile(file);
      setIsUrlMode(false);
      setImageUrlInput('');
      const reader = new FileReader();
      reader.onload = (ev) => {
        setPreviewUrl(ev.target?.result as string);
      };
      reader.readAsDataURL(file);
      setFeedback(null);
    }
  };

  const handleApplyUrl = () => {
    if (!imageUrlInput.trim()) return;
    try {
      new URL(imageUrlInput.trim());
      setPreviewUrl(imageUrlInput.trim());
      setSelectedFile(null);
      setFeedback({ type: 'success', message: 'Direct image URL applied. Click "Save Changes" to persist.' });
    } catch {
      setFeedback({ type: 'error', message: 'Invalid URL. Please enter a valid http/https image link.' });
    }
  };

  const handleSave = async () => {
    if (!canEdit) {
      setFeedback({ type: 'error', message: 'Only SUPER_ADMIN has permission to modify catalog items.' });
      return;
    }
    if (basePrice <= 0 || isNaN(basePrice)) {
      setFeedback({ type: 'error', message: 'Unit Base Price must be greater than 0.' });
      return;
    }
    if (gstRate < 0 || gstRate > 28) {
      setFeedback({ type: 'error', message: 'GST Rate must be between 0% and 28%.' });
      return;
    }
    if (!productName.trim()) {
      setFeedback({ type: 'error', message: 'Product name cannot be empty.' });
      return;
    }

    setIsSaving(true);
    setFeedback(null);

    try {
      const updates: Partial<Product> = {
        name: productName.trim(),
        productName: productName.trim(),
        model: model.trim(),
        sku: model.trim(),
        basePrice: Number(basePrice),
        price: Number(basePrice),
        gstRate: Number(gstRate),
        gstPercent: Number(gstRate),
        gstAmount: calculatedGst,
        finalPrice: calculatedFinalPrice,
        finalCustomerPrice: calculatedFinalPrice,
        active: isActive,
        isActive: isActive,
        cameraStyle: def.cameraStyle,
        resolution: def.resolution,
        variant: def.variant,
        brand: def.brand,
        updatedAt: new Date().toISOString()
      };

      if (!selectedFile && previewUrl && previewUrl !== currentProduct.imageUrl) {
        updates.imageUrl = previewUrl;
      }

      await onSaveVariant(effectiveId, updates, selectedFile);
      setSelectedFile(null);
      setIsUrlMode(false);
      setImageUrlInput('');
      setFeedback({
        type: 'success',
        message: `${def.cameraStyle} updated successfully! Live in Firestore.`
      });
    } catch (err: any) {
      console.error(`Error saving ${def.cameraStyle}:`, err);
      setFeedback({
        type: 'error',
        message: err?.message || 'Failed to save changes to Firestore. Please try again.'
      });
    } finally {
      setIsSaving(false);
    }
  };

  const isBullet = def.cameraStyle === 'Bullet';

  return (
    <div
      className={`rounded-2xl border-2 transition-all p-4 bg-white shadow-xs flex flex-col justify-between ${
        isBullet
          ? 'border-blue-200/80 hover:border-blue-400'
          : 'border-emerald-200/80 hover:border-emerald-400'
      }`}
    >
      <div className="space-y-3.5">
        {/* Header Badge */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span
              className={`px-2.5 py-1 rounded-lg text-xs font-bold font-mono tracking-wider flex items-center gap-1 ${
                isBullet
                  ? 'bg-blue-100 text-blue-800 border border-blue-300'
                  : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
              }`}
            >
              <Camera className="w-3.5 h-3.5" />
              <span>{def.cameraStyle}</span>
            </span>
            <span className="text-[10px] text-slate-500 font-mono">
              {isBullet ? 'Outdoor/Wall' : 'Indoor/Ceiling'}
            </span>
          </div>

          <label className="flex items-center gap-2 cursor-pointer">
            <span className="text-[10px] text-slate-500 font-semibold">
              {isActive ? 'Active' : 'Inactive'}
            </span>
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              disabled={!canEdit}
              className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-slate-300 cursor-pointer disabled:opacity-50"
            />
          </label>
        </div>

        {/* Product Identity */}
        <div>
          <div className="text-[10px] font-bold uppercase text-slate-400 font-mono tracking-wider">
            {def.brand} • {def.resolution} • {def.variant}
          </div>
          <input
            type="text"
            value={productName}
            onChange={(e) => setProductName(e.target.value)}
            disabled={!canEdit}
            placeholder="Product Display Name"
            className="w-full text-xs font-bold text-slate-900 border-b border-slate-200 hover:border-slate-400 focus:border-blue-500 bg-transparent py-1 focus:outline-none transition-colors"
          />
        </div>

        {/* Image Preview & Controls */}
        <div className="bg-slate-50 rounded-xl p-3 border border-slate-200/80 space-y-2.5">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
            <span className="flex items-center gap-1">
              <ImageIcon className="w-3.5 h-3.5 text-slate-500" />
              <span>{def.cameraStyle} Image</span>
            </span>
            {previewUrl && (
              <span className="text-[10px] text-emerald-600 font-medium">● Preview Ready</span>
            )}
          </div>

          <div className="relative group rounded-xl overflow-hidden border border-slate-300 bg-slate-900 h-32 flex items-center justify-center">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt={`${def.brand} ${def.variant} ${def.cameraStyle}`}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="text-center text-slate-400 p-2">
                <ImageIcon className="w-8 h-8 mx-auto opacity-50 mb-1" />
                <span className="text-[10px]">No image assigned</span>
              </div>
            )}

            {canEdit && (
              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-2.5 py-1.5 bg-white hover:bg-slate-100 text-slate-900 rounded-lg text-[10px] font-bold flex items-center gap-1 shadow-md cursor-pointer transition-all"
                >
                  <Upload className="w-3 h-3 text-blue-600" />
                  <span>Upload File</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsUrlMode(!isUrlMode)}
                  className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-[10px] font-bold flex items-center gap-1 shadow-md cursor-pointer transition-all"
                >
                  <ExternalLink className="w-3 h-3 text-emerald-400" />
                  <span>Set URL</span>
                </button>
              </div>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFileChange}
          />

          {/* Direct URL input accordion */}
          {isUrlMode && (
            <div className="flex gap-1.5 pt-1">
              <input
                type="text"
                value={imageUrlInput}
                onChange={(e) => setImageUrlInput(e.target.value)}
                placeholder="https://images.unsplash.com/..."
                className="flex-1 px-2.5 py-1 text-[11px] border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500 font-mono"
              />
              <button
                type="button"
                onClick={handleApplyUrl}
                className="px-2.5 py-1 bg-slate-900 text-white rounded-lg text-[10px] font-bold hover:bg-slate-800 cursor-pointer"
              >
                Apply
              </button>
            </div>
          )}

          {selectedFile && (
            <div className="text-[10px] text-emerald-700 font-semibold truncate bg-emerald-50 p-1.5 rounded-lg border border-emerald-200">
              Selected: {selectedFile.name} ({(selectedFile.size / 1024).toFixed(1)} KB)
            </div>
          )}
        </div>

        {/* Pricing & SKU Controls */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div>
            <label className="block text-[10px] font-bold text-slate-600 mb-1">
              Base Price (₹)
            </label>
            <div className="relative">
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold font-mono">
                ₹
              </span>
              <input
                type="number"
                min="1"
                step="10"
                value={basePrice}
                onChange={(e) => setBasePrice(Number(e.target.value) || 0)}
                disabled={!canEdit}
                className="w-full pl-6 pr-2 py-1.5 bg-white border border-slate-300 rounded-xl font-mono font-bold text-slate-900 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-600 mb-1">
              GST %
            </label>
            <select
              value={gstRate}
              onChange={(e) => setGstRate(Number(e.target.value))}
              disabled={!canEdit}
              className="w-full px-2 py-1.5 bg-white border border-slate-300 rounded-xl font-mono font-bold text-slate-900 focus:outline-none focus:border-blue-500 text-xs"
            >
              <option value="18">18% (Standard)</option>
              <option value="12">12%</option>
              <option value="28">28%</option>
              <option value="0">0% (Nil)</option>
            </select>
          </div>
        </div>

        {/* Model SKU */}
        <div>
          <label className="block text-[10px] font-bold text-slate-600 mb-1">
            SKU / Model Number
          </label>
          <input
            type="text"
            value={model}
            onChange={(e) => setModel(e.target.value)}
            disabled={!canEdit}
            placeholder="Model/SKU"
            className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-xl font-mono text-slate-700 text-xs focus:outline-none focus:border-blue-500"
          />
        </div>

        {/* Calculated Invoicing Price Bar */}
        <div className="p-2.5 bg-slate-900 text-white rounded-xl flex items-center justify-between text-xs">
          <div>
            <div className="text-[9px] text-slate-400 font-mono">
              Invoicing (Base + {gstRate}% GST)
            </div>
            <div className="text-sm font-black font-mono text-emerald-400">
              ₹{calculatedFinalPrice.toLocaleString('en-IN')}
            </div>
          </div>
          <div className="text-right text-[10px] text-slate-400 font-mono">
            GST: ₹{calculatedGst.toLocaleString('en-IN')}
          </div>
        </div>

        {/* Feedback message */}
        {feedback && (
          <div
            className={`p-2.5 rounded-xl text-[11px] font-medium flex items-center gap-1.5 ${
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
            <span className="leading-tight">{feedback.message}</span>
          </div>
        )}
      </div>

      {/* Action Button */}
      <div className="pt-3 border-t border-slate-100 mt-3">
        <button
          type="button"
          onClick={handleSave}
          disabled={!canEdit || isSaving}
          className={`w-full py-2 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer disabled:cursor-not-allowed ${
            isBullet
              ? 'bg-blue-600 hover:bg-blue-500 disabled:bg-slate-300 text-white'
              : 'bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-300 text-white'
          }`}
        >
          {isSaving ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Saving {def.cameraStyle}...</span>
            </>
          ) : (
            <>
              <Save className="w-3.5 h-3.5" />
              <span>Save {def.cameraStyle}</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export const CctvFormFactorManagement: React.FC<CctvFormFactorManagementProps> = ({
  initialBrand = 'CP Plus',
  onBack
}) => {
  const { products, updateProduct, addToast } = useAdminData();
  const { isSuperAdmin, hasPermission } = useAuth();
  const canEdit = isSuperAdmin || hasPermission('products', 'edit');

  // Filter state
  const [selectedBrand, setSelectedBrand] = useState<CCTVBrandName>(initialBrand);
  const [selectedResolution, setSelectedResolution] = useState<string>('ALL');

  // Set default resolution when brand changes
  useEffect(() => {
    if (selectedBrand === 'CP Plus') {
      setSelectedResolution('2.4 MP');
    } else if (selectedBrand === 'Proteq') {
      setSelectedResolution('3 MP');
    } else if (selectedBrand === 'Hikvision') {
      setSelectedResolution('2 MP');
    }
  }, [selectedBrand]);

  // Save handler for a specific variant & form factor
  const handleSaveVariant = async (
    productId: string,
    updates: Partial<Product>,
    imageFile?: File | null
  ) => {
    let finalImageUrl = updates.imageUrl;

    if (imageFile) {
      try {
        await updateProduct(productId, updates, imageFile);
        addToast(
          'success',
          'Variant Form Factor Updated',
          `${updates.name || productId} saved to Firestore.`
        );
        return;
      } catch (uploadErr: any) {
        console.warn('Firebase Storage direct upload notice:', uploadErr);
        // If storage upload fails, fallback to Data URL
        const dataUrl = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = (e) => resolve(e.target?.result as string);
          reader.readAsDataURL(imageFile);
        });
        updates.imageUrl = dataUrl;
      }
    }

    await updateProduct(productId, updates);
    addToast(
      'success',
      'Variant Form Factor Updated',
      `${updates.name || productId} saved to Firestore.`
    );
  };

  // Filter definitions for the selected brand
  const brandDefinitions = useMemo(() => {
    return RAW_CCTV_FORM_FACTOR_CATALOG.filter((d) => d.brand === selectedBrand);
  }, [selectedBrand]);

  // Distinct resolutions available for selected brand
  const availableResolutions = useMemo(() => {
    const set = new Set<string>();
    brandDefinitions.forEach((d) => set.add(d.resolution));
    return Array.from(set);
  }, [brandDefinitions]);

  // Group definitions by (Resolution -> Variant)
  // Each group will have exactly TWO definitions: Bullet and Dome
  interface VariantGroup {
    resolution: string;
    variant: string;
    bulletDef?: CCTVFormFactorVariantDefinition;
    domeDef?: CCTVFormFactorVariantDefinition;
  }

  const variantGroups = useMemo(() => {
    const map = new Map<string, VariantGroup>();

    brandDefinitions.forEach((def) => {
      if (selectedResolution !== 'ALL' && def.resolution !== selectedResolution) {
        return;
      }
      const key = `${def.resolution}__${def.variant}`;
      if (!map.has(key)) {
        map.set(key, {
          resolution: def.resolution,
          variant: def.variant
        });
      }
      const group = map.get(key)!;
      if (def.cameraStyle === 'Bullet') {
        group.bulletDef = def;
      } else if (def.cameraStyle === 'Dome') {
        group.domeDef = def;
      }
    });

    return Array.from(map.values());
  }, [brandDefinitions, selectedResolution]);

  // Helper to find live Firestore product for a definition
  const findProductForDef = (def: CCTVFormFactorVariantDefinition): Product | undefined => {
    return products.find((p) => {
      if (p.id === def.productId || p.productId === def.productId) return true;
      if (def.legacyAliasIds && def.legacyAliasIds.some((alias) => p.id === alias || p.productId === alias)) {
        return true;
      }
      // Also match by attributes if ID differed
      return (
        p.brand?.toLowerCase() === def.brand.toLowerCase() &&
        p.resolution === def.resolution &&
        p.variant === def.variant &&
        p.cameraStyle?.toLowerCase() === def.cameraStyle.toLowerCase()
      );
    });
  };

  return (
    <div className="space-y-5 animate-fadeIn">
      {/* Top Banner & Breadcrumb */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-blue-950 p-5 rounded-2xl border border-slate-700/80 shadow-lg text-white">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-mono text-blue-300">
              {onBack && (
                <button
                  type="button"
                  onClick={onBack}
                  className="flex items-center gap-1 hover:text-white transition-colors cursor-pointer mr-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
              )}
              <span>Products</span>
              <ChevronRight className="w-3 h-3 text-slate-500" />
              <span>CCTV</span>
              <ChevronRight className="w-3 h-3 text-slate-500" />
              <span className="text-white font-bold">{selectedBrand}</span>
              <ChevronRight className="w-3 h-3 text-slate-500" />
              <span>HD Camera</span>
              <ChevronRight className="w-3 h-3 text-slate-500" />
              <span className="text-emerald-400 font-bold">Bullet & Dome Form Factors</span>
            </div>

            <h1 className="text-lg md:text-xl font-black text-white flex items-center gap-2">
              <Camera className="w-5 h-5 text-blue-400" />
              <span>CCTV Catalog Management: Bullet & Dome Support</span>
            </h1>

            <p className="text-xs text-slate-300 max-w-3xl leading-relaxed">
              Manage distinct images, prices, and SKUs for both <strong>Bullet</strong> and <strong>Dome</strong> form factors across Proteq, CP Plus, and Hikvision. Changes stream directly to Firestore and update the Android Customer App in real time without APK rebuilds.
            </p>
          </div>

          <div className="flex items-center gap-2 bg-slate-950/70 px-3 py-2 rounded-xl border border-slate-700/80 shrink-0">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <div className="text-xs font-mono">
              <span className="text-slate-400">Catalog Engine: </span>
              <span className="text-emerald-400 font-bold">Live Firestore /products</span>
            </div>
          </div>
        </div>

        {/* Brand Selector Tabs */}
        <div className="mt-5 pt-4 border-t border-slate-700/60 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono mr-1">
              Select Brand:
            </span>
            {(['CP Plus', 'Proteq', 'Hikvision'] as CCTVBrandName[]).map((brand) => (
              <button
                key={brand}
                type="button"
                onClick={() => setSelectedBrand(brand)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  selectedBrand === brand
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <span>{brand}</span>
                {brand === 'CP Plus' && (
                  <span className="text-[10px] bg-blue-900/80 text-blue-200 px-1.5 rounded font-mono">
                    2.4 MP
                  </span>
                )}
                {brand === 'Proteq' && (
                  <span className="text-[10px] bg-slate-700 text-slate-200 px-1.5 rounded font-mono">
                    3 MP
                  </span>
                )}
                {brand === 'Hikvision' && (
                  <span className="text-[10px] bg-slate-700 text-slate-200 px-1.5 rounded font-mono">
                    2 & 5 MP
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Resolution Selector for Brand (Hikvision has 2MP and 5MP) */}
          {availableResolutions.length > 1 && (
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-slate-400 font-mono">Resolution:</span>
              <button
                type="button"
                onClick={() => setSelectedResolution('ALL')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  selectedResolution === 'ALL'
                    ? 'bg-white text-slate-900'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                All
              </button>
              {availableResolutions.map((res) => (
                <button
                  key={res}
                  type="button"
                  onClick={() => setSelectedResolution(res)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    selectedResolution === res
                      ? 'bg-blue-500 text-white shadow-xs'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {res}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Instruction Note */}
      <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl flex items-center justify-between text-xs text-blue-900">
        <div className="flex items-center gap-2">
          <Shield className="w-4 h-4 text-blue-600 shrink-0" />
          <span>
            <strong>Data Isolation Rule:</strong> Modifying the <strong>Dome</strong> form factor image or price will NOT affect the <strong>Bullet</strong> document, and vice versa. Each has a stable, independent Firestore document ID.
          </span>
        </div>
        <span className="font-mono text-[11px] text-blue-700 bg-blue-100 px-2 py-0.5 rounded-md shrink-0">
          merge: true safe
        </span>
      </div>

      {/* Variant Sections */}
      <div className="space-y-6">
        {variantGroups.map((group) => {
          const groupKey = `${group.resolution} - ${group.variant}`;
          return (
            <div
              key={groupKey}
              className="bg-slate-50/70 border border-slate-200 rounded-2xl p-5 space-y-4 shadow-xs"
            >
              {/* Variant Group Header */}
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-slate-900 text-white rounded-xl">
                    {group.variant.includes('Mic') ? (
                      <Mic className="w-4 h-4 text-purple-400" />
                    ) : group.variant.includes('Colour') ? (
                      <Sparkles className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <Camera className="w-4 h-4 text-blue-400" />
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="font-black text-slate-900 text-sm md:text-base">
                        {selectedBrand} {group.resolution} — {group.variant}
                      </h2>
                      <span className="text-[10px] font-mono font-bold bg-slate-200 text-slate-800 px-2 py-0.5 rounded-full">
                        {group.resolution}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Configure separate pricing, photos, and SKUs for Bullet (Outdoor) and Dome (Indoor) form factors.
                    </p>
                  </div>
                </div>

                <div className="hidden sm:flex items-center gap-1.5 text-[10px] text-slate-500 font-mono">
                  <span className="px-2 py-1 bg-white border border-slate-200 rounded-md">
                    2 Form Factors
                  </span>
                </div>
              </div>

              {/* Side-by-Side Grid: Bullet & Dome */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* 1. Bullet Card */}
                {group.bulletDef && (
                  <FormFactorCard
                    def={group.bulletDef}
                    product={findProductForDef(group.bulletDef)}
                    canEdit={canEdit}
                    onSaveVariant={handleSaveVariant}
                  />
                )}

                {/* 2. Dome Card */}
                {group.domeDef && (
                  <FormFactorCard
                    def={group.domeDef}
                    product={findProductForDef(group.domeDef)}
                    canEdit={canEdit}
                    onSaveVariant={handleSaveVariant}
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
