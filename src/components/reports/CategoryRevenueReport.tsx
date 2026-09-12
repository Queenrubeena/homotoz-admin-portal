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
import { ProductCategory } from '../../types';
import { Layers, TrendingUp, ShoppingCart, Percent, Award } from 'lucide-react';

const STANDARD_CATEGORIES: ProductCategory[] = [
  'CCTV',
  'Door Lock',
  'Home Security',
  'Home Automation',
  'Motorized Gate'
];

export const CategoryRevenueReport: React.FC = () => {
  const { orders } = useAdminData();
  const [dateFilter, setDateFilter] = useState<ReportDateFilter>('this_month');
  const [startDate, setStartDate] = useState<string>(
    new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]
  );
  const [endDate, setEndDate] = useState<string>(new Date().toISOString().split('T')[0]);

  // Aggregate Category Data
  const categoryStats = useMemo(() => {
    const ordersInRange = orders.filter((o) => {
      const d = o.bookingDate || (o as any).orderDate || (o as any).createdAt || '';
      return isDateWithinFilter(d, dateFilter, startDate, endDate) && o.status !== 'Cancelled';
    });

    let totalBusinessRevenue = 0;
    let totalValidOrders = ordersInRange.length;

    // Initialize all standard product categories
    const map: Record<
      string,
      {
        category: string;
        orderCount: number;
        completedCount: number;
        revenue: number;
        advanceCollected: number;
        balanceDue: number;
        itemsSold: Record<string, number>;
      }
    > = {};

    STANDARD_CATEGORIES.forEach((cat) => {
      map[cat] = {
        category: cat,
        orderCount: 0,
        completedCount: 0,
        revenue: 0,
        advanceCollected: 0,
        balanceDue: 0,
        itemsSold: {}
      };
    });

    ordersInRange.forEach((o) => {
      const cat = o.category || 'Other';
      if (!map[cat]) {
        map[cat] = {
          category: cat,
          orderCount: 0,
          completedCount: 0,
          revenue: 0,
          advanceCollected: 0,
          balanceDue: 0,
          itemsSold: {}
        };
      }

      const total = Number(o.totalAmount || o.finalAmount || 0);
      const adv = Number(o.advancePaid || o.cashReceived || 0);
      const bal = Math.max(0, total - adv);

      map[cat].orderCount += 1;
      if (o.status === 'Completed') map[cat].completedCount += 1;
      map[cat].revenue += total;
      map[cat].advanceCollected += adv;
      map[cat].balanceDue += bal;
      totalBusinessRevenue += total;

      if (o.items && o.items.length > 0) {
        o.items.forEach((item) => {
          map[cat].itemsSold[item.title] = (map[cat].itemsSold[item.title] || 0) + Number(item.quantity || 1);
        });
      } else if (o.itemSummary) {
        map[cat].itemsSold[o.itemSummary] = (map[cat].itemsSold[o.itemSummary] || 0) + 1;
      }
    });

    // Convert map to sorted array
    const list = Object.values(map)
      .map((entry) => {
        // Find top selling item
        let topItem = '—';
        let topCount = 0;
        Object.entries(entry.itemsSold).forEach(([itemName, count]) => {
          if (count > topCount) {
            topCount = count;
            topItem = `${itemName} (${count} units)`;
          }
        });

        const share = totalBusinessRevenue > 0 ? (entry.revenue / totalBusinessRevenue) * 100 : 0;
        const aov = entry.orderCount > 0 ? Math.round(entry.revenue / entry.orderCount) : 0;
        const completionRate = entry.orderCount > 0 ? (entry.completedCount / entry.orderCount) * 100 : 0;

        return {
          ...entry,
          share,
          aov,
          completionRate,
          topItem
        };
      })
      .sort((a, b) => b.revenue - a.revenue);

    const topCategory = list.length > 0 ? list[0] : null;

    return {
      list,
      totalBusinessRevenue,
      totalValidOrders,
      topCategory
    };
  }, [orders, dateFilter, startDate, endDate]);

  const handleExportCSV = () => {
    const headers = [
      'Category Name',
      'Total Orders',
      'Completed Orders',
      'Completion Rate (%)',
      'Total Revenue (INR)',
      'Share of Business (%)',
      'Average Order Value (INR)',
      'Cash Advance Collected (INR)',
      'Balance Receivables Due (INR)',
      'Top Selling Package / Hardware'
    ];

    const rows = categoryStats.list.map((c) => [
      c.category,
      c.orderCount,
      c.completedCount,
      `${c.completionRate.toFixed(1)}%`,
      c.revenue,
      `${c.share.toFixed(1)}%`,
      c.aov,
      c.advanceCollected,
      c.balanceDue,
      c.topItem
    ]);

    exportToCSV(`HOMOTOZ_Category_Revenue_Report_${dateFilter}`, headers, rows);
  };

  return (
    <div className="space-y-6">
      {/* Date Filter & Export Bar */}
      <ReportDateFilterBar
        filter={dateFilter}
        onFilterChange={setDateFilter}
        startDate={startDate}
        onStartDateChange={setStartDate}
        endDate={endDate}
        onEndDateChange={setEndDate}
        onExportCSV={handleExportCSV}
        onPrint={() => printReportSection('Category Revenue Report')}
        subtitle={`Category turnover & product line contribution: ${getDateFilterLabel(dateFilter, startDate, endDate)}`}
      />

      {/* KPI Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Total Catalog Revenue</span>
            <span className="p-1.5 bg-blue-50 text-blue-600 rounded-lg">
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">
            {formatINR(categoryStats.totalBusinessRevenue)}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Across {categoryStats.totalValidOrders} orders in period
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Top Revenue Driver</span>
            <span className="p-1.5 bg-amber-50 text-amber-600 rounded-lg">
              <Award className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-amber-700 mt-2 truncate">
            {categoryStats.topCategory?.category || '—'}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            {formatINR(categoryStats.topCategory?.revenue)} ({categoryStats.topCategory?.share.toFixed(1)}% share)
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Highest Ticket Size</span>
            <span className="p-1.5 bg-emerald-50 text-emerald-600 rounded-lg">
              <ShoppingCart className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-emerald-700 mt-2">
            {formatINR(Math.max(...categoryStats.list.map((c) => c.aov), 0))}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Peak average revenue per booking
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Active Service Lines</span>
            <span className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg">
              <Layers className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-indigo-700 mt-2">
            {categoryStats.list.filter((c) => c.orderCount > 0).length} Categories
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Actively generating bookings
          </p>
        </div>
      </div>

      {/* Visual Category Contribution Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {categoryStats.list.map((c) => (
          <div key={c.category} className="bg-white rounded-xl border border-slate-200 shadow-xs p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900 text-sm">{c.category}</span>
              <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded-full text-xs font-bold">
                {c.share.toFixed(1)}% Share
              </span>
            </div>

            <div className="text-2xl font-extrabold text-blue-700">
              {formatINR(c.revenue)}
            </div>

            {/* Progress bar */}
            <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all"
                style={{ width: `${Math.min(100, Math.max(0, c.share))}%` }}
              />
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-xs text-slate-600">
              <div>
                <span className="text-slate-400 block text-[11px]">Bookings Volume</span>
                <span className="font-semibold text-slate-900">{c.orderCount} Orders</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Average Ticket Size</span>
                <span className="font-semibold text-slate-900">{formatINR(c.aov)}</span>
              </div>
            </div>

            {c.topItem !== '—' && (
              <div className="text-[11px] text-slate-500 bg-slate-50 p-2 rounded-lg border border-slate-100">
                <span className="font-semibold text-slate-700">Top Seller: </span>
                <span>{c.topItem}</span>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Detailed Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">
            Category Breakdown Matrix
          </h3>
          <span className="text-xs text-slate-500">
            Performance & receivables per service division
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-semibold border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3 text-center">Orders</th>
                <th className="px-4 py-3 text-center">Fulfilled Rate</th>
                <th className="px-4 py-3 text-right">Turnover</th>
                <th className="px-4 py-3 text-right">Share (%)</th>
                <th className="px-4 py-3 text-right">Avg Ticket Size</th>
                <th className="px-4 py-3 text-right">Collections</th>
                <th className="px-4 py-3 text-right">Receivables Due</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {categoryStats.list.map((c) => (
                <tr key={c.category} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-4 py-3 font-semibold text-slate-900">{c.category}</td>
                  <td className="px-4 py-3 text-center font-medium">{c.orderCount}</td>
                  <td className="px-4 py-3 text-center font-medium text-emerald-700">
                    {c.completionRate.toFixed(0)}%
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-slate-900">
                    {formatINR(c.revenue)}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-blue-700">
                    {c.share.toFixed(1)}%
                  </td>
                  <td className="px-4 py-3 text-right font-medium text-slate-800">
                    {formatINR(c.aov)}
                  </td>
                  <td className="px-4 py-3 text-right font-medium text-emerald-700">
                    {formatINR(c.advanceCollected)}
                  </td>
                  <td className="px-4 py-3 text-right font-medium text-amber-700">
                    {c.balanceDue > 0 ? formatINR(c.balanceDue) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
