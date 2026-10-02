import React, { useState, useMemo } from 'react';
import { useAdminData } from '../../context/AdminDataContext';
import { useAuth } from '../../context/AuthContext';
import { Brand, ProductCategory } from '../../types';
import { Modal } from '../common/Modal';
import { Badge } from '../common/Badge';
import {
  Tag,
  Plus,
  Edit2,
  Trash2,
  Search,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Layers,
  ArrowUpDown,
  RefreshCw,
  Package,
  Check,
  X
} from 'lucide-react';

const CATEGORIES: ProductCategory[] = [
  'CCTV',
  'Door Lock',
  'Home Security',
  'Home Automation',
  'Motorized Gate'
];

interface BrandManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultCategory?: ProductCategory | string;
}

export const BrandManagementModal: React.FC<BrandManagementModalProps> = ({
  isOpen,
  onClose,
  defaultCategory
}) => {
  const { brands, products, addBrand, updateBrand, toggleBrandActive, deleteBrand } = useAdminData();
  const { isSuperAdmin, hasPermission } = useAuth();

  // Permissions check
  const canManageBrands = isSuperAdmin || hasPermission('brands', 'create') || hasPermission('products', 'create');

  // Filter & Search state
  const [selectedTab, setSelectedTab] = useState<string>(defaultCategory || 'All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Form Mode: 'list' | 'create' | 'edit'
  const [formMode, setFormMode] = useState<'list' | 'create' | 'edit'>('list');
  const [editingBrandId, setEditingBrandId] = useState<string | null>(null);

  // Form fields
  const [brandName, setBrandName] = useState<string>('');
  const [brandCategory, setBrandCategory] = useState<ProductCategory>(
    defaultCategory && CATEGORIES.includes(defaultCategory as ProductCategory)
      ? (defaultCategory as ProductCategory)
      : 'CCTV'
  );
  const [sortOrder, setSortOrder] = useState<number>(1);
  const [isActive, setIsActive] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Deletion confirmation
  const [brandToDelete, setBrandToDelete] = useState<Brand | null>(null);

  // Sync selected tab if defaultCategory changes
  React.useEffect(() => {
    if (defaultCategory && defaultCategory !== 'All') {
      setSelectedTab(defaultCategory);
      if (CATEGORIES.includes(defaultCategory as ProductCategory)) {
        setBrandCategory(defaultCategory as ProductCategory);
      }
    }
  }, [defaultCategory]);

  // Helper: HDD storage brands belong strictly to HDD catalog, never Camera Brand Management
  const isHddBrand = (name?: string | null): boolean => {
    if (!name) return false;
    const lower = name.trim().toLowerCase();
    return (
      lower === 'wd' ||
      lower === 'western digital' ||
      lower === 'seagate' ||
      lower === 'refurbished' ||
      lower === 'refurbished hdd' ||
      lower === 'brand-wd' ||
      lower === 'brand-seagate' ||
      lower === 'brand-refurbished'
    );
  };

  // Filtered brands list (Excludes HDD storage brands from camera brand management and ensures Proteq is not listed)
  const filteredBrands = useMemo(() => {
    return brands
      .filter((b) => !isHddBrand(b.name) && !isHddBrand(b.brandId))
      .filter((b) => (b.name || '').trim().toLowerCase() !== 'proteq' && (b.brandId || '').trim().toLowerCase() !== 'brand-proteq')
      .filter((b) => {
        const matchCat =
          selectedTab === 'All' ||
          b.category === selectedTab ||
          (selectedTab ? b.categoryId === `cat-${selectedTab.toLowerCase().replace(/\s+/g, '')}` : false) ||
          (selectedTab ? b.categoryIds?.includes(`cat-${selectedTab.toLowerCase().replace(/\s+/g, '')}`) : false);

        const q = (searchQuery || '').trim().toLowerCase();
        const matchQuery =
          !q ||
          (b.name ? b.name.toLowerCase().includes(q) : false) ||
          (b.category ? b.category.toLowerCase().includes(q) : false) ||
          (b.brandId ? b.brandId.toLowerCase().includes(q) : false);

        return matchCat && matchQuery;
      });
  }, [brands, selectedTab, searchQuery]);

  // Compute product count per brand
  const getProductCountForBrand = (brand: Brand) => {
    const bName = (brand?.name || '').trim().toLowerCase();
    return products.filter(
      (p) =>
        (brand?.brandId && p.brandId === brand.brandId) ||
        (bName && p.brand && p.brand.trim().toLowerCase() === bName)
    ).length;
  };

  const handleOpenCreate = () => {
    setBrandName('');
    setBrandCategory(
      selectedTab !== 'All' && CATEGORIES.includes(selectedTab as ProductCategory)
        ? (selectedTab as ProductCategory)
        : 'CCTV'
    );
    setSortOrder(brands.length + 1);
    setIsActive(true);
    setFormError(null);
    setEditingBrandId(null);
    setFormMode('create');
  };

  const handleOpenEdit = (brand: Brand) => {
    setBrandName(brand.name);
    setBrandCategory(
      CATEGORIES.includes(brand.category as ProductCategory)
        ? (brand.category as ProductCategory)
        : 'CCTV'
    );
    setSortOrder(brand.sortOrder ?? 1);
    setIsActive(brand.active !== undefined ? brand.active : true);
    setFormError(null);
    setEditingBrandId(brand.brandId);
    setFormMode('edit');
  };

  const handleSaveBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = brandName.trim();
    if (!cleanName) {
      setFormError('Please enter a valid brand name.');
      return;
    }

    if (isHddBrand(cleanName)) {
      setFormError(`"${cleanName}" belongs exclusively to the Surveillance HDD/Storage catalog and cannot be added as a Camera Brand.`);
      return;
    }

    // Check for duplicate in the same category
    const isDuplicate = brands.some(
      (b) =>
        b.brandId !== editingBrandId &&
        b.name &&
        b.name.trim().toLowerCase() === cleanName.toLowerCase() &&
        b.category === brandCategory
    );

    if (isDuplicate) {
      setFormError(`Brand "${cleanName}" already exists for the ${brandCategory} category.`);
      return;
    }

    setIsSubmitting(true);
    setFormError(null);

    try {
      if (formMode === 'create') {
        const categoryId = `cat-${brandCategory.toLowerCase().replace(/\s+/g, '')}`;
        await addBrand({
          name: cleanName,
          category: brandCategory,
          categoryId: categoryId,
          categoryIds: [categoryId],
          sortOrder: Number(sortOrder) || 1,
          active: isActive
        });
      } else if (formMode === 'edit' && editingBrandId) {
        const categoryId = `cat-${brandCategory.toLowerCase().replace(/\s+/g, '')}`;
        await updateBrand(editingBrandId, {
          name: cleanName,
          category: brandCategory,
          categoryId: categoryId,
          categoryIds: [categoryId],
          sortOrder: Number(sortOrder) || 1,
          active: isActive
        });
      }

      setFormMode('list');
      setEditingBrandId(null);
    } catch (err: any) {
      setFormError(err?.message || 'Failed to save brand.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!brandToDelete) return;
    setIsSubmitting(true);
    try {
      const res = await deleteBrand(brandToDelete.brandId);
      if (res.success) {
        setBrandToDelete(null);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Brand Master Management"
      subtitle="Configure authorized manufacturer and hardware brands per category stored in Firestore master data."
      maxWidth="3xl"
    >
      <div className="space-y-4">
        {/* Top Action Bar & Tabs */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          {/* Category Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
            <button
              type="button"
              onClick={() => setSelectedTab('All')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                selectedTab === 'All'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              All Categories ({brands.length})
            </button>
            {CATEGORIES.map((cat) => {
              const count = brands.filter((b) => b.category === cat).length;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedTab(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors flex items-center gap-1.5 ${
                    selectedTab === cat
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {cat}
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                      selectedTab === cat ? 'bg-blue-700 text-white' : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Add Brand Trigger */}
          {canManageBrands && formMode === 'list' && (
            <button
              type="button"
              onClick={handleOpenCreate}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold transition-colors shadow-xs shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Brand
            </button>
          )}
        </div>

        {/* Create / Edit Form Drawer */}
        {formMode !== 'list' && (
          <form
            onSubmit={handleSaveBrand}
            className="p-4 bg-slate-50 border border-blue-200 rounded-xl space-y-4 animate-in fade-in duration-150"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <Tag className="w-4 h-4 text-blue-600" />
                {formMode === 'create' ? 'Add New Brand to Master' : 'Edit Brand Configuration'}
              </h4>
              <button
                type="button"
                onClick={() => setFormMode('list')}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-md"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Brand Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  placeholder="e.g. Prama, CP Plus, Hikvision"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Category <span className="text-rose-500">*</span>
                </label>
                <select
                  value={brandCategory}
                  onChange={(e) => setBrandCategory(e.target.value as ProductCategory)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Sort Order / Priority
                </label>
                <input
                  type="number"
                  min="1"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(Number(e.target.value))}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white font-mono"
                />
              </div>

              <div className="sm:col-span-2 flex items-center justify-between sm:justify-start sm:gap-6 pt-5">
                <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-800">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
                  />
                  <span>Active & Available in Product Dropdowns</span>
                </label>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setFormMode('list')}
                disabled={isSubmitting}
                className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-200 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-lg text-xs font-semibold transition-colors shadow-xs"
              >
                {isSubmitting ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    {formMode === 'create' ? 'Save Brand to Firestore' : 'Update Brand'}
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {/* Search and Brand Table List */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search brand by name, category, or ID..."
                className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>
            <span className="text-[11px] text-slate-500 whitespace-nowrap font-medium">
              Showing {filteredBrands.length} of {brands.length} brands
            </span>
          </div>

          {filteredBrands.length === 0 ? (
            <div className="p-8 text-center bg-slate-50 border border-dashed border-slate-200 rounded-xl space-y-3">
              <Tag className="w-8 h-8 text-slate-300 mx-auto" />
              <div>
                <p className="text-xs font-bold text-slate-700">
                  {selectedTab === 'All'
                    ? 'No brands configured in Firestore.'
                    : `No brands configured for the ${selectedTab} category.`}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Brands created here will automatically appear in the Product Catalog form dropdowns in real time.
                </p>
              </div>
              {canManageBrands && formMode === 'list' && (
                <button
                  type="button"
                  onClick={handleOpenCreate}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold transition-colors shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add First {selectedTab !== 'All' ? selectedTab : ''} Brand
                </button>
              )}
            </div>
          ) : (
            <div className="border border-slate-200 rounded-xl overflow-hidden shadow-xs bg-white max-h-[360px] overflow-y-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold text-[11px] sticky top-0 z-10">
                  <tr>
                    <th className="px-3.5 py-2.5">Brand Name</th>
                    <th className="px-3.5 py-2.5">Category</th>
                    <th className="px-3.5 py-2.5 text-center">Sort Order</th>
                    <th className="px-3.5 py-2.5 text-center">Products</th>
                    <th className="px-3.5 py-2.5 text-center">Status</th>
                    {canManageBrands && <th className="px-3.5 py-2.5 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredBrands.map((brand) => {
                    const productCount = getProductCountForBrand(brand);
                    const isBrandActive = brand.active !== undefined ? brand.active : true;

                    return (
                      <tr key={brand.brandId} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-3.5 py-2.5">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900">{brand.name}</span>
                            <span className="text-[10px] font-mono text-slate-400">({brand.brandId})</span>
                          </div>
                        </td>

                        <td className="px-3.5 py-2.5">
                          <Badge variant="neutral" size="sm">
                            {brand.category || 'General'}
                          </Badge>
                        </td>

                        <td className="px-3.5 py-2.5 text-center font-mono text-slate-600">
                          {brand.sortOrder ?? 0}
                        </td>

                        <td className="px-3.5 py-2.5 text-center">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                              productCount > 0
                                ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            <Package className="w-3 h-3" />
                            {productCount}
                          </span>
                        </td>

                        <td className="px-3.5 py-2.5 text-center">
                          {canManageBrands ? (
                            <button
                              type="button"
                              onClick={() => toggleBrandActive(brand.brandId)}
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold transition-all ${
                                isBrandActive
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                                  : 'bg-slate-100 text-slate-500 border border-slate-200 hover:bg-slate-200'
                              }`}
                              title="Click to toggle active status"
                            >
                              {isBrandActive ? (
                                <>
                                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                  Active
                                </>
                              ) : (
                                <>
                                  <XCircle className="w-3 h-3 text-slate-400" />
                                  Inactive
                                </>
                              )}
                            </button>
                          ) : (
                            <Badge variant={isBrandActive ? 'success' : 'neutral'} size="sm">
                              {isBrandActive ? 'Active' : 'Inactive'}
                            </Badge>
                          )}
                        </td>

                        {canManageBrands && (
                          <td className="px-3.5 py-2.5 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => handleOpenEdit(brand)}
                                className="p-1 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                                title="Edit Brand"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setBrandToDelete(brand)}
                                className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors"
                                title="Delete Brand"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Delete Confirmation Alert Sub-Modal */}
        {brandToDelete && (
          <div className="fixed inset-0 z-60 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-100">
            <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-md w-full p-5 space-y-4">
              <div className="flex items-start gap-3">
                <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-600 shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900">Delete Brand "{brandToDelete.name}"?</h4>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Are you sure you want to remove this brand from Firestore?
                    {getProductCountForBrand(brandToDelete) > 0 && (
                      <span className="block mt-2 font-bold text-rose-600">
                        Warning: This brand is currently associated with {getProductCountForBrand(brandToDelete)} product(s).
                        The system will prevent deletion while products are referencing it.
                      </span>
                    )}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setBrandToDelete(null)}
                  disabled={isSubmitting}
                  className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleDeleteConfirm}
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 disabled:bg-rose-400 text-white rounded-lg text-xs font-semibold transition-colors shadow-xs"
                >
                  {isSubmitting ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      Deleting...
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-3.5 h-3.5" />
                      Confirm Delete
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Footer Close */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
          <div className="text-[11px] text-slate-500 flex items-center gap-1">
            <Tag className="w-3.5 h-3.5 text-blue-500" />
            <span>Master brands are synchronized with Cloud Firestore in real time.</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </Modal>
  );
};
