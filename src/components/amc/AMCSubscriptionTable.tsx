import React, { useState } from 'react';
import { AMCSubscription, AMCSubscriptionStatus, AMCPaymentStatus } from '../../types';
import { Badge } from '../common/Badge';
import { 
  Search, 
  Filter, 
  Calendar, 
  Clock, 
  Phone, 
  User, 
  CheckCircle2, 
  AlertTriangle, 
  Plus, 
  RefreshCw, 
  MoreVertical, 
  Eye, 
  ShieldCheck, 
  XCircle,
  CalendarPlus,
  ArrowRight
} from 'lucide-react';

interface AMCSubscriptionTableProps {
  subscriptions: AMCSubscription[];
  onSelectSubscription: (subscription: AMCSubscription) => void;
  onScheduleVisit: (subscription: AMCSubscription) => void;
  onRenewSubscription: (subscription: AMCSubscription) => void;
  onActivateSubscription: (subscriptionId: string) => Promise<void>;
  onCancelSubscription: (subscription: AMCSubscription) => void;
  onOpenCreateModal: () => void;
  activeFilterPreset?: string;
}

export const AMCSubscriptionTable: React.FC<AMCSubscriptionTableProps> = ({
  subscriptions,
  onSelectSubscription,
  onScheduleVisit,
  onRenewSubscription,
  onActivateSubscription,
  onCancelSubscription,
  onOpenCreateModal,
  activeFilterPreset
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>(activeFilterPreset || 'all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [actionDropdownOpen, setActionDropdownOpen] = useState<string | null>(null);

  const todayStr = new Date().toISOString().split('T')[0];
  const in30DaysDate = new Date();
  in30DaysDate.setDate(in30DaysDate.getDate() + 30);
  const in30DaysStr = in30DaysDate.toISOString().split('T')[0];
  const in7DaysDate = new Date();
  in7DaysDate.setDate(in7DaysDate.getDate() + 7);
  const in7DaysStr = in7DaysDate.toISOString().split('T')[0];

  const filteredSubscriptions = subscriptions.filter((sub) => {
    // Search filter
    const matchesSearch = 
      (sub.subscriptionNumber || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (sub.customerName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (sub.customerPhone || '').includes(searchTerm) ||
      (sub.planName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (sub.serviceCategory || '').toLowerCase().includes(searchTerm.toLowerCase());

    if (!matchesSearch) return false;

    // Category filter
    if (categoryFilter !== 'all' && sub.serviceCategory !== categoryFilter) {
      return false;
    }

    // Status / Preset filter
    if (statusFilter === 'all') return true;
    if (statusFilter === 'active') return sub.status === 'Active';
    if (statusFilter === 'pending') return sub.status === 'Pending_Activation';
    if (statusFilter === 'expired') return sub.status === 'Expired';
    if (statusFilter === 'cancelled') return sub.status === 'Cancelled';
    if (statusFilter === 'routine_due') {
      return sub.status === 'Active' && sub.nextServiceDue && sub.nextServiceDue <= in7DaysStr && (sub.visitsRemaining ?? 0) > 0;
    }
    if (statusFilter === 'renewal_due') {
      return sub.status !== 'Cancelled' && (sub.renewalAlert || (sub.expiryDate && sub.expiryDate <= in30DaysStr));
    }

    return sub.status === statusFilter;
  });

  const getStatusBadgeVariant = (status: AMCSubscriptionStatus): 'success' | 'warning' | 'danger' | 'info' | 'default' => {
    switch (status) {
      case 'Active': return 'success';
      case 'Pending_Activation': return 'warning';
      case 'Expired': return 'danger';
      case 'Cancelled': return 'default';
      case 'Suspended': return 'warning';
      default: return 'default';
    }
  };

  const getPaymentStatusBadge = (status: AMCPaymentStatus) => {
    switch (status) {
      case 'Paid':
        return <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">Paid</span>;
      case 'Partially Paid':
        return <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">Partially Paid</span>;
      case 'Pending':
        return <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">Pending</span>;
      default:
        return <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-50 text-slate-700 border border-slate-200">{status}</span>;
    }
  };

  const calculateDaysLeft = (expiryDate?: string) => {
    if (!expiryDate) return null;
    const diffTime = new Date(expiryDate).getTime() - new Date().getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  // Distinct categories
  const categories = Array.from(new Set(subscriptions.map((s) => s.serviceCategory).filter(Boolean)));

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
      {/* Search & Filter Header */}
      <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-slate-50/50">
        <div className="flex flex-1 items-center gap-3">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="amc-search-input"
              type="text"
              placeholder="Search by customer, phone, plan or contract #..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent placeholder:text-slate-400"
            />
          </div>

          {/* Status Filter */}
          <select
            id="amc-status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 text-slate-700"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active Contracts</option>
            <option value="routine_due">Routine Service Due</option>
            <option value="renewal_due">Renewal Due / Expiring</option>
            <option value="pending">Pending Activation</option>
            <option value="expired">Expired</option>
            <option value="cancelled">Cancelled</option>
          </select>

          {/* Category Filter */}
          {categories.length > 0 && (
            <select
              id="amc-category-filter"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="hidden md:block px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 text-slate-700"
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          )}
        </div>

        {/* Create Subscription Button */}
        <button
          id="btn-create-amc-subscription"
          onClick={onOpenCreateModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>New AMC Contract</span>
        </button>
      </div>

      {/* Subscriptions Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200 text-xs uppercase tracking-wider">
              <th className="py-3 px-4">Contract / Plan</th>
              <th className="py-3 px-4">Customer & Location</th>
              <th className="py-3 px-4">Validity</th>
              <th className="py-3 px-4">Visits Quota</th>
              <th className="py-3 px-4">Next Service</th>
              <th className="py-3 px-4">Payment</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-slate-700">
            {filteredSubscriptions.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-slate-400">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <ShieldCheck className="w-10 h-10 text-slate-300" />
                    <p className="text-base font-medium text-slate-600">No AMC Subscriptions found</p>
                    <p className="text-xs text-slate-400 max-w-sm">
                      Create your first Smart Home AMC subscription to enable automated routine service reminders and visit tracking.
                    </p>
                    <button
                      onClick={onOpenCreateModal}
                      className="mt-2 inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Create Subscription
                    </button>
                  </div>
                </td>
              </tr>
            ) : (
              filteredSubscriptions.map((sub) => {
                const daysLeft = calculateDaysLeft(sub.expiryDate);
                const isExpiringSoon = daysLeft !== null && daysLeft <= 30 && daysLeft >= 0;
                const isOverdueExpiry = daysLeft !== null && daysLeft < 0;
                const isRoutineServiceDue = sub.status === 'Active' && sub.nextServiceDue && sub.nextServiceDue <= in7DaysStr && (sub.visitsRemaining ?? 0) > 0;
                const visitsPercent = sub.totalVisits > 0 ? Math.round(((sub.visitsUsed ?? 0) / sub.totalVisits) * 100) : 0;

                return (
                  <tr 
                    key={sub.id} 
                    className="hover:bg-slate-50/80 transition-colors cursor-pointer group"
                    onClick={() => onSelectSubscription(sub)}
                  >
                    {/* 1. Contract & Plan */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-start gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 mt-0.5">
                          <ShieldCheck className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="font-semibold text-slate-900 group-hover:text-blue-600 transition-colors">
                            {sub.planName}
                          </div>
                          <div className="text-xs font-mono text-slate-500">
                            #{sub.subscriptionNumber || sub.id}
                          </div>
                          <span className="inline-block mt-1 text-[10px] font-semibold px-2 py-0.2 rounded bg-slate-100 text-slate-600 border border-slate-200">
                            {sub.serviceCategory || 'All-Inclusive'}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* 2. Customer & Contact */}
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-slate-900">{sub.customerName}</div>
                      <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                        <Phone className="w-3 h-3 text-slate-400" />
                        <span>{sub.customerPhone}</span>
                      </div>
                      {sub.customerAddress && (
                        <div className="text-xs text-slate-400 truncate max-w-[180px] mt-0.5" title={sub.customerAddress}>
                          {sub.customerAddress}
                        </div>
                      )}
                    </td>

                    {/* 3. Validity */}
                    <td className="py-3.5 px-4 text-xs">
                      <div className="text-slate-700 font-medium">
                        {sub.startDate ? new Date(sub.startDate).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' }) : 'N/A'}
                        {' → '}
                        {sub.expiryDate ? new Date(sub.expiryDate).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' }) : 'N/A'}
                      </div>
                      <div className="mt-1">
                        {isOverdueExpiry ? (
                          <span className="text-[11px] font-semibold text-rose-600">Expired ({Math.abs(daysLeft!)}d ago)</span>
                        ) : isExpiringSoon ? (
                          <span className="text-[11px] font-semibold text-purple-600">Expires in {daysLeft} days</span>
                        ) : (
                          <span className="text-[11px] text-slate-500">{daysLeft !== null ? `${daysLeft} days remaining` : ''}</span>
                        )}
                      </div>
                    </td>

                    {/* 4. Visits Quota */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-semibold text-slate-800">
                          {sub.visitsUsed ?? 0} / {sub.totalVisits} used
                        </span>
                        <span className="text-[11px] font-medium text-slate-500">
                          {sub.visitsRemaining ?? 0} left
                        </span>
                      </div>
                      <div className="w-32 bg-slate-100 rounded-full h-2 overflow-hidden border border-slate-200">
                        <div 
                          className={`h-full rounded-full transition-all ${
                            visitsPercent >= 100 
                              ? 'bg-rose-500' 
                              : visitsPercent >= 75 
                              ? 'bg-amber-500' 
                              : 'bg-blue-600'
                          }`}
                          style={{ width: `${Math.min(100, visitsPercent)}%` }}
                        />
                      </div>
                    </td>

                    {/* 5. Next Service Due */}
                    <td className="py-3.5 px-4 text-xs">
                      {sub.nextServiceDue ? (
                        <div>
                          <div className="font-medium text-slate-900">
                            {new Date(sub.nextServiceDue).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })}
                          </div>
                          {isRoutineServiceDue && (
                            <span className="inline-flex items-center gap-1 mt-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                              <Clock className="w-2.5 h-2.5" /> Due Soon
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-400">Not scheduled</span>
                      )}
                    </td>

                    {/* 6. Payment */}
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900">
                        ₹{(sub.totalAmount || 0).toLocaleString('en-IN')}
                      </div>
                      <div className="mt-1">
                        {getPaymentStatusBadge(sub.paymentStatus || 'Pending')}
                      </div>
                    </td>

                    {/* 7. Status */}
                    <td className="py-3.5 px-4">
                      <Badge variant={getStatusBadgeVariant(sub.status)}>
                        {sub.status.replace('_', ' ')}
                      </Badge>
                    </td>

                    {/* 8. Actions */}
                    <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1.5">
                        {/* Quick Action: Schedule Visit */}
                        {sub.status === 'Active' && (sub.visitsRemaining ?? 0) > 0 && (
                          <button
                            title="Schedule AMC Service Visit"
                            onClick={() => onScheduleVisit(sub)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors cursor-pointer"
                          >
                            <CalendarPlus className="w-3.5 h-3.5" />
                            <span className="hidden lg:inline">Visit</span>
                          </button>
                        )}

                        {/* Quick Action: Renew */}
                        {(sub.status === 'Expired' || isExpiringSoon || (sub.visitsRemaining ?? 0) === 0) && sub.status !== 'Cancelled' && (
                          <button
                            title="Renew AMC Contract"
                            onClick={() => onRenewSubscription(sub)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-purple-600 bg-purple-50 hover:bg-purple-100 rounded-md transition-colors cursor-pointer"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            <span className="hidden lg:inline">Renew</span>
                          </button>
                        )}

                        {/* Action: Activate (if pending) */}
                        {sub.status === 'Pending_Activation' && (
                          <button
                            title="Activate AMC Contract"
                            onClick={() => onActivateSubscription(sub.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-emerald-600 bg-emerald-50 hover:bg-emerald-100 rounded-md transition-colors cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Activate</span>
                          </button>
                        )}

                        {/* View Details */}
                        <button
                          title="View Subscription Details"
                          onClick={() => onSelectSubscription(sub)}
                          className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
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
  );
};
