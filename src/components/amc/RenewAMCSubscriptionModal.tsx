import React, { useState, useEffect } from 'react';
import { AMCSubscription, AMCPlan } from '../../types';
import { 
  X, 
  RefreshCw, 
  ShieldCheck, 
  Calendar, 
  Clock, 
  IndianRupee, 
  CheckCircle2, 
  CreditCard 
} from 'lucide-react';

interface RenewAMCSubscriptionModalProps {
  isOpen: boolean;
  onClose: () => void;
  subscription: AMCSubscription | null;
  plans: AMCPlan[];
  onRenew: (subscriptionId: string, renewalData: {
    planId: string;
    planName: string;
    newStartDate: string;
    newExpiryDate: string;
    totalVisits: number;
    planPrice: number;
    gstRate: number;
    totalAmount: number;
    amountPaid: number;
    paymentMethod?: string;
    notes?: string;
  }) => Promise<void>;
}

export const RenewAMCSubscriptionModal: React.FC<RenewAMCSubscriptionModalProps> = ({
  isOpen,
  onClose,
  subscription,
  plans,
  onRenew
}) => {
  const [selectedPlanId, setSelectedPlanId] = useState<string>('');
  const [newStartDate, setNewStartDate] = useState<string>('');
  const [newExpiryDate, setNewExpiryDate] = useState<string>('');
  const [totalVisits, setTotalVisits] = useState<number>(4);
  const [planPrice, setPlanPrice] = useState<number>(3999);
  const [gstRate, setGstRate] = useState<number>(18);
  const [totalAmount, setTotalAmount] = useState<number>(4719);
  const [amountPaid, setAmountPaid] = useState<number>(4719);
  const [paymentMethod, setPaymentMethod] = useState<string>('UPI');
  const [notes, setNotes] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen && subscription) {
      // Find matching or default plan
      const currentPlan = plans.find((p) => p.id === subscription.planId) || plans[0];
      if (currentPlan) {
        setSelectedPlanId(currentPlan.id);
        setPlanPrice(currentPlan.planPrice);
        setGstRate(currentPlan.gstRate ?? 18);
        setTotalVisits(currentPlan.totalVisits || 4);

        const gstVal = Math.round((currentPlan.planPrice * (currentPlan.gstRate ?? 18)) / 100);
        const finalVal = currentPlan.planPrice + gstVal;
        setTotalAmount(finalVal);
        setAmountPaid(finalVal);

        // Start date starts from current expiryDate if in future, else today
        const todayStr = new Date().toISOString().split('T')[0];
        const effectiveStart = subscription.expiryDate && subscription.expiryDate > todayStr ? subscription.expiryDate : todayStr;
        setNewStartDate(effectiveStart);

        const expDate = new Date(effectiveStart);
        expDate.setMonth(expDate.getMonth() + (currentPlan.durationMonths || 12));
        setNewExpiryDate(expDate.toISOString().split('T')[0]);
      }
    }
  }, [isOpen, subscription, plans]);

  const handleSelectPlan = (plan: AMCPlan) => {
    setSelectedPlanId(plan.id);
    setPlanPrice(plan.planPrice);
    setGstRate(plan.gstRate ?? 18);
    setTotalVisits(plan.totalVisits || 4);

    const gstVal = Math.round((plan.planPrice * (plan.gstRate ?? 18)) / 100);
    const finalVal = plan.planPrice + gstVal;
    setTotalAmount(finalVal);
    setAmountPaid(finalVal);

    if (newStartDate) {
      const expDate = new Date(newStartDate);
      expDate.setMonth(expDate.getMonth() + (plan.durationMonths || 12));
      setNewExpiryDate(expDate.toISOString().split('T')[0]);
    }
  };

  const handleStartDateChange = (sDateStr: string) => {
    setNewStartDate(sDateStr);
    const plan = plans.find((p) => p.id === selectedPlanId);
    const months = plan?.durationMonths || 12;
    const expDate = new Date(sDateStr);
    expDate.setMonth(expDate.getMonth() + months);
    setNewExpiryDate(expDate.toISOString().split('T')[0]);
  };

  if (!isOpen || !subscription) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const plan = plans.find((p) => p.id === selectedPlanId);
      await onRenew(subscription.id, {
        planId: selectedPlanId,
        planName: plan?.name || subscription.planName,
        newStartDate,
        newExpiryDate,
        totalVisits: Number(totalVisits),
        planPrice: Number(planPrice),
        gstRate: Number(gstRate),
        totalAmount: Number(totalAmount),
        amountPaid: Number(amountPaid),
        paymentMethod,
        notes: notes.trim()
      });
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="fixed inset-0" onClick={onClose} />
      <div 
        className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden z-10 my-4 flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-600 flex items-center justify-center text-white shadow-md">
              <RefreshCw className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Renew AMC Subscription</h2>
              <p className="text-xs text-slate-400">Extend coverage period and replenish annual visits entitlement</p>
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
          {/* Current Contract Info Banner */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div>
              <div className="font-bold text-slate-900 text-sm">{subscription.customerName}</div>
              <div className="text-slate-500 font-mono">Contract: #{subscription.subscriptionNumber}</div>
              <div className="text-slate-600 mt-1">Current Expiry: {subscription.expiryDate ? new Date(subscription.expiryDate).toLocaleDateString('en-IN') : 'N/A'}</div>
            </div>
            <div className="text-right">
              <span className="inline-block px-2.5 py-1 rounded-md text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200">
                {subscription.planName}
              </span>
              <div className="text-slate-500 mt-1">Visits Used: {subscription.visitsUsed ?? 0} / {subscription.totalVisits}</div>
            </div>
          </div>

          {/* Select Renewal Plan */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Select Renewal AMC Plan *</label>
            <select
              required
              value={selectedPlanId}
              onChange={(e) => {
                const p = plans.find((pl) => pl.id === e.target.value);
                if (p) handleSelectPlan(p);
              }}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-purple-600 font-semibold text-slate-800"
            >
              {plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.serviceCategory || 'General'}) — ₹{p.planPrice} base ({p.totalVisits} visits)
                </option>
              ))}
            </select>
          </div>

          {/* New Validity & Entitlements */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Renewal Start Date *</label>
              <input
                type="date"
                required
                value={newStartDate}
                onChange={(e) => handleStartDateChange(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-purple-600 font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">New Expiry Date *</label>
              <input
                type="date"
                required
                value={newExpiryDate}
                onChange={(e) => setNewExpiryDate(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-purple-600 font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Fresh Visits Entitlement *</label>
              <input
                type="number"
                min={1}
                required
                value={totalVisits}
                onChange={(e) => setTotalVisits(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-purple-600 font-bold text-purple-700"
              />
            </div>
          </div>

          {/* Payment Details */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
            <span className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <CreditCard className="w-3.5 h-3.5 text-purple-600" /> Renewal Billing & Payment
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Base Price (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={planPrice}
                  onChange={(e) => {
                    const np = Number(e.target.value);
                    setPlanPrice(np);
                    const tot = Math.round(np + (np * gstRate) / 100);
                    setTotalAmount(tot);
                    setAmountPaid(tot);
                  }}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">GST (%)</label>
                <input
                  type="number"
                  min={0}
                  max={28}
                  value={gstRate}
                  onChange={(e) => {
                    const ng = Number(e.target.value);
                    setGstRate(ng);
                    const tot = Math.round(planPrice + (planPrice * ng) / 100);
                    setTotalAmount(tot);
                    setAmountPaid(tot);
                  }}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Total Due</label>
                <div className="px-3 py-2 text-sm bg-purple-50 border border-purple-200 rounded-lg font-bold text-purple-700">
                  ₹{totalAmount.toLocaleString('en-IN')}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Amount Paid (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={amountPaid}
                  onChange={(e) => setAmountPaid(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg font-bold text-emerald-700"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Payment Method</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
                >
                  <option value="UPI">UPI / QR Code</option>
                  <option value="Cash">Cash</option>
                  <option value="Bank Transfer">Bank Transfer / NEFT</option>
                  <option value="Credit Card">Credit / Debit Card</option>
                </select>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Renewal Notes / Remarks</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Annual renewal processed with 10% loyalty discount..."
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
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
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-purple-600 hover:bg-purple-700 rounded-lg shadow-xs transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className="w-4 h-4" />
              <span>{isSubmitting ? 'Renewing...' : 'Confirm Renewal'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
