import React, { useState, useEffect, useMemo } from 'react';
import { useAdminData } from '../../context/AdminDataContext';
import { useAuth } from '../../context/AuthContext';
import { LedgerEntryType, PaymentMode, RecordManualPaymentParams } from '../../types';
import {
  X,
  CreditCard,
  Building2,
  User,
  ShoppingBag,
  Calendar,
  FileText,
  Upload,
  CheckCircle2,
  AlertCircle,
  IndianRupee,
  RefreshCw,
  Hash,
  FileCheck,
  Receipt,
  ArrowDownLeft,
  ArrowUpRight,
  ShieldCheck,
  Tag
} from 'lucide-react';

interface RecordPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTargetType?: 'CUSTOMER' | 'SUPPLIER';
  initialCustomerId?: string;
  initialSupplierId?: string;
  initialOrderId?: string;
  initialPurchaseId?: string;
  initialEntryType?: LedgerEntryType;
}

export const RecordPaymentModal: React.FC<RecordPaymentModalProps> = ({
  isOpen,
  onClose,
  initialTargetType = 'CUSTOMER',
  initialCustomerId,
  initialSupplierId,
  initialOrderId,
  initialPurchaseId,
  initialEntryType = 'PAYMENT'
}) => {
  const {
    customers,
    orders,
    suppliers,
    purchases,
    getCustomerLedger,
    recordManualLedgerPayment
  } = useAdminData();
  const { currentUser } = useAuth();

  const [targetType, setTargetType] = useState<'CUSTOMER' | 'SUPPLIER'>(initialTargetType);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>(initialCustomerId || '');
  const [customerSearchQuery, setCustomerSearchQuery] = useState<string>('');
  const [selectedSupplierId, setSelectedSupplierId] = useState<string>(initialSupplierId || '');
  const [supplierSearchQuery, setSupplierSearchQuery] = useState<string>('');

  const [selectedOrderId, setSelectedOrderId] = useState<string>(initialOrderId || '');
  const [selectedPurchaseId, setSelectedPurchaseId] = useState<string>(initialPurchaseId || '');

  const [entryType, setEntryType] = useState<LedgerEntryType>(initialEntryType);
  const [amount, setAmount] = useState<string>('');
  const [paymentMode, setPaymentMode] = useState<PaymentMode | string>('UPI');
  const [paymentDate, setPaymentDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [referenceNumber, setReferenceNumber] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');

  // Sync initial props when opened
  useEffect(() => {
    if (isOpen) {
      setTargetType(initialTargetType);
      if (initialCustomerId) setSelectedCustomerId(initialCustomerId);
      if (initialSupplierId) setSelectedSupplierId(initialSupplierId);
      if (initialOrderId) setSelectedOrderId(initialOrderId);
      if (initialPurchaseId) setSelectedPurchaseId(initialPurchaseId);
      if (initialEntryType) setEntryType(initialEntryType);
      setPaymentDate(new Date().toISOString().split('T')[0]);
      setErrorMsg('');
    }
  }, [isOpen, initialTargetType, initialCustomerId, initialSupplierId, initialOrderId, initialPurchaseId, initialEntryType]);

  // Selected customer ledger details
  const customerLedger = useMemo(() => {
    if (!selectedCustomerId) return null;
    return getCustomerLedger(selectedCustomerId);
  }, [selectedCustomerId, getCustomerLedger]);

  // Customer's available orders
  const customerOrdersList = useMemo(() => {
    if (!selectedCustomerId) return [];
    const cust = customers.find((c) => c.id === selectedCustomerId || c.uid === selectedCustomerId);
    const phone = cust?.phone || selectedCustomerId;
    const name = cust?.name || '';
    return orders.filter(
      (o) =>
        (o.customerPhone && o.customerPhone === phone) ||
        (o.customerName && o.customerName.toLowerCase() === name.toLowerCase()) ||
        (o as any).customerId === selectedCustomerId
    );
  }, [selectedCustomerId, customers, orders]);

  // Selected order details
  const selectedOrder = useMemo(() => {
    if (!selectedOrderId) return null;
    return orders.find((o) => o.id === selectedOrderId) || null;
  }, [selectedOrderId, orders]);

  // Selected supplier purchases
  const supplierPurchasesList = useMemo(() => {
    if (!selectedSupplierId) return [];
    const supp = suppliers.find((s) => s.id === selectedSupplierId);
    return purchases.filter((p) => p.supplierId === selectedSupplierId || (supp && p.supplierName.toLowerCase() === supp.name.toLowerCase()));
  }, [selectedSupplierId, suppliers, purchases]);

  // Selected purchase bill
  const selectedPurchase = useMemo(() => {
    if (!selectedPurchaseId) return null;
    return purchases.find((p) => p.id === selectedPurchaseId || p.purchaseId === selectedPurchaseId) || null;
  }, [selectedPurchaseId, purchases]);

  // Auto-fill amount helpers
  const handleQuickFillDue = () => {
    if (targetType === 'CUSTOMER') {
      if (selectedOrder) {
        const remaining = Number(selectedOrder.remainingDue ?? selectedOrder.balanceAmount ?? 0);
        setAmount(String(Math.max(0, remaining)));
      } else if (customerLedger) {
        setAmount(String(Math.max(0, customerLedger.outstandingBalance)));
      }
    } else {
      if (selectedPurchase) {
        const remaining = Number(selectedPurchase.balanceDue ?? 0);
        setAmount(String(Math.max(0, remaining)));
      }
    }
  };

  // Receipt image selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setReceiptFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setReceiptPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveReceipt = () => {
    setReceiptFile(null);
    setReceiptPreview(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const numAmount = Number(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      setErrorMsg('Please enter a valid amount greater than ₹0.');
      return;
    }

    if (targetType === 'CUSTOMER' && !selectedCustomerId) {
      setErrorMsg('Please select a customer.');
      return;
    }

    if (targetType === 'SUPPLIER' && !selectedSupplierId) {
      setErrorMsg('Please select a supplier.');
      return;
    }

    setIsSubmitting(true);

    try {
      if (targetType === 'CUSTOMER') {
        const cust = customers.find((c) => c.id === selectedCustomerId || c.uid === selectedCustomerId);
        const params: RecordManualPaymentParams = {
          targetType: 'CUSTOMER',
          customerId: selectedCustomerId,
          customerName: cust?.name || cust?.fullName || 'Customer',
          customerPhone: cust?.phone || '',
          orderId: selectedOrderId || undefined,
          entryType: entryType,
          amount: numAmount,
          paymentMode,
          paymentDate,
          referenceNumber: referenceNumber.trim() || undefined,
          notes: notes.trim() || undefined,
          receiptFile: receiptFile || undefined,
          collectedBy: currentUser?.displayName || currentUser?.email || 'Admin'
        };

        await recordManualLedgerPayment(params);
      } else {
        const supp = suppliers.find((s) => s.id === selectedSupplierId);
        const params: RecordManualPaymentParams = {
          targetType: 'SUPPLIER',
          supplierId: selectedSupplierId,
          supplierName: supp?.name || 'Supplier',
          purchaseId: selectedPurchaseId || undefined,
          entryType: 'SUPPLIER_PAYOUT',
          amount: numAmount,
          paymentMode,
          paymentDate,
          referenceNumber: referenceNumber.trim() || undefined,
          notes: notes.trim() || undefined,
          receiptFile: receiptFile || undefined,
          collectedBy: currentUser?.displayName || currentUser?.email || 'Admin'
        };

        await recordManualLedgerPayment(params);
      }

      onClose();
    } catch (err: any) {
      console.error('Error saving transaction:', err);
      setErrorMsg(err.message || 'Failed to record transaction. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm overflow-y-auto animate-fadeIn">
      <div
        id="record-payment-modal-container"
        className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]"
      >
        {/* Modal Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600/30 border border-blue-500/40 flex items-center justify-center text-blue-400">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold tracking-tight">Record Financial Transaction</h2>
              <p className="text-xs text-slate-400">Manual payment, advance, balance settlement, or adjustment</p>
            </div>
          </div>
          <button
            id="close-record-payment-modal-btn"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-500" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Target Type Selector: Customer vs Supplier */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-2">
              Transaction Account Target
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                id="select-target-customer-btn"
                onClick={() => {
                  setTargetType('CUSTOMER');
                  setEntryType('PAYMENT');
                }}
                className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border text-sm font-semibold transition-all ${
                  targetType === 'CUSTOMER'
                    ? 'bg-blue-50 border-blue-600 text-blue-700 shadow-sm ring-2 ring-blue-500/20'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <User className="w-4 h-4" />
                Customer Account / Ledger
              </button>
              <button
                type="button"
                id="select-target-supplier-btn"
                onClick={() => {
                  setTargetType('SUPPLIER');
                  setEntryType('SUPPLIER_PAYOUT');
                }}
                className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border text-sm font-semibold transition-all ${
                  targetType === 'SUPPLIER'
                    ? 'bg-purple-50 border-purple-600 text-purple-700 shadow-sm ring-2 ring-purple-500/20'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Building2 className="w-4 h-4" />
                Supplier / Vendor Payout
              </button>
            </div>
          </div>

          {/* Customer Selection */}
          {targetType === 'CUSTOMER' && (
            <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-blue-600" />
                  Select Customer <span className="text-rose-500">*</span>
                </label>
                {selectedCustomerId && customerLedger && (
                  <span className="text-xs font-medium text-slate-500">
                    Total Due: <strong className="text-rose-600">₹{customerLedger.outstandingBalance.toLocaleString('en-IN')}</strong>
                  </span>
                )}
              </div>

              <select
                id="customer-select-dropdown"
                value={selectedCustomerId}
                onChange={(e) => {
                  setSelectedCustomerId(e.target.value);
                  setSelectedOrderId('');
                }}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                required
              >
                <option value="">-- Choose a Customer --</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name || c.fullName} • {c.phone} {c.city ? `(${c.city})` : ''}
                  </option>
                ))}
              </select>

              {/* Linked Order Selection (Optional) */}
              {selectedCustomerId && (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1 flex items-center gap-1">
                    <ShoppingBag className="w-3 h-3 text-slate-500" />
                    Link to Specific Order (Optional)
                  </label>
                  <select
                    id="order-link-select-dropdown"
                    value={selectedOrderId}
                    onChange={(e) => setSelectedOrderId(e.target.value)}
                    className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">-- General Account Balance Payment (Auto-Allocated) --</option>
                    {customerOrdersList.map((o) => {
                      const due = Number(o.remainingDue ?? o.balanceAmount ?? 0);
                      return (
                        <option key={o.id} value={o.id}>
                          Order #{o.id} • Total: ₹{Number(o.totalAmount ?? o.finalAmount ?? 0).toLocaleString('en-IN')} • Due: ₹{due.toLocaleString('en-IN')} ({o.status})
                        </option>
                      );
                    })}
                  </select>
                </div>
              )}

              {/* Entry Type Selector */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Ledger Transaction Category
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {[
                    { id: 'PAYMENT', label: 'Payment / Collection', icon: ArrowDownLeft, desc: 'Credits customer balance' },
                    { id: 'ADVANCE_PAYMENT', label: 'Advance Deposit', icon: ArrowDownLeft, desc: 'Booking advance credit' },
                    { id: 'BALANCE_PAYMENT', label: 'Balance Settlement', icon: ArrowDownLeft, desc: 'Final balance credit' },
                    { id: 'REFUND', label: 'Customer Refund', icon: ArrowUpRight, desc: 'Debits customer (cash back)' },
                    { id: 'CREDIT_NOTE', label: 'Credit Note', icon: Tag, desc: 'Commercial discount rebate' },
                    { id: 'DEBIT_NOTE', label: 'Debit Note', icon: Tag, desc: 'Extra charge debit' }
                  ].map((cat) => {
                    const Icon = cat.icon;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setEntryType(cat.id as LedgerEntryType)}
                        className={`p-2 rounded-lg border text-left text-xs transition-all ${
                          entryType === cat.id
                            ? 'bg-blue-600 text-white border-blue-600 shadow-sm font-semibold'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <div className="flex items-center gap-1.5">
                          <Icon className="w-3.5 h-3.5" />
                          <span className="truncate">{cat.label}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Supplier Selection */}
          {targetType === 'SUPPLIER' && (
            <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-purple-600" />
                  Select Supplier / Vendor <span className="text-rose-500">*</span>
                </label>
              </div>

              <select
                id="supplier-select-dropdown"
                value={selectedSupplierId}
                onChange={(e) => {
                  setSelectedSupplierId(e.target.value);
                  setSelectedPurchaseId('');
                }}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500 font-medium"
                required
              >
                <option value="">-- Choose a Supplier --</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} • {s.phone} {s.gstin ? `(GST: ${s.gstin})` : ''}
                  </option>
                ))}
              </select>

              {/* Linked Purchase Bill */}
              {selectedSupplierId && (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1 flex items-center gap-1">
                    <FileText className="w-3 h-3 text-slate-500" />
                    Link to Purchase Bill (Optional)
                  </label>
                  <select
                    id="purchase-link-select-dropdown"
                    value={selectedPurchaseId}
                    onChange={(e) => setSelectedPurchaseId(e.target.value)}
                    className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="">-- General Vendor Payout (Auto-Allocated) --</option>
                    {supplierPurchasesList.map((p) => (
                      <option key={p.id} value={p.id}>
                        Bill #{p.billNumber} • Total: ₹{Number(p.grandTotal || 0).toLocaleString('en-IN')} • Due: ₹{Number(p.balanceDue || 0).toLocaleString('en-IN')} ({p.paymentStatus})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          {/* Amount & Quick Fill */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-700 flex items-center gap-1">
                <IndianRupee className="w-3.5 h-3.5 text-slate-600" />
                Transaction Amount (₹) <span className="text-rose-500">*</span>
              </label>
              <button
                type="button"
                id="quick-fill-due-btn"
                onClick={handleQuickFillDue}
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                Fill Outstanding Due
              </button>
            </div>

            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-lg">
                ₹
              </span>
              <input
                id="record-payment-amount-input"
                type="number"
                min="1"
                step="any"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full pl-8 pr-4 py-3 bg-white border border-slate-300 rounded-xl text-xl font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm"
                required
              />
            </div>
          </div>

          {/* Payment Mode & Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                Payment Mode <span className="text-rose-500">*</span>
              </label>
              <select
                id="record-payment-mode-select"
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
              >
                <option value="UPI">UPI (GPay / PhonePe / Paytm)</option>
                <option value="Cash">Cash on Hand</option>
                <option value="Bank Transfer">Bank Transfer (NEFT / IMPS / RTGS)</option>
                <option value="Card">Credit / Debit Card</option>
                <option value="Cheque">Bank Cheque</option>
                <option value="Net Banking">Net Banking</option>
                <option value="Other Online">Other Online Gateway</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                Transaction Date <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  id="record-payment-date-input"
                  type="date"
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                  required
                />
              </div>
            </div>
          </div>

          {/* Reference / UTR Number */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
              Reference / UTR / Cheque Number
            </label>
            <div className="relative">
              <Hash className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                id="record-payment-ref-input"
                type="text"
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
                placeholder="e.g. UPI Ref #439201948291 or Chq #000421"
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Notes / Narration */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
              Notes & Narration
            </label>
            <textarea
              id="record-payment-notes-input"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Advance paid on technician arrival / discount granted per manager approval"
              className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
          </div>

          {/* Receipt Proof Upload */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
              Receipt / Slip Attachment (Optional)
            </label>

            {receiptPreview ? (
              <div className="relative rounded-xl border border-slate-200 overflow-hidden bg-slate-50 p-2 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <img
                    src={receiptPreview}
                    alt="Receipt Preview"
                    referrerPolicy="no-referrer"
                    className="w-14 h-14 object-cover rounded-lg border border-slate-200"
                  />
                  <div>
                    <p className="text-xs font-semibold text-slate-800 truncate max-w-[240px]">
                      {receiptFile?.name || 'Attached Receipt Slip'}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {receiptFile ? `${Math.round(receiptFile.size / 1024)} KB` : 'Ready to attach'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  id="remove-receipt-btn"
                  onClick={handleRemoveReceipt}
                  className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <label
                id="receipt-upload-label"
                className="border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-xl p-4 flex flex-col items-center justify-center gap-1.5 bg-slate-50/50 hover:bg-blue-50/30 transition-colors cursor-pointer text-center"
              >
                <Upload className="w-5 h-5 text-slate-400" />
                <span className="text-xs font-medium text-slate-700">
                  Click to upload receipt image or screenshot
                </span>
                <span className="text-[10px] text-slate-400">JPG, PNG or PDF (Max 5MB)</span>
                <input
                  id="receipt-file-input"
                  type="file"
                  accept="image/*,.pdf"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            )}
          </div>
        </form>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <div className="text-xs text-slate-500 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Recorded with full audit tracking</span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              id="cancel-record-payment-btn"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              id="submit-record-payment-btn"
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-md shadow-blue-600/30 flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Recording...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Record Transaction</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
