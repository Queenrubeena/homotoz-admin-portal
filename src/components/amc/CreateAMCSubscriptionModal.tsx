import React, { useState, useEffect } from 'react';
import { Customer, AMCPlan, AMCSubscription } from '../../types';
import { 
  X, 
  ShieldCheck, 
  User, 
  Phone, 
  MapPin, 
  Calendar, 
  Clock, 
  IndianRupee, 
  CheckCircle2, 
  CreditCard,
  Plus
} from 'lucide-react';

interface CreateAMCSubscriptionModalProps {
  isOpen: boolean;
  onClose: () => void;
  customers: Customer[];
  plans: AMCPlan[];
  onCreateSubscription: (subData: Omit<AMCSubscription, 'id' | 'createdAt' | 'updatedAt'>) => Promise<AMCSubscription>;
  preselectedCustomerId?: string;
}

export const CreateAMCSubscriptionModal: React.FC<CreateAMCSubscriptionModalProps> = ({
  isOpen,
  onClose,
  customers,
  plans,
  onCreateSubscription,
  preselectedCustomerId
}) => {
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [selectedPlanId, setSelectedPlanId] = useState<string>('');
  const [startDate, setStartDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [expiryDate, setExpiryDate] = useState<string>('');
  const [totalVisits, setTotalVisits] = useState<number>(4);
  const [routineFrequencyMonths, setRoutineFrequencyMonths] = useState<number>(3);
  const [planPrice, setPlanPrice] = useState<number>(3999);
  const [gstRate, setGstRate] = useState<number>(18);
  const [totalAmount, setTotalAmount] = useState<number>(4719);
  const [amountPaid, setAmountPaid] = useState<number>(4719);
  const [paymentMethod, setPaymentMethod] = useState<string>('UPI');
  const [transactionRef, setTransactionRef] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Initialize or preselect
  useEffect(() => {
    if (isOpen) {
      const today = new Date();
      const todayStr = today.toISOString().split('T')[0];
      setStartDate(todayStr);

      if (preselectedCustomerId) {
        const found = customers.find((c) => (c.uid || c.userId || c.id) === preselectedCustomerId);
        if (found) {
          setSelectedCustomerId(found.uid || found.userId || found.id);
          setCustomerName(found.fullName || found.name || '');
          setCustomerPhone(found.phoneNumber || found.phone || '');
          setCustomerAddress(found.address || '');
        }
      } else if (customers.length > 0) {
        setSelectedCustomerId(customers[0].uid || customers[0].userId || customers[0].id);
        setCustomerName(customers[0].fullName || customers[0].name || '');
        setCustomerPhone(customers[0].phoneNumber || customers[0].phone || '');
        setCustomerAddress(customers[0].address || '');
      }

      if (plans.length > 0) {
        const activePlans = plans.filter((p) => p.isActive !== false);
        const defaultPlan = activePlans.length > 0 ? activePlans[0] : plans[0];
        handleSelectPlan(defaultPlan);
      }
    }
  }, [isOpen, preselectedCustomerId, customers, plans]);

  const handleSelectPlan = (plan: AMCPlan) => {
    setSelectedPlanId(plan.id);
    setPlanPrice(plan.planPrice);
    setGstRate(plan.gstRate ?? 18);
    setTotalVisits(plan.totalVisits || 4);
    setRoutineFrequencyMonths(plan.routineFrequencyMonths || 3);

    // Calculate expiry date from durationMonths
    const sDate = new Date(startDate || new Date().toISOString().split('T')[0]);
    sDate.setMonth(sDate.getMonth() + (plan.durationMonths || 12));
    setExpiryDate(sDate.toISOString().split('T')[0]);

    // Calculate total amount
    const gstVal = Math.round((plan.planPrice * (plan.gstRate ?? 18)) / 100);
    const finalVal = plan.planPrice + gstVal;
    setTotalAmount(finalVal);
    setAmountPaid(finalVal);
  };

  const handleCustomerChange = (custId: string) => {
    setSelectedCustomerId(custId);
    if (custId === 'new') {
      setCustomerName('');
      setCustomerPhone('');
      setCustomerAddress('');
    } else {
      const found = customers.find((c) => (c.uid || c.userId || c.id) === custId);
      if (found) {
        setCustomerName(found.fullName || found.name || '');
        setCustomerPhone(found.phoneNumber || found.phone || '');
        setCustomerAddress(found.address || '');
      }
    }
  };

  // Recalculate expiry when startDate or plan duration changes
  const handleStartDateChange = (dateVal: string) => {
    setStartDate(dateVal);
    const matchedPlan = plans.find((p) => p.id === selectedPlanId);
    const months = matchedPlan?.durationMonths || 12;
    const sDate = new Date(dateVal);
    sDate.setMonth(sDate.getMonth() + months);
    setExpiryDate(sDate.toISOString().split('T')[0]);
  };

  const handlePriceOrGstChange = (newPrice: number, newGst: number) => {
    setPlanPrice(newPrice);
    setGstRate(newGst);
    const gstVal = Math.round((newPrice * newGst) / 100);
    const finalVal = newPrice + gstVal;
    setTotalAmount(finalVal);
    setAmountPaid(finalVal);
  };

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !customerPhone.trim() || !selectedPlanId) return;

    setIsSubmitting(true);
    try {
      const matchedPlan = plans.find((p) => p.id === selectedPlanId);
      const subscriptionNumber = `AMC-${Date.now().toString().slice(-6)}`;

      // Calculate first routine service due date (startDate + routineFrequencyMonths)
      const nextRoutineDate = new Date(startDate);
      nextRoutineDate.setMonth(nextRoutineDate.getMonth() + (routineFrequencyMonths || 3));
      const nextServiceDue = nextRoutineDate.toISOString().split('T')[0];

      const paymentStatus = Number(amountPaid) >= Number(totalAmount) ? 'Paid' : Number(amountPaid) > 0 ? 'Partially Paid' : 'Pending';

      const subscriptionPayload: Omit<AMCSubscription, 'id' | 'createdAt' | 'updatedAt'> = {
        subscriptionNumber,
        customerId: selectedCustomerId !== 'new' ? selectedCustomerId : `cust-${Date.now()}`,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerAddress: customerAddress.trim(),
        planId: selectedPlanId,
        planName: matchedPlan?.name || 'Smart Home AMC Plan',
        serviceCategory: matchedPlan?.serviceCategory || 'CCTV',
        startDate,
        expiryDate,
        totalVisits: Number(totalVisits),
        visitsUsed: 0,
        visitsRemaining: Number(totalVisits),
        routineFrequencyMonths: Number(routineFrequencyMonths),
        planPrice: Number(planPrice),
        gstRate: Number(gstRate),
        totalAmount: Number(totalAmount),
        amountPaid: Number(amountPaid),
        paymentStatus,
        status: 'Active',
        nextServiceDue,
        renewalAlert: false,
        breakdownCovered: matchedPlan?.breakdownCovered !== false,
        sparePartsIncluded: matchedPlan?.sparePartsIncluded === true,
        emergencySLAHours: matchedPlan?.emergencySLAHours || 24,
        notes: notes.trim()
      };

      await onCreateSubscription(subscriptionPayload);
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150">
      <div className="fixed inset-0" onClick={onClose} />
      <div 
        className="relative w-full max-w-3xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden z-10 my-4 flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-md">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Create AMC Subscription</h2>
              <p className="text-xs text-slate-400">Activate maintenance contract with automated routine tracking</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Section 1: Customer Selection */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-blue-600" /> Customer Information
              </span>
              <select
                value={selectedCustomerId}
                onChange={(e) => handleCustomerChange(e.target.value)}
                className="px-2.5 py-1 text-xs bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-600 font-medium text-slate-700"
              >
                <option value="new">+ Enter New Customer</option>
                <optgroup label="Select Existing Customer">
                  {customers.map((c) => (
                    <option key={c.uid || c.userId || c.id} value={c.uid || c.userId || c.id}>
                      {c.fullName || c.name} ({c.phoneNumber || c.phone})
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Customer Full Name *</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. Ramesh Sharma"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number (10 digits) *</label>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="e.g. 9876543210"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Service Address</label>
              <input
                type="text"
                value={customerAddress}
                onChange={(e) => setCustomerAddress(e.target.value)}
                placeholder="Flat / House No, Building, Street, Area..."
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-none"
              />
            </div>
          </div>

          {/* Section 2: Plan & Entitlements */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
            <span className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-blue-600" /> AMC Plan & Coverage
            </span>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Select AMC Plan *</label>
              <select
                required
                value={selectedPlanId}
                onChange={(e) => {
                  const p = plans.find((pl) => pl.id === e.target.value);
                  if (p) handleSelectPlan(p);
                }}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-600 font-semibold text-slate-800"
              >
                {plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.serviceCategory || 'General'}) — ₹{p.planPrice} base ({p.totalVisits} visits)
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Start Date *</label>
                <input
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => handleStartDateChange(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-none font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Expiry Date *</label>
                <input
                  type="date"
                  required
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-none font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Total Visits Quota *</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={totalVisits}
                  onChange={(e) => setTotalVisits(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-none font-bold text-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Routine Frequency (Mo)</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={routineFrequencyMonths}
                  onChange={(e) => setRoutineFrequencyMonths(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Section 3: Pricing & Payment */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
            <span className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <CreditCard className="w-3.5 h-3.5 text-blue-600" /> Contract Pricing & Payment
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Base Price (₹) *</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={planPrice}
                  onChange={(e) => handlePriceOrGstChange(Number(e.target.value), gstRate)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-none font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">GST (%)</label>
                <input
                  type="number"
                  min={0}
                  max={28}
                  value={gstRate}
                  onChange={(e) => handlePriceOrGstChange(planPrice, Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Total Contract (inc. GST)</label>
                <div className="px-3 py-2 text-sm bg-blue-50 border border-blue-200 rounded-lg font-bold text-blue-700">
                  ₹{totalAmount.toLocaleString('en-IN')}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Amount Paid (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={amountPaid}
                  onChange={(e) => setAmountPaid(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-none font-semibold text-emerald-700"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Payment Method</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-600 font-medium"
                >
                  <option value="UPI">UPI / QR Code</option>
                  <option value="Cash">Cash Handover</option>
                  <option value="Bank Transfer">Bank Transfer / NEFT</option>
                  <option value="Cheque">Cheque</option>
                  <option value="Credit Card">Credit / Debit Card</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Reference / Txn #</label>
                <input
                  type="text"
                  value={transactionRef}
                  onChange={(e) => setTransactionRef(e.target.value)}
                  placeholder="Optional UTR / Ref ID"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Section 4: Notes */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Admin Notes & Scope Remarks</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Covers 8 HD IP Cameras, 1 NVR 8-Ch, and 1 UPS battery backup system..."
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-none"
            />
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors cursor-pointer disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{isSubmitting ? 'Creating Contract...' : 'Activate AMC Contract'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
