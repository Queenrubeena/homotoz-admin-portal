import React, { useMemo, useState } from 'react';
import { useAdminData } from '../../context/AdminDataContext';
import { formatINR, exportToCSV, printReportSection } from '../../utils/reportUtils';
import { SupplierPayableSummary } from '../../types';
import { Building2, AlertCircle, CheckCircle2, FileText, Search, Download, Printer } from 'lucide-react';

export const SupplierPayablesReport: React.FC = () => {
  const { getSupplierPayables, suppliers } = useAdminData();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'DUE_ONLY' | 'SETTLED'>('DUE_ONLY');

  // Compute live supplier payables
  const payables: SupplierPayableSummary[] = useMemo(() => {
    return getSupplierPayables();
  }, [getSupplierPayables]);

  // Filtered suppliers
  const filteredPayables = useMemo(() => {
    return payables.filter((p) => {
      const due = Number(p.dueAmount || 0);
      if (statusFilter === 'DUE_ONLY' && due <= 0) return false;
      if (statusFilter === 'SETTLED' && due > 0) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = (p.supplierName || '').toLowerCase().includes(q);
        const matchesPhone = (p.supplierPhone || '').toLowerCase().includes(q);
        const matchesGstin = (p.gstin || '').toLowerCase().includes(q);
        if (!matchesName && !matchesPhone && !matchesGstin) return false;
      }

      return true;
    });
  }, [payables, statusFilter, searchQuery]);

  // Aggregate Metrics
  const metrics = useMemo(() => {
    let totalPurchases = 0;
    let totalPaid = 0;
    let totalDue = 0;
    let suppliersWithDues = 0;

    payables.forEach((p) => {
      const pur = Number(p.totalPurchases || 0);
      const paid = Number(p.paidAmount || 0);
      const due = Number(p.dueAmount || 0);

      totalPurchases += pur;
      totalPaid += paid;
      if (due > 0) {
        totalDue += due;
        suppliersWithDues += 1;
      }
    });

    const paymentCoverage = totalPurchases > 0 ? (totalPaid / totalPurchases) * 100 : 0;

    return {
      totalPurchases,
      totalPaid,
      totalDue,
      totalSuppliers: payables.length,
      suppliersWithDues,
      paymentCoverage
    };
  }, [payables]);

  const handleExportCSV = () => {
    const headers = [
      'Supplier Name',
      'Phone Number',
      'Email',
      'GSTIN',
      'Address',
      'Total Purchases Billed (INR)',
      'Total Amount Paid (INR)',
      'Balance Payable Due (INR)',
      'Purchase Invoices Count',
      'Last Purchase Date',
      'Payment Status'
    ];

    const rows = filteredPayables.map((p) => [
      p.supplierName,
      p.supplierPhone,
      p.email || '—',
      p.gstin || '—',
      p.address || '—',
      Number(p.totalPurchases || 0),
      Number(p.paidAmount || 0),
      Number(p.dueAmount || 0),
      p.billsCount || 0,
      p.lastPurchaseDate || '—',
      p.status
    ]);

    exportToCSV('HOMOTOZ_Supplier_Payables_Report', headers, rows);
  };

  return (
    <div className="space-y-6">
      {/* Top Filter & Export Bar */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 print:hidden">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-semibold text-slate-500 mr-1">Filter Vendors:</span>
          <button
            type="button"
            onClick={() => setStatusFilter('DUE_ONLY')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              statusFilter === 'DUE_ONLY'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Pending Payables ({metrics.suppliersWithDues})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('ALL')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              statusFilter === 'ALL'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            All Vendors ({payables.length})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('SETTLED')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              statusFilter === 'SETTLED'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Fully Settled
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
            onClick={() => printReportSection('Supplier Payables')}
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
            <span className="text-xs font-semibold text-slate-500">Total Supplier Payables (Dues)</span>
            <span className="p-1.5 bg-rose-50 text-rose-600 rounded-lg">
              <AlertCircle className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-rose-700 mt-2">
            {formatINR(metrics.totalDue)}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Liabilities owed to {metrics.suppliersWithDues} vendor accounts
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Total Procurement Billed</span>
            <span className="p-1.5 bg-blue-50 text-blue-600 rounded-lg">
              <FileText className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">
            {formatINR(metrics.totalPurchases)}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Hardware & material purchase orders
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Total Settled with Vendors</span>
            <span className="p-1.5 bg-emerald-50 text-emerald-600 rounded-lg">
              <CheckCircle2 className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-emerald-700 mt-2">
            {formatINR(metrics.totalPaid)}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            {metrics.paymentCoverage.toFixed(1)}% settlement ratio
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Active Supply Partners</span>
            <span className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg">
              <Building2 className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-indigo-700 mt-2">
            {metrics.totalSuppliers} Vendors
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Approved OEMs and authorized distributors
          </p>
        </div>
      </div>

      {/* Search Filter */}
      <div className="relative w-full sm:w-80">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        <input
          type="text"
          placeholder="Search supplier by firm name, GSTIN, phone..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
      </div>

      {/* Payables Ledger Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">
            Supplier Accounts Payable Register ({filteredPayables.length})
          </h3>
          <span className="text-xs text-slate-500">
            Real-time balance based on PO bills and vendor settlements
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-semibold border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Supplier Firm</th>
                <th className="px-4 py-3">GSTIN / Contact</th>
                <th className="px-4 py-3 text-center">Bills Count</th>
                <th className="px-4 py-3 text-right">Total Procurement</th>
                <th className="px-4 py-3 text-right">Amount Settled</th>
                <th className="px-4 py-3 text-right">Balance Payable</th>
                <th className="px-4 py-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPayables.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400 text-xs">
                    No supplier payables records found matching current criteria.
                  </td>
                </tr>
              ) : (
                filteredPayables.map((p) => {
                  const due = Number(p.dueAmount || 0);
                  return (
                    <tr key={p.supplierId} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        {p.supplierName}
                        {p.address && <span className="block text-[11px] font-normal text-slate-400">{p.address}</span>}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        <div className="font-mono text-[11px]">{p.supplierPhone}</div>
                        {p.gstin && <div className="text-[10px] text-slate-400 font-mono">GST: {p.gstin}</div>}
                      </td>
                      <td className="px-4 py-3 text-center font-medium">{p.billsCount || 0} POs</td>
                      <td className="px-4 py-3 text-right font-medium text-slate-900">
                        {formatINR(p.totalPurchases)}
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-emerald-700">
                        {formatINR(p.paidAmount)}
                      </td>
                      <td className="px-4 py-3 text-right font-bold">
                        <span className={due > 0 ? 'text-rose-700 font-bold' : 'text-slate-400'}>
                          {due > 0 ? formatINR(due) : '₹0'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            due <= 0
                              ? 'bg-emerald-100 text-emerald-800'
                              : p.status === 'Partial'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {due <= 0 ? 'Paid' : p.status}
                        </span>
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
