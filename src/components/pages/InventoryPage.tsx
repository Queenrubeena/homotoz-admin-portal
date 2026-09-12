import React, { useState, useMemo } from 'react';
import { useAdminData } from '../../context/AdminDataContext';
import { useAuth } from '../../context/AuthContext';
import { Product, StockTransaction, StockMovementType } from '../../types';
import { formatAnyDate } from '../../utils/dateUtils';
import {
  Boxes,
  Package,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  RefreshCw,
  Search,
  Filter,
  Plus,
  Minus,
  Sliders,
  History,
  FileText,
  DollarSign,
  TrendingUp,
  Tag,
  Hash,
  X,
  CheckCircle2,
  AlertCircle,
  Building2,
  ShoppingCart,
  Download,
  Printer,
  ChevronRight,
  Layers,
  ShieldAlert
} from 'lucide-react';

interface InventoryPageProps {
  onNavigateToPurchases?: () => void;
}

export const InventoryPage: React.FC<InventoryPageProps> = ({ onNavigateToPurchases }) => {
  const {
    products,
    stockTransactions,
    adjustStock,
    lowStockProducts,
    outOfStockProducts,
    setActiveSection,
    addToast
  } = useAdminData();

  const { isSuperAdmin, hasPermission, adminProfile } = useAuth();

  // Permissions
  const canAdjust = isSuperAdmin || hasPermission('inventory', 'edit') || hasPermission('products', 'edit');

  // Active view: 'inventory' | 'history'
  const [activeTab, setActiveTab] = useState<'inventory' | 'history'>('inventory');

  // Filter & Search states
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [stockStatusFilter, setStockStatusFilter] = useState<'ALL' | 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK'>('ALL');
  const [historyTypeFilter, setHistoryTypeFilter] = useState<string>('ALL');

  // Modals state
  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState(false);
  const [selectedProductForAdjust, setSelectedProductForAdjust] = useState<Product | null>(null);
  const [viewingProductHistory, setViewingProductHistory] = useState<Product | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Adjustment Form State
  const [adjustmentType, setAdjustmentType] = useState<'ADD' | 'SUBTRACT' | 'SET'>('ADD');
  const [adjustQuantity, setAdjustQuantity] = useState<string>('1');
  const [adjustReason, setAdjustReason] = useState<string>('Physical Count Audit');
  const [adjustNotes, setAdjustNotes] = useState<string>('');
  const [adjustSerials, setAdjustSerials] = useState<string>('');

  // Extract unique categories
  const categories = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return Array.from(set);
  }, [products]);

  // Filtered Products
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      // Search
      const query = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !query ||
        p.name.toLowerCase().includes(query) ||
        (p.sku || '').toLowerCase().includes(query) ||
        (p.model || '').toLowerCase().includes(query) ||
        (p.category || '').toLowerCase().includes(query);

      // Category
      const matchesCategory = categoryFilter === 'ALL' || p.category === categoryFilter;

      // Stock Status
      const currentStock = Number(p.stock ?? 0);
      const minStock = Number(p.minStockLevel ?? 5);

      let matchesStock = true;
      if (stockStatusFilter === 'OUT_OF_STOCK') {
        matchesStock = currentStock <= 0;
      } else if (stockStatusFilter === 'LOW_STOCK') {
        matchesStock = currentStock > 0 && currentStock <= minStock;
      } else if (stockStatusFilter === 'IN_STOCK') {
        matchesStock = currentStock > minStock;
      }

      return matchesSearch && matchesCategory && matchesStock;
    });
  }, [products, searchQuery, categoryFilter, stockStatusFilter]);

  // Filtered Movement History
  const filteredHistory = useMemo(() => {
    return stockTransactions.filter((tx) => {
      const query = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !query ||
        tx.productName.toLowerCase().includes(query) ||
        (tx.sku || '').toLowerCase().includes(query) ||
        (tx.referenceNumber || '').toLowerCase().includes(query) ||
        (tx.reason || '').toLowerCase().includes(query) ||
        (tx.createdByName || '').toLowerCase().includes(query);

      const matchesType = historyTypeFilter === 'ALL' || tx.type === historyTypeFilter;

      return matchesSearch && matchesType;
    });
  }, [stockTransactions, searchQuery, historyTypeFilter]);

  // Inventory KPI Totals
  const totalCatalogItems = products.length;
  const totalStockOnHand = products.reduce((sum, p) => sum + Math.max(0, Number(p.stock ?? 0)), 0);
  const totalInventoryAssetValue = products.reduce((sum, p) => {
    const buyPrice = Number(p.purchasePrice || p.basePrice || p.price || 0);
    const stock = Math.max(0, Number(p.stock ?? 0));
    return sum + buyPrice * stock;
  }, 0);
  const totalLowStockCount = lowStockProducts.length;
  const totalOutOfStockCount = outOfStockProducts.length;

  // Handlers
  const handleOpenAdjust = (prod: Product) => {
    setSelectedProductForAdjust(prod);
    setAdjustmentType('ADD');
    setAdjustQuantity('1');
    setAdjustReason('Physical Count Audit');
    setAdjustNotes('');
    setAdjustSerials((prod.serialNumbers || []).join(', '));
    setIsAdjustModalOpen(true);
  };

  const handleAdjustSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProductForAdjust) return;

    const currentStock = Number(selectedProductForAdjust.stock ?? 0);
    const qty = parseInt(adjustQuantity, 10);

    if (isNaN(qty) || qty <= 0) {
      addToast('error', 'Validation Error', 'Please enter a valid quantity greater than zero.');
      return;
    }

    let calculatedNewStock = currentStock;
    let finalType: StockMovementType = 'ADJUSTMENT_ADD';

    if (adjustmentType === 'ADD') {
      calculatedNewStock = currentStock + qty;
      finalType = 'ADJUSTMENT_ADD';
    } else if (adjustmentType === 'SUBTRACT') {
      if (qty > currentStock) {
        addToast(
          'error',
          'Stock Violation',
          `Cannot deduct ${qty} units. Current on-hand stock is only ${currentStock}. Stock cannot fall below 0.`
        );
        return;
      }
      calculatedNewStock = currentStock - qty;
      finalType = adjustReason.toLowerCase().includes('damage') ? 'DAMAGE_OUT' : 'ADJUSTMENT_SUBTRACT';
    } else if (adjustmentType === 'SET') {
      calculatedNewStock = qty;
      finalType = qty >= currentStock ? 'ADJUSTMENT_ADD' : 'ADJUSTMENT_SUBTRACT';
    }

    // Process serials
    const serialList = adjustSerials
      .split(/[,\n]/)
      .map((s) => s.trim())
      .filter(Boolean);

    setIsSubmitting(true);
    try {
      await adjustStock({
        productId: selectedProductForAdjust.productId || selectedProductForAdjust.id,
        newStock: calculatedNewStock,
        reason: adjustReason + (adjustNotes ? ` - ${adjustNotes}` : ''),
        type: finalType,
        serialNumbers: serialList.length > 0 ? serialList : undefined
      });

      setIsAdjustModalOpen(false);
      setSelectedProductForAdjust(null);
    } catch (err: any) {
      console.error('Stock adjustment failed:', err);
      addToast('error', 'Adjustment Failed', err.message || 'Could not update inventory stock.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoToPurchases = () => {
    if (onNavigateToPurchases) {
      onNavigateToPurchases();
    } else {
      setActiveSection('Purchases');
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Boxes className="w-7 h-7 text-blue-600" />
            Inventory & Stock Hub
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Real-time stock tracking, automated purchase stock-in, order fulfillment stock-out, and audit movement logs.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleGoToPurchases}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg shadow-sm transition-all cursor-pointer hover:shadow-blue-600/20"
          >
            <ShoppingCart className="w-4 h-4" />
            New Purchase / Stock-In
          </button>
        </div>
      </div>

      {/* Low Stock Banner Warning */}
      {(totalLowStockCount > 0 || totalOutOfStockCount > 0) && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200/80 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-amber-900">
                Low Stock Warning: {totalLowStockCount + totalOutOfStockCount} Products Need Restocking
              </h3>
              <p className="text-xs text-amber-700 mt-0.5">
                {totalOutOfStockCount > 0 && <span className="font-semibold text-rose-700">{totalOutOfStockCount} Out of Stock</span>}
                {totalOutOfStockCount > 0 && totalLowStockCount > 0 && ' and '}
                {totalLowStockCount > 0 && <span>{totalLowStockCount} below minimum safety threshold.</span>}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setStockStatusFilter('LOW_STOCK')}
              className="px-3 py-1.5 bg-white border border-amber-300 text-amber-800 text-xs font-semibold rounded-lg hover:bg-amber-100 transition-colors"
            >
              Filter Low Stock
            </button>
            <button
              onClick={handleGoToPurchases}
              className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors"
            >
              Create PO Bill
            </button>
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Catalog Items</p>
            <h3 className="text-2xl font-bold text-slate-900 mt-1">{totalCatalogItems}</h3>
            <p className="text-xs text-slate-500 font-medium mt-1">Active Hardware Models</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Package className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Stock On-Hand</p>
            <h3 className="text-2xl font-bold text-slate-900 mt-1">{totalStockOnHand} Units</h3>
            <p className="text-xs text-emerald-600 font-medium mt-1">Physical Warehouse Quantity</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Boxes className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Inventory Asset Valuation</p>
            <h3 className="text-2xl font-bold text-slate-900 mt-1">
              ₹{totalInventoryAssetValue.toLocaleString('en-IN')}
            </h3>
            <p className="text-xs text-slate-500 font-medium mt-1">Based on Purchase Cost</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <DollarSign className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Stock Alerts</p>
            <h3 className={`text-2xl font-bold mt-1 ${totalLowStockCount + totalOutOfStockCount > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
              {totalLowStockCount + totalOutOfStockCount} Items
            </h3>
            <p className="text-xs text-slate-500 font-medium mt-1">
              {totalOutOfStockCount} Zero Stock / {totalLowStockCount} Low
            </p>
          </div>
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${totalLowStockCount + totalOutOfStockCount > 0 ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-600'}`}>
            <AlertTriangle className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Main Tabs Header */}
      <div className="flex border-b border-slate-200 bg-white px-4 pt-2 rounded-t-xl">
        <button
          onClick={() => setActiveTab('inventory')}
          className={`px-4 py-3 text-sm font-semibold border-b-2 flex items-center gap-2 transition-all ${
            activeTab === 'inventory'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <Boxes className="w-4 h-4" />
          Hardware Stock Catalog ({products.length})
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={`px-4 py-3 text-sm font-semibold border-b-2 flex items-center gap-2 transition-all ${
            activeTab === 'history'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <History className="w-4 h-4" />
          Stock Movement Log ({stockTransactions.length})
        </button>
      </div>

      {/* INVENTORY TAB VIEW */}
      {activeTab === 'inventory' && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex flex-col lg:flex-row items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
              {/* Search Box */}
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search product, SKU, model..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Category Filter */}
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-700 focus:bg-white focus:outline-none"
              >
                <option value="ALL">All Categories ({categories.length})</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              {/* Stock Status Buttons */}
              <div className="inline-flex rounded-lg bg-slate-100 p-0.5 border border-slate-200 text-xs font-medium text-slate-600">
                <button
                  onClick={() => setStockStatusFilter('ALL')}
                  className={`px-3 py-1.5 rounded-md transition-all ${
                    stockStatusFilter === 'ALL' ? 'bg-white text-slate-900 shadow-xs font-semibold' : 'hover:text-slate-900'
                  }`}
                >
                  All
                </button>
                <button
                  onClick={() => setStockStatusFilter('IN_STOCK')}
                  className={`px-3 py-1.5 rounded-md transition-all ${
                    stockStatusFilter === 'IN_STOCK' ? 'bg-white text-emerald-700 shadow-xs font-semibold' : 'hover:text-slate-900'
                  }`}
                >
                  In Stock
                </button>
                <button
                  onClick={() => setStockStatusFilter('LOW_STOCK')}
                  className={`px-3 py-1.5 rounded-md transition-all ${
                    stockStatusFilter === 'LOW_STOCK' ? 'bg-white text-amber-700 shadow-xs font-semibold' : 'hover:text-slate-900'
                  }`}
                >
                  Low Stock ({totalLowStockCount})
                </button>
                <button
                  onClick={() => setStockStatusFilter('OUT_OF_STOCK')}
                  className={`px-3 py-1.5 rounded-md transition-all ${
                    stockStatusFilter === 'OUT_OF_STOCK' ? 'bg-white text-rose-700 shadow-xs font-semibold' : 'hover:text-slate-900'
                  }`}
                >
                  Out ({totalOutOfStockCount})
                </button>
              </div>
            </div>
          </div>

          {/* Products Stock Table */}
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
            {filteredProducts.length === 0 ? (
              <div className="p-12 text-center">
                <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-400 mb-3">
                  <Package className="w-8 h-8" />
                </div>
                <h3 className="text-base font-bold text-slate-900">No Products Found</h3>
                <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">
                  No hardware products match the selected criteria or search keyword.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50/80 border-b border-slate-200 text-xs uppercase font-semibold text-slate-500 tracking-wider">
                    <tr>
                      <th className="px-5 py-3.5">Product Details</th>
                      <th className="px-5 py-3.5">SKU & Model</th>
                      <th className="px-5 py-3.5 text-center">Current Stock</th>
                      <th className="px-5 py-3.5 text-center">Min Safety</th>
                      <th className="px-5 py-3.5 text-right">Purchase Price</th>
                      <th className="px-5 py-3.5 text-right">Selling Price</th>
                      <th className="px-5 py-3.5 text-right">Asset Value</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredProducts.map((prod) => {
                      const currentStock = Number(prod.stock ?? 0);
                      const minStock = Number(prod.minStockLevel ?? 5);
                      const purchasePrice = Number(prod.purchasePrice || prod.basePrice || prod.price || 0);
                      const sellingPrice = Number(prod.sellingPrice || prod.price || 0);
                      const assetValue = purchasePrice * currentStock;
                      const isLow = currentStock > 0 && currentStock <= minStock;
                      const isOut = currentStock <= 0;

                      return (
                        <tr key={prod.id} className="hover:bg-slate-50/60 transition-colors group">
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              {prod.imageUrl ? (
                                <img
                                  src={prod.imageUrl}
                                  alt={prod.name}
                                  className="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0"
                                />
                              ) : (
                                <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-sm shrink-0 border border-blue-100">
                                  {prod.name.charAt(0).toUpperCase()}
                                </div>
                              )}
                              <div>
                                <div className="font-semibold text-slate-900 group-hover:text-blue-600 transition-colors">
                                  {prod.name}
                                </div>
                                <span className="inline-block text-[11px] px-2 py-0.5 bg-slate-100 text-slate-600 rounded font-medium mt-0.5">
                                  {prod.category || 'General'}
                                </span>
                              </div>
                            </div>
                          </td>

                          <td className="px-5 py-4">
                            <div className="font-mono text-xs text-slate-800 font-semibold">
                              {prod.sku || 'SKU-NONE'}
                            </div>
                            {prod.model && (
                              <p className="text-[11px] text-slate-400 mt-0.5">Model: {prod.model}</p>
                            )}
                          </td>

                          <td className="px-5 py-4 text-center">
                            <span
                              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                                isOut
                                  ? 'bg-rose-100 text-rose-800 border border-rose-200'
                                  : isLow
                                  ? 'bg-amber-100 text-amber-800 border border-amber-200'
                                  : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                              }`}
                            >
                              {isOut ? <AlertCircle className="w-3.5 h-3.5" /> : isLow ? <AlertTriangle className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                              {currentStock} Units
                            </span>
                          </td>

                          <td className="px-5 py-4 text-center text-xs font-semibold text-slate-500">
                            {minStock} Units
                          </td>

                          <td className="px-5 py-4 text-right text-xs font-semibold text-slate-700">
                            ₹{purchasePrice.toLocaleString('en-IN')}
                          </td>

                          <td className="px-5 py-4 text-right text-xs font-bold text-slate-900">
                            ₹{sellingPrice.toLocaleString('en-IN')}
                          </td>

                          <td className="px-5 py-4 text-right">
                            <div className="font-bold text-slate-900 text-xs">
                              ₹{assetValue.toLocaleString('en-IN')}
                            </div>
                          </td>

                          <td className="px-5 py-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => setViewingProductHistory(prod)}
                                title="View Movement History"
                                className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                              >
                                <History className="w-4 h-4" />
                              </button>

                              {canAdjust && (
                                <button
                                  onClick={() => handleOpenAdjust(prod)}
                                  title="Adjust Stock"
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold rounded-lg border border-blue-200 transition-colors"
                                >
                                  <Sliders className="w-3.5 h-3.5" />
                                  Adjust
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* STOCK MOVEMENT HISTORY TAB VIEW */}
      {activeTab === 'history' && (
        <div className="space-y-4">
          {/* History Filters */}
          <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search history by product, reference #, user..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              <select
                value={historyTypeFilter}
                onChange={(e) => setHistoryTypeFilter(e.target.value)}
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-700 focus:bg-white focus:outline-none"
              >
                <option value="ALL">All Movement Types</option>
                <option value="PURCHASE_IN">Purchase Stock In (PO)</option>
                <option value="ORDER_OUT">Order Fulfillment Out</option>
                <option value="ADJUSTMENT_ADD">Audit Adjustment (+)</option>
                <option value="ADJUSTMENT_SUBTRACT">Audit Adjustment (-)</option>
                <option value="DAMAGE_OUT">Damaged / Broken Out</option>
                <option value="RETURN_IN">Customer Return In</option>
              </select>
            </div>
          </div>

          {/* History Table */}
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
            {filteredHistory.length === 0 ? (
              <div className="p-12 text-center">
                <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-400 mb-3">
                  <History className="w-8 h-8" />
                </div>
                <h3 className="text-base font-bold text-slate-900">No Movement Records</h3>
                <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">
                  Stock movements are automatically recorded when purchases are created, orders are completed, or inventory audits are performed.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50/80 border-b border-slate-200 text-xs uppercase font-semibold text-slate-500 tracking-wider">
                    <tr>
                      <th className="px-5 py-3.5">Timestamp</th>
                      <th className="px-5 py-3.5">Product & SKU</th>
                      <th className="px-5 py-3.5">Movement Type</th>
                      <th className="px-5 py-3.5 text-center">Qty Change</th>
                      <th className="px-5 py-3.5 text-center">Previous → New</th>
                      <th className="px-5 py-3.5">Reference / Reason</th>
                      <th className="px-5 py-3.5">Logged By</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredHistory.map((tx) => {
                      const isPositive = tx.quantityChange > 0;
                      return (
                        <tr key={tx.id} className="hover:bg-slate-50/60 transition-colors">
                          <td className="px-5 py-4 text-xs text-slate-500 whitespace-nowrap">
                            {formatAnyDate(tx.createdAt)}
                          </td>

                          <td className="px-5 py-4">
                            <div className="font-semibold text-slate-900">{tx.productName}</div>
                            {tx.sku && <span className="font-mono text-[11px] text-slate-400">SKU: {tx.sku}</span>}
                          </td>

                          <td className="px-5 py-4">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold ${
                                tx.type === 'PURCHASE_IN'
                                  ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                  : tx.type === 'ORDER_OUT'
                                  ? 'bg-purple-50 text-purple-700 border border-purple-200'
                                  : tx.type === 'DAMAGE_OUT'
                                  ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                  : isPositive
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-amber-50 text-amber-700 border border-amber-200'
                              }`}
                            >
                              {tx.type}
                            </span>
                          </td>

                          <td className="px-5 py-4 text-center">
                            <span
                              className={`font-bold text-xs inline-flex items-center gap-0.5 ${
                                isPositive ? 'text-emerald-600' : 'text-rose-600'
                              }`}
                            >
                              {isPositive ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
                              {isPositive ? `+${tx.quantityChange}` : tx.quantityChange}
                            </span>
                          </td>

                          <td className="px-5 py-4 text-center text-xs font-mono font-medium text-slate-700">
                            {tx.previousStock} → <span className="font-bold text-slate-900">{tx.newStock}</span>
                          </td>

                          <td className="px-5 py-4 text-xs text-slate-700">
                            <div className="font-medium text-slate-900">{tx.reason || 'General Movement'}</div>
                            {tx.referenceNumber && (
                              <span className="text-[11px] font-mono text-slate-400">Ref: {tx.referenceNumber}</span>
                            )}
                          </td>

                          <td className="px-5 py-4 text-xs text-slate-500">
                            {tx.createdByName || 'System Auto'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ADJUST STOCK MODAL */}
      {isAdjustModalOpen && selectedProductForAdjust && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in duration-150 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Sliders className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Adjust Inventory Stock</h3>
                  <p className="text-xs text-slate-500">{selectedProductForAdjust.name}</p>
                </div>
              </div>
              <button
                onClick={() => setIsAdjustModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAdjustSubmit} className="mt-4 space-y-4">
              {/* Product Current Stock Preview */}
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-400 uppercase font-semibold">Current On-Hand Stock</p>
                  <p className="text-xl font-bold text-slate-900 mt-0.5">
                    {selectedProductForAdjust.stock ?? 0} Units
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-400 uppercase font-semibold">SKU / Code</p>
                  <p className="text-xs font-mono font-bold text-slate-700 mt-0.5">
                    {selectedProductForAdjust.sku || 'N/A'}
                  </p>
                </div>
              </div>

              {/* Adjustment Mode */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Adjustment Type
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setAdjustmentType('ADD')}
                    className={`py-2 px-3 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                      adjustmentType === 'ADD'
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800 shadow-xs'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Stock (+)
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdjustmentType('SUBTRACT')}
                    className={`py-2 px-3 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                      adjustmentType === 'SUBTRACT'
                        ? 'bg-rose-50 border-rose-300 text-rose-800 shadow-xs'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Minus className="w-3.5 h-3.5" />
                    Deduct Stock (-)
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdjustmentType('SET')}
                    className={`py-2 px-3 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                      adjustmentType === 'SET'
                        ? 'bg-blue-50 border-blue-300 text-blue-800 shadow-xs'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Sliders className="w-3.5 h-3.5" />
                    Set Count (=)
                  </button>
                </div>
              </div>

              {/* Quantity */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Quantity Units <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={adjustQuantity}
                  onChange={(e) => setAdjustQuantity(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 font-bold focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              {/* Reason */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Authorized Reason <span className="text-rose-500">*</span>
                </label>
                <select
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                >
                  <option value="Physical Count Audit">Physical Count Audit</option>
                  <option value="Direct Supplier Purchase">Direct Supplier Purchase</option>
                  <option value="Customer Return Restock">Customer Return Restock</option>
                  <option value="Damaged / Defective Stock">Damaged / Defective Stock</option>
                  <option value="Theft or Loss Write-off">Theft or Loss Write-off</option>
                  <option value="Authorized Admin Adjustment">Authorized Admin Adjustment</option>
                </select>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Audit Notes / Reference #
                </label>
                <input
                  type="text"
                  placeholder="e.g. Annual audit count checked by Admin"
                  value={adjustNotes}
                  onChange={(e) => setAdjustNotes(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              {/* Serial Numbers */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Serial Numbers (Optional, comma-separated)
                </label>
                <input
                  type="text"
                  placeholder="e.g. SN-892183, SN-892184"
                  value={adjustSerials}
                  onChange={(e) => setAdjustSerials(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 font-mono focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              {/* Preview calculation */}
              <div className="p-3 bg-blue-50 rounded-xl border border-blue-200 flex items-center justify-between text-xs text-blue-900">
                <span>Resulting Stock After Adjustment:</span>
                <span className="font-bold text-sm">
                  {adjustmentType === 'ADD'
                    ? Number(selectedProductForAdjust.stock ?? 0) + (parseInt(adjustQuantity, 10) || 0)
                    : adjustmentType === 'SUBTRACT'
                    ? Math.max(0, Number(selectedProductForAdjust.stock ?? 0) - (parseInt(adjustQuantity, 10) || 0))
                    : parseInt(adjustQuantity, 10) || 0}{' '}
                  Units
                </span>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsAdjustModalOpen(false)}
                  className="px-4 py-2.5 rounded-lg border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold rounded-lg shadow-sm transition-all flex items-center gap-2"
                >
                  {isSubmitting ? (
                    <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : null}
                  Confirm Stock Adjustment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW SINGLE PRODUCT MOVEMENT HISTORY MODAL */}
      {viewingProductHistory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-3xl w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in duration-150 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <History className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">{viewingProductHistory.name}</h3>
                  <p className="text-xs text-slate-500">
                    SKU: {viewingProductHistory.sku || 'N/A'} • Current Stock: {viewingProductHistory.stock ?? 0}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setViewingProductHistory(null)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-4 space-y-3 max-h-[60vh] overflow-y-auto">
              {stockTransactions.filter(
                (tx) => tx.productId === viewingProductHistory.id || tx.productId === viewingProductHistory.productId
              ).length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-8">
                  No stock transactions recorded yet for this product.
                </p>
              ) : (
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold">
                      <tr>
                        <th className="px-3 py-2.5">Date</th>
                        <th className="px-3 py-2.5">Type</th>
                        <th className="px-3 py-2.5 text-center">Change</th>
                        <th className="px-3 py-2.5 text-center">Stock</th>
                        <th className="px-3 py-2.5">Reason / Ref</th>
                        <th className="px-3 py-2.5">User</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {stockTransactions
                        .filter(
                          (tx) => tx.productId === viewingProductHistory.id || tx.productId === viewingProductHistory.productId
                        )
                        .map((tx) => (
                          <tr key={tx.id} className="hover:bg-slate-50">
                            <td className="px-3 py-2.5 text-slate-500">{formatAnyDate(tx.createdAt)}</td>
                            <td className="px-3 py-2.5 font-semibold text-slate-800">{tx.type}</td>
                            <td className="px-3 py-2.5 text-center font-bold">
                              <span className={tx.quantityChange > 0 ? 'text-emerald-600' : 'text-rose-600'}>
                                {tx.quantityChange > 0 ? `+${tx.quantityChange}` : tx.quantityChange}
                              </span>
                            </td>
                            <td className="px-3 py-2.5 text-center font-mono">
                              {tx.previousStock} → {tx.newStock}
                            </td>
                            <td className="px-3 py-2.5 text-slate-700">{tx.reason || tx.referenceNumber || '-'}</td>
                            <td className="px-3 py-2.5 text-slate-500">{tx.createdByName || 'System'}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-end">
              <button
                type="button"
                onClick={() => setViewingProductHistory(null)}
                className="px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
