import React, { useState, useMemo } from 'react';
import { useAdminData } from '../../context/AdminDataContext';
import { CustomerLedgerModal } from '../ledger/CustomerLedgerModal';
import { RecordPaymentModal } from '../ledger/RecordPaymentModal';
import { CustomerLedgerSummary, SupplierPayableSummary, Payment } from '../../types';
import {
  FileSpreadsheet,
  IndianRupee,
  Search,
  Filter,
  Download,
  Plus,
  ArrowDownLeft,
  ArrowUpRight,
  Building2,
  Users,
  CreditCard,
  CheckCircle2,
  AlertCircle,
  Calendar,
  Clock,
  Eye,
  Receipt,
  Phone,
  Tag,
  ExternalLink,
  ChevronRight,
  TrendingDown,
  TrendingUp,
  ShieldCheck,
  RefreshCw
} from 'lucide-react';

export const CustomerLedgerPage: React.FC = () => {
  const {
    getAllCustomerLedgers,
    getSupplierPayables,
    payments,
    customers,
    orders,
    suppliers,
    purchases,
    setSelectedOrderIdForDetail
  } = useAdminData();

  // Active Main Tab: 'customers' | 'suppliers' | 'transactions'
  const [activeTab, setActiveTab] = useState<'customers' | 'suppliers' | 'transactions'>('customers');

  // Filters
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PAID' | 'PARTIAL' | 'DUE'>('ALL');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | 'month' | 'custom'>('all');
  const [customStartDate, setCustomStartDate] = useState<string>('');
  const [customEndDate, setCustomEndDate] = useState<string>('');

  // Modals
  const [selectedCustomerIdForLedger, setSelectedCustomerIdForLedger] = useState<string | null>(null);
  const [isRecordPaymentOpen, setIsRecordPaymentOpen] = useState<boolean>(false);
  const [recordPaymentInitialTarget, setRecordPaymentInitialTarget] = useState<'CUSTOMER' | 'SUPPLIER'>('CUSTOMER');
  const [recordPaymentInitialCustId, setRecordPaymentInitialCustId] = useState<string | undefined>(undefined);
  const [recordPaymentInitialSuppId, setRecordPaymentInitialSuppId] = useState<string | undefined>(undefined);

  // Compute all customer ledgers
  const allLedgers: CustomerLedgerSummary[] = useMemo(() => {
    return getAllCustomerLedgers();
  }, [getAllCustomerLedgers]);

  // Compute all supplier payables
  const supplierPayables: SupplierPayableSummary[] = useMemo(() => {
    return getSupplierPayables();
  }, [getSupplierPayables]);

  // Key Aggregates
  const totalCustomerReceivables = useMemo(() => {
    return allLedgers.reduce((sum, l) => sum + Math.max(0, l.outstandingBalance), 0);
  }, [allLedgers]);

  const totalCustomerBilling = useMemo(() => {
    return allLedgers.reduce((sum, l) => sum + l.totalBilling, 0);
  }, [allLedgers]);

  const totalRealizedCollections = useMemo(() => {
    return allLedgers.reduce((sum, l) => sum + l.totalReceived, 0);
  }, [allLedgers]);

  const totalSupplierPayablesDue = useMemo(() => {
    return supplierPayables.reduce((sum, s) => sum + s.dueAmount, 0);
  }, [supplierPayables]);

  const totalSupplierPurchases = useMemo(() => {
    return supplierPayables.reduce((sum, s) => sum + s.totalPurchases, 0);
  }, [supplierPayables]);

  // Filtered Customer Ledgers
  const filteredCustomerLedgers = useMemo(() => {
    return allLedgers.filter((ledger) => {
      // Status filter
      if (statusFilter === 'PAID' && ledger.status !== 'Paid') return false;
      if (statusFilter === 'PARTIAL' && ledger.status !== 'Partial') return false;
      if (statusFilter === 'DUE' && ledger.status !== 'Due') return false;

      // Date filter based on last transaction or order date
      const refDateStr = ledger.lastPaymentDate || ledger.lastOrderDate;
      if (dateFilter !== 'all' && refDateStr) {
        const refDate = new Date(refDateStr);
        const now = new Date();
        if (dateFilter === 'today') {
          if (!refDateStr.startsWith(now.toISOString().split('T')[0])) return false;
        } else if (dateFilter === 'month') {
          if (refDate.getFullYear() !== now.getFullYear() || refDate.getMonth() !== now.getMonth()) return false;
        } else if (dateFilter === 'custom') {
          if (customStartDate && new Date(refDateStr) < new Date(customStartDate)) return false;
          if (customEndDate && new Date(refDateStr) > new Date(`${customEndDate}T23:59:59`)) return false;
        }
      }

      // Search query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchName = ledger.customerName.toLowerCase().includes(query);
        const matchPhone = ledger.customerPhone.toLowerCase().includes(query);
        const matchEmail = (ledger.customerEmail || '').toLowerCase().includes(query);
        const matchCity = (ledger.city || '').toLowerCase().includes(query);
        const matchId = ledger.customerId.toLowerCase().includes(query);
        if (!matchName && !matchPhone && !matchEmail && !matchCity && !matchId) return false;
      }

      return true;
    });
  }, [allLedgers, statusFilter, dateFilter, customStartDate, customEndDate, searchQuery]);

  // Filtered Supplier Payables
  const filteredSupplierPayables = useMemo(() => {
    return supplierPayables.filter((supp) => {
      if (statusFilter === 'PAID' && supp.status !== 'Paid') return false;
      if (statusFilter === 'PARTIAL' && supp.status !== 'Partial') return false;
      if (statusFilter === 'DUE' && supp.status !== 'Due') return false;

      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchName = supp.supplierName.toLowerCase().includes(query);
        const matchPhone = supp.supplierPhone.toLowerCase().includes(query);
        const matchGst = (supp.gstin || '').toLowerCase().includes(query);
        if (!matchName && !matchPhone && !matchGst) return false;
      }

      return true;
    });
  }, [supplierPayables, statusFilter, searchQuery]);

  // Filtered Transactions
  const filteredTransactions = useMemo(() => {
    return payments.filter((p) => {
      if (p.isVoided || p.status === 'Voided') return false;

      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchName = (p.customerName || p.supplierName || '').toLowerCase().includes(query);
        const matchRef = (p.transactionRef || p.referenceNumber || p.id).toLowerCase().includes(query);
        const matchOrder = (p.orderId || p.purchaseId || '').toLowerCase().includes(query);
        if (!matchName && !matchRef && !matchOrder) return false;
      }

      if (dateFilter !== 'all' && p.paymentDate) {
        const pDate = new Date(p.paymentDate);
        const now = new Date();
        if (dateFilter === 'today') {
          if (!p.paymentDate.startsWith(now.toISOString().split('T')[0])) return false;
        } else if (dateFilter === 'month') {
          if (pDate.getFullYear() !== now.getFullYear() || pDate.getMonth() !== now.getMonth()) return false;
        } else if (dateFilter === 'custom') {
          if (customStartDate && new Date(p.paymentDate) < new Date(customStartDate)) return false;
          if (customEndDate && new Date(p.paymentDate) > new Date(`${customEndDate}T23:59:59`)) return false;
        }
      }

      return true;
    });
  }, [payments, searchQuery, dateFilter, customStartDate, customEndDate]);

  // Quick Action Handlers
  const handleOpenCustomerLedger = (customerIdOrPhone: string) => {
    setSelectedCustomerIdForLedger(customerIdOrPhone);
  };

  const handleRecordCustomerPayment = (customerId?: string) => {
    setRecordPaymentInitialTarget('CUSTOMER');
    setRecordPaymentInitialCustId(customerId);
    setRecordPaymentInitialSuppId(undefined);
    setIsRecordPaymentOpen(true);
  };

  const handleRecordSupplierPayout = (supplierId?: string) => {
    setRecordPaymentInitialTarget('SUPPLIER');
    setRecordPaymentInitialSuppId(supplierId);
    setRecordPaymentInitialCustId(undefined);
    setIsRecordPaymentOpen(true);
  };

  // Export Master Report to CSV
  const handleExportMasterCSV = () => {
    if (activeTab === 'customers') {
      const headers = [
        'Customer ID',
        'Customer Name',
        'Phone',
        'City',
        'Total Orders',
        'Total Billing (₹)',
        'Advance Received (₹)',
        'Total Received (₹)',
        'Refunds (₹)',
        'Outstanding Balance (₹)',
        'Payment Status',
        'Last Payment Date'
      ];

      const rows = filteredCustomerLedgers.map((l) => [
        `"${l.customerId}"`,
        `"${l.customerName.replace(/"/g, '""')}"`,
        `"${l.customerPhone}"`,
        `"${l.city || ''}"`,
        l.totalOrders,
        l.totalBilling,
        l.advanceReceived,
        l.totalReceived,
        l.refunds,
        l.outstandingBalance,
        `"${l.status}"`,
        `"${l.lastPaymentDate || 'N/A'}"`
      ]);

      const csvContent =
        'data:text/csv;charset=utf-8,' +
        [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement('a');
      link.setAttribute('href', encodedUri);
      link.setAttribute(
        'download',
        `HOMOTOZ_Customer_Receivables_${new Date().toISOString().split('T')[0]}.csv`
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else if (activeTab === 'suppliers') {
      const headers = [
        'Supplier ID',
        'Supplier Name',
        'Phone',
        'GSTIN',
        'Total Purchases (₹)',
        'Paid Amount (₹)',
        'Due Amount (₹)',
        'Bills Count',
        'Payment Status',
        'Last Payment Date'
      ];

      const rows = filteredSupplierPayables.map((s) => [
        `"${s.supplierId}"`,
        `"${s.supplierName.replace(/"/g, '""')}"`,
        `"${s.supplierPhone}"`,
        `"${s.gstin || ''}"`,
        s.totalPurchases,
        s.paidAmount,
        s.dueAmount,
        s.billsCount,
        `"${s.status}"`,
        `"${s.lastPaymentDate || 'N/A'}"`
      ]);

      const csvContent =
        'data:text/csv;charset=utf-8,' +
        [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement('a');
      link.setAttribute('href', encodedUri);
      link.setAttribute(
        'download',
        `HOMOTOZ_Supplier_Payables_${new Date().toISOString().split('T')[0]}.csv`
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  return (
    <div className="space-y-6 pb-12 animate-fadeIn">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Customer Ledger & Receivables / Payables
              </h1>
              <p className="text-xs text-slate-500">
                Real-time double-entry customer billing accounts, supplier payables & cash settlement
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            id="export-master-ledger-csv-btn"
            onClick={handleExportMasterCSV}
            className="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-2 border border-slate-200 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Export Report</span>
          </button>

          <button
            type="button"
            id="open-record-payment-modal-btn"
            onClick={() => handleRecordCustomerPayment()}
            className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-md shadow-blue-600/30 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Record Payment / Adjustment</span>
          </button>
        </div>
      </div>

      {/* KPI Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Customer Receivables (Total Due) */}
        <div className="bg-white rounded-2xl p-5 border border-rose-200/80 shadow-sm relative overflow-hidden group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-rose-700">
              Customer Receivables
            </span>
            <div className="w-8 h-8 rounded-lg bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600">
              <TrendingDown className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-black text-slate-900">
              ₹{totalCustomerReceivables.toLocaleString('en-IN')}
            </h3>
            <p className="text-xs text-rose-600 font-medium mt-1">
              Outstanding from {allLedgers.filter((l) => l.outstandingBalance > 0).length} customer accounts
            </p>
          </div>
        </div>

        {/* Realized Customer Collections */}
        <div className="bg-white rounded-2xl p-5 border border-emerald-200/80 shadow-sm relative overflow-hidden group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
              Total Realized Collections
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-black text-slate-900">
              ₹{totalRealizedCollections.toLocaleString('en-IN')}
            </h3>
            <p className="text-xs text-emerald-600 font-medium mt-1">
              From total billing of ₹{totalCustomerBilling.toLocaleString('en-IN')}
            </p>
          </div>
        </div>

        {/* Supplier Payables Due */}
        <div className="bg-white rounded-2xl p-5 border border-purple-200/80 shadow-sm relative overflow-hidden group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-purple-700">
              Supplier Payables Due
            </span>
            <div className="w-8 h-8 rounded-lg bg-purple-50 border border-purple-200 flex items-center justify-center text-purple-600">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-black text-slate-900">
              ₹{totalSupplierPayablesDue.toLocaleString('en-IN')}
            </h3>
            <p className="text-xs text-purple-600 font-medium mt-1">
              From {supplierPayables.filter((s) => s.dueAmount > 0).length} active supplier bills
            </p>
          </div>
        </div>

        {/* Net Working Capital Position */}
        <div className="bg-white rounded-2xl p-5 border border-blue-200/80 shadow-sm relative overflow-hidden group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-blue-700">
              Net Exposure (Rec. − Pay.)
            </span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-black text-slate-900">
              ₹{(totalCustomerReceivables - totalSupplierPayablesDue).toLocaleString('en-IN')}
            </h3>
            <p className="text-xs text-slate-500 font-medium mt-1">
              Net balance after settling all vendor dues
            </p>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex border-b border-slate-200 bg-white rounded-t-2xl px-6 pt-3 gap-2 shadow-sm">
        <button
          type="button"
          id="tab-customer-ledger-btn"
          onClick={() => setActiveTab('customers')}
          className={`py-3 px-4 border-b-2 font-bold text-sm flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'customers'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Customer Receivables & Ledgers</span>
          <span className="px-2 py-0.5 rounded-full text-xs bg-slate-100 text-slate-700 font-semibold">
            {allLedgers.length}
          </span>
        </button>

        <button
          type="button"
          id="tab-supplier-payables-btn"
          onClick={() => setActiveTab('suppliers')}
          className={`py-3 px-4 border-b-2 font-bold text-sm flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'suppliers'
              ? 'border-purple-600 text-purple-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>Supplier Payables</span>
          <span className="px-2 py-0.5 rounded-full text-xs bg-slate-100 text-slate-700 font-semibold">
            {supplierPayables.length}
          </span>
        </button>

        <button
          type="button"
          id="tab-payment-transactions-btn"
          onClick={() => setActiveTab('transactions')}
          className={`py-3 px-4 border-b-2 font-bold text-sm flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'transactions'
              ? 'border-emerald-600 text-emerald-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <CreditCard className="w-4 h-4" />
          <span>Financial Transactions Audit Log</span>
          <span className="px-2 py-0.5 rounded-full text-xs bg-slate-100 text-slate-700 font-semibold">
            {payments.length}
          </span>
        </button>
      </div>

      {/* Main Tab Content Card */}
      <div className="bg-white rounded-b-2xl border border-slate-200 border-t-0 p-6 shadow-sm space-y-5">
        {/* Filter Controls Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
          {/* Search Box */}
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              id="ledger-search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                activeTab === 'customers'
                  ? 'Search customer name, phone, city, ID...'
                  : activeTab === 'suppliers'
                  ? 'Search supplier name, phone, GSTIN...'
                  : 'Search UTR, order ID, payee...'
              }
              className="w-full pl-10 pr-4 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Status Filter Pill Bar */}
          <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-300 text-xs font-semibold">
            {[
              { id: 'ALL', label: 'All Status' },
              { id: 'DUE', label: 'Due Outstanding' },
              { id: 'PARTIAL', label: 'Partially Paid' },
              { id: 'PAID', label: 'Fully Settled' }
            ].map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setStatusFilter(st.id as any)}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  statusFilter === st.id
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>

          {/* Date Filter Presets */}
          <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-300 text-xs font-semibold">
            {[
              { id: 'all', label: 'All Time' },
              { id: 'today', label: 'Today' },
              { id: 'month', label: 'This Month' },
              { id: 'custom', label: 'Custom Date' }
            ].map((dt) => (
              <button
                key={dt.id}
                type="button"
                onClick={() => setDateFilter(dt.id as any)}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  dateFilter === dt.id
                    ? 'bg-slate-800 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                {dt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Custom Date Inputs if active */}
        {dateFilter === 'custom' && (
          <div className="flex items-center gap-3 bg-blue-50/60 p-3 rounded-xl border border-blue-200 text-xs">
            <span className="font-semibold text-blue-900">Select Date Window:</span>
            <div className="flex items-center gap-2">
              <span>From:</span>
              <input
                type="date"
                value={customStartDate}
                onChange={(e) => setCustomStartDate(e.target.value)}
                className="px-2.5 py-1 bg-white border border-slate-300 rounded-lg text-xs"
              />
            </div>
            <div className="flex items-center gap-2">
              <span>To:</span>
              <input
                type="date"
                value={customEndDate}
                onChange={(e) => setCustomEndDate(e.target.value)}
                className="px-2.5 py-1 bg-white border border-slate-300 rounded-lg text-xs"
              />
            </div>
          </div>
        )}

        {/* TAB 1: Customer Receivables & Ledgers Table */}
        {activeTab === 'customers' && (
          <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-900 text-slate-200 border-b border-slate-800">
                    <th className="py-3 px-4 font-semibold">Customer Details</th>
                    <th className="py-3 px-3 font-semibold text-center w-20">Orders</th>
                    <th className="py-3 px-3 font-semibold text-right">Total Billing</th>
                    <th className="py-3 px-3 font-semibold text-right">Advance Paid</th>
                    <th className="py-3 px-3 font-semibold text-right">Total Received</th>
                    <th className="py-3 px-3 font-semibold text-right">Refunds</th>
                    <th className="py-3 px-4 font-semibold text-right">Outstanding Due</th>
                    <th className="py-3 px-3 font-semibold text-center w-24">Status</th>
                    <th className="py-3 px-3 font-semibold text-center w-28">Last Payment</th>
                    <th className="py-3 px-4 font-semibold text-right w-36">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {filteredCustomerLedgers.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="py-14 text-center text-slate-400">
                        <div className="flex flex-col items-center justify-center gap-2">
                          <Users className="w-8 h-8 text-slate-300" />
                          <p className="text-sm">No customer ledger records match your filter criteria.</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredCustomerLedgers.map((ledger) => {
                      const hasDue = ledger.outstandingBalance > 0;
                      return (
                        <tr
                          key={ledger.customerId}
                          className="hover:bg-slate-50/80 transition-colors group cursor-pointer"
                          onClick={() => handleOpenCustomerLedger(ledger.customerId)}
                        >
                          {/* Customer Details */}
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-blue-500 text-white font-bold flex items-center justify-center text-sm shadow-sm flex-shrink-0">
                                {ledger.customerName.charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <h4 className="font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                                  {ledger.customerName}
                                </h4>
                                <div className="flex items-center gap-2 text-[11px] text-slate-500">
                                  <span className="font-mono">{ledger.customerPhone}</span>
                                  {ledger.city && <span>• {ledger.city}</span>}
                                </div>
                              </div>
                            </div>
                          </td>

                          {/* Total Orders */}
                          <td className="py-3.5 px-3 text-center font-bold text-slate-700">
                            {ledger.totalOrders}
                          </td>

                          {/* Total Billing */}
                          <td className="py-3.5 px-3 text-right font-mono font-semibold text-slate-900">
                            ₹{ledger.totalBilling.toLocaleString('en-IN')}
                          </td>

                          {/* Advance Paid */}
                          <td className="py-3.5 px-3 text-right font-mono text-emerald-700">
                            {ledger.advanceReceived > 0
                              ? `₹${ledger.advanceReceived.toLocaleString('en-IN')}`
                              : '—'}
                          </td>

                          {/* Total Received */}
                          <td className="py-3.5 px-3 text-right font-mono font-bold text-teal-700">
                            ₹{ledger.totalReceived.toLocaleString('en-IN')}
                          </td>

                          {/* Refunds */}
                          <td className="py-3.5 px-3 text-right font-mono text-amber-700">
                            {ledger.refunds > 0 ? `₹${ledger.refunds.toLocaleString('en-IN')}` : '—'}
                          </td>

                          {/* Outstanding Due */}
                          <td
                            className={`py-3.5 px-4 text-right font-mono font-black text-sm ${
                              hasDue ? 'text-rose-600' : 'text-emerald-600'
                            }`}
                          >
                            ₹{ledger.outstandingBalance.toLocaleString('en-IN')}
                          </td>

                          {/* Status */}
                          <td className="py-3.5 px-3 text-center">
                            <span
                              className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                                ledger.status === 'Paid'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : ledger.status === 'Partial'
                                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                                  : 'bg-rose-50 text-rose-700 border-rose-200'
                              }`}
                            >
                              {ledger.status === 'Paid' ? 'Paid' : ledger.status === 'Partial' ? 'Partial' : 'Due'}
                            </span>
                          </td>

                          {/* Last Payment Date */}
                          <td className="py-3.5 px-3 text-center text-[11px] text-slate-500 font-mono">
                            {ledger.lastPaymentDate
                              ? ledger.lastPaymentDate.substring(0, 10)
                              : '—'}
                          </td>

                          {/* Actions */}
                          <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleRecordCustomerPayment(ledger.customerId)}
                                className="px-2.5 py-1.5 bg-blue-50 hover:bg-blue-600 hover:text-white text-blue-700 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                                title="Record Payment"
                              >
                                + Pay
                              </button>
                              <button
                                type="button"
                                onClick={() => handleOpenCustomerLedger(ledger.customerId)}
                                className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                                title="View Statement"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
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
        )}

        {/* TAB 2: Supplier Payables Table */}
        {activeTab === 'suppliers' && (
          <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-900 text-slate-200 border-b border-slate-800">
                    <th className="py-3 px-4 font-semibold">Supplier Information</th>
                    <th className="py-3 px-3 font-semibold text-center w-24">Bills Count</th>
                    <th className="py-3 px-3 font-semibold text-right">Total Purchases</th>
                    <th className="py-3 px-3 font-semibold text-right">Paid Amount</th>
                    <th className="py-3 px-4 font-semibold text-right">Balance Due</th>
                    <th className="py-3 px-3 font-semibold text-center w-28">Status</th>
                    <th className="py-3 px-3 font-semibold text-center w-28">Last Payment</th>
                    <th className="py-3 px-4 font-semibold text-right w-36">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {filteredSupplierPayables.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-14 text-center text-slate-400">
                        <div className="flex flex-col items-center justify-center gap-2">
                          <Building2 className="w-8 h-8 text-slate-300" />
                          <p className="text-sm">No supplier records found.</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredSupplierPayables.map((supp) => (
                      <tr key={supp.supplierId} className="hover:bg-slate-50/80 transition-colors">
                        {/* Supplier Info */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-purple-600 text-white font-bold flex items-center justify-center text-sm shadow-sm flex-shrink-0">
                              {supp.supplierName.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <h4 className="font-bold text-slate-900">{supp.supplierName}</h4>
                              <div className="flex items-center gap-2 text-[11px] text-slate-500">
                                <span>{supp.supplierPhone}</span>
                                {supp.gstin && <span>• GST: {supp.gstin}</span>}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Bills Count */}
                        <td className="py-3.5 px-3 text-center font-bold text-slate-700">
                          {supp.billsCount}
                        </td>

                        {/* Total Purchases */}
                        <td className="py-3.5 px-3 text-right font-mono font-semibold text-slate-900">
                          ₹{supp.totalPurchases.toLocaleString('en-IN')}
                        </td>

                        {/* Paid Amount */}
                        <td className="py-3.5 px-3 text-right font-mono font-bold text-emerald-700">
                          ₹{supp.paidAmount.toLocaleString('en-IN')}
                        </td>

                        {/* Balance Due */}
                        <td
                          className={`py-3.5 px-4 text-right font-mono font-black text-sm ${
                            supp.dueAmount > 0 ? 'text-rose-600' : 'text-emerald-600'
                          }`}
                        >
                          ₹{supp.dueAmount.toLocaleString('en-IN')}
                        </td>

                        {/* Status */}
                        <td className="py-3.5 px-3 text-center">
                          <span
                            className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                              supp.status === 'Paid'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : supp.status === 'Partial'
                                ? 'bg-amber-50 text-amber-700 border-amber-200'
                                : 'bg-rose-50 text-rose-700 border-rose-200'
                            }`}
                          >
                            {supp.status === 'Paid' ? 'Paid' : supp.status === 'Partial' ? 'Partial' : 'Due'}
                          </span>
                        </td>

                        {/* Last Payment */}
                        <td className="py-3.5 px-3 text-center text-[11px] text-slate-500 font-mono">
                          {supp.lastPaymentDate ? supp.lastPaymentDate.substring(0, 10) : '—'}
                        </td>

                        {/* Action */}
                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => handleRecordSupplierPayout(supp.supplierId)}
                            className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-colors cursor-pointer"
                          >
                            + Payout
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: Financial Transactions Audit Log */}
        {activeTab === 'transactions' && (
          <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-900 text-slate-200 border-b border-slate-800">
                    <th className="py-3 px-4 font-semibold w-28">Date</th>
                    <th className="py-3 px-3 font-semibold w-28">Type</th>
                    <th className="py-3 px-4 font-semibold">Account / Party</th>
                    <th className="py-3 px-3 font-semibold">Reference / UTR</th>
                    <th className="py-3 px-3 font-semibold">Mode</th>
                    <th className="py-3 px-4 font-semibold text-right">Amount (₹)</th>
                    <th className="py-3 px-3 font-semibold text-center">Receipt</th>
                    <th className="py-3 px-3 font-semibold">Recorded By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {filteredTransactions.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-14 text-center text-slate-400">
                        No transactions recorded matching the filter.
                      </td>
                    </tr>
                  ) : (
                    filteredTransactions.map((tx) => (
                      <tr key={tx.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4 text-slate-600 font-mono text-[11px] whitespace-nowrap">
                          {tx.paymentDate ? tx.paymentDate.substring(0, 16) : 'N/A'}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-200">
                            {tx.type || 'PAYMENT'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-900 font-semibold">
                          {tx.customerName || tx.supplierName || 'Account Entry'}
                          {tx.orderId && (
                            <span className="text-[11px] text-blue-600 font-normal ml-2">
                              (Order #{tx.orderId})
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 font-mono text-slate-600 text-[11px]">
                          {tx.transactionRef || tx.referenceNumber || tx.id}
                        </td>
                        <td className="py-3 px-3 text-slate-700">{tx.paymentMode || tx.paymentMethod || 'UPI'}</td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                          ₹{Number(tx.amount ?? tx.amountPaid ?? 0).toLocaleString('en-IN')}
                        </td>
                        <td className="py-3 px-3 text-center">
                          {tx.receiptUrl ? (
                            <a
                              href={tx.receiptUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-blue-600 hover:text-blue-800 underline text-xs font-semibold inline-flex items-center gap-1"
                            >
                              <Receipt className="w-3.5 h-3.5" />
                              Slip
                            </a>
                          ) : (
                            <span className="text-slate-300">—</span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-slate-500 text-[11px]">
                          {tx.collectedBy || tx.createdByName || 'Admin'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Customer Ledger Modal */}
      {selectedCustomerIdForLedger && (
        <CustomerLedgerModal
          isOpen={Boolean(selectedCustomerIdForLedger)}
          onClose={() => setSelectedCustomerIdForLedger(null)}
          customerIdOrPhone={selectedCustomerIdForLedger}
        />
      )}

      {/* Record Payment / Adjustment Modal */}
      {isRecordPaymentOpen && (
        <RecordPaymentModal
          isOpen={isRecordPaymentOpen}
          onClose={() => setIsRecordPaymentOpen(false)}
          initialTargetType={recordPaymentInitialTarget}
          initialCustomerId={recordPaymentInitialCustId}
          initialSupplierId={recordPaymentInitialSuppId}
        />
      )}
    </div>
  );
};
