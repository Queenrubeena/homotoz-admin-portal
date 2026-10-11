import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useAdminData } from '../../context/AdminDataContext';
import { useAuth } from '../../context/AuthContext';
import { Product, CCTVCameraType } from '../../types';
import { calculateCostProfitPricing, getInitialCostAndProfit, CostProfitPricing } from '../../utils/pricingUtils';
import { 
  RAW_CCTV_FORM_FACTOR_CATALOG,
  RAW_IP_CAMERA_CATALOG,
  RAW_WIFI_CAMERA_CATALOG,
  RAW_PTZ_CAMERA_CATALOG,
  ALL_CCTV_CAMERA_CATALOG,
  CCTVFormFactorVariantDefinition, 
  CCTVBrandName, 
  CCTVFormFactor 
} from '../../data/cctvCatalogPresets';
import {
  Camera,
  Network,
  Wifi,
  Compass,
  CheckCircle2,
  AlertCircle,
  Upload,
  Image as ImageIcon,
  Sparkles,
  ArrowLeft,
  Loader2,
  Save,
  Check,
  Shield,
  Layers,
  ChevronRight,
  ExternalLink,
  Tag,
  Mic,
  Eye,
  Sliders,
  Maximize2,
  Edit2,
  DollarSign,
  HardDrive,
  Cable,
  Zap,
  Box,
  Server,
  Wrench,
  Tv,
  Package,
  X
} from 'lucide-react';
import {
  isRecorderProduct,
  getRecorderBrand,
  classifyRecorderType,
  extractRecorderChannels
} from '../../utils/recorderClassifier';

export type CCTVTabType = 'HD' | 'IP' | 'WiFi' | 'PTZ';

interface CctvFormFactorManagementProps {
  initialTab?: CCTVTabType;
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
    imageFile?: File | null,
    defFallback?: CCTVFormFactorVariantDefinition
  ) => Promise<void>;
}

