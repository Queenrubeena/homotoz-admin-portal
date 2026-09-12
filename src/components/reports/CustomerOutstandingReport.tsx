import React, { useMemo, useState } from 'react';
import { useAdminData } from '../../context/AdminDataContext';
import { formatINR, exportToCSV, printReportSection } from '../../utils/reportUtils';
import { CustomerLedgerSummary } from '../../types';
import { CustomerLedgerModal } from '../ledger/CustomerLedgerModal';
import { Users, AlertCircle, CheckCircle2, Clock, Search, FileText, ArrowRight, Download, Printer } from 'lucide-react';

export const CustomerOutstandingReport: React.FC = () => {
  const { getAllCustomerLedgers } = useAdminData();
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'ALL' | 'DUE_ONLY' | 'OVERDUE'>('DUE_ONLY');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [isLedgerOpen, setIsLedgerOpen] = useState(false);

  // Fetch all customer ledgers
  const allLedgers: CustomerLedgerSummary[] = useMemo(() => {
    return getAllCustomerLedgers();
  }, [getAllCustomerLedgers]);

  // Filtered list
  const filteredLedgers = useMemo(() => {
    return allLedgers.filter((l) => {
      const balance = Number(l.outstandingBalance || 0);

      if (filterType === 'DUE_ONLY' && balance <= 0) return false;
      if (filterType === 'OVERDUE' && (balance <= 0 || l.status !== 'Overdue')) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = (l.customerName || '').toLowerCase().includes(q);
        const matchesPhone = (l.customerPhone || '').toLowerCase().includes(q);
        const matchesCity = (l.city || '').toLowerCase().includes(q);
        const matchesEmail = (l.customerEmail || '').toLowerCase().includes(q);
        if (!matchesName && !matchesPhone && !matchesCity && !matchesEmail) return false;
      }

      return true;
    });
  }, [allLedgers, filterType, searchQuery]);

  // Aggregate Metrics
  const metrics = useMemo(() => {
    let totalBilled = 0;
    let totalCollected = 0;
    let totalOutstanding = 0;
    let customersWithDues = 0;
    let overdueCount = 0;

    allLedgers.forEach((l) => {
      const billed = Number(l.totalBilling || 0);
      const collected = Number(l.totalReceived || 0);
      const out = Number(l.outstandingBalance || 0);

      totalBilled += billed;
      totalCollected += collected;
      if (out > 0) {
        totalOutstanding += out;
        customersWithDues += 1;
        if (l.status === 'Overdue') {
          overdueCount += 1;
        }
      }
    });

    const collectionRate = totalBilled > 0 ? (totalCollected / totalBilled) * 100 : 0;

    return {
      totalBilled,
      totalCollected,
      totalOutstanding,
      totalCustomers: allLedgers.length,
      customersWithDues,
      overdueCount,
      collectionRate
    };
  }, [allLedgers]);

  const handleExportCSV = () => {
    const headers = [
      'Customer ID',
      'Customer Name',
      'Phone Number',
      'Email',
      'City / Location',
      'Total Bookings',
      'Total Billed (INR)',
      'Total Collected (INR)',
      'Outstanding Balance (INR)',
      'Last Order Date',
      'Account Status'
    ];

    const rows = filteredLedgers.map((l) => [
      l.customerId,
      l.customerName,
      l.customerPhone,
      l.customerEmail || '—',
      l.city || '—',
      l.totalOrders || 0,
      Number(l.totalBilling || 0),
      Number(l.totalReceived || 0),
      Number(l.outstandingBalance || 0),
      l.lastOrderDate || '—',
      l.status
    ]);

    exportToCSV('HOMOTOZ_Customer_Outstanding_Receivables', headers, rows);
  };

  const handleOpenLedger = (customerId: string) => {
    setSelectedCustomerId(customerId);
    setIsLedgerOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Top Action & Summary Bar */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 print:hidden">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-semibold text-slate-500 mr-1">Filter Ledgers:</span>
          <button
            type="button"
            onClick={() => setFilterType('DUE_ONLY')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              filterType === 'DUE_ONLY'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Outstanding Dues Only ({metrics.customersWithDues})
          </button>
          <button
            type="button"
            onClick={() => setFilterType('OVERDUE')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              filterType === 'OVERDUE'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Overdue Accounts ({metrics.overdueCount})
          </button>
          <button
            type="button"
            onClick={() => setFilterType('ALL')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              filterType === 'ALL'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            All Accounts ({allLedgers.length})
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
            onClick={() => printReportSection('Customer Receivables')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-300 rounded-lg text-xs font-semibold transition-colors shadow-xs"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print / PDF</span>
          </button>
        </div>
      </div>

      {/* KPI Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Total Customer Receivables</span>
            <span className="p-1.5 bg-amber-50 text-amber-600 rounded-lg">
              <AlertCircle className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-amber-700 mt-2">
            {formatINR(metrics.totalOutstanding)}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            {metrics.customersWithDues} accounts with pending balance
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Total Lifetime Billed</span>
            <span className="p-1.5 bg-blue-50 text-blue-600 rounded-lg">
              <FileText className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">
            {formatINR(metrics.totalBilled)}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Across {metrics.totalCustomers} registered customer accounts
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Realized Collections</span>
            <span className="p-1.5 bg-emerald-50 text-emerald-600 rounded-lg">
              <CheckCircle2 className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-emerald-700 mt-2">
            {formatINR(metrics.totalCollected)}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            {metrics.collectionRate.toFixed(1)}% recovery efficiency
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Critical Overdue</span>
            <span className="p-1.5 bg-rose-50 text-rose-600 rounded-lg">
              <Clock className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-rose-700 mt-2">
            {metrics.overdueCount} Accounts
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Unsettled orders pending immediate follow-up
          </p>
        </div>
      </div>

      {/* Search Input */}
      <div className="relative w-full sm:w-80">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        <input
          type="text"
          placeholder="Search by customer name, phone, city..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
      </div>

      {/* Receivables Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">
            Customer Receivables Ledger ({filteredLedgers.length})
          </h3>
          <span className="text-xs text-slate-500">
            Real-time balance calculated from orders and settlements
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-semibold border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3 text-center">Orders</th>
                <th className="px-4 py-3 text-right">Total Invoiced</th>
                <th className="px-4 py-3 text-right">Total Received</th>
                <th className="px-4 py-3 text-right">Outstanding Due</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLedgers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-400 text-xs">
                    No customer accounts found matching current criteria.
                  </td>
                </tr>
              ) : (
                filteredLedgers.map((l) => {
                  const bal = Number(l.outstandingBalance || 0);
                  return (
                    <tr key={l.customerId} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        {l.customerName}
                        {l.city && <span className="block text-[11px] font-normal text-slate-400">{l.city}</span>}
                      </td>
                      <td className="px-4 py-3 text-slate-600 font-mono text-[11px]">{l.customerPhone}</td>
                      <td className="px-4 py-3 text-center font-medium">{l.totalOrders || 0}</td>
                      <td className="px-4 py-3 text-right font-medium text-slate-900">
                        {formatINR(l.totalBilling)}
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-emerald-700">
                        {formatINR(l.totalReceived)}
                      </td>
                      <td className="px-4 py-3 text-right font-bold">
                        <span className={bal > 0 ? 'text-amber-700 font-bold' : 'text-slate-400'}>
                          {bal > 0 ? formatINR(bal) : '₹0'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            bal <= 0
                              ? 'bg-emerald-100 text-emerald-800'
                              : l.status === 'Overdue'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {bal <= 0 ? 'Settled' : l.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleOpenLedger(l.customerId)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-800"
                        >
                          <span>View Statement</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Customer Ledger Statement Modal */}
      {isLedgerOpen && selectedCustomerId && (
        <CustomerLedgerModal
          isOpen={isLedgerOpen}
          onClose={() => setIsLedgerOpen(false)}
          customerIdOrPhone={selectedCustomerId}
        />
      )}
    </div>
  );
};
