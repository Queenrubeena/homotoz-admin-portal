import React, { useState } from 'react';
import { useAdminData } from '../../context/AdminDataContext';
import { useAuth } from '../../context/AuthContext';
import { AMCSubscription, AMCVisit, AMCPlan, Technician } from '../../types';
import { AMCStatsCards } from '../amc/AMCStatsCards';
import { AMCSubscriptionTable } from '../amc/AMCSubscriptionTable';
import { AMCVisitLogsTable } from '../amc/AMCVisitLogsTable';
import { AMCPlansModal } from '../amc/AMCPlansModal';
import { CreateAMCSubscriptionModal } from '../amc/CreateAMCSubscriptionModal';
import { RenewAMCSubscriptionModal } from '../amc/RenewAMCSubscriptionModal';
import { ScheduleAMCVisitModal } from '../amc/ScheduleAMCVisitModal';
import { CompleteAMCVisitModal } from '../amc/CompleteAMCVisitModal';
import { AMCDetailsModal } from '../amc/AMCDetailsModal';
import { 
  ShieldCheck, 
  CalendarClock, 
  Plus, 
  Settings2, 
  CalendarPlus, 
  Download, 
  RefreshCw, 
  FileSpreadsheet, 
  CheckCircle2, 
  AlertTriangle,
  Layers,
  Wrench
} from 'lucide-react';