export const FormFactorCard: React.FC<FormFactorCardProps> = ({
  def,
  product,
  canEdit,
  onSaveVariant
}) => {
  const currentProduct = product || (def as unknown as Product);
  const effectiveId = currentProduct.id || currentProduct.productId || def.productId;

  // Local form state
  const [productName, setProductName] = useState<string>(
    currentProduct.name || currentProduct.productName || def.name
  );
  const [model, setModel] = useState<string>(
    currentProduct.model || currentProduct.sku || def.model
  );
  const [resolution, setResolution] = useState<string>(
    currentProduct.resolution || def.resolution || '2 MP'
  );
  const [variantName, setVariantName] = useState<string>(
    currentProduct.variant || def.variant || ''
  );
  const [formFactorStyle, setFormFactorStyle] = useState<string>(
    currentProduct.cameraStyle || def.cameraStyle || 'Bullet'
  );
  const initialPricing = useMemo(() => {
    return getInitialCostAndProfit(currentProduct, {
      cost: (def as any).productCost,
      profit: (def as any).profitAmount,
      basePrice: def.basePrice
    });
  }, [currentProduct, def]);

  const [productCost, setProductCost] = useState<number>(initialPricing.productCost);
  const [profitAmount, setProfitAmount] = useState<number>(initialPricing.profitAmount);
  const [gstRate, setGstRate] = useState<number>(initialPricing.gstRate);
  const [isActive, setIsActive] = useState<boolean>(
    currentProduct.active !== undefined
      ? currentProduct.active
      : currentProduct.isActive !== undefined
      ? currentProduct.isActive
      : true
  );

  // Edit Mode toggle
  const [isEditingMode, setIsEditingMode] = useState<boolean>(false);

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

  // Dynamic Cost + Profit Pricing Calculation (GST calculated ONLY on Profit, NOT on Cost)
  const pricingResult = useMemo(() => {
    return calculateCostProfitPricing(productCost, profitAmount, gstRate);
  }, [productCost, profitAmount, gstRate]);

  // Sync state when underlying Firestore product updates from real-time snapshot
  useEffect(() => {
    if (product) {
      setProductName(product.name || product.productName || def.name);
      setModel(product.model || product.sku || def.model);
      setResolution(product.resolution || def.resolution || '2 MP');
      setVariantName(product.variant || def.variant || '');
      setFormFactorStyle(product.cameraStyle || def.cameraStyle || 'Bullet');
      const pricing = getInitialCostAndProfit(product, {
        cost: (def as any).productCost,
        profit: (def as any).profitAmount,
        basePrice: def.basePrice
      });
      setProductCost(pricing.productCost);
      setProfitAmount(pricing.profitAmount);
      setGstRate(pricing.gstRate);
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
    if (productCost < 0 || isNaN(productCost)) {
      setFeedback({ type: 'error', message: 'Product Cost cannot be negative.' });
      return;
    }
    if (profitAmount < 0 || isNaN(profitAmount)) {
      setFeedback({ type: 'error', message: 'Profit cannot be negative.' });
      return;
    }
    if (gstRate < 0 || gstRate > 100) {
      setFeedback({ type: 'error', message: 'GST Rate must be a valid percentage (e.g. 18%).' });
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
        productCost: pricingResult.productCost,
        profitAmount: pricingResult.profitAmount,
        gstRate: pricingResult.gstRate,
        gstPercent: pricingResult.gstRate,
        gstAmount: pricingResult.gstAmount,
        finalCustomerPrice: pricingResult.finalCustomerPrice,
        finalPrice: pricingResult.finalCustomerPrice,
        price: pricingResult.finalCustomerPrice,
        basePrice: pricingResult.productCost + pricingResult.profitAmount,
        active: isActive,
        isActive: isActive,
        cameraStyle: formFactorStyle,
        resolution: resolution.trim(),
        variant: variantName.trim(),
        brand: def.brand,
        productType: def.cameraType,
        cameraType: def.cameraType,
        subCategory: def.cameraType,
        updatedAt: new Date().toISOString()
      };

      if (!selectedFile && previewUrl && previewUrl !== currentProduct.imageUrl) {
        updates.imageUrl = previewUrl;
      }

      await onSaveVariant(effectiveId, updates, selectedFile, def);
      setSelectedFile(null);
      setIsUrlMode(false);
      setImageUrlInput('');
      setFeedback({
        type: 'success',
        message: `${def.cameraType || 'Camera'} (${formFactorStyle || def.cameraStyle}) updated successfully! Live in Firestore.`
      });
      setIsEditingMode(false);
    } catch (err: any) {
      console.error(`Error saving ${def.name}:`, err);
      setFeedback({
        type: 'error',
        message: err?.message || 'Failed to save changes to Firestore. Please try again.'
      });
    } finally {
      setIsSaving(false);
    }
  };

  const isBullet = formFactorStyle.toLowerCase().includes('bullet');
  const isDome = formFactorStyle.toLowerCase().includes('dome');
  const isPanTilt = formFactorStyle.toLowerCase().includes('tilt') || formFactorStyle.toLowerCase().includes('pt');
  const isPtz = formFactorStyle.toLowerCase().includes('speed') || formFactorStyle.toLowerCase().includes('ptz') || def.cameraType === 'PTZ Camera';

  const badgeColor = isBullet
    ? 'bg-blue-100 text-blue-800 border-blue-300'
    : isDome
    ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
    : isPanTilt
    ? 'bg-purple-100 text-purple-800 border-purple-300'
    : 'bg-amber-100 text-amber-800 border-amber-300';

  const cardBorderColor = isBullet
    ? 'border-blue-200/80 hover:border-blue-400'
    : isDome
    ? 'border-emerald-200/80 hover:border-emerald-400'
    : isPanTilt
    ? 'border-purple-200/80 hover:border-purple-400'
    : 'border-amber-200/80 hover:border-amber-400';

  return (
    <div
      className={`rounded-2xl border-2 transition-all p-4.5 bg-white shadow-xs flex flex-col justify-between ${cardBorderColor}`}
    >
      <div className="space-y-3.5">
        {/* Header Badge & Edit Toggle */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span
              className={`px-2.5 py-1 rounded-lg text-xs font-bold font-mono tracking-wider flex items-center gap-1 border ${badgeColor}`}
            >
              {isPtz ? (
                <Compass className="w-3.5 h-3.5" />
              ) : isPanTilt ? (
                <Wifi className="w-3.5 h-3.5" />
              ) : isBullet ? (
                <Camera className="w-3.5 h-3.5" />
              ) : (
                <VideoIcon className="w-3.5 h-3.5" />
              )}
              <span>{formFactorStyle || def.cameraStyle}</span>
            </span>

            <span className="text-[10px] text-slate-500 font-mono">
              {def.cameraType}
            </span>

            <span className="text-[10px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-mono font-bold">
              {resolution}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsEditingMode(!isEditingMode)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer border ${
                isEditingMode
                  ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
              }`}
              title="Toggle Edit Controls"
            >
              <Edit2 className="w-3 h-3" />
              <span>{isEditingMode ? 'Editing' : 'Edit'}</span>
            </button>

            <label className="flex items-center gap-1.5 cursor-pointer ml-1">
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
        </div>

        {/* Product Identity */}
        <div>
          <div className="flex items-center justify-between text-[10px] font-bold uppercase text-slate-400 font-mono tracking-wider">
            <span>{def.brand} • {resolution} • {variantName || def.variant}</span>
            <span className="text-slate-400">ID: {effectiveId}</span>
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

        {/* Current Image & Upload Controls */}
        <div className="bg-slate-50 rounded-xl p-3 border border-slate-200/80 space-y-2.5">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
            <span className="flex items-center gap-1">
              <ImageIcon className="w-3.5 h-3.5 text-slate-500" />
              <span>Current Product Image</span>
            </span>
            {previewUrl && (
              <span className="text-[10px] text-emerald-600 font-medium">● Preview Ready</span>
            )}
          </div>

          <div className="relative group rounded-xl overflow-hidden border border-slate-300 bg-slate-900 h-36 flex items-center justify-center">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt={`${def.brand} ${def.variant} ${formFactorStyle}`}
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
              <div className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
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

          {/* Action buttons below image for touch / direct access */}
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex-1 py-1.5 px-2 bg-white hover:bg-blue-50 text-blue-700 border border-blue-200 rounded-lg text-[10px] font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer"
            >
              <Upload className="w-3 h-3 text-blue-600" />
              <span>Change Image</span>
            </button>
            <button
              type="button"
              onClick={() => setIsUrlMode(!isUrlMode)}
              className="py-1.5 px-2.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-[10px] font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
            >
              <ExternalLink className="w-3 h-3 text-slate-500" />
              <span>{isUrlMode ? 'Close URL' : 'Image URL'}</span>
            </button>
          </div>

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

        {/* Pricing Controls: Cost + Profit Based (GST calculated ONLY on Profit) */}
        <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80 space-y-2.5">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
            <span className="flex items-center gap-1">
              <DollarSign className="w-3.5 h-3.5 text-blue-600" />
              <span>Cost & Profit Pricing</span>
            </span>
            <span className="text-[10px] text-indigo-700 font-mono font-semibold bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
              GST 18% on Profit Only
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 text-xs">
            {/* Product Cost */}
            <div>
              <label className="block text-[10px] font-bold text-slate-700 mb-1">
                Product Cost (₹) <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold font-mono text-xs">
                  ₹
                </span>
                <input
                  type="number"
                  min="0"
                  step="10"
                  value={productCost}
                  onChange={(e) => setProductCost(Math.max(0, Number(e.target.value) || 0))}
                  disabled={!canEdit}
                  placeholder="950"
                  className="w-full pl-6 pr-2 py-1.5 bg-white border border-slate-300 rounded-xl font-mono font-bold text-slate-900 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-xs"
                />
              </div>
            </div>

            {/* Profit */}
            <div>
              <label className="block text-[10px] font-bold text-slate-700 mb-1">
                Profit (₹) <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold font-mono text-xs">
                  ₹
                </span>
                <input
                  type="number"
                  min="0"
                  step="10"
                  value={profitAmount}
                  onChange={(e) => setProfitAmount(Math.max(0, Number(e.target.value) || 0))}
                  disabled={!canEdit}
                  placeholder="350"
                  className="w-full pl-6 pr-2 py-1.5 bg-white border border-slate-300 rounded-xl font-mono font-bold text-slate-900 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-xs"
                />
              </div>
            </div>

            {/* GST Rate */}
            <div>
              <label className="block text-[10px] font-bold text-slate-700 mb-1">
                GST Rate (%)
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
                <option value="0">0%</option>
              </select>
            </div>
          </div>

          {/* Auto-Calculated GST Amount & Final Customer Price Display */}
          <div className="p-3 bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white rounded-xl space-y-1.5 shadow-sm">
            <div className="flex items-center justify-between text-xs">
              <div className="text-[10px] text-blue-300 font-mono flex items-center gap-1.5">
                <span>GST ({gstRate}% on Profit ₹{profitAmount.toLocaleString('en-IN')}):</span>
                <span className="font-bold text-amber-400 bg-amber-400/10 px-1.5 py-0.5 rounded border border-amber-400/20">
                  ₹{pricingResult.gstAmount.toFixed(2)}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[9px] uppercase tracking-wider text-slate-400 font-bold font-mono">
                  Final Customer Price
                </span>
              </div>
            </div>

            <div className="flex items-baseline justify-between border-t border-slate-800 pt-1.5">
              <div className="text-[10px] font-mono text-slate-300">
                ₹{productCost.toLocaleString('en-IN')} (Cost) + ₹{profitAmount.toLocaleString('en-IN')} (Profit) + ₹{pricingResult.gstAmount.toFixed(2)} (GST)
              </div>
              <div className="text-base font-black font-mono text-emerald-400">
                ₹{pricingResult.finalCustomerPrice.toLocaleString('en-IN')}
              </div>
            </div>
          </div>
        </div>

        {/* Model SKU & Form Factor Spec */}
        <div className="grid grid-cols-2 gap-2 text-xs">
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

          <div>
            <label className="block text-[10px] font-bold text-slate-600 mb-1">
              Form Factor
            </label>
            <input
              type="text"
              value={formFactorStyle}
              onChange={(e) => setFormFactorStyle(e.target.value)}
              disabled={!canEdit}
              placeholder="e.g. Bullet / Dome / Speed Dome"
              className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-xl font-mono text-slate-700 text-xs focus:outline-none focus:border-blue-500"
            />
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

      {/* Save Changes Button */}
      <div className="pt-3 border-t border-slate-100 mt-3">
        <button
          type="button"
          onClick={handleSave}
          disabled={!canEdit || isSaving}
          className={`w-full py-2.5 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer disabled:cursor-not-allowed ${
            isBullet
              ? 'bg-blue-600 hover:bg-blue-500 disabled:bg-slate-300 text-white'
              : isDome
              ? 'bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-300 text-white'
              : isPanTilt
              ? 'bg-purple-600 hover:bg-purple-500 disabled:bg-slate-300 text-white'
              : 'bg-amber-600 hover:bg-amber-500 disabled:bg-slate-300 text-white'
          }`}
        >
          {isSaving ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Saving Changes...</span>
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
  );
};

// Fallback VideoIcon
const VideoIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
  </svg>
);

// Helper to deduplicate products by ID
const deduplicateProducts = (items: Product[]): Product[] => {
  const seen = new Set<string>();
  const out: Product[] = [];
  for (const item of items) {
    const key = item.id || item.productId;
    if (key && !seen.has(key)) {
      seen.add(key);
      out.push(item);
    }
  }
  return out;
};

// Storage / HDD detection
const isStorageProduct = (p: Product): boolean => {
  if (!p) return false;
  const itemType = String(p.itemType || '').toUpperCase();
  const cat = String(p.category || p.categoryName || '').toUpperCase();
  const id = String(p.id || p.productId || '').toLowerCase();
  const name = String(p.name || p.productName || '').toLowerCase();

  if (isRecorderProduct(p)) return false;
  if (itemType === 'CAMERA' || (p.productType && String(p.productType).toLowerCase().includes('camera'))) return false;

  return (
    itemType === 'STORAGE' ||
    cat === 'STORAGE' ||
    id.includes('hdd') ||
    name.includes('hard disk') ||
    name.includes('surveillance hdd') ||
    name.includes('skyhawk') ||
    name.includes('purple') ||
    name.includes('refurbished hdd')
  );
};

// Cable detection
const isCableProduct = (p: Product): boolean => {
  if (!p) return false;
  const itemType = String(p.itemType || '').toUpperCase();
  const cat = String(p.category || p.categoryName || '').toUpperCase();
  const id = String(p.id || p.productId || '').toLowerCase();
  const name = String(p.name || p.productName || '').toLowerCase();

  if (itemType === 'CONNECTOR' || itemType === 'RACK' || itemType === 'CAMERA' || itemType === 'STORAGE') return false;
  if (name.includes('connector') || name.includes('rack') || name.includes('camera') || name.includes('pvc box')) return false;

  return (
    itemType === 'CABLE' ||
    itemType === 'WIRE' ||
    cat === 'CABLE' ||
    cat === 'WIRE' ||
    id.includes('cable') ||
    id.includes('wire') ||
    name.includes('3+1') ||
    name.includes('cat6') ||
    name.includes('coaxial')
  );
};

// Connector or PVC Box detection
const isConnectorOrBoxProduct = (p: Product): boolean => {
  if (!p) return false;
  const itemType = String(p.itemType || '').toUpperCase();
  const id = String(p.id || p.productId || '').toLowerCase();
  const name = String(p.name || p.productName || '').toLowerCase();

  if (itemType === 'CABLE' || itemType === 'WIRE' || itemType === 'RACK' || itemType === 'CAMERA' || itemType === 'STORAGE') return false;

  return (
    itemType === 'CONNECTOR' ||
    itemType === 'PVC_BOX' ||
    id.includes('connector') ||
    id.includes('pvc-box') ||
    id.includes('pvc_box') ||
    id.includes('bnc') ||
    name.includes('bnc connector') ||
    name.includes('dc connector') ||
    name.includes('pvc box') ||
    name.includes('junction box')
  );
};

// PoE Network Switch detection
const isPoeProduct = (p: Product): boolean => {
  if (!p) return false;
  const id = String(p.id || p.productId || '').toLowerCase();
  const name = String(p.name || p.productName || '').toLowerCase();
  const type = String(p.productType || p.subCategory || '').toLowerCase();
  return id.includes('poe') || name.includes('poe') || type.includes('poe');
};

// Power Supply / SMPS / PoE detection
const isPowerSupplyProduct = (p: Product): boolean => {
  if (!p) return false;
  const itemType = String(p.itemType || '').toUpperCase();
  const id = String(p.id || p.productId || '').toLowerCase();
  const name = String(p.name || p.productName || '').toLowerCase();
  const type = String(p.productType || p.subCategory || '').toLowerCase();

  if (itemType === 'CAMERA' || itemType === 'RACK' || itemType === 'CABLE' || itemType === 'STORAGE') return false;

  return (
    itemType === 'POWER_SUPPLY' ||
    id.includes('smps') ||
    id.includes('power-supply') ||
    id.includes('poe') ||
    name.includes('smps') ||
    name.includes('power supply') ||
    name.includes('poe switch') ||
    name.includes('poe') ||
    type.includes('poe') ||
    name.includes('power adapter')
  );
};

// Equipment Rack detection
const isRackProduct = (p: Product): boolean => {
  if (!p) return false;
  const itemType = String(p.itemType || '').toUpperCase();
  const id = String(p.id || p.productId || '').toLowerCase();
  const name = String(p.name || p.productName || '').toLowerCase();

  if (itemType === 'CAMERA' || itemType === 'STORAGE') return false;

  return (
    itemType === 'RACK' ||
    id.includes('rack') ||
    name.includes('rack 2u') ||
    name.includes('rack 4u') ||
    name.includes('rack 6u') ||
    name.includes('server rack') ||
    name.includes('dvr rack')
  );
};

// Installation charge detection
const isInstallationProduct = (p: Product): boolean => {
  if (!p) return false;
  const itemType = String(p.itemType || '').toUpperCase();
  const id = String(p.id || p.productId || '').toLowerCase();
  const name = String(p.name || p.productName || '').toLowerCase();

  return (
    itemType === 'INSTALLATION' ||
    id.includes('installation') ||
    name.includes('installation charge') ||
    name.includes('installation service')
  );
};

interface AccessoryProductCardProps {
  product: Product;
  categoryLabel: string;
  categoryIcon: React.ReactNode;
  canEdit: boolean;
  onSave: (
    productId: string,
    updates: Partial<Product>,
    imageFile?: File | null
  ) => Promise<void>;
}

export const AccessoryProductCard: React.FC<AccessoryProductCardProps> = ({
  product,
  categoryLabel,
  categoryIcon,
  canEdit,
  onSave
}) => {
  const effectiveId = product.id || product.productId;

  // Local form state
  const [productName, setProductName] = useState<string>(
    product.name || product.productName || ''
  );
  const [model, setModel] = useState<string>(
    product.model || product.sku || ''
  );
  const initialPricing = useMemo(() => {
    return getInitialCostAndProfit(product, {
      cost: product.productCost,
      profit: product.profitAmount,
      basePrice: product.basePrice || product.price || 0
    });
  }, [product]);

  const [productCost, setProductCost] = useState<number>(initialPricing.productCost);
  const [profitAmount, setProfitAmount] = useState<number>(initialPricing.profitAmount);
  const [gstRate, setGstRate] = useState<number>(initialPricing.gstRate);
  const [isActive, setIsActive] = useState<boolean>(
    product.active !== undefined
      ? product.active
      : product.isActive !== undefined
      ? product.isActive
      : true
  );

  // Edit Mode toggle
  const [isEditingMode, setIsEditingMode] = useState<boolean>(false);

  // Image handling
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>(product.imageUrl || '');
  const [imageUrlInput, setImageUrlInput] = useState<string>('');
  const [isUrlMode, setIsUrlMode] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Feedback & Saving
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Live Cost + Profit Pricing Calculation (GST calculated ONLY on Profit, NOT on Cost)
  const pricingResult = useMemo(() => {
    return calculateCostProfitPricing(productCost, profitAmount, gstRate);
  }, [productCost, profitAmount, gstRate]);

  // Sync state when underlying Firestore product updates
  useEffect(() => {
    if (product) {
      setProductName(product.name || product.productName || '');
      setModel(product.model || product.sku || '');
      const pricing = getInitialCostAndProfit(product, {
        cost: product.productCost,
        profit: product.profitAmount,
        basePrice: product.basePrice || product.price || 0
      });
      setProductCost(pricing.productCost);
      setProfitAmount(pricing.profitAmount);
      setGstRate(pricing.gstRate);
      setIsActive(
        product.active !== undefined
          ? product.active
          : product.isActive !== undefined
          ? product.isActive
          : true
      );
      if (!selectedFile && !isUrlMode) {
        setPreviewUrl(product.imageUrl || '');
      }
    }
  }, [product, selectedFile, isUrlMode]);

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
    if (productCost < 0 || isNaN(productCost)) {
      setFeedback({ type: 'error', message: 'Product Cost cannot be negative.' });
      return;
    }
    if (profitAmount < 0 || isNaN(profitAmount)) {
      setFeedback({ type: 'error', message: 'Profit cannot be negative.' });
      return;
    }
    if (gstRate < 0 || gstRate > 100) {
      setFeedback({ type: 'error', message: 'GST Rate must be a valid percentage.' });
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
        productCost: pricingResult.productCost,
        profitAmount: pricingResult.profitAmount,
        gstRate: pricingResult.gstRate,
        gstPercent: pricingResult.gstRate,
        gstAmount: pricingResult.gstAmount,
        finalCustomerPrice: pricingResult.finalCustomerPrice,
        finalPrice: pricingResult.finalCustomerPrice,
        price: pricingResult.finalCustomerPrice,
        basePrice: pricingResult.productCost + pricingResult.profitAmount,
        active: isActive,
        isActive: isActive,
        updatedAt: new Date().toISOString()
      };

      if (!selectedFile && previewUrl && previewUrl !== product.imageUrl) {
        updates.imageUrl = previewUrl;
      }

      await onSave(effectiveId, updates, selectedFile);
      setSelectedFile(null);
      setIsUrlMode(false);
      setImageUrlInput('');
      setFeedback({
        type: 'success',
        message: `${productName} updated successfully in Firestore!`
      });
      setIsEditingMode(false);
    } catch (err: any) {
      console.error(`Error saving ${productName}:`, err);
      setFeedback({
        type: 'error',
        message: err?.message || 'Failed to save changes to Firestore. Please try again.'
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="bg-white border-2 border-slate-200/90 hover:border-slate-300 rounded-2xl p-4 shadow-xs transition-all flex flex-col justify-between">
      <div className="space-y-3">
        {/* Top Header Row */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold font-mono tracking-wider flex items-center gap-1 bg-slate-100 text-slate-700 border border-slate-200">
              {categoryIcon}
              <span>{categoryLabel}</span>
            </span>
            {product.brand && (
              <span className="text-[10px] font-semibold bg-blue-50 text-blue-700 px-2 py-0.5 rounded border border-blue-200 font-mono">
                {product.brand}
              </span>
            )}
            {product.unitType && (
              <span className="text-[9px] font-mono text-slate-500 bg-slate-50 px-1.5 py-0.5 rounded border border-slate-200">
                {product.unitType}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsEditingMode(!isEditingMode)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer border ${
                isEditingMode
                  ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
              }`}
              title="Toggle Edit Controls"
            >
              <Edit2 className="w-3 h-3" />
              <span>{isEditingMode ? 'Close' : 'Edit'}</span>
            </button>

            <label className="flex items-center gap-1.5 cursor-pointer ml-1">
              <span className={`text-[10px] font-semibold ${isActive ? 'text-emerald-600' : 'text-slate-400'}`}>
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
        </div>

        {/* Compact View when NOT in editing mode */}
        {!isEditingMode ? (
          <div className="flex items-center gap-3 pt-1">
            {/* Image Thumbnail */}
            <div className="w-18 h-18 rounded-xl bg-slate-900 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center relative group">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt={productName}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="p-2 text-center text-slate-500">
                  <ImageIcon className="w-6 h-6 mx-auto opacity-40 mb-0.5" />
                  <span className="text-[8px] font-mono">No Image</span>
                </div>
              )}
            </div>

            {/* Info and Price */}
            <div className="flex-1 min-w-0 space-y-1">
              <h3 className="font-bold text-xs text-slate-900 leading-snug line-clamp-2" title={productName}>
                {productName}
              </h3>
              <div className="text-[10px] font-mono text-slate-400 truncate">
                {model ? `SKU: ${model}` : `ID: ${effectiveId}`}
              </div>

              <div className="pt-0.5">
                <div className="text-base font-black font-mono text-emerald-600">
                  ₹{pricingResult.finalCustomerPrice.toLocaleString('en-IN')}
                </div>
                <div className="text-[9px] font-mono text-slate-500">
                  ₹{productCost} cost + ₹{profitAmount} profit + ₹{pricingResult.gstAmount.toFixed(0)} GST
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Full Edit Controls */
          <div className="space-y-3 pt-1">
            {/* Product Name & SKU */}
            <div>
              <div className="flex items-center justify-between text-[10px] font-bold uppercase text-slate-400 font-mono tracking-wider">
                <span>Display Name</span>
                <span className="text-slate-400">ID: {effectiveId}</span>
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

            {/* SKU / Model */}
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
                className="w-full px-2.5 py-1 bg-slate-50 border border-slate-300 rounded-xl font-mono text-slate-700 text-xs focus:outline-none focus:border-blue-500"
              />
            </div>

            {/* Image Upload & URL */}
            <div className="bg-slate-50 rounded-xl p-3 border border-slate-200/80 space-y-2">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
                <span className="flex items-center gap-1">
                  <ImageIcon className="w-3.5 h-3.5 text-slate-500" />
                  <span>Product Image</span>
                </span>
                {previewUrl && (
                  <span className="text-[10px] text-emerald-600 font-medium">● Preview Ready</span>
                )}
              </div>

              <div className="relative group rounded-xl overflow-hidden border border-slate-300 bg-slate-900 h-28 flex items-center justify-center">
                {previewUrl ? (
                  <img
                    src={previewUrl}
                    alt={productName}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="text-center text-slate-400 p-2">
                    <ImageIcon className="w-7 h-7 mx-auto opacity-50 mb-1" />
                    <span className="text-[10px]">No image assigned</span>
                  </div>
                )}

                {canEdit && (
                  <div className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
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

              <div className="flex items-center justify-between gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex-1 py-1.5 px-2 bg-white hover:bg-blue-50 text-blue-700 border border-blue-200 rounded-lg text-[10px] font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                >
                  <Upload className="w-3 h-3 text-blue-600" />
                  <span>Change Image</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsUrlMode(!isUrlMode)}
                  className="py-1.5 px-2.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-[10px] font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                >
                  <ExternalLink className="w-3 h-3 text-slate-500" />
                  <span>{isUrlMode ? 'Close URL' : 'Image URL'}</span>
                </button>
              </div>

              {isUrlMode && (
                <div className="flex gap-1.5 pt-1">
                  <input
                    type="text"
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                    placeholder="https://..."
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

            {/* Pricing Controls: Cost + Profit */}
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80 space-y-2">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
                <span className="flex items-center gap-1">
                  <DollarSign className="w-3.5 h-3.5 text-blue-600" />
                  <span>Cost & Profit Pricing</span>
                </span>
                <span className="text-[10px] text-indigo-700 font-mono font-semibold bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                  GST on Profit Only
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs">
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 mb-1">
                    Cost (₹) <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold font-mono text-xs">
                      ₹
                    </span>
                    <input
                      type="number"
                      min="0"
                      step="10"
                      value={productCost}
                      onChange={(e) => setProductCost(Math.max(0, Number(e.target.value) || 0))}
                      disabled={!canEdit}
                      className="w-full pl-6 pr-2 py-1.5 bg-white border border-slate-300 rounded-xl font-mono font-bold text-slate-900 focus:outline-none focus:border-blue-500 text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-700 mb-1">
                    Profit (₹) <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold font-mono text-xs">
                      ₹
                    </span>
                    <input
                      type="number"
                      min="0"
                      step="10"
                      value={profitAmount}
                      onChange={(e) => setProfitAmount(Math.max(0, Number(e.target.value) || 0))}
                      disabled={!canEdit}
                      className="w-full pl-6 pr-2 py-1.5 bg-white border border-slate-300 rounded-xl font-mono font-bold text-slate-900 focus:outline-none focus:border-blue-500 text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-700 mb-1">
                    GST Rate (%)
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
                    <option value="0">0%</option>
                  </select>
                </div>
              </div>

              {/* Price Breakdown Banner */}
              <div className="p-2.5 bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white rounded-xl space-y-1 shadow-sm">
                <div className="flex items-center justify-between text-[10px] text-blue-300 font-mono">
                  <span>GST ({gstRate}% on Profit ₹{profitAmount.toLocaleString('en-IN')}):</span>
                  <span className="font-bold text-amber-400 bg-amber-400/10 px-1.5 py-0.5 rounded border border-amber-400/20">
                    ₹{pricingResult.gstAmount.toFixed(2)}
                  </span>
                </div>
                <div className="flex items-baseline justify-between border-t border-slate-800 pt-1">
                  <span className="text-[10px] font-mono text-slate-300">Final Customer Price:</span>
                  <span className="text-base font-black font-mono text-emerald-400">
                    ₹{pricingResult.finalCustomerPrice.toLocaleString('en-IN')}
                  </span>
                </div>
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

            {/* Action buttons */}
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={handleSave}
                disabled={!canEdit || isSaving}
                className="flex-1 py-2 px-3 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-300 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5" />
                    <span>Save Changes</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setIsEditingMode(false)}
                className="py-2 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs transition-colors cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const CctvFormFactorManagement: React.FC<CctvFormFactorManagementProps> = ({
  initialTab = 'HD',
  initialBrand = 'CP Plus',
  onBack
}) => {
  const { products, updateProduct, addProduct, addToast } = useAdminData();
  const { isSuperAdmin, hasPermission } = useAuth();
  const canEdit = isSuperAdmin || hasPermission('products', 'edit');

  // Navigation Tab: HD | IP | WiFi | PTZ
  const [selectedTab, setSelectedTab] = useState<CCTVTabType>(initialTab);

  // Brand selection
  const [selectedBrand, setSelectedBrand] = useState<CCTVBrandName>(initialBrand);
  const [selectedResolution, setSelectedResolution] = useState<string>('ALL');

  // Map Tab to Canonical Camera Type
  const currentCameraType: CCTVCameraType = useMemo(() => {
    switch (selectedTab) {
      case 'IP': return 'IP Camera';
      case 'WiFi': return 'WiFi Camera';
      case 'PTZ': return 'PTZ Camera';
      case 'HD':
      default:
        return 'HD Camera';
    }
  }, [selectedTab]);

  // Adjust default resolution when brand or tab changes
  useEffect(() => {
    if (selectedTab === 'HD') {
      if (selectedBrand === 'CP Plus') {
        setSelectedResolution('2.4 MP');
      } else if (selectedBrand === 'Prama') {
        setSelectedResolution('2 MP');
      } else if (selectedBrand === 'Hikvision') {
        setSelectedResolution('2 MP');
      }
    } else {
      setSelectedResolution('ALL');
    }
  }, [selectedBrand, selectedTab]);

  // Save handler for a variant or model
  const handleSaveVariant = async (
    productId: string,
    updates: Partial<Product>,
    imageFile?: File | null,
    defFallback?: CCTVFormFactorVariantDefinition
  ) => {
    const existsInLive = products.some(p => p.id === productId || p.productId === productId);

    if (imageFile) {
      try {
        if (existsInLive) {
          await updateProduct(productId, updates, imageFile);
        } else if (defFallback) {
          const prodData: any = {
            productId: productId,
            productName: updates.productName || updates.name || defFallback.name,
            name: updates.name || updates.productName || defFallback.name,
            category: 'CCTV',
            categoryName: 'CCTV',
            categoryId: 'cat-cctv',
            itemType: defFallback.itemType || 'CAMERA',
            productType: defFallback.cameraType,
            cameraType: defFallback.cameraType,
            subCategory: defFallback.cameraType,
            brand: defFallback.brand,
            brandId: defFallback.brandId,
            model: updates.model || defFallback.model,
            variant: updates.variant || defFallback.variant,
            resolution: updates.resolution || defFallback.resolution,
            cameraStyle: updates.cameraStyle || defFallback.cameraStyle,
            indoorOutdoor: defFallback.indoorOutdoor || 'Outdoor',
            productCost: Number(updates.productCost ?? updates.basePrice ?? defFallback.basePrice),
            profitAmount: Number(updates.profitAmount ?? 0),
            basePrice: Number(updates.basePrice ?? defFallback.basePrice),
            price: Number(updates.finalCustomerPrice ?? updates.price ?? updates.basePrice ?? defFallback.basePrice),
            gstRate: Number(updates.gstRate ?? 18),
            gstPercent: Number(updates.gstPercent ?? updates.gstRate ?? 18),
            gstAmount: Number(updates.gstAmount ?? 0),
            finalPrice: Number(updates.finalCustomerPrice ?? updates.finalPrice ?? updates.basePrice ?? defFallback.basePrice),
            finalCustomerPrice: Number(updates.finalCustomerPrice ?? updates.finalPrice ?? updates.basePrice ?? defFallback.basePrice),
            imageUrl: updates.imageUrl || defFallback.imageUrl || '',
            description: defFallback.description || '',
            active: updates.active !== undefined ? updates.active : true,
            isActive: updates.isActive !== undefined ? updates.isActive : true,
            unitType: defFallback.unitType || 'Per Piece',
            ...updates
          };
          delete prodData.id;
          await addProduct(prodData, imageFile);
        }
        addToast(
          'success',
          'Camera Updated',
          `${updates.name || productId} saved to Firestore.`
        );
        return;
      } catch (uploadErr: any) {
        console.warn('Firebase Storage direct upload notice:', uploadErr);
        const dataUrl = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = (e) => resolve(e.target?.result as string);
          reader.readAsDataURL(imageFile);
        });
        updates.imageUrl = dataUrl;
      }
    }

    if (existsInLive) {
      await updateProduct(productId, updates);
    } else if (defFallback) {
      const prodData: any = {
        productId: productId,
        productName: updates.productName || updates.name || defFallback.name,
        name: updates.name || updates.productName || defFallback.name,
        category: 'CCTV',
        categoryName: 'CCTV',
        categoryId: 'cat-cctv',
        itemType: defFallback.itemType || 'CAMERA',
        productType: defFallback.cameraType,
        cameraType: defFallback.cameraType,
        subCategory: defFallback.cameraType,
        brand: defFallback.brand,
        brandId: defFallback.brandId,
        model: updates.model || defFallback.model,
        variant: updates.variant || defFallback.variant,
        resolution: updates.resolution || defFallback.resolution,
        cameraStyle: updates.cameraStyle || defFallback.cameraStyle,
        indoorOutdoor: defFallback.indoorOutdoor || 'Outdoor',
        productCost: Number(updates.productCost ?? updates.basePrice ?? defFallback.basePrice),
        profitAmount: Number(updates.profitAmount ?? 0),
        basePrice: Number(updates.basePrice ?? defFallback.basePrice),
        price: Number(updates.finalCustomerPrice ?? updates.price ?? updates.basePrice ?? defFallback.basePrice),
        gstRate: Number(updates.gstRate ?? 18),
        gstPercent: Number(updates.gstPercent ?? updates.gstRate ?? 18),
        gstAmount: Number(updates.gstAmount ?? 0),
        finalPrice: Number(updates.finalCustomerPrice ?? updates.finalPrice ?? updates.basePrice ?? defFallback.basePrice),
        finalCustomerPrice: Number(updates.finalCustomerPrice ?? updates.finalPrice ?? updates.basePrice ?? defFallback.basePrice),
        imageUrl: updates.imageUrl || defFallback.imageUrl || '',
        description: defFallback.description || '',
        active: updates.active !== undefined ? updates.active : true,
        isActive: updates.isActive !== undefined ? updates.isActive : true,
        unitType: defFallback.unitType || 'Per Piece',
        ...updates
      };
      delete prodData.id;
      await addProduct(prodData);
    }

    addToast(
      'success',
      'Camera Updated',
      `${updates.name || productId} saved to Firestore.`
    );
  };

  // Get relevant presets for the selected camera category
  const activeCatalogPresets = useMemo(() => {
    switch (selectedTab) {
      case 'IP': return RAW_IP_CAMERA_CATALOG;
      case 'WiFi': return RAW_WIFI_CAMERA_CATALOG;
      case 'PTZ': return RAW_PTZ_CAMERA_CATALOG;
      case 'HD':
      default:
        return RAW_CCTV_FORM_FACTOR_CATALOG;
    }
  }, [selectedTab]);

  // Filter presets for the selected brand
  const brandDefinitions = useMemo(() => {
    return activeCatalogPresets.filter((d) => d.brand === selectedBrand);
  }, [activeCatalogPresets, selectedBrand]);

  // Distinct resolutions available for selected brand
  const availableResolutions = useMemo(() => {
    const set = new Set<string>();
    brandDefinitions.forEach((d) => set.add(d.resolution));
    return Array.from(set);
  }, [brandDefinitions]);

  // Helper to find live Firestore product for a definition
  const findProductForDef = (def: CCTVFormFactorVariantDefinition): Product | undefined => {
    return products.find((p) => {
      if (p.id === def.productId || p.productId === def.productId) return true;
      if (def.legacyAliasIds && def.legacyAliasIds.some((alias) => p.id === alias || p.productId === alias)) {
        return true;
      }
      return (
        p.brand?.toLowerCase() === def.brand.toLowerCase() &&
        p.resolution === def.resolution &&
        p.variant === def.variant &&
        p.cameraStyle?.toLowerCase() === def.cameraStyle.toLowerCase()
      );
    });
  };

  // Live Firestore counts per category tab
  const categoryCounts = useMemo(() => {
    const counts = { HD: 0, IP: 0, WiFi: 0, PTZ: 0 };
    
    // Check in live Firestore products
    products.forEach((p) => {
      if (p.category !== 'CCTV' && p.categoryName !== 'CCTV') return;
      const t = (p.productType || p.cameraType || p.subCategory || '').toLowerCase();
      if (t.includes('ip')) counts.IP++;
      else if (t.includes('wifi') || t.includes('wireless')) counts.WiFi++;
      else if (t.includes('ptz') || t.includes('speed dome')) counts.PTZ++;
      else counts.HD++;
    });

    // Ensure at least preset count shown if Firestore not yet fully populated
    counts.HD = Math.max(counts.HD, RAW_CCTV_FORM_FACTOR_CATALOG.length);
    counts.IP = Math.max(counts.IP, RAW_IP_CAMERA_CATALOG.length);
    counts.WiFi = Math.max(counts.WiFi, RAW_WIFI_CAMERA_CATALOG.length);
    counts.PTZ = Math.max(counts.PTZ, RAW_PTZ_CAMERA_CATALOG.length);

    return counts;
  }, [products]);

  // Grouping for HD & IP (Bullet & Dome pairs)
  interface VariantGroup {
    resolution: string;
    variant: string;
    bulletDef?: CCTVFormFactorVariantDefinition;
    domeDef?: CCTVFormFactorVariantDefinition;
    otherDefs: CCTVFormFactorVariantDefinition[];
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
          variant: def.variant,
          otherDefs: []
        });
      }
      const group = map.get(key)!;
      if (def.cameraStyle === 'Bullet') {
        group.bulletDef = def;
      } else if (def.cameraStyle === 'Dome') {
        group.domeDef = def;
      } else {
        group.otherDefs.push(def);
      }
    });

    return Array.from(map.values());
  }, [brandDefinitions, selectedResolution]);

  // Handler to update an accessory product in live Firestore
  const handleSaveAccessory = async (
    productId: string,
    updates: Partial<Product>,
    imageFile?: File | null
  ) => {
    if (imageFile) {
      await updateProduct(productId, updates, imageFile);
    } else {
      await updateProduct(productId, updates);
    }
    addToast(
      'success',
      'Equipment Updated',
      `${updates.name || productId} saved to live Firestore.`
    );
  };

  // Compute related accessories dynamically from existing live Firestore products
  const relatedAccessories = useMemo(() => {
    // Exclude cameras from accessories (cameras are displayed above)
    const cctvProducts = products.filter((p) => {
      const itemType = String(p.itemType || '').toUpperCase();
      const pType = String(p.productType || p.cameraType || '').toLowerCase();
      const name = String(p.name || p.productName || '').toLowerCase();

      // Don't include cameras
      if (itemType === 'CAMERA' || pType.includes('camera')) return false;
      if (name.includes('camera') && !name.includes('pvc') && !name.includes('box') && !name.includes('installation')) {
        return false;
      }
      return true;
    });

    const deduplicated = deduplicateProducts(cctvProducts);

    // 1. Recorders
    // HD -> DVR of matching brand
    // IP -> NVR of matching brand
    // WiFi -> NVR of matching brand
    // PTZ -> NVR/DVR of matching brand
    let recorders: Product[] = [];
    if (selectedTab === 'HD') {
      recorders = deduplicated.filter((p) => {
        if (!isRecorderProduct(p)) return false;
        const type = classifyRecorderType(p);
        if (type !== 'DVR') return false;
        const brand = getRecorderBrand(p);
        return brand.toLowerCase() === selectedBrand.toLowerCase();
      });
    } else if (selectedTab === 'IP' || selectedTab === 'WiFi') {
      recorders = deduplicated.filter((p) => {
        if (!isRecorderProduct(p)) return false;
        const type = classifyRecorderType(p);
        if (type !== 'NVR') return false;
        const brand = getRecorderBrand(p);
        return brand.toLowerCase() === selectedBrand.toLowerCase();
      });
    } else if (selectedTab === 'PTZ') {
      recorders = deduplicated.filter((p) => {
        if (!isRecorderProduct(p)) return false;
        const brand = getRecorderBrand(p);
        return brand.toLowerCase() === selectedBrand.toLowerCase();
      });
    }

    const channelOrder: Record<string, number> = { '4CH': 1, '8CH': 2, '16CH': 3, '32CH': 4 };
    recorders.sort((a, b) => {
      const chA = channelOrder[extractRecorderChannels(a)] || 99;
      const chB = channelOrder[extractRecorderChannels(b)] || 99;
      return chA - chB;
    });

    // 2. Storage (Surveillance HDDs: Universal across all CCTV setups)
    const storage = deduplicated.filter((p) => isStorageProduct(p));
    const getCapacityRank = (p: Product) => {
      const text = `${p.name || ''} ${p.variant || ''} ${p.model || ''} ${(p as any).capacity || ''}`.toUpperCase();
      if (text.includes('500') || text.includes('500GB')) return 1;
      if (text.includes('1TB') || text.includes('1 TB')) return 2;
      if (text.includes('2TB') || text.includes('2 TB')) return 3;
      if (text.includes('4TB') || text.includes('4 TB')) return 4;
      if (text.includes('6TB') || text.includes('6 TB')) return 5;
      if (text.includes('8TB') || text.includes('8 TB')) return 6;
      return 10;
    };
    storage.sort((a, b) => getCapacityRank(a) - getCapacityRank(b));

    // 3. Cabling
    // HD uses 3+1 Coaxial wire (prioritize matching brand, e.g. CP Plus 3+1)
    // IP uses Cat6 LAN cable
    // WiFi & PTZ use applicable cable
    let cabling = deduplicated.filter((p) => isCableProduct(p));
    if (selectedTab === 'HD') {
      cabling = cabling.filter((p) => {
        const text = `${p.name || ''} ${p.variant || ''} ${(p as any).wireType || ''}`.toUpperCase();
        return !text.includes('CAT6') && !text.includes('CAT 6') && !text.includes('LAN');
      });
      cabling.sort((a, b) => {
        const aBrandMatch = (a.brand || '').toLowerCase().includes(selectedBrand.toLowerCase()) ? 0 : 1;
        const bBrandMatch = (b.brand || '').toLowerCase().includes(selectedBrand.toLowerCase()) ? 0 : 1;
        return aBrandMatch - bBrandMatch;
      });
    } else if (selectedTab === 'IP') {
      cabling = cabling.filter((p) => {
        const text = `${p.name || ''} ${p.variant || ''} ${(p as any).wireType || ''}`.toUpperCase();
        return text.includes('CAT6') || text.includes('CAT 6') || text.includes('LAN') || text.includes('ETHERNET');
      });
    }

    // 4. Connectors & Boxes
    let connectorsAndBoxes = deduplicated.filter((p) => isConnectorOrBoxProduct(p));
    if (selectedTab === 'IP' || selectedTab === 'WiFi') {
      connectorsAndBoxes = connectorsAndBoxes.filter((p) => {
        const text = `${p.name || ''} ${p.id || ''}`.toUpperCase();
        return !text.includes('BNC');
      });
    }

    // 5. Power Supply (SMPS, Adapters, PoE Switches)
    let powerSupply = deduplicated.filter((p) => isPowerSupplyProduct(p));
    if (selectedTab === 'IP') {
      // For IP CCTV: filter and prioritize PoE Switches (POE 4CH and POE 8CH)
      const poeItems = powerSupply.filter((p) => isPoeProduct(p));
      const nonSmps = powerSupply.filter((p) => !isPoeProduct(p) && !String(p.name || '').toLowerCase().includes('smps'));
      powerSupply = poeItems.length > 0 ? [...poeItems, ...nonSmps] : powerSupply;
    } else if (selectedTab === 'HD') {
      // For HD CCTV: preserve HD SMPS products, filter out PoE switches
      powerSupply = powerSupply.filter((p) => !isPoeProduct(p));
    }

    powerSupply.sort((a, b) => {
      const getSmpsRank = (p: Product) => {
        const text = `${p.name || ''} ${p.variant || ''}`.toUpperCase();
        if (text.includes('4')) return 1;
        if (text.includes('8')) return 2;
        if (text.includes('16')) return 3;
        return 4;
      };
      return getSmpsRank(a) - getSmpsRank(b);
    });

    // 6. Equipment Racks (2U, 4U, 6U)
    const racks = deduplicated.filter((p) => isRackProduct(p));
    racks.sort((a, b) => {
      const getRackRank = (p: Product) => {
        const text = `${p.name || ''} ${p.variant || ''}`.toUpperCase();
        if (text.includes('2U')) return 1;
        if (text.includes('4U')) return 2;
        if (text.includes('6U')) return 3;
        return 4;
      };
      return getRackRank(a) - getRackRank(b);
    });

    // 7. Installation Charges
    const installation = deduplicated.filter((p) => isInstallationProduct(p));

    return [
      {
        id: 'recorders',
        title: selectedTab === 'HD' ? 'Recorders (DVR)' : 'Recorders (NVR)',
        description: `Compatible ${selectedTab === 'HD' ? 'DVR' : 'NVR'} recorders for ${selectedBrand} ${currentCameraType}s`,
        icon: Tv,
        items: recorders
      },
      {
        id: 'storage',
        title: 'Storage (Surveillance Hard Disks)',
        description: 'Universal 24/7 surveillance internal hard drives for video recording',
        icon: HardDrive,
        items: storage
      },
      {
        id: 'cabling',
        title: selectedTab === 'HD' ? 'Cabling (3+1 CCTV Wire)' : selectedTab === 'IP' ? 'Cabling (Cat6 LAN Cable)' : 'Cabling & Wiring',
        description: `Signal and power transmission cabling for ${selectedBrand} ${selectedTab} installations`,
        icon: Cable,
        items: cabling
      },
      {
        id: 'connectors_boxes',
        title: 'Connectors & Weatherproof Boxes',
        description: 'BNC/DC video & power connectors and camera mounting junction boxes',
        icon: Box,
        items: connectorsAndBoxes
      },
      {
        id: 'power_supply',
        title: selectedTab === 'IP' 
          ? 'PoE Switches & Network Power (PoE 4CH & PoE 8CH)'
          : 'Power Supply (SMPS & Adapters)',
        description: selectedTab === 'IP'
          ? 'Regulated PoE network switches and power injectors for IP camera installations'
          : 'Centralized regulated multi-channel CCTV power distribution units',
        icon: Zap,
        items: powerSupply
      },
      {
        id: 'racks',
        title: 'Equipment Enclosure Racks',
        description: 'Wall-mounted lockable surveillance racks for DVR/NVR and power units',
        icon: Server,
        items: racks
      },
      {
        id: 'installation',
        title: 'Installation & Mounting Services',
        description: 'Professional camera installation labor, crimping, alignment and testing',
        icon: Wrench,
        items: installation
      }
    ].filter((group) => group.items.length > 0);
  }, [products, selectedTab, selectedBrand, currentCameraType]);

  const totalAccessoriesCount = useMemo(() => {
    return relatedAccessories.reduce((sum, g) => sum + g.items.length, 0);
  }, [relatedAccessories]);

  return (
    <div className="space-y-5 animate-fadeIn">
      {/* Top Banner & Breadcrumb */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-blue-950 p-5 rounded-2xl border border-slate-700/80 shadow-lg text-white">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-mono text-blue-300 flex-wrap">
              {onBack && (
                <button
                  type="button"
                  onClick={onBack}
                  className="flex items-center gap-1 hover:text-white transition-colors cursor-pointer mr-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to All</span>
                </button>
              )}
              <span>Products</span>
              <ChevronRight className="w-3 h-3 text-slate-500" />
              <span>CCTV</span>
              <ChevronRight className="w-3 h-3 text-slate-500" />
              <span className="text-white font-bold">{selectedBrand}</span>
              <ChevronRight className="w-3 h-3 text-slate-500" />
              <span className="text-blue-300 font-bold">{currentCameraType}</span>
              <ChevronRight className="w-3 h-3 text-slate-500" />
              <span className="text-emerald-400 font-bold">Image & Price Management</span>
            </div>

            <h1 className="text-lg md:text-xl font-black text-white flex items-center gap-2">
              {selectedTab === 'HD' && <Camera className="w-5 h-5 text-blue-400" />}
              {selectedTab === 'IP' && <Network className="w-5 h-5 text-cyan-400" />}
              {selectedTab === 'WiFi' && <Wifi className="w-5 h-5 text-purple-400" />}
              {selectedTab === 'PTZ' && <Compass className="w-5 h-5 text-amber-400" />}
              <span>CCTV Catalog Management: HD, IP, WiFi & PTZ Cameras</span>
            </h1>

            <p className="text-xs text-slate-300 max-w-3xl leading-relaxed">
              SUPER_ADMIN manual controls for <strong>HD, IP, WiFi, and PTZ</strong> cameras across Prama, CP Plus, and Hikvision. Update photos, pricing, and specs with direct Firestore sync and instant real-time reflection in the customer mobile app.
            </p>
          </div>

          <div className="flex items-center gap-2 bg-slate-950/70 px-3.5 py-2 rounded-xl border border-slate-700/80 shrink-0">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <div className="text-xs font-mono">
              <span className="text-slate-400">Live Catalog: </span>
              <span className="text-emerald-400 font-bold">Firestore /products</span>
            </div>
          </div>
        </div>

        {/* VISIBLE SECTIONS / TABS: HD | IP | WiFi | PTZ */}
        <div className="mt-5 pt-4 border-t border-slate-700/60 flex flex-wrap items-center gap-2.5">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono mr-1">
            Camera Type:
          </span>
          {[
            { id: 'HD' as CCTVTabType, label: 'HD Camera', shortLabel: 'HD', icon: Camera, desc: 'Bullet & Dome' },
            { id: 'IP' as CCTVTabType, label: 'IP Camera', shortLabel: 'IP', icon: Network, desc: 'PoE Network' },
            { id: 'WiFi' as CCTVTabType, label: 'WiFi Camera', shortLabel: 'WiFi', icon: Wifi, desc: 'Wireless Smart' },
            { id: 'PTZ' as CCTVTabType, label: 'PTZ Camera', shortLabel: 'PTZ', icon: Compass, desc: 'Speed Dome' }
          ].map((tab) => {
            const isCurrent = selectedTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                id={`tab-cctv-${tab.id.toLowerCase()}`}
                onClick={() => setSelectedTab(tab.id)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 border ${
                  isCurrent
                    ? 'bg-blue-600 text-white border-blue-500 shadow-md shadow-blue-600/30'
                    : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700/80 hover:text-white'
                }`}
              >
                <tab.icon className="w-3.5 h-3.5" />
                <span className="font-black">{tab.shortLabel}</span>
                <span className="opacity-90 font-medium">({tab.label})</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded font-mono ${
                    isCurrent ? 'bg-blue-900 text-blue-200' : 'bg-slate-900 text-slate-400'
                  }`}
                >
                  {categoryCounts[tab.id]}
                </span>
              </button>
            );
          })}
        </div>

        {/* Brand Selector Tabs */}
        <div className="mt-4 pt-3 border-t border-slate-700/40 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono mr-1">
              Select Brand:
            </span>
            {(['Prama', 'CP Plus', 'Hikvision'] as CCTVBrandName[]).map((brand) => (
              <button
                key={brand}
                type="button"
                onClick={() => setSelectedBrand(brand)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  selectedBrand === brand
                    ? 'bg-emerald-600 text-white shadow-md'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <span>{brand}</span>
              </button>
            ))}
          </div>

          {/* Resolution Selector for Brand where multiple resolutions exist */}
          {availableResolutions.length > 1 && (
            <div className="flex items-center gap-1.5 flex-wrap">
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

      {/* Category Info Header Banner */}
      <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-blue-900">
        <div className="flex items-center gap-2">
          <Shield className="w-4 h-4 text-blue-600 shrink-0" />
          <span>
            {selectedTab === 'HD' && (
              <><strong>HD Cameras:</strong> Separate photo and pricing management for <strong>Bullet</strong> (Outdoor) and <strong>Dome</strong> (Indoor) variants.</>
            )}
            {selectedTab === 'IP' && (
              <><strong>IP Cameras:</strong> Full-resolution PoE network cameras with separate <strong>Bullet & Dome</strong> pricing and image management.</>
            )}
            {selectedTab === 'WiFi' && (
              <><strong>WiFi Cameras:</strong> Wireless smart cameras with independent price, image, and active/inactive management per model.</>
            )}
            {selectedTab === 'PTZ' && (
              <><strong>PTZ Speed Domes:</strong> Optical zoom commercial cameras with preserved PTZ pricing architecture and image editing.</>
            )}
          </span>
        </div>
        <span className="font-mono text-[11px] text-blue-700 bg-blue-100 px-2 py-0.5 rounded-md shrink-0 self-start sm:self-auto">
          Firestore merge: true safe
        </span>
      </div>

      {/* PRODUCT LISTING SECTION */}
      {selectedTab === 'HD' || selectedTab === 'IP' ? (
        // Bullet & Dome Pair Grid Layout for HD and IP Cameras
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
                      {selectedTab === 'IP' ? (
                        <Network className="w-4 h-4 text-cyan-400" />
                      ) : group.variant.includes('Mic') ? (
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
      ) : (
        // Grid Layout for WiFi and PTZ Cameras (Single model cards)
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {brandDefinitions.map((def) => {
            const liveProd = findProductForDef(def);
            return (
              <FormFactorCard
                key={def.productId}
                def={def}
                product={liveProd}
                canEdit={canEdit}
                onSaveVariant={handleSaveVariant}
              />
            );
          })}
        </div>
      )}

      {/* ========================================================================= */}
      {/* RELATED ACCESSORIES & EQUIPMENT SECTION                                   */}
      {/* ========================================================================= */}
      {relatedAccessories.length > 0 && (
        <div className="pt-8 border-t-2 border-slate-200/90 space-y-6">
          {/* Main Section Header Banner */}
          <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-blue-950 p-5 rounded-2xl border border-slate-700/80 shadow-md text-white">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-emerald-500/20 text-emerald-400 rounded-lg border border-emerald-500/30">
                    <Package className="w-5 h-5" />
                  </div>
                  <h2 className="text-base md:text-lg font-black tracking-tight text-white">
                    Related Accessories & Equipment
                  </h2>
                  <span className="text-[11px] font-mono font-bold bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-500/30">
                    {totalAccessoriesCount} Compatible Items
                  </span>
                </div>
                <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
                  Live Firestore accessories, recorders, and equipment matched for <strong>{selectedBrand} {currentCameraType}</strong> setups. Manage photos, pricing, and active status with direct Firestore sync.
                </p>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 bg-slate-950/70 px-3 py-1.5 rounded-xl border border-slate-700 text-xs font-mono">
                  <span className="text-slate-400">Camera Type:</span>
                  <span className="text-cyan-400 font-bold">{selectedTab}</span>
                </div>
                <div className="flex items-center gap-1.5 bg-slate-950/70 px-3 py-1.5 rounded-xl border border-slate-700 text-xs font-mono">
                  <span className="text-slate-400">Brand:</span>
                  <span className="text-emerald-400 font-bold">{selectedBrand}</span>
                </div>
              </div>
            </div>

            {/* Included Groups Summary Pills */}
            <div className="mt-4 pt-3 border-t border-slate-700/50 flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono mr-1">
                Included Groups:
              </span>
              {relatedAccessories.map((grp) => (
                <span
                  key={grp.id}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-800 text-slate-300 border border-slate-700 flex items-center gap-1.5"
                >
                  <grp.icon className="w-3.5 h-3.5 text-blue-400" />
                  <span>{grp.title.split(' ')[0]}</span>
                  <span className="text-[10px] bg-slate-900 text-emerald-400 px-1.5 py-0.2 rounded font-mono font-bold">
                    {grp.items.length}
                  </span>
                </span>
              ))}
            </div>
          </div>

          {/* Compact Grouped Sections */}
          <div className="space-y-6">
            {relatedAccessories.map((group) => (
              <div
                key={group.id}
                className="bg-slate-50/70 border border-slate-200 rounded-2xl p-5 space-y-4 shadow-xs"
              >
                {/* Group Header */}
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 bg-slate-900 text-white rounded-xl">
                      <group.icon className="w-4 h-4 text-emerald-400" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-black text-slate-900 text-sm md:text-base">
                          {group.title}
                        </h3>
                        <span className="text-[10px] font-mono font-bold bg-slate-200 text-slate-800 px-2 py-0.5 rounded-full">
                          {group.items.length} {group.items.length === 1 ? 'item' : 'items'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        {group.description}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Grid of Accessory Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {group.items.map((prod) => (
                    <AccessoryProductCard
                      key={prod.id || prod.productId}
                      product={prod}
                      categoryLabel={group.title.split(' ')[0]}
                      categoryIcon={<group.icon className="w-3 h-3 text-slate-600" />}
                      canEdit={canEdit}
                      onSave={handleSaveAccessory}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
