import React, { useState, useMemo } from 'react';
import { useAdminData } from '../../context/AdminDataContext';
import { Payment, PaymentStatus, PaymentMethod } from '../../types';
import { Modal } from '../common/Modal';
import { Badge } from '../common/Badge';
import {
  CreditCard,
  Search,
  Plus,
  Filter,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  DollarSign,
  Receipt,
  Download,
  Calendar,
  FileSpreadsheet
} from 'lucide-react';

const PAYMENT_STATUSES: PaymentStatus[] = [
  'Pending',
  'Paid',
  'Partially Paid',
  'Failed',
  'Refunded'
];

export const PaymentsPage: React.FC = () => {
  const {
    payments,
    recordPayment,
    updatePaymentStatus,
    orders,
    searchQuery: globalSearchQuery,
    addToast,
    setActiveSection
  } = useAdminData();

  const [selectedStatusTab, setSelectedStatusTab] = useState<string>('All');
  const [selectedMethodFilter, setSelectedMethodFilter] = useState<string>('All');
  const [localSearch, setLocalSearch] = useState<string>('');

  // Modals
  const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);
  const [selectedPaymentForReceipt, setSelectedPaymentForReceipt] = useState<Payment | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    orderId: '',
    customerName: '',
    customerPhone: '',
    totalAmount: 10000,
    amountPaid: 2000,
    balance: 8000,
    paymentMethod: 'UPI' as PaymentMethod,
    paymentStatus: 'Partially Paid' as PaymentStatus,
    transactionRef: ''
  });

  const totalCollected = useMemo(() => {
    return payments
      .filter((p) => !p.isVoided && p.status !== 'Voided')
      .reduce((acc, curr) => acc + (curr.amount ?? curr.amountPaid ?? 0), 0);
  }, [payments]);

  const totalBalanceDue = useMemo(() => {
    return payments
      .filter((p) => !p.isVoided && p.status !== 'Voided')
      .reduce((acc, curr) => acc + (curr.balance ?? curr.remainingDue ?? 0), 0);
  }, [payments]);

  const paidCount = useMemo(() => {
    return payments.filter((p) => p.paymentStatus === 'Paid' || p.status === 'Completed').length;
  }, [payments]);

  const handleRecordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.orderId || !formData.customerName || formData.amountPaid <= 0) return;

    recordPayment({
      ...formData,
      balance: Math.max(0, formData.totalAmount - formData.amountPaid),
      paymentStatus: formData.totalAmount - formData.amountPaid <= 0 ? 'Paid' : 'Partially Paid'
    });
    setIsRecordModalOpen(false);
    setFormData({
      orderId: '',
      customerName: '',
      customerPhone: '',
      totalAmount: 10000,
      amountPaid: 2000,
      balance: 8000,
      paymentMethod: 'UPI',
      paymentStatus: 'Partially Paid',
      transactionRef: ''
    });
  };

  const filteredPayments = useMemo(() => {
    const query = (localSearch || globalSearchQuery).toLowerCase().trim();
    return payments.filter((p) => {
      const matchStatus = selectedStatusTab === 'All' || p.paymentStatus === selectedStatusTab;
      const matchMethod = selectedMethodFilter === 'All' || p.paymentMethod === selectedMethodFilter;
      const matchQuery =
        !query ||
        (p.id ? p.id.toLowerCase().includes(query) : false) ||
        (p.orderId ? p.orderId.toLowerCase().includes(query) : false) ||
        (p.customerName ? p.customerName.toLowerCase().includes(query) : false) ||
        (p.transactionRef ? p.transactionRef.toLowerCase().includes(query) : false);

      return matchStatus && matchMethod && matchQuery;
    });
  }, [payments, selectedStatusTab, selectedMethodFilter, localSearch, globalSearchQuery]);

  const handleExportReceipt = (p: Payment) => {
    addToast('success', 'Receipt Generated', `Tax invoice receipt for ${p.id} generated.`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Payment & Invoicing Transactions</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Audit customer advances, balance collections, settlement reconciliations, and payment methods.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveSection('Customer Ledger')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg border border-slate-200 transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-blue-600" />
            <span>Customer Ledger</span>
          </button>
          <button
            type="button"
            onClick={() => setIsRecordModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm shadow-blue-600/20 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Record Offline Payment
          </button>
        </div>
      </div>

      {/* Financial Metrics Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-500 font-medium">Total Realized Revenue</span>
            <div className="text-xl font-bold text-emerald-700 mt-1">₹{Number(totalCollected || 0).toLocaleString('en-IN')}</div>
            <span className="text-[10px] text-emerald-600 font-medium">{paidCount} settlements completed</span>
          </div>
          <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-500 font-medium">Outstanding Balances</span>
            <div className="text-xl font-bold text-amber-700 mt-1">₹{Number(totalBalanceDue || 0).toLocaleString('en-IN')}</div>
            <span className="text-[10px] text-amber-600 font-medium">To be collected upon job completion</span>
          </div>
          <div className="p-2 bg-amber-50 text-amber-600 rounded-xl">
            <AlertCircle className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-500 font-medium">Primary Gateway Channels</span>
            <div className="text-sm font-bold text-slate-900 mt-1">UPI & HDFC Payment Gateway</div>
            <span className="text-[10px] text-slate-400">100% server verified timestamps</span>
          </div>
          <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
            <CreditCard className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 border-b border-slate-200">
        <button
          onClick={() => setSelectedStatusTab('All')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            selectedStatusTab === 'All'
              ? 'bg-blue-600 text-white'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          All Transactions ({payments.length})
        </button>
        {PAYMENT_STATUSES.map((st) => {
          const count = payments.filter((p) => p.paymentStatus === st).length;
          return (
            <button
              key={st}
              onClick={() => setSelectedStatusTab(st)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                selectedStatusTab === st
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <span>{st}</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                selectedStatusTab === st ? 'bg-blue-800 text-white' : 'bg-slate-100 text-slate-600'
              }`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="w-full md:w-80 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by Payment ID, Order ID, Ref..."
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500 text-slate-800"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500 font-medium">Method:</span>
          <select
            value={selectedMethodFilter}
            onChange={(e) => setSelectedMethodFilter(e.target.value)}
            className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-medium text-slate-700 focus:outline-none"
          >
            <option value="All">All Methods</option>
            <option value="UPI">UPI</option>
            <option value="Credit/Debit Card">Credit/Debit Card</option>
            <option value="Net Banking">Net Banking</option>
            <option value="Cash on Service">Cash on Service</option>
          </select>
        </div>
      </div>

      {/* Payments Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-semibold border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Payment ID</th>
                <th className="px-4 py-3">Order ID</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Total Amount</th>
                <th className="px-4 py-3">Amount Paid</th>
                <th className="px-4 py-3">Balance</th>
                <th className="px-4 py-3">Payment Method</th>
                <th className="px-4 py-3">Payment Status</th>
                <th className="px-4 py-3">Date & Time</th>
                <th className="px-4 py-3 text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPayments.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-12 text-center text-slate-400">
                    <Receipt className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                    No payments found matching criteria.
                  </td>
                </tr>
              ) : (
                filteredPayments.map((payment) => {
                  const isVoided = payment.isVoided || payment.status === 'Voided';
                  const amount = payment.amount ?? payment.amountPaid ?? 0;
                  const balance = payment.balance ?? payment.remainingDue ?? 0;
                  const mode = payment.paymentMode || payment.paymentMethod || 'UPI';
                  const status = isVoided ? 'Failed' : payment.paymentStatus || 'Paid';

                  return (
                    <tr key={payment.id} className={`hover:bg-slate-50/80 transition-colors ${isVoided ? 'opacity-50 bg-slate-50' : ''}`}>
                      <td className="px-4 py-3.5 font-mono text-slate-900 whitespace-nowrap font-medium">
                        {payment.id}
                      </td>
                      <td className="px-4 py-3.5 font-bold text-blue-600 whitespace-nowrap">
                        {payment.orderId}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-slate-900">{payment.customerName}</div>
                        <div className="text-[10px] text-slate-400">{payment.customerPhone}</div>
                      </td>
                      <td className="px-4 py-3.5 font-bold text-slate-900 whitespace-nowrap">
                        ₹{Number(payment.totalAmount ?? (amount + balance) ?? 0).toLocaleString('en-IN')}
                      </td>
                      <td className="px-4 py-3.5 font-bold text-emerald-700 whitespace-nowrap">
                        <span className={isVoided ? 'line-through text-rose-700' : 'text-emerald-700'}>
                          ₹{Number(amount || 0).toLocaleString('en-IN')}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {balance > 0 ? (
                          <span className="font-bold text-amber-700">₹{Number(balance || 0).toLocaleString('en-IN')}</span>
                        ) : (
                          <span className="text-slate-400 font-semibold">₹0 (Nil)</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-700 border border-slate-200">
                          {mode}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {isVoided ? (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                            Voided
                          </span>
                        ) : (
                          <Badge status={status} size="sm" />
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-slate-500 whitespace-nowrap text-[11px]">
                        {payment.paymentDate || payment.createdAt}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <button
                          onClick={() => setSelectedPaymentForReceipt(payment)}
                          className="p-1 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors cursor-pointer"
                          title="View Official Receipt"
                        >
                          <Receipt className="w-4 h-4" />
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

      {/* Record Payment Modal */}
      <Modal
        isOpen={isRecordModalOpen}
        onClose={() => setIsRecordModalOpen(false)}
        title="Record New Payment Transaction"
        subtitle="Manual receipt logging for advance or final balance settlements."
        maxWidth="lg"
      >
        <form onSubmit={handleRecordSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Order Reference ID *</label>
              <input
                type="text"
                required
                value={formData.orderId}
                onChange={(e) => setFormData({ ...formData, orderId: e.target.value })}
                placeholder="e.g. ORD-9025"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Customer Full Name *</label>
              <input
                type="text"
                required
                value={formData.customerName}
                onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
                placeholder="e.g. Rajesh Sharma"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Total Order Amount (INR) *</label>
              <input
                type="number"
                required
                min="1"
                value={formData.totalAmount}
                onChange={(e) => setFormData({ ...formData, totalAmount: Number(e.target.value) })}
                className="w-full px-3 py-2 text-xs font-bold border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Amount Paid (INR) *</label>
              <input
                type="number"
                required
                min="1"
                max={formData.totalAmount}
                value={formData.amountPaid}
                onChange={(e) => setFormData({ ...formData, amountPaid: Number(e.target.value) })}
                className="w-full px-3 py-2 text-xs font-bold border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Payment Method</label>
              <select
                value={formData.paymentMethod}
                onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value as PaymentMethod })}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
              >
                <option value="UPI">UPI</option>
                <option value="Credit/Debit Card">Credit/Debit Card</option>
                <option value="Net Banking">Net Banking</option>
                <option value="Cash on Service">Cash on Service</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Transaction Ref / UTR</label>
              <input
                type="text"
                value={formData.transactionRef}
                onChange={(e) => setFormData({ ...formData, transactionRef: e.target.value })}
                placeholder="e.g. UPI/260814/9910"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-mono"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsRecordModalOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm cursor-pointer"
            >
              Confirm Transaction
            </button>
          </div>
        </form>
      </Modal>

      {/* Official Receipt Modal */}
      {selectedPaymentForReceipt && (
        <Modal
          isOpen={true}
          onClose={() => setSelectedPaymentForReceipt(null)}
          title={`Payment Receipt Voucher: ${selectedPaymentForReceipt.id}`}
          subtitle={`HOMOTOZ Smart Automation & Security Solutions`}
          maxWidth="lg"
        >
          <div className="space-y-4 text-xs">
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
              <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                <div>
                  <span className="font-bold text-sm text-slate-900">HOMOTOZ Official Tax Voucher</span>
                  <div className="text-[10px] text-slate-500 font-mono">GSTIN: 29AAACH7890Q1ZB</div>
                </div>
                <Badge status={selectedPaymentForReceipt.paymentStatus} size="md" />
              </div>

              <div className="grid grid-cols-2 gap-2 text-slate-600">
                <div>
                  <span className="text-slate-400 block text-[10px]">Customer:</span>
                  <strong className="text-slate-900">{selectedPaymentForReceipt.customerName}</strong>
                  <div className="text-[10px]">{selectedPaymentForReceipt.customerPhone}</div>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Order Ref:</span>
                  <strong className="text-blue-700">{selectedPaymentForReceipt.orderId}</strong>
                  <div className="text-[10px]">Date: {selectedPaymentForReceipt.paymentDate}</div>
                </div>
              </div>

              <div className="p-3 bg-white border border-slate-200 rounded-lg space-y-1">
                <div className="flex justify-between text-slate-600">
                  <span>Total Order Bill:</span>
                  <span className="font-semibold">₹{Number(selectedPaymentForReceipt.totalAmount ?? ((selectedPaymentForReceipt.amount ?? selectedPaymentForReceipt.amountPaid ?? 0) + (selectedPaymentForReceipt.balance ?? selectedPaymentForReceipt.remainingDue ?? 0))).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-emerald-700 font-bold text-sm">
                  <span>Amount Settled / Paid:</span>
                  <span>₹{Number(selectedPaymentForReceipt.amountPaid ?? selectedPaymentForReceipt.amount ?? 0).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-slate-700 pt-1 border-t border-slate-100">
                  <span>Remaining Balance:</span>
                  <span className="font-bold">₹{Number(selectedPaymentForReceipt.balance ?? selectedPaymentForReceipt.remainingDue ?? 0).toLocaleString('en-IN')}</span>
                </div>
              </div>

              {selectedPaymentForReceipt.transactionRef && (
                <div className="text-[10px] text-slate-500 font-mono">
                  Gateway Ref: {selectedPaymentForReceipt.transactionRef}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => handleExportReceipt(selectedPaymentForReceipt)}
                className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Print / Save Receipt
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
