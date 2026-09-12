import React, { useState } from 'react';
import { AMCSubscription, AMCVisit, Technician } from '../../types';
import { Badge } from '../common/Badge';
import { 
  X, 
  ShieldCheck, 
  Calendar, 
  Clock, 
  Phone, 
  User, 
  MapPin, 
  CreditCard, 
  CalendarPlus, 
  RefreshCw, 
  CheckCircle2, 
  AlertTriangle, 
  FileText, 
  Printer, 
  XCircle, 
  Wrench,
  UserCheck
} from 'lucide-react';

interface AMCDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  subscription: AMCSubscription | null;
  visits: AMCVisit[];
  technicians: Technician[];
  onScheduleVisit: (subscription: AMCSubscription) => void;
  onRenewSubscription: (subscription: AMCSubscription) => void;
  onActivateSubscription: (subscriptionId: string) => Promise<void>;
  onCancelSubscription: (subscription: AMCSubscription) => void;
  onCompleteVisit: (visit: AMCVisit) => void;
}

export const AMCDetailsModal: React.FC<AMCDetailsModalProps> = ({
  isOpen,
  onClose,
  subscription,
  visits,
  technicians,
  onScheduleVisit,
  onRenewSubscription,
  onActivateSubscription,
  onCancelSubscription,
  onCompleteVisit
}) => {
  if (!isOpen || !subscription) return null;

  const subscriptionVisits = visits.filter(
    (v) => v.subscriptionId === subscription.id || v.subscriptionNumber === subscription.subscriptionNumber
  ).sort((a, b) => new Date(b.scheduledDate || '').getTime() - new Date(a.scheduledDate || '').getTime());

  const daysLeft = subscription.expiryDate
    ? Math.ceil((new Date(subscription.expiryDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))
    : null;

  const visitsUsedPercent = subscription.totalVisits > 0
    ? Math.round(((subscription.visitsUsed ?? 0) / subscription.totalVisits) * 100)
    : 0;

  const isExpiringSoon = daysLeft !== null && daysLeft <= 30 && daysLeft >= 0;
  const isExpired = daysLeft !== null && daysLeft < 0;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150">
      <div className="fixed inset-0" onClick={onClose} />
      <div 
        className="relative w-full max-w-4xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden z-10 my-4 flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-slate-900 text-white px-6 py-5 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-md">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-white">{subscription.planName}</h2>
                <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30">
                  #{subscription.subscriptionNumber}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Category: {subscription.serviceCategory || 'All-Inclusive'} • Created {subscription.createdAt ? new Date(subscription.createdAt).toLocaleDateString('en-IN') : 'N/A'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              title="Print AMC Summary"
            >
              <Printer className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Top Quick Stats Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {/* Status */}
            <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Contract Status</span>
              <div className="mt-1 flex items-center gap-2">
                <span className={`w-2.5 h-2.5 rounded-full ${
                  subscription.status === 'Active' ? 'bg-emerald-500' : subscription.status === 'Expired' ? 'bg-rose-500' : 'bg-amber-500'
                }`} />
                <span className="font-bold text-slate-900 text-sm">{subscription.status.replace('_', ' ')}</span>
              </div>
            </div>

            {/* Validity */}
            <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Expiry / Validity</span>
              <div className="mt-1 font-bold text-slate-900 text-sm">
                {subscription.expiryDate ? new Date(subscription.expiryDate).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' }) : 'N/A'}
              </div>
              <div className="text-[11px] font-medium text-slate-500">
                {isExpired ? <span className="text-rose-600">Expired</span> : `${daysLeft} days remaining`}
              </div>
            </div>

            {/* Visits Meter */}
            <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Visits Entitlement</span>
              <div className="mt-1 font-bold text-slate-900 text-sm">
                {subscription.visitsUsed ?? 0} / {subscription.totalVisits} used
              </div>
              <div className="text-[11px] font-medium text-blue-600">
                {subscription.visitsRemaining ?? 0} visits left
              </div>
            </div>

            {/* Billing */}
            <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Total Contract</span>
              <div className="mt-1 font-bold text-slate-900 text-sm">
                ₹{(subscription.totalAmount || 0).toLocaleString('en-IN')}
              </div>
              <div className="text-[11px] font-semibold text-emerald-600">
                Paid: ₹{(subscription.amountPaid || 0).toLocaleString('en-IN')} ({subscription.paymentStatus || 'Paid'})
              </div>
            </div>
          </div>

          {/* Customer & Coverage Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Customer Details Box */}
            <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-2.5">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-blue-600" /> Customer Information
              </span>
              <div className="space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Name:</span>
                  <span className="font-semibold text-slate-900">{subscription.customerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Phone:</span>
                  <span className="font-medium text-slate-800">{subscription.customerPhone}</span>
                </div>
                {subscription.customerAddress && (
                  <div className="flex justify-between items-start">
                    <span className="text-slate-500">Address:</span>
                    <span className="font-medium text-slate-800 text-right max-w-[200px]">{subscription.customerAddress}</span>
                  </div>
                )}
                {subscription.notes && (
                  <div className="pt-2 border-t border-slate-100 text-slate-600 italic">
                    Note: {subscription.notes}
                  </div>
                )}
              </div>
            </div>

            {/* Coverage Specifications Box */}
            <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-2.5">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-blue-600" /> Coverage Scope & SLAs
              </span>
              <div className="space-y-1.5 text-xs text-slate-700">
                <div className="flex items-center justify-between">
                  <span>Routine Frequency:</span>
                  <span className="font-semibold">Every {subscription.routineFrequencyMonths || 3} Months</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Next Routine Service:</span>
                  <span className="font-semibold text-blue-600">
                    {subscription.nextServiceDue ? new Date(subscription.nextServiceDue).toLocaleDateString('en-IN') : 'Not scheduled'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Breakdown Coverage:</span>
                  <span className="font-semibold">{subscription.breakdownCovered !== false ? '✓ Included' : '✗ Excluded'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Emergency SLA:</span>
                  <span className="font-semibold">{subscription.emergencySLAHours || 24} Hours</span>
                </div>
              </div>
            </div>
          </div>

          {/* Visits Quota Progress Bar */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-slate-700">Service Visits Quota Consumed</span>
              <span className="text-blue-700">{subscription.visitsUsed ?? 0} of {subscription.totalVisits} visits ({visitsUsedPercent}%)</span>
            </div>
            <div className="w-full bg-slate-200 rounded-full h-2.5 overflow-hidden">
              <div 
                className={`h-full rounded-full transition-all ${
                  visitsUsedPercent >= 100 ? 'bg-rose-600' : visitsUsedPercent >= 75 ? 'bg-amber-500' : 'bg-blue-600'
                }`}
                style={{ width: `${Math.min(100, visitsUsedPercent)}%` }}
              />
            </div>
          </div>

          {/* Visit History Log Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-blue-600" /> AMC Visit History ({subscriptionVisits.length})
              </span>
              {subscription.status === 'Active' && (subscription.visitsRemaining ?? 0) > 0 && (
                <button
                  onClick={() => onScheduleVisit(subscription)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors cursor-pointer"
                >
                  <CalendarPlus className="w-3.5 h-3.5" />
                  <span>Schedule Next Visit</span>
                </button>
              )}
            </div>

            {subscriptionVisits.length === 0 ? (
              <div className="p-6 text-center rounded-xl border border-slate-200 bg-slate-50 text-slate-500 text-xs">
                No service visits logged yet for this subscription contract.
              </div>
            ) : (
              <div className="space-y-2">
                {subscriptionVisits.map((v) => (
                  <div
                    key={v.id}
                    className="p-3.5 rounded-xl border border-slate-200 bg-white hover:border-slate-300 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 font-mono">#{v.visitNumber || v.id}</span>
                        <span className="font-semibold text-blue-700">Visit #{v.visitSequenceNumber || 1}</span>
                        <Badge variant={v.status === 'Completed' ? 'success' : v.status === 'Assigned' ? 'warning' : 'default'}>
                          {v.status.replace('_', ' ')}
                        </Badge>
                      </div>
                      <div className="text-slate-600 mt-1 flex flex-wrap items-center gap-x-4 gap-y-1">
                        <span>Scheduled: {v.scheduledDate} ({v.scheduledTimeSlot || 'Standard'})</span>
                        {v.technicianName && (
                          <span className="flex items-center gap-1 text-emerald-700 font-medium">
                            <UserCheck className="w-3 h-3" /> Tech: {v.technicianName}
                          </span>
                        )}
                      </div>
                      {v.technicianRemarks && (
                        <div className="text-slate-500 mt-1 text-[11px] italic">
                          Remarks: {v.technicianRemarks}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {v.status !== 'Completed' && v.status !== 'Cancelled' && (
                        <button
                          onClick={() => onCompleteVisit(v)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Complete Visit</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer Controls */}
        <div className="bg-slate-50 px-6 py-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {subscription.status === 'Active' && (
              <button
                onClick={() => onCancelSubscription(subscription)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>Cancel Contract</span>
              </button>
            )}

            {subscription.status === 'Pending_Activation' && (
              <button
                onClick={() => onActivateSubscription(subscription.id)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Activate Now</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {(subscription.status === 'Expired' || isExpiringSoon || (subscription.visitsRemaining ?? 0) === 0) && (
              <button
                onClick={() => onRenewSubscription(subscription)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-purple-600 hover:bg-purple-700 rounded-lg shadow-xs transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Renew AMC Contract</span>
              </button>
            )}

            <button
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
