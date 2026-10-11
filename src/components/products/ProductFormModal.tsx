import React, { useState, useMemo, useRef, useEffect } from 'react';
import { 
  Product, 
  ProductCategory, 
  Brand, 
  CCTVCameraType, 
  CCTV_CAMERA_TYPES,
  CCTVItemGroup,
  CCTV_ITEM_GROUPS,
  ProductUnitType,
  PRODUCT_UNIT_TYPES
} from '../../types';
import { Modal } from '../common/Modal';
import { 
  getPramaCatalogPresets, 
  getGstRateForItemType,
  PramaCatalogItemTemplate 
} from '../../data/cctvCatalogPresets';
import { 
  RAW_YASHICOM_AUDIO_DOOR_PHONE_MASTER_DEFINITIONS,
  YashicomAudioDoorPhoneMasterTemplate
} from '../../data/homeSecurityPresets';
import { CANONICAL_POE_PRESETS } from '../../data/poeCatalogPresets';
import { 
  calculateCostProfitPricing, 
  getInitialCostAndProfit 
} from '../../utils/pricingUtils';
import { isDvrProduct, extractDvrChannels } from '../../services/firestoreService';
import { useAdminData } from '../../context/AdminDataContext';
import { 
  Camera, 
  Server,
  Upload, 
  RefreshCw, 
  X, 
  Check, 
  AlertCircle, 
  Loader2, 
  Sparkles, 
  Plus, 
  Tag, 
  Layers, 
  Info,
  DollarSign
} from 'lucide-react';

interface ProductFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingProduct: Product | null;
  brands: Brand[];
  canManageBrands: boolean;
  onOpenBrandManagement: (cat?: string) => void;
  onSubmitProduct: (
    productData: Partial<Product>,
    rawFile?: File,
    onProgress?: (step: 'compressing' | 'uploading_image' | 'upload_complete' | 'saving_firestore' | 'success') => void
  ) => Promise<void>;
  addToast: (type: 'success' | 'error' | 'warning' | 'info', title: string, msg: string) => void;
}

const MAIN_CATEGORIES: ProductCategory[] = [
  'CCTV',
  'Door Lock',
  'Home Security',
  'Home Automation',
  'Motorized Gate'
];

