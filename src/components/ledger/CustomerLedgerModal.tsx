import React, { useState, useMemo } from 'react';
import { useAdminData } from '../../context/AdminDataContext';
import { CustomerLedgerSummary, LedgerEntry, LedgerEntryType } from '../../types';
import { RecordPaymentModal } from './RecordPaymentModal';
import {
  X,
  Printer,
  Download,
  Plus,
  User,
  Phone,
  Mail,
  MapPin,
  Calendar,
  IndianRupee,
  Receipt,
  ArrowDownLeft,
  ArrowUpRight,
  Filter,
  CheckCircle2,
  AlertTriangle,
  Clock,
  FileSpreadsheet,
  Tag,
  ExternalLink,
  ShieldAlert,
  Search
} from 'lucide-react';

interface CustomerLedgerModalProps {
  isOpen: boolean;
  onClose: () => void;
  customerIdOrPhone: string;
}

export const CustomerLedgerModal: React.FC<CustomerLedgerModalProps> = ({
  isOpen,
  onClose,
  customerIdOrPhone
}) => {
  const { getCustomerLedger, settings, setSelectedOrderIdForDetail } = useAdminData();

  const [dateFilter, setDateFilter] = useState<'all' | 'today' | 'month' | 'custom'>('all');
  const [customStartDate, setCustomStartDate] = useState<string>('');
  const [customEndDate, setCustomEndDate] = useState<string>('');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isRecordPaymentOpen, setIsRecordPaymentOpen] = useState<boolean>(false);
  const [previewReceiptUrl, setPreviewReceiptUrl] = useState<string | null>(null);

  // Retrieve fresh customer ledger from context
  const ledger: CustomerLedgerSummary | null = useMemo(() => {
    if (!isOpen || !customerIdOrPhone) return null;
    return getCustomerLedger(customerIdOrPhone);
  }, [isOpen, customerIdOrPhone, getCustomerLedger]);

  // Filter entries based on date, type, search
  const filteredEntries: LedgerEntry[] = useMemo(() => {
    if (!ledger || !ledger.entries) return [];

    return ledger.entries.filter((entry) => {
      const entryDate = new Date(entry.date);
      const now = new Date();

      // Date Filtering
      if (dateFilter === 'today') {
        const todayStr = now.toISOString().split('T')[0];
        if (!entry.date.startsWith(todayStr)) return false;
      } else if (dateFilter === 'month') {
        const currentYear = now.getFullYear();
        const currentMonth = now.getMonth();
        if (entryDate.getFullYear() !== currentYear || entryDate.getMonth() !== currentMonth) {
          return false;
        }
      } else if (dateFilter === 'custom') {
        if (customStartDate && new Date(entry.date) < new Date(customStartDate)) return false;
        if (customEndDate && new Date(entry.date) > new Date(`${customEndDate}T23:59:59`)) return false;
      }

      // Type Filtering
      if (typeFilter === 'INVOICE' && entry.type !== 'INVOICE') return false;
      if (typeFilter === 'PAYMENTS' && !['PAYMENT', 'ADVANCE_PAYMENT', 'BALANCE_PAYMENT'].includes(entry.type)) return false;
      if (typeFilter === 'REFUND' && entry.type !== 'REFUND') return false;
      if (typeFilter === 'ADJUSTMENTS' && !['CREDIT_NOTE', 'DEBIT_NOTE', 'ADJUSTMENT'].includes(entry.type)) return false;

      // Text Search
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesTitle = entry.title.toLowerCase().includes(query);
        const matchesDesc = (entry.description || '').toLowerCase().includes(query);
        const matchesRef = (entry.referenceNumber || '').toLowerCase().includes(query);
        const matchesOrder = (entry.orderId || '').toLowerCase().includes(query);
        if (!matchesTitle && !matchesDesc && !matchesRef && !matchesOrder) return false;
      }

      return true;
    });
  }, [ledger, dateFilter, customStartDate, customEndDate, typeFilter, searchQuery]);

  // Handle Statement Export to CSV
  const handleExportCSV = () => {
    if (!ledger) return;

    const headers = [
      'Date',
      'Transaction Type',
      'Title / Particulars',
      'Reference / UTR / Order',
      'Payment Mode',
      'Debit (₹)',
      'Credit (₹)',
      'Running Balance (₹)',
      'Notes'
    ];

    const rows = filteredEntries.map((e) => [
      `"${e.date}"`,
      `"${e.type}"`,
      `"${(e.title || '').replace(/"/g, '""')}"`,
      `"${(e.referenceNumber || e.orderId || e.referenceId || '').replace(/"/g, '""')}"`,
      `"${e.paymentMode || 'N/A'}"`,
      e.debit || 0,
      e.credit || 0,
      e.runningBalance || 0,
      `"${(e.notes || '').replace(/"/g, '""')}"`
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute(
      'download',
      `HOMOTOZ_Ledger_${ledger.customerName.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Handle Printable Statement View
  const handlePrint = () => {
    window.print();
  };

  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/75 backdrop-blur-sm overflow-y-auto animate-fadeIn print:p-0 print:bg-white">
        <div
          id="customer-ledger-modal-container"
          className="relative w-full max-w-6xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[96vh] print:max-h-none print:shadow-none print:border-none print:rounded-none"
        >
          {/* Header Bar */}
          <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800 print:bg-white print:text-slate-900 print:border-b-2 print:border-slate-300">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-600/30 border border-blue-500/40 flex items-center justify-center text-blue-400 print:hidden">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-xl font-bold tracking-tight">Customer Account Ledger & Statement</h2>
                  <span
                    className={`text-xs px-2.5 py-0.5 rounded-full font-bold border ${
                      ledger?.status === 'Paid'
                        ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                        : ledger?.status === 'Partial'
                        ? 'bg-amber-500/20 text-amber-400 border-amber-500/30'
                        : 'bg-rose-500/20 text-rose-400 border-rose-500/30'
                    }`}
                  >
                    {ledger?.status === 'Paid' ? 'Fully Paid' : ledger?.status === 'Partial' ? 'Partially Paid' : 'Due Outstanding'}
                  </span>
                </div>
                <p className="text-xs text-slate-400 print:text-slate-600">
                  Detailed real-time receivables & payment settlement history
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 print:hidden">
              <button
                type="button"
                id="record-ledger-payment-btn"
                onClick={() => setIsRecordPaymentOpen(true)}
                className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Record Payment</span>
              </button>

              <button
                type="button"
                id="export-ledger-csv-btn"
                onClick={handleExportCSV}
                className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Export CSV"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Export</span>
              </button>

              <button
                type="button"
                id="print-ledger-btn"
                onClick={handlePrint}
                className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Print Statement"
              >
                <Printer className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Print</span>
              </button>

              <button
                type="button"
                id="close-customer-ledger-modal-btn"
                onClick={onClose}
                className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer ml-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Modal Main Body */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {!ledger ? (
              <div className="text-center py-16">
                <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto mb-3" />
                <h3 className="text-lg font-bold text-slate-800">Customer Ledger Not Found</h3>
                <p className="text-sm text-slate-500 max-w-sm mx-auto mt-1">
                  Could not find ledger records for customer lookup "{customerIdOrPhone}".
                </p>
              </div>
            ) : (
              <>
                {/* Customer Information & Summary Cards */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                  {/* Customer Card */}
                  <div className="lg:col-span-4 bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-blue-600 text-white font-bold text-lg flex items-center justify-center shadow-md">
                        {ledger.customerName.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-slate-900 leading-tight">
                          {ledger.customerName}
                        </h3>
                        <p className="text-xs text-slate-500 font-mono">ID: {ledger.customerId}</p>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-200 space-y-1.5 text-xs text-slate-600">
                      <div className="flex items-center gap-2">
                        <Phone className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                        <span className="font-semibold text-slate-800">{ledger.customerPhone || 'N/A'}</span>
                      </div>
                      {ledger.customerEmail && (
                        <div className="flex items-center gap-2">
                          <Mail className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                          <span className="truncate">{ledger.customerEmail}</span>
                        </div>
                      )}
                      {(ledger.address || ledger.city) && (
                        <div className="flex items-start gap-2">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0 mt-0.5" />
                          <span className="truncate">
                            {[ledger.address, ledger.city].filter(Boolean).join(', ')}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Financial KPI Dashboard */}
                  <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 sm:gap-3">
                    {/* Total Orders */}
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex flex-col justify-between">
                      <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                        Total Orders
                      </p>
                      <div>
                        <p className="text-lg font-bold text-slate-900">{ledger.totalOrders}</p>
                        <p className="text-[10px] text-slate-400">Invoiced orders</p>
                      </div>
                    </div>

                    {/* Total Billing */}
                    <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-3 flex flex-col justify-between">
                      <p className="text-[11px] font-semibold text-blue-700 uppercase tracking-wider">
                        Total Billing
                      </p>
                      <div>
                        <p className="text-lg font-bold text-blue-900">
                          ₹{ledger.totalBilling.toLocaleString('en-IN')}
                        </p>
                        <p className="text-[10px] text-blue-600">All invoices</p>
                      </div>
                    </div>

                    {/* Advance Received */}
                    <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3 flex flex-col justify-between">
                      <p className="text-[11px] font-semibold text-emerald-700 uppercase tracking-wider">
                        Advance Paid
                      </p>
                      <div>
                        <p className="text-lg font-bold text-emerald-900">
                          ₹{ledger.advanceReceived.toLocaleString('en-IN')}
                        </p>
                        <p className="text-[10px] text-emerald-600">At booking</p>
                      </div>
                    </div>

                    {/* Total Received */}
                    <div className="bg-teal-50/70 border border-teal-200 rounded-xl p-3 flex flex-col justify-between">
                      <p className="text-[11px] font-semibold text-teal-700 uppercase tracking-wider">
                        Total Received
                      </p>
                      <div>
                        <p className="text-lg font-bold text-teal-900">
                          ₹{ledger.totalReceived.toLocaleString('en-IN')}
                        </p>
                        <p className="text-[10px] text-teal-600">Collections</p>
                      </div>
                    </div>

                    {/* Refunds */}
                    <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3 flex flex-col justify-between">
                      <p className="text-[11px] font-semibold text-amber-700 uppercase tracking-wider">
                        Refunds
                      </p>
                      <div>
                        <p className="text-lg font-bold text-amber-900">
                          ₹{ledger.refunds.toLocaleString('en-IN')}
                        </p>
                        <p className="text-[10px] text-amber-600">Returned</p>
                      </div>
                    </div>

                    {/* Outstanding Balance */}
                    <div
                      className={`rounded-xl p-3 border flex flex-col justify-between ${
                        ledger.outstandingBalance > 0
                          ? 'bg-rose-50 border-rose-200'
                          : 'bg-emerald-50 border-emerald-200'
                      }`}
                    >
                      <p
                        className={`text-[11px] font-semibold uppercase tracking-wider ${
                          ledger.outstandingBalance > 0 ? 'text-rose-700' : 'text-emerald-700'
                        }`}
                      >
                        Balance Due
                      </p>
                      <div>
                        <p
                          className={`text-lg font-bold ${
                            ledger.outstandingBalance > 0 ? 'text-rose-900' : 'text-emerald-900'
                          }`}
                        >
                          ₹{ledger.outstandingBalance.toLocaleString('en-IN')}
                        </p>
                        <p
                          className={`text-[10px] font-semibold ${
                            ledger.outstandingBalance > 0 ? 'text-rose-600' : 'text-emerald-600'
                          }`}
                        >
                          {ledger.outstandingBalance > 0 ? 'Receivable' : 'Settled'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Filters & Controls */}
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3 print:hidden">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    {/* Search in Ledger */}
                    <div className="relative flex-1 min-w-[200px] max-w-sm">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search particulars, UTR, order ID..."
                        className="w-full pl-9 pr-4 py-2 bg-white border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    {/* Date Presets */}
                    <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-slate-300 text-xs">
                      {[
                        { id: 'all', label: 'All Time' },
                        { id: 'today', label: 'Today' },
                        { id: 'month', label: 'This Month' },
                        { id: 'custom', label: 'Custom' }
                      ].map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setDateFilter(item.id as any)}
                          className={`px-3 py-1.5 rounded-md font-semibold transition-colors cursor-pointer ${
                            dateFilter === item.id
                              ? 'bg-blue-600 text-white shadow-sm'
                              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                          }`}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>

                    {/* Entry Type Filter */}
                    <select
                      value={typeFilter}
                      onChange={(e) => setTypeFilter(e.target.value)}
                      className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="ALL">All Entries</option>
                      <option value="INVOICE">Invoices Only</option>
                      <option value="PAYMENTS">Payments & Advance</option>
                      <option value="REFUND">Refunds Only</option>
                      <option value="ADJUSTMENTS">Credit / Debit Notes</option>
                    </select>
                  </div>

                  {/* Custom Date Inputs if 'custom' is active */}
                  {dateFilter === 'custom' && (
                    <div className="flex items-center gap-3 pt-2 border-t border-slate-200">
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-500 font-semibold">From:</span>
                        <input
                          type="date"
                          value={customStartDate}
                          onChange={(e) => setCustomStartDate(e.target.value)}
                          className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-500 font-semibold">To:</span>
                        <input
                          type="date"
                          value={customEndDate}
                          onChange={(e) => setCustomEndDate(e.target.value)}
                          className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Ledger Statement Table */}
                <div className="border border-slate-200 rounded-2xl overflow-hidden bg-white shadow-sm">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-900 text-slate-200 border-b border-slate-800">
                          <th className="py-3 px-4 font-semibold w-28">Date & Time</th>
                          <th className="py-3 px-3 font-semibold w-28">Type</th>
                          <th className="py-3 px-4 font-semibold">Particulars / Description</th>
                          <th className="py-3 px-3 font-semibold w-28">Reference / Mode</th>
                          <th className="py-3 px-3 font-semibold text-right w-24">Debit (₹)</th>
                          <th className="py-3 px-3 font-semibold text-right w-24">Credit (₹)</th>
                          <th className="py-3 px-4 font-semibold text-right w-32">Balance (₹)</th>
                          <th className="py-3 px-3 font-semibold text-center w-16 print:hidden">Proof</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-medium">
                        {filteredEntries.length === 0 ? (
                          <tr>
                            <td colSpan={8} className="py-12 text-center text-slate-400">
                              No ledger entries found matching the active filters.
                            </td>
                          </tr>
                        ) : (
                          filteredEntries.map((entry) => {
                            const isInvoice = entry.type === 'INVOICE';
                            const isAdvance = entry.type === 'ADVANCE_PAYMENT';
                            const isPayment = entry.type === 'PAYMENT' || entry.type === 'BALANCE_PAYMENT';
                            const isRefund = entry.type === 'REFUND';
                            const isCreditNote = entry.type === 'CREDIT_NOTE';
                            const isDebitNote = entry.type === 'DEBIT_NOTE';

                            return (
                              <tr
                                key={entry.id}
                                className={`hover:bg-slate-50/80 transition-colors ${
                                  isRefund
                                    ? 'bg-amber-50/30'
                                    : isCreditNote
                                    ? 'bg-purple-50/30'
                                    : ''
                                }`}
                              >
                                {/* Date */}
                                <td className="py-3 px-4 text-slate-600 font-mono text-[11px] whitespace-nowrap">
                                  {entry.date ? entry.date.replace('T', ' ').substring(0, 16) : 'N/A'}
                                </td>

                                {/* Type Badge */}
                                <td className="py-3 px-3 whitespace-nowrap">
                                  {isInvoice && (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-200">
                                      INVOICE
                                    </span>
                                  )}
                                  {isAdvance && (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                                      ADVANCE
                                    </span>
                                  )}
                                  {isPayment && (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-teal-100 text-teal-800 border border-teal-200">
                                      PAYMENT
                                    </span>
                                  )}
                                  {isRefund && (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                                      REFUND
                                    </span>
                                  )}
                                  {isCreditNote && (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-purple-100 text-purple-800 border border-purple-200">
                                      CREDIT NOTE
                                    </span>
                                  )}
                                  {isDebitNote && (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                                      DEBIT NOTE
                                    </span>
                                  )}
                                </td>

                                {/* Description & Links */}
                                <td className="py-3 px-4 text-slate-800">
                                  <div className="font-semibold">{entry.title}</div>
                                  {entry.description && (
                                    <div className="text-[11px] text-slate-500 line-clamp-2">
                                      {entry.description}
                                    </div>
                                  )}
                                  {entry.orderId && (
                                    <button
                                      type="button"
                                      onClick={() => setSelectedOrderIdForDetail(entry.orderId!)}
                                      className="text-[11px] text-blue-600 hover:text-blue-800 font-semibold inline-flex items-center gap-0.5 mt-0.5 cursor-pointer hover:underline"
                                    >
                                      View Order #{entry.orderId}
                                      <ExternalLink className="w-2.5 h-2.5" />
                                    </button>
                                  )}
                                </td>

                                {/* Reference / Mode */}
                                <td className="py-3 px-3 text-slate-600 text-[11px] whitespace-nowrap">
                                  <div>{entry.paymentMode || (isInvoice ? 'Invoice' : 'Auto')}</div>
                                  {entry.referenceNumber && (
                                    <div className="text-[10px] font-mono text-slate-400 truncate max-w-[100px]">
                                      {entry.referenceNumber}
                                    </div>
                                  )}
                                </td>

                                {/* Debit */}
                                <td className="py-3 px-3 text-right font-mono font-bold text-slate-900 whitespace-nowrap">
                                  {entry.debit > 0 ? `₹${entry.debit.toLocaleString('en-IN')}` : '—'}
                                </td>

                                {/* Credit */}
                                <td className="py-3 px-3 text-right font-mono font-bold text-emerald-600 whitespace-nowrap">
                                  {entry.credit > 0 ? `₹${entry.credit.toLocaleString('en-IN')}` : '—'}
                                </td>

                                {/* Running Balance */}
                                <td
                                  className={`py-3 px-4 text-right font-mono font-extrabold whitespace-nowrap ${
                                    entry.runningBalance > 0
                                      ? 'text-rose-600'
                                      : entry.runningBalance < 0
                                      ? 'text-purple-600'
                                      : 'text-emerald-700'
                                  }`}
                                >
                                  ₹{entry.runningBalance.toLocaleString('en-IN')}
                                  <span className="text-[10px] ml-1 font-normal text-slate-400">
                                    {entry.runningBalance > 0 ? 'Dr' : entry.runningBalance < 0 ? 'Cr' : ''}
                                  </span>
                                </td>

                                {/* Proof Attachment */}
                                <td className="py-3 px-3 text-center print:hidden">
                                  {entry.receiptUrl ? (
                                    <button
                                      type="button"
                                      onClick={() => setPreviewReceiptUrl(entry.receiptUrl!)}
                                      className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-md transition-colors cursor-pointer"
                                      title="View Receipt Slip"
                                    >
                                      <Receipt className="w-4 h-4" />
                                    </button>
                                  ) : (
                                    <span className="text-slate-300">—</span>
                                  )}
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Ledger Rules & Formula Footer Note */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-700">Accounting Formula:</span>
                    <span>Customer Balance = Invoices − Payments + (Refunds / Adjustments)</span>
                  </div>
                  <div>
                    <span>Last Transaction: <strong>{ledger.lastPaymentDate ? ledger.lastPaymentDate.substring(0, 10) : ledger.lastOrderDate ? ledger.lastOrderDate.substring(0, 10) : 'N/A'}</strong></span>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Embedded Record Payment Modal */}
      {isRecordPaymentOpen && (
        <RecordPaymentModal
          isOpen={isRecordPaymentOpen}
          onClose={() => setIsRecordPaymentOpen(false)}
          initialTargetType="CUSTOMER"
          initialCustomerId={ledger?.customerId}
        />
      )}

      {/* Image / Receipt Preview Lightbox */}
      {previewReceiptUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
          onClick={() => setPreviewReceiptUrl(null)}
        >
          <div
            className="relative max-w-2xl bg-white rounded-2xl p-2 overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setPreviewReceiptUrl(null)}
              className="absolute top-4 right-4 p-2 bg-slate-900/70 text-white rounded-full hover:bg-slate-900 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={previewReceiptUrl}
              alt="Payment Slip Proof"
              referrerPolicy="no-referrer"
              className="max-h-[80vh] w-auto object-contain rounded-xl"
            />
          </div>
        </div>
      )}
    </>
  );
};