export const AMCPage: React.FC = () => {
  const { 
    amcSubscriptions, 
    amcVisits, 
    amcPlans, 
    customers, 
    technicians,
    amcActiveCount,
    amcRoutineDueCount,
    amcRenewalDueCount,
    amcMissedVisitsCount,
    createAMCSubscription,
    updateAMCSubscription,
    activateAMCSubscription,
    renewAMCSubscription,
    cancelAMCSubscription,
    createAMCPlan,
    updateAMCPlan,
    deleteAMCPlan,
    scheduleAMCVisit,
    completeAMCVisit,
    updateAMCVisit,
    assignTechnicianToAMCVisit,
    cancelAMCVisit
  } = useAdminData();

  const { hasPermission } = useAuth();

  // Tab State
  const [activeTab, setActiveTab] = useState<'subscriptions' | 'visits' | 'automation'>('subscriptions');
  const [statsFilter, setStatsFilter] = useState<string>('all');

  // Modal States
  const [isCreateSubOpen, setIsCreateSubOpen] = useState(false);
  const [isRenewSubOpen, setIsRenewSubOpen] = useState(false);
  const [selectedSubForRenew, setSelectedSubForRenew] = useState<AMCSubscription | null>(null);
  const [isScheduleVisitOpen, setIsScheduleVisitOpen] = useState(false);
  const [selectedSubForVisit, setSelectedSubForVisit] = useState<AMCSubscription | null>(null);
  const [isCompleteVisitOpen, setIsCompleteVisitOpen] = useState(false);
  const [selectedVisitForComplete, setSelectedVisitForComplete] = useState<AMCVisit | null>(null);
  const [isPlansModalOpen, setIsPlansModalOpen] = useState(false);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [selectedSubForDetails, setSelectedSubForDetails] = useState<AMCSubscription | null>(null);
  const [isCancelConfirmOpen, setIsCancelConfirmOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [subToCancel, setSubToCancel] = useState<AMCSubscription | null>(null);

  // Computed Metrics
  const totalRevenue = amcSubscriptions.reduce((sum, s) => sum + (s.amountPaid || 0), 0);
  const totalVisitsRemaining = amcSubscriptions
    .filter((s) => s.status === 'Active')
    .reduce((sum, s) => sum + (s.visitsRemaining ?? 0), 0);

  // Routine Service & Expiry Automation calculations
  const todayStr = new Date().toISOString().split('T')[0];
  const routineDueSubs = amcSubscriptions.filter(
    (s) => s.status === 'Active' && s.nextServiceDue && s.nextServiceDue <= todayStr && (s.visitsRemaining ?? 0) > 0
  );
  const upcomingRoutineSubs = amcSubscriptions.filter((s) => {
    if (s.status !== 'Active' || !s.nextServiceDue || (s.visitsRemaining ?? 0) <= 0) return false;
    const diffDays = Math.ceil((new Date(s.nextServiceDue).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
    return diffDays > 0 && diffDays <= 14;
  });

  const expiringSubs = amcSubscriptions.filter((s) => {
    if (s.status === 'Cancelled' || !s.expiryDate) return false;
    const diffDays = Math.ceil((new Date(s.expiryDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
    return diffDays >= 0 && diffDays <= 30;
  });

  const missedVisitsList = amcVisits.filter(
    (v) => (v.status === 'Scheduled' || v.status === 'Assigned') && v.scheduledDate && v.scheduledDate < todayStr
  );

  // Handlers
  const handleOpenDetails = (sub: AMCSubscription) => {
    setSelectedSubForDetails(sub);
    setIsDetailsModalOpen(true);
  };

  const handleOpenScheduleVisit = (sub?: AMCSubscription) => {
    setSelectedSubForVisit(sub || null);
    setIsScheduleVisitOpen(true);
  };

  const handleOpenRenew = (sub: AMCSubscription) => {
    setSelectedSubForRenew(sub);
    setIsRenewSubOpen(true);
  };

  const handleOpenCompleteVisit = (visit: AMCVisit) => {
    setSelectedVisitForComplete(visit);
    setIsCompleteVisitOpen(true);
  };

  const handleOpenCancelSub = (sub: AMCSubscription) => {
    setSubToCancel(sub);
    setCancelReason('');
    setIsCancelConfirmOpen(true);
  };

  const handleConfirmCancelSub = async () => {
    if (subToCancel) {
      await cancelAMCSubscription(subToCancel.id, cancelReason);
      setIsCancelConfirmOpen(false);
      setSubToCancel(null);
      if (selectedSubForDetails?.id === subToCancel.id) {
        setIsDetailsModalOpen(false);
      }
    }
  };

  const handleTogglePlanActive = async (planId: string) => {
    const plan = amcPlans.find((p) => p.id === planId);
    if (plan) {
      await updateAMCPlan(planId, { isActive: !(plan.isActive !== false) });
    }
  };

  const handleExportCSV = () => {
    const headers = ['Subscription #', 'Customer Name', 'Phone', 'Plan Name', 'Category', 'Start Date', 'Expiry Date', 'Total Visits', 'Visits Used', 'Visits Left', 'Next Service Due', 'Total Amount', 'Paid Amount', 'Status'];
    const rows = amcSubscriptions.map((s) => [
      s.subscriptionNumber || s.id,
      `"${s.customerName}"`,
      s.customerPhone,
      `"${s.planName}"`,
      `"${s.serviceCategory || ''}"`,
      s.startDate || '',
      s.expiryDate || '',
      s.totalVisits || 0,
      s.visitsUsed || 0,
      s.visitsRemaining || 0,
      s.nextServiceDue || '',
      s.totalAmount || 0,
      s.amountPaid || 0,
      s.status
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `HOMOTOZ_AMC_Subscriptions_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="flex-1 overflow-y-auto bg-slate-100 p-4 sm:p-6 space-y-6">
      {/* Top Banner Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20 shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                AMC & Subscriptions
              </h1>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                Automation Live
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Annual maintenance contracts, automated monthly service scheduling, visit quotas & renewal alerts
            </p>
          </div>
        </div>

        {/* Header Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            id="btn-manage-amc-plans"
            onClick={() => setIsPlansModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl shadow-xs transition-colors cursor-pointer"
          >
            <Settings2 className="w-3.5 h-3.5 text-slate-500" />
            <span>Manage Plans ({amcPlans.length})</span>
          </button>

          <button
            id="btn-export-amc-csv"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl shadow-xs transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>Export CSV</span>
          </button>

          <button
            id="btn-header-create-amc"
            onClick={() => setIsCreateSubOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New AMC Contract</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <AMCStatsCards
        activeCount={amcActiveCount}
        routineDueCount={amcRoutineDueCount}
        renewalDueCount={amcRenewalDueCount}
        missedVisitsCount={amcMissedVisitsCount}
        totalRevenue={totalRevenue}
        totalVisitsRemaining={totalVisitsRemaining}
        onFilterClick={(filter) => {
          setStatsFilter(filter);
          if (filter === 'missed_visits') {
            setActiveTab('visits');
          } else {
            setActiveTab('subscriptions');
          }
        }}
        activeFilter={statsFilter}
      />

      {/* Tab Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-2">
        <div className="flex items-center gap-2">
          <button
            id="tab-amc-subscriptions"
            onClick={() => setActiveTab('subscriptions')}
            className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'subscriptions'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>AMC Contracts ({amcSubscriptions.length})</span>
          </button>

          <button
            id="tab-amc-visits"
            onClick={() => setActiveTab('visits')}
            className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'visits'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
            }`}
          >
            <Wrench className="w-4 h-4" />
            <span>Service Visit Logs ({amcVisits.length})</span>
            {amcMissedVisitsCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-rose-500 text-white">
                {amcMissedVisitsCount} overdue
              </span>
            )}
          </button>

          <button
            id="tab-amc-automation"
            onClick={() => setActiveTab('automation')}
            className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'automation'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
            }`}
          >
            <CalendarClock className="w-4 h-4" />
            <span>Routine Tracker & Alerts</span>
            {(routineDueSubs.length + expiringSubs.length) > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-amber-500 text-white">
                {routineDueSubs.length + expiringSubs.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Main Tab Content */}
      {activeTab === 'subscriptions' && (
        <AMCSubscriptionTable
          subscriptions={amcSubscriptions}
          onSelectSubscription={handleOpenDetails}
          onScheduleVisit={handleOpenScheduleVisit}
          onRenewSubscription={handleOpenRenew}
          onActivateSubscription={activateAMCSubscription}
          onCancelSubscription={handleOpenCancelSub}
          onOpenCreateModal={() => setIsCreateSubOpen(true)}
          activeFilterPreset={statsFilter !== 'all' ? statsFilter : undefined}
        />
      )}

      {activeTab === 'visits' && (
        <AMCVisitLogsTable
          visits={amcVisits}
          technicians={technicians}
          onCompleteVisit={handleOpenCompleteVisit}
          onAssignTechnician={(v) => {
            setSelectedSubForVisit(null);
            setIsScheduleVisitOpen(true);
          }}
          onCancelVisit={async (v) => {
            if (window.confirm(`Cancel service visit #${v.visitNumber || v.id}?`)) {
              await cancelAMCVisit(v.id);
            }
          }}
          onOpenScheduleModal={() => handleOpenScheduleVisit()}
        />
      )}

      {activeTab === 'automation' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Card 1: Routine Maintenance Due */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                  <CalendarClock className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Routine Services Due</h3>
                  <p className="text-[11px] text-slate-400">Scheduled maintenance tracker</p>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                {routineDueSubs.length} due
              </span>
            </div>

            {routineDueSubs.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-400">
                ✓ All routine maintenance visits are up to date!
              </div>
            ) : (
              <div className="space-y-2.5">
                {routineDueSubs.map((sub) => (
                  <div key={sub.id} className="p-3 rounded-xl border border-amber-200 bg-amber-50/40 space-y-2 text-xs">
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="font-bold text-slate-900">{sub.customerName}</div>
                        <div className="text-slate-500 font-mono">#{sub.subscriptionNumber} • {sub.planName}</div>
                      </div>
                      <span className="font-semibold text-amber-700">Due: {sub.nextServiceDue}</span>
                    </div>
                    <div className="flex justify-between items-center pt-1 border-t border-amber-200/60">
                      <span className="text-[11px] text-slate-600">{sub.visitsRemaining ?? 0} visits left</span>
                      <button
                        onClick={() => handleOpenScheduleVisit(sub)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-md transition-colors cursor-pointer"
                      >
                        <CalendarPlus className="w-3 h-3" />
                        <span>Schedule Visit</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Card 2: Upcoming Expiring Contracts */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
                  <RefreshCw className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Contract Renewal Alerts</h3>
                  <p className="text-[11px] text-slate-400">Expiring within 30 days</p>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-purple-50 text-purple-700 border border-purple-200">
                {expiringSubs.length} expiring
              </span>
            </div>

            {expiringSubs.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-400">
                ✓ No contracts expiring within the next 30 days.
              </div>
            ) : (
              <div className="space-y-2.5">
                {expiringSubs.map((sub) => {
                  const days = sub.expiryDate
                    ? Math.ceil((new Date(sub.expiryDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))
                    : 0;

                  return (
                    <div key={sub.id} className="p-3 rounded-xl border border-purple-200 bg-purple-50/40 space-y-2 text-xs">
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="font-bold text-slate-900">{sub.customerName}</div>
                          <div className="text-slate-500 font-mono">#{sub.subscriptionNumber} • {sub.planName}</div>
                        </div>
                        <span className={`font-semibold ${days <= 7 ? 'text-rose-600' : 'text-purple-700'}`}>
                          {days <= 0 ? 'Expired' : `${days}d left`}
                        </span>
                      </div>
                      <div className="flex justify-between items-center pt-1 border-t border-purple-200/60">
                        <span className="text-[11px] text-slate-600">Total: ₹{sub.totalAmount}</span>
                        <button
                          onClick={() => handleOpenRenew(sub)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-purple-600 hover:bg-purple-700 rounded-md transition-colors cursor-pointer"
                        >
                          <RefreshCw className="w-3 h-3" />
                          <span>Renew AMC</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Card 3: Missed Visits Alert */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Missed / Overdue Visits</h3>
                  <p className="text-[11px] text-slate-400">Scheduled in past but uncompleted</p>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
                {missedVisitsList.length} alerts
              </span>
            </div>

            {missedVisitsList.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-400">
                ✓ All technician visits are on schedule without backlog!
              </div>
            ) : (
              <div className="space-y-2.5">
                {missedVisitsList.map((v) => (
                  <div key={v.id} className="p-3 rounded-xl border border-rose-200 bg-rose-50/40 space-y-2 text-xs">
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="font-bold text-slate-900">{v.customerName}</div>
                        <div className="text-slate-500 font-mono">#{v.visitNumber} • {v.technicianName || 'Unassigned'}</div>
                      </div>
                      <span className="font-bold text-rose-600">Was: {v.scheduledDate}</span>
                    </div>
                    <div className="flex justify-between items-center pt-1 border-t border-rose-200/60">
                      <span className="text-[11px] text-slate-600">{v.serviceCategory}</span>
                      <button
                        onClick={() => handleOpenCompleteVisit(v)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-emerald-700 bg-emerald-100 hover:bg-emerald-200 rounded-md transition-colors cursor-pointer"
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Complete Now</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modals */}
      <CreateAMCSubscriptionModal
        isOpen={isCreateSubOpen}
        onClose={() => setIsCreateSubOpen(false)}
        customers={customers}
        plans={amcPlans}
        onCreateSubscription={createAMCSubscription}
      />

      <RenewAMCSubscriptionModal
        isOpen={isRenewSubOpen}
        onClose={() => {
          setIsRenewSubOpen(false);
          setSelectedSubForRenew(null);
        }}
        subscription={selectedSubForRenew}
        plans={amcPlans}
        onRenew={renewAMCSubscription}
      />

      <ScheduleAMCVisitModal
        isOpen={isScheduleVisitOpen}
        onClose={() => {
          setIsScheduleVisitOpen(false);
          setSelectedSubForVisit(null);
        }}
        subscriptions={amcSubscriptions}
        technicians={technicians}
        onScheduleVisit={scheduleAMCVisit}
        preselectedSubscription={selectedSubForVisit}
      />

      <CompleteAMCVisitModal
        isOpen={isCompleteVisitOpen}
        onClose={() => {
          setIsCompleteVisitOpen(false);
          setSelectedVisitForComplete(null);
        }}
        visit={selectedVisitForComplete}
        onComplete={completeAMCVisit}
      />

      <AMCPlansModal
        isOpen={isPlansModalOpen}
        onClose={() => setIsPlansModalOpen(false)}
        plans={amcPlans}
        onCreatePlan={createAMCPlan}
        onUpdatePlan={updateAMCPlan}
        onToggleActive={handleTogglePlanActive}
        onDeletePlan={deleteAMCPlan}
      />

      <AMCDetailsModal
        isOpen={isDetailsModalOpen}
        onClose={() => {
          setIsDetailsModalOpen(false);
          setSelectedSubForDetails(null);
        }}
        subscription={selectedSubForDetails}
        visits={amcVisits}
        technicians={technicians}
        onScheduleVisit={handleOpenScheduleVisit}
        onRenewSubscription={handleOpenRenew}
        onActivateSubscription={activateAMCSubscription}
        onCancelSubscription={handleOpenCancelSub}
        onCompleteVisit={handleOpenCompleteVisit}
      />

      {/* Cancel Confirmation Modal */}
      {isCancelConfirmOpen && subToCancel && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="w-10 h-10 rounded-xl bg-rose-50 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-base">Cancel AMC Subscription</h3>
                <p className="text-xs text-slate-500">Contract #{subToCancel.subscriptionNumber}</p>
              </div>
            </div>

            <p className="text-xs text-slate-600">
              Are you sure you want to cancel the AMC contract for <strong>{subToCancel.customerName}</strong>? This will stop future routine service schedules and prevent unused visits from being redeemed.
            </p>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Reason for Cancellation</label>
              <input
                type="text"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="e.g. Customer relocated / Requested termination"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-rose-500 focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setIsCancelConfirmOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Keep Active
              </button>
              <button
                onClick={handleConfirmCancelSub}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg cursor-pointer"
              >
                Confirm Cancellation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
