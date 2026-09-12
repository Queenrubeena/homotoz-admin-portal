import React, { useMemo, useState } from 'react';
import { useAdminData } from '../../context/AdminDataContext';
import { formatINR, exportToCSV, printReportSection } from '../../utils/reportUtils';
import { Badge } from '../common/Badge';
import { Package, AlertTriangle, DollarSign, TrendingUp, Search, Download, Printer } from 'lucide-react';

export const InventoryValuationReport: React.FC = () => {
  const { products } = useAdminData();
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [stockStatusFilter, setStockStatusFilter] = useState<'ALL' | 'LOW' | 'OUT' | 'HEALTHY'>('ALL');

  // Filter products
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const stock = Number(p.stock ?? 0);
      const minStock = Number(p.minStockLevel ?? 5);

      if (stockStatusFilter === 'LOW' && (stock <= 0 || stock > minStock)) return false;
      if (stockStatusFilter === 'OUT' && stock > 0) return false;
      if (stockStatusFilter === 'HEALTHY' && stock <= minStock) return false;

      if (categoryFilter !== 'ALL' && p.category !== categoryFilter) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = (p.name || '').toLowerCase().includes(q);
        const matchesSku = (p.sku || '').toLowerCase().includes(q);
        const matchesBrand = (p.brand || '').toLowerCase().includes(q);
        if (!matchesName && !matchesSku && !matchesBrand) return false;
      }

      return true;
    });
  }, [products, stockStatusFilter, categoryFilter, searchQuery]);

  // Aggregate Metrics
  const metrics = useMemo(() => {
    let totalStockUnits = 0;
    let totalAssetCostValue = 0;
    let totalRetailValue = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;
    const categoryValuation: Record<string, { units: number; costVal: number; retailVal: number }> = {};

    products.forEach((p) => {
      const stock = Math.max(0, Number(p.stock ?? 0));
      const sellingPrice = Number(p.price || 0);
      // Purchase cost fallback: purchasePrice, or 70% of selling price
      const unitCost = Number(p.purchasePrice || p.costPrice || (sellingPrice > 0 ? Math.round(sellingPrice * 0.7) : 0));
      const minStock = Number(p.minStockLevel ?? 5);

      const costVal = stock * unitCost;
      const retailVal = stock * sellingPrice;

      totalStockUnits += stock;
      totalAssetCostValue += costVal;
      totalRetailValue += retailVal;

      if (stock === 0) outOfStockCount++;
      else if (stock <= minStock) lowStockCount++;

      const cat = p.category || 'Uncategorized';
      if (!categoryValuation[cat]) {
        categoryValuation[cat] = { units: 0, costVal: 0, retailVal: 0 };
      }
      categoryValuation[cat].units += stock;
      categoryValuation[cat].costVal += costVal;
      categoryValuation[cat].retailVal += retailVal;
    });

    const potentialGrossMargin = totalRetailValue - totalAssetCostValue;
    const potentialMarginPct = totalRetailValue > 0 ? (potentialGrossMargin / totalRetailValue) * 100 : 0;

    return {
      totalProducts: products.length,
      totalStockUnits,
      totalAssetCostValue,
      totalRetailValue,
      potentialGrossMargin,
      potentialMarginPct,
      lowStockCount,
      outOfStockCount,
      categoryValuation
    };
  }, [products]);

  const handleExportCSV = () => {
    const headers = [
      'Product Name',
      'SKU / Model',
      'Category',
      'Brand',
      'Stock On-Hand (Units)',
      'Unit Purchase Cost (INR)',
      'Unit Selling Price (INR)',
      'Total Asset Cost Value (INR)',
      'Total Retail Value (INR)',
      'Potential Margin (INR)',
      'Potential Margin %',
      'Stock State'
    ];

    const rows = filteredProducts.map((p) => {
      const stock = Math.max(0, Number(p.stock ?? 0));
      const sellingPrice = Number(p.price || 0);
      const unitCost = Number(p.purchasePrice || p.costPrice || Math.round(sellingPrice * 0.7));
      const costVal = stock * unitCost;
      const retailVal = stock * sellingPrice;
      const margin = retailVal - costVal;
      const marginPct = retailVal > 0 ? ((margin / retailVal) * 100).toFixed(1) : '0';

      return [
        p.name,
        p.sku || '—',
        p.category,
        p.brand || '—',
        stock,
        unitCost,
        sellingPrice,
        costVal,
        retailVal,
        margin,
        `${marginPct}%`,
        p.stockStatus
      ];
    });

    exportToCSV('HOMOTOZ_Inventory_Asset_Valuation', headers, rows);
  };

  return (
    <div className="space-y-6">
      {/* Top Controls & Action Bar */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 print:hidden">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-semibold text-slate-500 mr-1">Filter Stock State:</span>
          <button
            type="button"
            onClick={() => setStockStatusFilter('ALL')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              stockStatusFilter === 'ALL'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            All Items ({products.length})
          </button>
          <button
            type="button"
            onClick={() => setStockStatusFilter('LOW')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              stockStatusFilter === 'LOW'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Low Stock ({metrics.lowStockCount})
          </button>
          <button
            type="button"
            onClick={() => setStockStatusFilter('OUT')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              stockStatusFilter === 'OUT'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Out of Stock ({metrics.outOfStockCount})
          </button>
          <button
            type="button"
            onClick={() => setStockStatusFilter('HEALTHY')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              stockStatusFilter === 'HEALTHY'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Optimal Stock
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 rounded-lg text-xs font-semibold transition-colors shadow-xs"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => printReportSection('Inventory Valuation')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-300 rounded-lg text-xs font-semibold transition-colors shadow-xs"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print / PDF</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Asset Valuation (At Cost)</span>
            <span className="p-1.5 bg-blue-50 text-blue-600 rounded-lg">
              <Package className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-blue-700 mt-2">
            {formatINR(metrics.totalAssetCostValue)}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Procurement investment in on-hand inventory
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Retail Asset Valuation</span>
            <span className="p-1.5 bg-emerald-50 text-emerald-600 rounded-lg">
              <DollarSign className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-emerald-700 mt-2">
            {formatINR(metrics.totalRetailValue)}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Total realizable market selling value
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Potential Gross Margin</span>
            <span className="text-xs font-bold px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-full">
              {metrics.potentialMarginPct.toFixed(1)}%
            </span>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">
            {formatINR(metrics.potentialGrossMargin)}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Estimated profit upon full stock realization
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Physical Stock Count</span>
            <span className="p-1.5 bg-amber-50 text-amber-600 rounded-lg">
              <AlertTriangle className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">
            {metrics.totalStockUnits.toLocaleString('en-IN')} Units
          </div>
          <p className="text-[11px] text-amber-700 font-medium mt-1">
            {metrics.lowStockCount} items low stock • {metrics.outOfStockCount} out of stock
          </p>
        </div>
      </div>

      {/* Category Breakdown Cards */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5 space-y-4">
        <h3 className="text-sm font-bold text-slate-900">Inventory Valuation by Category</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {(Object.entries(metrics.categoryValuation) as [string, { units: number; costVal: number; retailVal: number }][]).map(([cat, data]) => {
            const costShare = metrics.totalAssetCostValue > 0 ? ((data.costVal / metrics.totalAssetCostValue) * 100).toFixed(1) : '0';
            return (
              <div key={cat} className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <div className="text-xs font-bold text-slate-800 truncate">{cat}</div>
                <div className="text-sm font-bold text-blue-700 mt-1">{formatINR(data.costVal)}</div>
                <div className="text-[11px] text-slate-500 flex justify-between mt-1">
                  <span>{data.units} units</span>
                  <span className="font-semibold text-slate-700">{costShare}% cost</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search by product name, SKU, brand..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <label className="text-xs text-slate-500 font-medium whitespace-nowrap">Category:</label>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="text-xs border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white font-medium text-slate-700"
          >
            <option value="ALL">All Categories</option>
            {Object.keys(metrics.categoryValuation).map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Inventory Valuation Register Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">
            Stock Valuation Register ({filteredProducts.length} Models)
          </h3>
          <span className="text-xs text-slate-500">
            Current asset worth based on unit costs and selling prices
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-semibold border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Hardware Product</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3 text-center">Stock On-Hand</th>
                <th className="px-4 py-3 text-right">Unit Cost</th>
                <th className="px-4 py-3 text-right">Selling Price</th>
                <th className="px-4 py-3 text-right">Total Cost Value</th>
                <th className="px-4 py-3 text-right">Total Retail Value</th>
                <th className="px-4 py-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-400 text-xs">
                    No hardware catalog items found matching current filters.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p) => {
                  const stock = Math.max(0, Number(p.stock ?? 0));
                  const sellingPrice = Number(p.price || 0);
                  const unitCost = Number(p.purchasePrice || p.costPrice || Math.round(sellingPrice * 0.7));
                  const costVal = stock * unitCost;
                  const retailVal = stock * sellingPrice;

                  return (
                    <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900">{p.name}</div>
                        <div className="text-[11px] text-slate-400 font-mono">
                          {p.sku || p.productId || p.id} {p.brand ? `• ${p.brand}` : ''}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{p.category}</td>
                      <td className="px-4 py-3 text-center font-bold text-slate-900">
                        {stock} units
                      </td>
                      <td className="px-4 py-3 text-right text-slate-600 font-medium">
                        {formatINR(unitCost)}
                      </td>
                      <td className="px-4 py-3 text-right text-slate-900 font-medium">
                        {formatINR(sellingPrice)}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-blue-700">
                        {formatINR(costVal)}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-emerald-700">
                        {formatINR(retailVal)}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <Badge status={p.stockStatus} size="sm" />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