export const ProductFormModal: React.FC<ProductFormModalProps> = ({
  isOpen,
  onClose,
  editingProduct,
  brands,
  canManageBrands,
  onOpenBrandManagement,
  onSubmitProduct,
  addToast
}) => {
  const { settings } = useAdminData();
  const hardwareGstRate = Number(settings?.defaultHardwareGst ?? 18);
  const serviceGstRate = Number(settings?.defaultServiceGst ?? 18);

  const dynamicPresets = useMemo(() => {
    return getPramaCatalogPresets(hardwareGstRate, serviceGstRate);
  }, [hardwareGstRate, serviceGstRate]);

  const [category, setCategory] = useState<ProductCategory>('CCTV');
  const [itemType, setItemType] = useState<CCTVItemGroup>('CAMERA');
  const [cameraType, setCameraType] = useState<CCTVCameraType | ''>('');
  const [resolution, setResolution] = useState<string>('3MP');
  const [indoorOutdoor, setIndoorOutdoor] = useState<'Indoor' | 'Outdoor' | 'Indoor/Outdoor'>('Outdoor');
  const [cameraStyle, setCameraStyle] = useState<'Bullet' | 'Dome' | 'PTZ' | 'Cube'>('Bullet');
  const [brand, setBrand] = useState<string>('');
  const [brandId, setBrandId] = useState<string>('');
  const [name, setName] = useState<string>('');
  const [model, setModel] = useState<string>('');
  const [variant, setVariant] = useState<string>('');
  const [channels, setChannels] = useState<string>('4CH');
  const [specification, setSpecification] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [productCost, setProductCost] = useState<number>(950);
  const [profitAmount, setProfitAmount] = useState<number>(350);
  const [unitType, setUnitType] = useState<ProductUnitType>('Per Piece');
  const [gstPercent, setGstPercent] = useState<number>(hardwareGstRate || 18);
  const [imageUrl, setImageUrl] = useState<string>('');
  const [isActive, setIsActive] = useState<boolean>(true);
  const [stockStatus, setStockStatus] = useState<'In Stock' | 'Low Stock' | 'Out of Stock'>('In Stock');

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formValidationWarning, setFormValidationWarning] = useState<string | null>(null);
  const [submissionError, setSubmissionError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionStep, setSubmissionStep] = useState<'idle' | 'compressing' | 'uploading' | 'upload_complete' | 'saving' | 'success'>('idle');

  // File Upload State
  const [imageFileMeta, setImageFileMeta] = useState<{ name: string; size: string } | null>(null);
  const [selectedRawFile, setSelectedRawFile] = useState<File | null>(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Available brands for the chosen category
  const availableBrandsForCategory = useMemo(() => {
    const list = brands
      .filter((b) => {
        const isCatMatch =
          b.category === category ||
          b.categoryId === `cat-${category.toLowerCase().replace(/\s+/g, '')}` ||
          b.categoryIds?.includes(`cat-${category.toLowerCase().replace(/\s+/g, '')}`);
        const isBrandActive = b.active !== undefined ? b.active : true;
        const isNotProteq = (b.name || '').trim().toLowerCase() !== 'proteq' && (b.brandId || '').trim().toLowerCase() !== 'brand-proteq';
        return isCatMatch && isBrandActive && isNotProteq;
      })
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.name.localeCompare(b.name));

    // Ensure Yashicom is always an option for Home Security
    if (category === 'Home Security' && !list.some(b => (b.name || '').toLowerCase() === 'yashicom')) {
      list.push({
        brandId: 'brand-yashicom',
        name: 'Yashicom',
        category: 'Home Security',
        categoryId: 'cat-homesecurity',
        active: true,
        sortOrder: 99,
        logoUrl: ''
      });
    }

    return list;
  }, [brands, category]);

  // Reset or Populate on open
  useEffect(() => {
    if (!isOpen) return;

    if (editingProduct) {
      const isCctv = editingProduct.category === 'CCTV' || editingProduct.categoryName === 'CCTV';
      const rawCamType = (editingProduct.productType || editingProduct.cameraType || editingProduct.subCategory || '').trim();
      const validCamType = CCTV_CAMERA_TYPES.includes(rawCamType as CCTVCameraType) ? (rawCamType as CCTVCameraType) : '';

      setCategory((editingProduct.category || editingProduct.categoryName || 'CCTV') as ProductCategory);
      setItemType((editingProduct.itemType as CCTVItemGroup) || 'CAMERA');
      setCameraType(validCamType);
      setResolution(editingProduct.resolution || '3MP');
      setIndoorOutdoor((editingProduct.indoorOutdoor as any) || 'Outdoor');
      setCameraStyle((editingProduct.cameraStyle as any) || 'Bullet');
      const initialBrand = editingProduct.brand === 'Proteq' ? 'Prama' : (editingProduct.brand || '');
      const initialBrandId = editingProduct.brandId === 'brand-proteq' ? 'brand-prama' : (editingProduct.brandId || '');
      const initialName = (editingProduct.productName || editingProduct.name || '').replace(/\bProteq\b/gi, 'Prama');

      setBrand(initialBrand);
      setBrandId(initialBrandId);
      setName(initialName);
      setModel(editingProduct.model || '');
      setVariant(editingProduct.variant || '');
      setChannels((editingProduct as any).channels || extractDvrChannels(editingProduct) || '4CH');
      setSpecification(editingProduct.specifications || editingProduct.specification || '');
      setDescription(editingProduct.description || '');

      const initialPricing = getInitialCostAndProfit(editingProduct, {
        cost: editingProduct.productCost,
        profit: editingProduct.profitAmount,
        basePrice: editingProduct.basePrice ?? editingProduct.price
      });
      setProductCost(initialPricing.productCost);
      setProfitAmount(initialPricing.profitAmount);
      setGstPercent(initialPricing.gstRate);

      setUnitType((editingProduct.unitType as ProductUnitType) || 'Per Piece');
      setImageUrl(editingProduct.imageUrl || '');
      setIsActive(editingProduct.active !== undefined ? editingProduct.active : (editingProduct.isActive !== undefined ? editingProduct.isActive : true));
      setStockStatus(editingProduct.stockStatus || 'In Stock');

      if (editingProduct.imageUrl) {
        setImageFileMeta({ name: 'Active Cloud Photograph', size: 'Firebase Storage Asset' });
      } else {
        setImageFileMeta(null);
      }
    } else {
      // New Product Defaults
      const cctvBrands = brands.filter(
        (b) =>
          (b.category === 'CCTV' || b.categoryId === 'cat-cctv') &&
          (b.active !== undefined ? b.active : true) &&
          (b.name || '').trim().toLowerCase() !== 'proteq'
      );
      const defaultBrand = cctvBrands.find(b => (b.name || '').toLowerCase() === 'prama') || cctvBrands[0];

      setCategory('CCTV');
      setItemType('CAMERA');
      setCameraType('HD Camera');
      setResolution('2 MP');
      setIndoorOutdoor('Outdoor');
      setCameraStyle('Bullet');
      setBrand(defaultBrand?.name || 'Prama');
      setBrandId(defaultBrand?.brandId || '');
      setName('');
      setModel('');
      setVariant('');
      setChannels('4CH');
      setSpecification('');
      setDescription('');
      setProductCost(950);
      setProfitAmount(350);
      setUnitType('Per Piece');
      setGstPercent(hardwareGstRate || 18);
      setImageUrl('');
      setIsActive(true);
      setStockStatus('In Stock');
      setImageFileMeta(null);
    }

    setSelectedRawFile(null);
    setFieldErrors({});
    setFormValidationWarning(null);
    setSubmissionError(null);
    setIsSubmitting(false);
    setSubmissionStep('idle');
  }, [isOpen, editingProduct, brands, hardwareGstRate]);

  // Auto-adjust default unit type and GST rate when item type changes
  const handleItemTypeChange = (newType: CCTVItemGroup) => {
    setItemType(newType);
    const meta = CCTV_ITEM_GROUPS.find(g => g.key === newType);
    if (meta) {
      setUnitType(meta.defaultUnit);
    }
    // Automatically apply appropriate GST rate for new product according to item type
    if (!editingProduct) {
      const effectiveGst = getGstRateForItemType(newType, hardwareGstRate, serviceGstRate);
      setGstPercent(effectiveGst);
    }
    if (fieldErrors.itemType) {
      setFieldErrors(prev => ({ ...prev, itemType: '' }));
    }
  };

  // Preset Template Quick-Fill handler
  const handleSelectPreset = (templateName: string) => {
    // Check Prama presets first
    const t = dynamicPresets.find(p => p.name === templateName);
    if (t) {
      setName(t.name);
      setCategory('CCTV');
      setItemType(t.itemType);
      if (t.itemType === 'CAMERA') {
        setCameraType(t.cameraType || 'HD Camera');
        setResolution(t.resolution || '3MP');
        setIndoorOutdoor(t.indoorOutdoor || 'Outdoor');
        setCameraStyle(t.cameraStyle || 'Bullet');
      }
      setBrand(t.brand);
      setModel(t.model);
      setVariant(t.variant);
      setSpecification(t.specifications);
      setDescription(t.description);
      const presetPricing = getInitialCostAndProfit({
        basePrice: t.basePrice,
        price: t.basePrice,
        gstRate: t.gstRate
      });
      setProductCost(presetPricing.productCost);
      setProfitAmount(presetPricing.profitAmount);
      setUnitType(t.unitType);
      setGstPercent(t.gstRate);
      setImageUrl(t.imageUrl);
      setImageFileMeta({ name: `${t.name} (Preset Photo)`, size: 'Web Optimized' });
      setFieldErrors({});
      setFormValidationWarning(null);
      addToast('info', 'Preset Loaded', `Applied "${t.name}" specifications and pricing.`);
      return;
    }

    // Check Yashicom Audio Door Phone presets
    const yashicom = RAW_YASHICOM_AUDIO_DOOR_PHONE_MASTER_DEFINITIONS.find(p => p.name === templateName);
    if (yashicom) {
      const isService = yashicom.itemType === 'INSTALLATION' || yashicom.unitType === 'Per Service';
      const effectiveGst = isService ? Number(settings?.defaultServiceGst ?? 18) : Number(settings?.defaultHardwareGst ?? 18);

      setName(yashicom.name);
      setCategory('Home Security');
      setItemType((yashicom.itemType as any) || 'CAMERA');
      setBrand(yashicom.brand);
      setModel(yashicom.model);
      setVariant(yashicom.variant);
      setSpecification(yashicom.specifications);
      setDescription(yashicom.description);
      const presetPricing = getInitialCostAndProfit({
        basePrice: yashicom.basePrice,
        price: yashicom.basePrice,
        gstRate: effectiveGst
      });
      setProductCost(presetPricing.productCost);
      setProfitAmount(presetPricing.profitAmount);
      setUnitType(yashicom.unitType);
      setGstPercent(effectiveGst);
      setImageUrl(yashicom.imageUrl);
      setImageFileMeta({ name: `${yashicom.name} (Preset Photo)`, size: 'Web Optimized' });
      setFieldErrors({});
      setFormValidationWarning(null);
      addToast('info', 'Preset Loaded', `Applied Yashicom "${yashicom.name}" specifications${yashicom.basePrice > 0 ? ` and pricing (₹${yashicom.basePrice})` : ' (price pending admin entry)'}.`);
      return;
    }

    // Check PoE Presets
    const poe = CANONICAL_POE_PRESETS.find(p => p.name === templateName);
    if (poe) {
      setName(poe.name);
      setCategory('CCTV');
      setItemType('POWER_SUPPLY');
      setBrand(poe.brand);
      setModel(poe.model);
      setVariant(poe.variant);
      setSpecification(poe.specifications);
      setDescription(poe.description);
      setProductCost(poe.productCost);
      setProfitAmount(poe.profitAmount);
      setUnitType(poe.unitType);
      setGstPercent(poe.gstRate);
      setImageUrl(poe.imageUrl);
      setImageFileMeta({ name: `${poe.name} (Preset Photo)`, size: 'Web Optimized' });
      setFieldErrors({});
      setFormValidationWarning(null);
      addToast('info', 'Preset Loaded', `Applied "${poe.name}" specifications and pricing.`);
      return;
    }
  };

  // Dynamic Cost + Profit Pricing Calculations
  // GST Amount = Profit × GST Rate (GST calculated ONLY on Profit, NOT on Product Cost)
  // Final Customer Price = Product Cost + Profit + GST Amount
  const pricingResult = useMemo(() => {
    return calculateCostProfitPricing(productCost, profitAmount, gstPercent);
  }, [productCost, profitAmount, gstPercent]);

  // Image Upload Handlers
  const handleFileSelect = (file: File) => {
    if (!file.type.startsWith('image/')) {
      addToast('error', 'Invalid File', 'Please select a valid image file (PNG, JPG, WEBP).');
      return;
    }
    setSelectedRawFile(file);
    const sizeKB = (file.size / 1024).toFixed(1);
    const reader = new FileReader();
    reader.onload = (e) => {
      setImageUrl(e.target?.result as string);
      setImageFileMeta({ name: file.name, size: `${sizeKB} KB (Ready for Cloud Storage)` });
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveImage = () => {
    setImageUrl('');
    setImageFileMeta(null);
    setSelectedRawFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Form Submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormValidationWarning(null);
    setSubmissionError(null);

    const errors: Record<string, string> = {};
    if (!name.trim()) errors.name = 'Product Name is required';
    if (!category) errors.category = 'Category is required';

    if (category === 'CCTV') {
      if (!itemType) errors.itemType = 'CCTV Item Group is required';
      if (itemType === 'CAMERA') {
        if (!cameraType || !CCTV_CAMERA_TYPES.includes(cameraType as CCTVCameraType)) {
          errors.cameraType = 'Camera Type is required (Allowed: HD Camera, IP Camera, WiFi Camera, PTZ Camera)';
        }
      }
    }

    if (!brand.trim()) errors.brand = 'Brand name is required';
    if (!specification.trim()) errors.specification = 'Technical specifications are required';
    
    // Numeric Cost & Profit validation before save (no negative values)
    const numCost = Math.max(0, Math.round((Number(productCost) || 0) * 100) / 100);
    const numProfit = Math.max(0, Math.round((Number(profitAmount) || 0) * 100) / 100);

    if (isNaN(Number(productCost)) || Number(productCost) < 0) {
      errors.productCost = 'Product Cost cannot be negative';
    }
    if (isNaN(Number(profitAmount)) || Number(profitAmount) < 0) {
      errors.profitAmount = 'Profit cannot be negative';
    }

    const numGst = Number(gstPercent);
    if (isNaN(numGst) || numGst < 0 || numGst > 100) {
      errors.gstPercent = 'GST % must be between 0% and 100%';
    }

    if (!unitType) errors.unitType = 'Unit type is required';

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      const first = Object.values(errors)[0];
      setFormValidationWarning(first);
      addToast('error', 'Validation Error', first);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);
    setSubmissionStep(selectedRawFile ? 'compressing' : 'saving');

    const canonicalType = category === 'CCTV' 
      ? (itemType === 'CAMERA' ? cameraType.trim() : itemType) 
      : (variant.trim() || 'General');

    // No hardcoded external fallback - use real uploaded URL or empty string
    const finalImageString = selectedRawFile 
      ? (imageUrl.startsWith('data:') ? '' : imageUrl.trim()) 
      : imageUrl.trim();

    try {
      const activePricing = calculateCostProfitPricing(numCost, numProfit, numGst);

      await onSubmitProduct(
        {
          name: name.trim(),
          productName: name.trim(),
          category,
          categoryName: category,
          itemType: category === 'CCTV' ? itemType : undefined,
          productType: canonicalType,
          subCategory: canonicalType,
          cameraType: category === 'CCTV' && itemType === 'CAMERA' ? cameraType : undefined,
          resolution: category === 'CCTV' && itemType === 'CAMERA' ? resolution : undefined,
          indoorOutdoor: category === 'CCTV' && itemType === 'CAMERA' ? indoorOutdoor : undefined,
          cameraStyle: category === 'CCTV' && itemType === 'CAMERA' ? cameraStyle : undefined,
          brand: brand.trim(),
          brandId: brandId || (brand ? `brand-${brand.toLowerCase().replace(/[^a-z0-9]+/g, '-')}` : ''),
          model: model.trim() || `PRO-${category.substring(0, 3).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`,
          variant: variant.trim(),
          channels: (itemType === 'DVR_NVR' || isDvrProduct({ itemType, category, name, model, variant })) ? channels : ((editingProduct as any)?.channels || undefined),
          specification: specification.trim(),
          specifications: specification.trim(),
          description: description.trim(),
          // Canonical Cost + Profit fields
          productCost: activePricing.productCost,
          profitAmount: activePricing.profitAmount,
          gstRate: activePricing.gstRate,
          gstPercent: activePricing.gstRate,
          gstAmount: activePricing.gstAmount,
          finalCustomerPrice: activePricing.finalCustomerPrice,
          // Backwards compatibility
          finalPrice: activePricing.finalCustomerPrice,
          price: activePricing.finalCustomerPrice,
          basePrice: activePricing.productCost + activePricing.profitAmount,
          unitType: unitType,
          imageUrl: finalImageString,
          active: isActive,
          isActive: isActive,
          stockStatus: stockStatus,
          updatedAt: new Date().toISOString()
        },
        selectedRawFile || undefined,
        (step) => {
          if (step === 'compressing') setSubmissionStep('compressing');
          else if (step === 'uploading_image') setSubmissionStep('uploading');
          else if (step === 'upload_complete') setSubmissionStep('upload_complete');
          else if (step === 'saving_firestore') setSubmissionStep('saving');
          else if (step === 'success') setSubmissionStep('success');
        }
      );
      onClose();
    } catch (err: any) {
      console.error('[Product Submission Error]:', err);
      const msg = err?.message || 'Failed to save product to Firestore.';
      setSubmissionError(msg);
      setFormValidationWarning(msg);
      addToast('error', 'Save Failed', msg);
    } finally {
      setIsSubmitting(false);
      setSubmissionStep('idle');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingProduct ? `Edit Product: ${editingProduct.name || editingProduct.productName || editingProduct.id}` : 'Add New Product to Catalog'}
      subtitle={editingProduct ? `SKU: ${editingProduct.id || editingProduct.productId} | Live Firestore Catalog & Cloud Storage` : 'Create authoritative product for live customer app & quotation engine.'}
      maxWidth="3xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Submission Error Banner */}
        {submissionError && (
          <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-900 rounded-2xl text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
            <div className="flex-1 min-w-0">
              <div className="font-bold text-rose-800">Catalog Master Warning</div>
              <div className="text-[11px] text-rose-700 font-mono mt-0.5">{submissionError}</div>
            </div>
          </div>
        )}

        {/* Validation Warning */}
        {formValidationWarning && !submissionError && (
          <div className="flex items-center gap-2 p-3 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl text-xs">
            <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
            <span>{formValidationWarning}</span>
          </div>
        )}

        {/* PRAMA MASTER PRESET QUICK-FILL DROPDOWN */}
        {!editingProduct && (
          <div className="p-3 bg-blue-50/80 rounded-2xl border border-blue-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-600 shrink-0" />
              <div>
                <div className="text-xs font-bold text-blue-950">Prama Master Catalog Preset Quick-Fill</div>
                <div className="text-[11px] text-blue-700">Auto-fill verified Prama HD 2MP, DVR, SMPS, Cable, or Rack specifications</div>
              </div>
            </div>
            <select
              onChange={(e) => {
                if (e.target.value) handleSelectPreset(e.target.value);
              }}
              defaultValue=""
              className="text-xs font-semibold text-blue-900 bg-white border border-blue-300 rounded-xl px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer shadow-2xs"
            >
              <option value="" disabled>-- Choose Master Catalog Item Preset --</option>
              <optgroup label="Yashicom Audio Door Phone Single Floor Kit (Home Security)">
                <option value="Single Floor Outdoor Unit">Single Floor Outdoor Unit (₹1,880)</option>
                <option value="Handset">Handset (₹1,150)</option>
                <option value="8 Core Wire">8 Core Wire (₹20 / Meter)</option>
                <option value="ADPS Power Supply">ADPS Power Supply (Price Pending / Set in Admin)</option>
                <option value="Electronic Lock">Electronic Lock (₹1,970)</option>
                <option value="Installation Charges">Installation Charges (₹1,500 / Service)</option>
              </optgroup>
              <optgroup label="Prama DVR / NVR Recorders">
                <option value="Prama DVR 4 Channel">Prama DVR 4 Channel (₹4,680)</option>
                <option value="Prama DVR 8 Channel">Prama DVR 8 Channel (₹5,265)</option>
                <option value="Prama DVR 16 Channel">Prama DVR 16 Channel (₹8,775)</option>
              </optgroup>
              <optgroup label="HD 2MP Surveillance Cameras">
                <option value="Prama 2 MP HD Camera - Colour View + Mic (Bullet)">Bullet Outdoor 2MP HD Color + Mic (₹1,330)</option>
                <option value="Prama 2 MP HD Camera - Colour View + Mic (Dome)">Dome Indoor 2MP HD Color + Mic (₹1,239)</option>
              </optgroup>
              <optgroup label="Storage / Hard Drives">
                <option value="Hard Disk 500GB">Hard Disk 500GB (₹2,730)</option>
                <option value="Hard Disk 1TB">Hard Disk 1TB (₹6,750)</option>
                <option value="Hard Disk 2TB">Hard Disk 2TB (₹10,389)</option>
                <option value="Hard Disk 4TB WD">Hard Disk 4TB WD Purple (₹19,834)</option>
                <option value="Hard Disk 6TB WD">Hard Disk 6TB WD Purple (₹28,290)</option>
              </optgroup>
              <optgroup label="Power Supplies (HD SMPS)">
                <option value="SMPS 4 Channel">SMPS 4 Channel (₹585)</option>
                <option value="SMPS 8 Channel">SMPS 8 Channel (₹880)</option>
                <option value="SMPS 16 Channel">SMPS 16 Channel (₹1,875)</option>
              </optgroup>
              <optgroup label="PoE Network Switches (IP CCTV)">
                <option value="POE 4 Channel">POE 4 Channel (₹1,981)</option>
                <option value="POE 8 Channel">POE 8 Channel (₹3,226)</option>
              </optgroup>
              <optgroup label="Accessories, Racks & Wiring">
                <option value="3+1 CCTV Wire">3+1 CCTV Wire (₹19 / Meter)</option>
                <option value="BNC Connector">BNC Connector (₹30 / Piece)</option>
                <option value="DC Connector">DC Connector (₹20 / Piece)</option>
                <option value="Camera PVC Box">Camera PVC Box (₹80 / Piece)</option>
                <option value="Rack 2U">Rack 2U Wall Mount (₹780)</option>
                <option value="Rack 4U">Rack 4U Wall Mount (₹1,170)</option>
                <option value="Rack 6U">Rack 6U Server Rack (₹4,980)</option>
                <option value="Installation Charge">Installation Charge (₹400 / Camera)</option>
              </optgroup>
            </select>
          </div>
        )}

        {/* SECTION 1: CATEGORY & CCTV ITEM GROUP */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Category <span className="text-rose-500">*</span>
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ProductCategory)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white font-semibold text-slate-900"
            >
              {MAIN_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-bold text-slate-700">
                Brand <span className="text-rose-500">*</span>
              </label>
              {canManageBrands && (
                <button
                  type="button"
                  onClick={() => onOpenBrandManagement(category)}
                  className="text-[11px] text-blue-600 hover:text-blue-700 font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Tag className="w-3 h-3" />
                  Manage Brands
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={availableBrandsForCategory.some(b => (b.name || '').toLowerCase() === (brand || '').toLowerCase() || b.brandId === brandId) ? (brandId || brand) : '__custom__'}
                onChange={(e) => {
                  if (e.target.value === '__custom__') {
                    // Manual typing mode preserved
                  } else {
                    const b = brands.find(item => item.brandId === e.target.value || item.name === e.target.value);
                    if (b) {
                      setBrand(b.name);
                      setBrandId(b.brandId);
                    } else {
                      setBrand(e.target.value);
                      setBrandId('');
                    }
                  }
                }}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white font-semibold text-slate-900"
              >
                <option value="" disabled>-- Select Preset --</option>
                {availableBrandsForCategory.map((b) => (
                  <option key={b.brandId || b.name} value={b.brandId || b.name}>
                    {b.name}
                  </option>
                ))}
                {!availableBrandsForCategory.some(b => (b.name || '').toLowerCase() === 'prama') && (
                  <option value="Prama">Prama</option>
                )}
                <option value="__custom__">Manual / Other...</option>
              </select>
              <input
                type="text"
                value={brand}
                onChange={(e) => {
                  setBrand(e.target.value);
                  const match = brands.find(b => b.name.toLowerCase() === e.target.value.toLowerCase().trim());
                  setBrandId(match ? match.brandId : '');
                }}
                placeholder="Or type brand name..."
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-semibold text-slate-900"
              />
            </div>
          </div>
        </div>

        {/* CCTV SPECIFIC CONTROLS */}
        {category === 'CCTV' && (
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5">
                CCTV Item Group <span className="text-rose-500">*</span>
                <span className="ml-2 text-[10px] font-normal text-slate-500">Determines placement in Customer App quotation engine</span>
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {CCTV_ITEM_GROUPS.map((grp) => (
                  <button
                    key={grp.key}
                    type="button"
                    onClick={() => handleItemTypeChange(grp.key)}
                    className={`px-2.5 py-2 rounded-xl text-xs font-semibold text-center border transition-all cursor-pointer ${
                      itemType === grp.key
                        ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {grp.shortLabel}
                  </button>
                ))}
              </div>
            </div>

            {/* CAMERA SPECIFIC ATTRIBUTES */}
            {itemType === 'CAMERA' && (
              <div className="p-3.5 bg-blue-50/70 rounded-xl border border-blue-200/80 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-blue-950 flex items-center gap-1.5">
                    <Camera className="w-3.5 h-3.5 text-blue-600" />
                    Camera Master Classification
                  </span>
                  <span className="text-[10px] font-bold text-blue-800 bg-blue-100 px-2 py-0.5 rounded">
                    Canonical Android Flow
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                  {/* Camera Type */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Camera Type <span className="text-rose-500">*</span>
                    </label>
                    <select
                      required
                      value={cameraType}
                      onChange={(e) => setCameraType(e.target.value as CCTVCameraType)}
                      className="w-full px-2.5 py-1.5 text-xs border border-blue-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white font-semibold text-slate-900"
                    >
                      <option value="" disabled>-- Select Type --</option>
                      {CCTV_CAMERA_TYPES.map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>

                  {/* Resolution */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Resolution</label>
                    <select
                      value={resolution}
                      onChange={(e) => setResolution(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white font-medium text-slate-900"
                    >
                      <option value="2MP">2MP (1080p Full HD)</option>
                      <option value="3MP">3MP (1296p Super HD)</option>
                      <option value="4MP">4MP (1440p Quad HD)</option>
                      <option value="5MP">5MP (Ultra Clear)</option>
                      <option value="8MP 4K">8MP (4K Ultra HD)</option>
                    </select>
                  </div>

                  {/* Environment */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Environment</label>
                    <select
                      value={indoorOutdoor}
                      onChange={(e) => setIndoorOutdoor(e.target.value as any)}
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white font-medium text-slate-900"
                    >
                      <option value="Outdoor">Outdoor (Weatherproof)</option>
                      <option value="Indoor">Indoor (Ceiling/Wall)</option>
                      <option value="Indoor/Outdoor">Indoor / Outdoor</option>
                    </select>
                  </div>

                  {/* Form Factor */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Form Factor</label>
                    <select
                      value={cameraStyle}
                      onChange={(e) => setCameraStyle(e.target.value as any)}
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white font-medium text-slate-900"
                    >
                      <option value="Bullet">Bullet Housing</option>
                      <option value="Dome">Dome Housing</option>
                      <option value="PTZ">PTZ Speed Dome</option>
                      <option value="Cube">Cube / Wireless</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* DVR / NVR SPECIFIC ATTRIBUTES */}
            {itemType === 'DVR_NVR' && (
              <div className="p-3.5 bg-indigo-50/70 rounded-xl border border-indigo-200/80 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-indigo-950 flex items-center gap-1.5">
                    <Server className="w-3.5 h-3.5 text-indigo-600" />
                    DVR / NVR Recorder Channels & Configuration
                  </span>
                  <span className="text-[10px] font-bold text-indigo-800 bg-indigo-100 px-2 py-0.5 rounded">
                    Android Configurator & Quotations
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {/* Channels Selector */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Channels <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={channels}
                      onChange={(e) => setChannels(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs border border-indigo-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white font-bold text-slate-900"
                    >
                      <option value="4CH">4 Channel (4CH)</option>
                      <option value="8CH">8 Channel (8CH)</option>
                      <option value="16CH">16 Channel (16CH)</option>
                      <option value="32CH">32 Channel (32CH)</option>
                    </select>
                  </div>

                  {/* Recorder Classification */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Recorder Type</label>
                    <select
                      value={variant.includes('NVR') ? 'NVR' : variant.includes('XVR') ? 'XVR' : variant.includes('UVR') ? 'UVR' : 'DVR'}
                      onChange={(e) => {
                        const newType = e.target.value;
                        if (!variant || variant === 'DVR' || variant === 'NVR' || variant === 'UVR' || variant === 'XVR') {
                          setVariant(`${channels} ${newType}`);
                        }
                      }}
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white font-medium text-slate-900"
                    >
                      <option value="DVR">HD DVR (Digital Video Recorder)</option>
                      <option value="NVR">NVR (Network Video Recorder)</option>
                      <option value="UVR">UVR (Universal Video Recorder)</option>
                      <option value="XVR">XVR (Hybrid 5-in-1 Recorder)</option>
                    </select>
                  </div>

                  {/* Channel Quick Summary */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Live Android Matching</label>
                    <div className="px-2.5 py-1.5 text-xs bg-white border border-indigo-200 rounded-lg font-mono text-indigo-900 flex items-center justify-between">
                      <span>Matches:</span>
                      <strong className="text-indigo-700 font-bold">{channels} Cameras</strong>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* SECTION 2: PRODUCT IDENTIFICATION */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Product Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Bullet Camera Outdoor 3MP HD Color + Mic"
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-semibold text-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Model / SKU Code</label>
            <input
              type="text"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="e.g. PRO-CAM-3MP-BULLET"
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-slate-800"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Variant / Specifics</label>
          <input
            type="text"
            value={variant}
            onChange={(e) => setVariant(e.target.value)}
            placeholder="e.g. 3MP HD Color + Mic / 4 Channel 12V / 1TB Surveillance HDD"
            className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
          />
        </div>

        {/* SECTION 3: SPECIFICATIONS & DESCRIPTION */}
        <div className="space-y-3 pt-2 border-t border-slate-100">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Technical Specifications <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={2}
              required
              value={specification}
              onChange={(e) => setSpecification(e.target.value)}
              placeholder="Detailed bulleted or comma-separated technical specifications..."
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono leading-relaxed"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief customer-facing summary of equipment or service utility..."
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 leading-relaxed"
            />
          </div>
        </div>

        {/* SECTION 4: PRODUCT PHOTOGRAPH */}
        <div className="pt-2 border-t border-slate-100 space-y-2">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-bold text-slate-700">Product Photograph</label>
            <span className="text-[11px] text-slate-400">Firebase Cloud Storage Ready</span>
          </div>

          <input
            type="file"
            ref={fileInputRef}
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              if (e.target.files && e.target.files[0]) handleFileSelect(e.target.files[0]);
            }}
          />

          {imageUrl ? (
            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 flex items-center gap-4">
              <div className="w-20 h-20 rounded-xl overflow-hidden border border-slate-200 bg-white shrink-0 shadow-2xs">
                <img src={imageUrl} alt="Preview" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              </div>
              <div className="flex-1 min-w-0 space-y-1">
                <div className="text-xs font-bold text-slate-800 truncate">{imageFileMeta?.name || 'Selected Photograph'}</div>
                <div className="text-[11px] text-slate-500">{imageFileMeta?.size || 'Image Ready'}</div>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold cursor-pointer"
                  >
                    Replace Image
                  </button>
                  <button
                    type="button"
                    onClick={handleRemoveImage}
                    className="px-2.5 py-1 bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 rounded-lg text-xs font-semibold cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setIsDraggingOver(true); }}
              onDragLeave={() => setIsDraggingOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDraggingOver(false);
                if (e.dataTransfer.files && e.dataTransfer.files[0]) handleFileSelect(e.dataTransfer.files[0]);
              }}
              className={`p-5 border-2 border-dashed rounded-2xl text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-1.5 ${
                isDraggingOver ? 'border-blue-500 bg-blue-50/50' : 'border-slate-300 bg-slate-50/50 hover:bg-slate-50'
              }`}
            >
              <Upload className="w-6 h-6 text-blue-600" />
              <div className="text-xs font-bold text-blue-600">Click or drag image to upload</div>
              <p className="text-[10px] text-slate-400">PNG, JPG, WEBP (Max 5MB)</p>
            </div>
          )}
        </div>

        {/* SECTION 5: PRICING, GST & UNIT TYPE (COST + PROFIT FORMULA) */}
        <div className="pt-2 border-t border-slate-100 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Cost & Profit Pricing Engine
            </span>
            <span className="text-[11px] text-blue-700 font-semibold bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
              GST calculated ONLY on Profit ({gstPercent}%)
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
            {/* Product Cost */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Product Cost (₹) <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">₹</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={productCost}
                  onChange={(e) => setProductCost(Math.max(0, Number(e.target.value)))}
                  placeholder="e.g. 950"
                  className="w-full pl-7 pr-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold text-slate-900 bg-white"
                />
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5">Admin procurement cost</p>
              {fieldErrors.productCost && (
                <p className="text-[11px] text-rose-600 mt-1 font-semibold">{fieldErrors.productCost}</p>
              )}
            </div>

            {/* Profit Amount */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Profit Margin (₹) <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">₹</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={profitAmount}
                  onChange={(e) => setProfitAmount(Math.max(0, Number(e.target.value)))}
                  placeholder="e.g. 350"
                  className="w-full pl-7 pr-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold text-slate-900 bg-white"
                />
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5">Admin editable margin</p>
              {fieldErrors.profitAmount && (
                <p className="text-[11px] text-rose-600 mt-1 font-semibold">{fieldErrors.profitAmount}</p>
              )}
            </div>

            {/* GST Rate */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                GST Rate (%) <span className="text-rose-500">*</span>
              </label>
              <select
                value={gstPercent}
                onChange={(e) => setGstPercent(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white font-semibold text-slate-800"
              >
                <option value={18}>18% (Standard Rate on Profit)</option>
                <option value={12}>12% (Telecom / Network Gear)</option>
                <option value={28}>28% (Luxury / Gate Automation)</option>
                <option value={5}>5% (Basic Sensors)</option>
                <option value={0}>0% (Exempt)</option>
              </select>
              <p className="text-[10px] text-slate-400 mt-0.5">Applied strictly on Profit</p>
            </div>

            {/* Unit Type */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Unit Type <span className="text-rose-500">*</span>
              </label>
              <select
                value={unitType}
                onChange={(e) => setUnitType(e.target.value as ProductUnitType)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white font-bold text-slate-800"
              >
                {PRODUCT_UNIT_TYPES.map((u) => (
                  <option key={u} value={u}>{u}</option>
                ))}
              </select>
              <p className="text-[10px] text-slate-400 mt-0.5">Invoicing / quoting billing unit</p>
            </div>
          </div>

          {/* Pricing Breakdown & Verification Display */}
          <div className="p-4 bg-gradient-to-r from-blue-50 via-indigo-50/50 to-slate-50 rounded-2xl border border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-blue-950 flex items-center gap-1.5">
                <DollarSign className="w-4 h-4 text-blue-600" />
                <span>Cost + Profit Formula Verification</span>
                <span className="px-1.5 py-0.5 rounded text-[10px] font-extrabold uppercase bg-emerald-100 text-emerald-800 border border-emerald-200">
                  GST ONLY ON PROFIT
                </span>
              </div>
              <div className="text-xs text-slate-700 flex flex-wrap items-center gap-2">
                <span className="bg-white/90 px-2 py-1 rounded-lg border border-slate-200 font-mono text-[11px]">
                  Cost: <strong>₹{productCost.toLocaleString('en-IN')}</strong>
                </span>
                <span>+</span>
                <span className="bg-white/90 px-2 py-1 rounded-lg border border-slate-200 font-mono text-[11px]">
                  Profit: <strong>₹{profitAmount.toLocaleString('en-IN')}</strong>
                </span>
                <span>+</span>
                <span className="bg-white/90 px-2 py-1 rounded-lg border border-slate-200 font-mono text-[11px] text-blue-800 font-bold">
                  GST {gstPercent}% (Auto): <strong>₹{pricingResult.gstAmount.toFixed(2)}</strong>
                </span>
              </div>
            </div>

            <div className="sm:text-right bg-white px-4 py-2.5 rounded-xl border border-blue-200 shadow-2xs">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Final Customer Price (App Selling Price)
              </div>
              <div className="text-2xl font-black text-blue-700 tracking-tight">
                ₹{pricingResult.finalCustomerPrice.toLocaleString('en-IN')}
              </div>
              <div className="text-[10px] font-bold text-slate-400 mt-0.5">
                {unitType} • Read-only Auto Computed
              </div>
            </div>
          </div>
        </div>

        {/* SECTION 6: CATALOG STATUS & STOCK */}
        <div className="pt-2 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
          <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200">
            <div>
              <div className="text-xs font-bold text-slate-800">Product Status (Active / Inactive)</div>
              <div className="text-[10px] text-slate-500">{isActive ? 'Active (Live in Customer App)' : 'Inactive (Hidden from Customer App)'}</div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>

          <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200">
            <div>
              <div className="text-xs font-bold text-slate-800">Stock Availability</div>
              <div className="text-[10px] text-slate-500">Inventory Status Flag</div>
            </div>
            <select
              value={stockStatus}
              onChange={(e) => setStockStatus(e.target.value as any)}
              className="text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg px-2.5 py-1 cursor-pointer focus:outline-none"
            >
              <option value="In Stock">In Stock</option>
              <option value="Low Stock">Low Stock</option>
              <option value="Out of Stock">Out of Stock</option>
            </select>
          </div>
        </div>

        {/* Progress Indicator */}
        {isSubmitting && (
          <div className="p-3 bg-blue-50 border border-blue-200 text-blue-800 rounded-xl text-xs flex items-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-blue-600 shrink-0" />
            <span className="font-semibold">
              {submissionStep === 'compressing'
                ? 'Compressing image asset...'
                : submissionStep === 'uploading'
                ? 'Uploading to Firebase Cloud Storage...'
                : submissionStep === 'upload_complete'
                ? 'Image uploaded! Persisting to Firestore...'
                : 'Saving catalog master document to Firestore...'}
            </span>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl shadow-sm shadow-blue-600/20 transition-all cursor-pointer flex items-center gap-1.5"
          >
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Check className="w-4 h-4" />
            )}
            <span>{editingProduct ? 'Save Changes' : 'Add to Catalog Master'}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};
