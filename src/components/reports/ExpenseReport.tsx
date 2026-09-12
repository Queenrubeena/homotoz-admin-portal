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
import { EXPENSE_CATEGORIES } from '../../types';
import { Receipt, TrendingDown, DollarSign, Wallet, Search, ExternalLink } from 'lucide-react';

export const ExpenseReport: React.FC = () => {
  const { expenses } = useAdminData();
  const [dateFilter, setDateFilter] = useState<ReportDateFilter>('this_month');
  const [startDate, setStartDate] = useState<string>(
    new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]
  );
  const [endDate, setEndDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Filter expenses by date
  const filteredExpenses = useMemo(() => {
    return expenses.filter((e) => {
      const expDate = e.date || (e as any).createdAt || '';
      if (!isDateWithinFilter(expDate, dateFilter, startDate, endDate)) {
        return false;
      }

      if (categoryFilter !== 'ALL' && e.category !== categoryFilter) {
        return false;
      }

      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesCategory = (e.category || '').toLowerCase().includes(query);
        const matchesPayee = (e.vendorPayee || '').toLowerCase().includes(query);
        const matchesDesc = (e.description || '').toLowerCase().includes(query);
        const matchesRef = (e.referenceNumber || (e as any).expenseId || e.id || '').toLowerCase().includes(query);
        if (!matchesCategory && !matchesPayee && !matchesDesc && !matchesRef) {
          return false;
        }
      }

      return true;
    });
  }, [expenses, dateFilter, startDate, endDate, categoryFilter, searchQuery]);

  // Aggregate Metrics
  const metrics = useMemo(() => {
    let totalExpenseAmount = 0;
    let materialCost = 0;
    let operatingOverhead = 0;
    const byCategory: Record<string, number> = {};
    const byPaymentMode: Record<string, number> = {};

    filteredExpenses.forEach((e) => {
      const amt = Number(e.amount || 0);
      totalExpenseAmount += amt;

      if (e.category === 'Material Purchase') {
        materialCost += amt;
      } else {
        operatingOverhead += amt;
      }

      const cat = e.category || 'Miscellaneous';
      byCategory[cat] = (byCategory[cat] || 0) + amt;

      const mode = e.paymentMode || 'Cash';
      byPaymentMode[mode] = (byPaymentMode[mode] || 0) + amt;
    });

    return {
      totalExpenseAmount,
      materialCost,
      operatingOverhead,
      count: filteredExpenses.length,
      byCategory,
      byPaymentMode
    };
  }, [filteredExpenses]);

  // CSV Export handler
  const handleExportCSV = () => {
    const headers = [
      'Expense ID',
      'Date',
      'Category',
      'Vendor / Payee',
      'Description',
      'Payment Mode',
      'Amount (INR)',
      'Reference / Bill No',
      'Logged By'
    ];

    const rows = filteredExpenses.map((e) => [
      e.expenseId || e.id,
      e.date,
      e.category,
      e.vendorPayee || '—',
      e.description || '—',
      e.paymentMode || 'Cash',
      Number(e.amount || 0),
      e.referenceNumber || '—',
      e.createdByName || 'Admin'
    ]);

    exportToCSV(`HOMOTOZ_Expense_Report_${dateFilter}`, headers, rows);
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
        onPrint={() => printReportSection('Expense Report')}
        subtitle={`Operational and procurement expenditure audit for: ${getDateFilterLabel(dateFilter, startDate, endDate)}`}
      />

      {/* KPI Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Total Expense Outflow</span>
            <span className="p-1.5 bg-rose-50 text-rose-600 rounded-lg">
              <TrendingDown className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-rose-700 mt-2">
            {formatINR(metrics.totalExpenseAmount)}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            {metrics.count} logged outflow items
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Material Costs (COGS)</span>
            <span className="p-1.5 bg-blue-50 text-blue-600 rounded-lg">
              <Receipt className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-blue-700 mt-2">
            {formatINR(metrics.materialCost)}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Direct stock & hardware purchases
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Operating Overhead</span>
            <span className="p-1.5 bg-amber-50 text-amber-600 rounded-lg">
              <Wallet className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-amber-700 mt-2">
            {formatINR(metrics.operatingOverhead)}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Travel, salaries, tools, marketing & office
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Average Per Entry</span>
            <span className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg">
              <DollarSign className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-indigo-700 mt-2">
            {formatINR(metrics.count > 0 ? Math.round(metrics.totalExpenseAmount / metrics.count) : 0)}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Mean cost per recorded voucher
          </p>
        </div>
      </div>

      {/* Categorized Breakdown Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">Expense Category Distribution</h3>
          <span className="text-xs text-slate-500">
            {Object.keys(metrics.byCategory).length} categories with spend
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-semibold border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Classification</th>
                <th className="px-4 py-3 text-right">Outflow (INR)</th>
                <th className="px-4 py-3 text-right">Share of Total</th>
                <th className="px-4 py-3">Distribution Bar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {Object.entries(metrics.byCategory).length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-400 text-xs">
                    No expense records found in this date period.
                  </td>
                </tr>
              ) : (
                (Object.entries(metrics.byCategory) as [string, number][]).map(([cat, amt]) => {
                  const sharePct = metrics.totalExpenseAmount > 0 ? ((amt / metrics.totalExpenseAmount) * 100).toFixed(1) : '0';
                  return (
                    <tr key={cat} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3 font-semibold text-slate-900">{cat}</td>
                      <td className="px-4 py-3 text-slate-500">
                        {cat === 'Material Purchase' ? 'Direct COGS' : 'Operational Overhead'}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-slate-900">
                        {formatINR(amt)}
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-rose-600">
                        {sharePct}%
                      </td>
                      <td className="px-4 py-3 w-48">
                        <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                          <div
                            className="bg-rose-500 h-2 rounded-full"
                            style={{ width: `${Math.min(100, Math.max(0, Number(sharePct)))}%` }}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Filter & Search Controls */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search by payee, description, bill no..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <label className="text-xs text-slate-500 font-medium whitespace-nowrap">Filter Category:</label>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="text-xs border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white font-medium text-slate-700"
          >
            <option value="ALL">All Categories</option>
            {EXPENSE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Detailed Expense Ledger Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">
            Expense Outflow Log ({filteredExpenses.length} Records)
          </h3>
          <span className="text-xs text-slate-500">
            Realized cash and online debits
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-semibold border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Voucher / ID</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Vendor / Payee</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3">Payment Mode</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3 text-center">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredExpenses.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-400 text-xs">
                    No expense records found matching current criteria.
                  </td>
                </tr>
              ) : (
                filteredExpenses.map((e) => (
                  <tr key={e.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-3 font-mono font-bold text-slate-900">
                      {e.expenseId || e.id}
                    </td>
                    <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{e.date}</td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 bg-slate-100 text-slate-800 rounded font-medium text-[11px]">
                        {e.category}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">{e.vendorPayee || '—'}</td>
                    <td className="px-4 py-3 text-slate-600 max-w-xs truncate">{e.description || '—'}</td>
                    <td className="px-4 py-3 text-slate-600">{e.paymentMode || 'Cash'}</td>
                    <td className="px-4 py-3 text-right font-bold text-rose-700">
                      {formatINR(e.amount)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {e.receiptUrl ? (
                        <a
                          href={e.receiptUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-800 font-medium"
                        >
                          <span>View</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
