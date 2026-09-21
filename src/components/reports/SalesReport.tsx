import React, { useMemo, useState } from 'react';
import { useAdminData } from '../../context/AdminDataContext';
import { ReportDateFilterBar } from './ReportDateFilterBar';
import {
  isDateWithinFilter,
  formatINR,
  exportToCSV,
  printReportSection,
  ReportDateFilter,
  getDateFilterLabel
} from '../../utils/reportUtils';
import { Badge } from '../common/Badge';
import { TrendingUp, ShoppingBag, CheckCircle, Clock, CreditCard, DollarSign, Search } from 'lucide-react';

export const SalesReport: React.FC = () => {
  const { orders } = useAdminData();
  const [dateFilter, setDateFilter] = useState<ReportDateFilter>('this_month');
  const [startDate, setStartDate] = useState<string>(
    new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]
  );
  const [endDate, setEndDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');

  // Filter orders by date
  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const orderDate = o.bookingDate || (o as any).orderDate || (o as any).createdAt || '';
      if (!isDateWithinFilter(orderDate, dateFilter, startDate, endDate)) {
        return false;
      }

      if (categoryFilter !== 'ALL' && o.category !== categoryFilter) {
        return false;
      }

      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesId = (o.id || '').toLowerCase().includes(query);
        const matchesCustomer = (o.customerName || '').toLowerCase().includes(query);
        const matchesPhone = (o.customerPhone || '').toLowerCase().includes(query);
        const matchesSummary = (o.itemSummary || '').toLowerCase().includes(query);
        if (!matchesId && !matchesCustomer && !matchesPhone && !matchesSummary) {
          return false;
        }
      }

      return true;
    });
  }, [orders, dateFilter, startDate, endDate, categoryFilter, searchQuery]);

  // Aggregate Metrics
  const metrics = useMemo(() => {
    let totalGrossSales = 0;
    let totalAdvanceCollected = 0;
    let totalBalanceDue = 0;
    let completedCount = 0;
    let cancelledCount = 0;
    let pendingCount = 0;
    const categoryTotals: Record<string, { count: number; revenue: number }> = {};
    const paymentStatusMap: Record<string, number> = {};

    filteredOrders.forEach((o) => {
      const total = Number(o.totalAmount || o.finalAmount || 0);
      const adv = Number(o.advancePaid || o.cashReceived || o.onlineReceived || 0);
      const bal = Math.max(0, total - adv);

      if (o.status !== 'Cancelled') {
        totalGrossSales += total;
        totalAdvanceCollected += adv;
        totalBalanceDue += bal;
      }

      if (o.status === 'Completed') completedCount++;
      else if (o.status === 'Cancelled') cancelledCount++;
      else pendingCount++;

      // Category breakdown
      const cat = o.category || 'Uncategorized';
      if (!categoryTotals[cat]) {
        categoryTotals[cat] = { count: 0, revenue: 0 };
      }
      if (o.status !== 'Cancelled') {
        categoryTotals[cat].count += 1;
        categoryTotals[cat].revenue += total;
      }

      // Payment status
      const ps = o.paymentStatus || 'Pending';
      paymentStatusMap[ps] = (paymentStatusMap[ps] || 0) + 1;
    });

    const activeOrdersCount = filteredOrders.length - cancelledCount;
    const averageOrderValue = activeOrdersCount > 0 ? Math.round(totalGrossSales / activeOrdersCount) : 0;

    return {
      totalGrossSales,
      totalAdvanceCollected,
      totalBalanceDue,
      totalOrders: filteredOrders.length,
      activeOrdersCount,
      completedCount,
      cancelledCount,
      pendingCount,
      averageOrderValue,
      categoryTotals,
      paymentStatusMap
    };
  }, [filteredOrders]);

  // CSV Export handler
  const handleExportCSV = () => {
    const headers = [
      'Order ID',
      'Booking Date',
      'Customer Name',
      'Customer Phone',
      'Category',
      'Items Summary',
      'Total Amount (INR)',
      'Advance Paid (INR)',
      'Balance Due (INR)',
      'Order Status',
      'Payment Status',
      'Assigned Technician'
    ];

    const rows = filteredOrders.map((o) => {
      const total = Number(o.totalAmount || o.finalAmount || 0);
      const adv = Number(o.advancePaid || o.cashReceived || 0);
      const bal = Math.max(0, total - adv);
      return [
        o.id,
        o.bookingDate || '',
        o.customerName || '',
        o.customerPhone || '',
        o.category || '',
        o.itemSummary || '',
        total,
        adv,
        bal,
        o.status,
        o.paymentStatus,
        o.technicianName || 'Unassigned'
      ];
    });

    exportToCSV(`HOMOTOZ_Sales_Report_${dateFilter}`, headers, rows);
  };

  return (
    <div className="space-y-6">
      {/* Date Filter & Export Header */}
      <ReportDateFilterBar
        filter={dateFilter}
        onFilterChange={setDateFilter}
        startDate={startDate}
        onStartDateChange={setStartDate}
        endDate={endDate}
        onEndDateChange={setEndDate}
        onExportCSV={handleExportCSV}
        onPrint={() => printReportSection('Sales Report')}
        subtitle={`Sales & revenue report filtered for: ${getDateFilterLabel(dateFilter, startDate, endDate)}`}
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Gross Sales Turnover</span>
            <span className="p-1.5 bg-blue-50 text-blue-600 rounded-lg">
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">
            {formatINR(metrics.totalGrossSales)}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            {metrics.activeOrdersCount} valid bookings in range
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Cash Collections</span>
            <span className="p-1.5 bg-emerald-50 text-emerald-600 rounded-lg">
              <CreditCard className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-emerald-700 mt-2">
            {formatINR(metrics.totalAdvanceCollected)}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Settled via UPI, Card, Net Banking & Cash
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Accounts Receivable (Dues)</span>
            <span className="p-1.5 bg-amber-50 text-amber-600 rounded-lg">
              <Clock className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-amber-700 mt-2">
            {formatINR(metrics.totalBalanceDue)}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Pending customer collections on delivery
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Average Order Value (AOV)</span>
            <span className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg">
              <DollarSign className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-indigo-700 mt-2">
            {formatINR(metrics.averageOrderValue)}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            {metrics.completedCount} fulfilled ({metrics.totalOrders > 0 ? Math.round((metrics.completedCount / metrics.totalOrders) * 100) : 0}% completion)
          </p>
        </div>
      </div>

      {/* Category Performance Quick Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">Category Sales Distribution</h3>
          <span className="text-xs text-slate-500 font-medium">
            {Object.keys(metrics.categoryTotals).length} active product lines
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 divide-y md:divide-y-0 md:divide-x divide-slate-100 p-3">
          {(Object.entries(metrics.categoryTotals) as [string, { count: number; revenue: number }][]).map(([cat, data]) => {
            const sharePct = metrics.totalGrossSales > 0 ? ((data.revenue / metrics.totalGrossSales) * 100).toFixed(1) : '0';
            return (
              <div key={cat} className="p-3">
                <div className="text-xs font-medium text-slate-600 truncate">{cat}</div>
                <div className="text-lg font-bold text-slate-900 mt-1">{formatINR(data.revenue)}</div>
                <div className="flex items-center justify-between text-[11px] text-slate-400 mt-1">
                  <span>{data.count} bookings</span>
                  <span className="text-blue-600 font-semibold">{sharePct}%</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Search & Secondary Filter */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search by Order ID, customer, phone..."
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
            {Object.keys(metrics.categoryTotals).map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">
            Order Sales Transactions ({filteredOrders.length})
          </h3>
          <span className="text-xs text-slate-500">
            Realized turnover in selected range
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-semibold border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Order ID</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Category / Items</th>
                <th className="px-4 py-3 text-right">Order Value</th>
                <th className="px-4 py-3 text-right">Advance Paid</th>
                <th className="px-4 py-3 text-right">Balance Due</th>
                <th className="px-4 py-3 text-center">Fulfillment</th>
                <th className="px-4 py-3 text-center">Payment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-slate-400 text-xs">
                    No order sales found matching the selected filter criteria.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((o) => {
                  const total = Number(o.totalAmount || o.finalAmount || 0);
                  const adv = Number(o.advancePaid || o.cashReceived || 0);
                  const bal = Math.max(0, total - adv);

                  return (
                    <tr key={o.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-4 py-3 font-mono font-bold text-blue-700">{o.id}</td>
                      <td className="px-4 py-3 text-slate-500">{o.bookingDate || '—'}</td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900">{o.customerName}</div>
                        <div className="text-[11px] text-slate-400">{o.customerPhone}</div>
                      </td>
                      <td className="px-4 py-3 max-w-xs">
                        <span className="inline-block px-1.5 py-0.5 bg-slate-100 text-slate-700 rounded text-[10px] font-medium mr-1.5">
                          {o.category}
                        </span>
                        <span className="text-slate-600 truncate block mt-0.5">{o.itemSummary}</span>
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-slate-900">
                        {formatINR(total)}
                      </td>
                      <td className="px-4 py-3 text-right text-emerald-700 font-semibold">
                        {formatINR(adv)}
                      </td>
                      <td className="px-4 py-3 text-right text-amber-700 font-semibold">
                        {bal > 0 ? formatINR(bal) : '—'}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <Badge status={o.status} size="sm" />
                      </td>
                      <td className="px-4 py-3 text-center">
                        <Badge status={o.paymentStatus} size="sm" />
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
