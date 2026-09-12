import React from 'react';
import { 
  ShieldCheck, 
  CalendarClock, 
  AlertTriangle, 
  Clock, 
  IndianRupee,
  CalendarCheck2
} from 'lucide-react';

interface AMCStatsCardsProps {
  activeCount: number;
  routineDueCount: number;
  renewalDueCount: number;
  missedVisitsCount: number;
  totalRevenue: number;
  totalVisitsRemaining: number;
  onFilterClick?: (filter: string) => void;
  activeFilter?: string;
}

export const AMCStatsCards: React.FC<AMCStatsCardsProps> = ({
  activeCount,
  routineDueCount,
  renewalDueCount,
  missedVisitsCount,
  totalRevenue,
  totalVisitsRemaining,
  onFilterClick,
  activeFilter
}) => {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-6 gap-3 sm:gap-4">
      {/* 1. Active Subscriptions */}
      <div 
        id="amc-stat-active"
        onClick={() => onFilterClick && onFilterClick('active')}
        className={`bg-white rounded-xl p-4 border transition-all cursor-pointer ${
          activeFilter === 'active' 
            ? 'border-blue-600 ring-2 ring-blue-600/20 shadow-sm' 
            : 'border-slate-200 hover:border-slate-300 shadow-xs'
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Active AMC</span>
          <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
            <ShieldCheck className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-2xl font-bold text-slate-900">{activeCount}</span>
          <span className="text-xs text-slate-500 font-medium">contracts</span>
        </div>
        <div className="mt-1 text-[11px] text-emerald-600 font-medium flex items-center gap-1">
          <span>● Live protection</span>
        </div>
      </div>

      {/* 2. Routine Service Due */}
      <div 
        id="amc-stat-routine-due"
        onClick={() => onFilterClick && onFilterClick('routine_due')}
        className={`bg-white rounded-xl p-4 border transition-all cursor-pointer ${
          activeFilter === 'routine_due' 
            ? 'border-amber-500 ring-2 ring-amber-500/20 shadow-sm' 
            : 'border-slate-200 hover:border-slate-300 shadow-xs'
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Routine Due</span>
          <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
            <CalendarClock className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-2xl font-bold text-amber-600">{routineDueCount}</span>
          <span className="text-xs text-slate-500 font-medium">due this week</span>
        </div>
        <div className="mt-1 text-[11px] text-amber-600 font-medium flex items-center gap-1">
          <span>Auto maintenance tracker</span>
        </div>
      </div>

      {/* 3. Renewal Due / Expiring */}
      <div 
        id="amc-stat-renewal-due"
        onClick={() => onFilterClick && onFilterClick('renewal_due')}
        className={`bg-white rounded-xl p-4 border transition-all cursor-pointer ${
          activeFilter === 'renewal_due' 
            ? 'border-purple-600 ring-2 ring-purple-600/20 shadow-sm' 
            : 'border-slate-200 hover:border-slate-300 shadow-xs'
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Renewal Due</span>
          <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
            <CalendarCheck2 className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-2xl font-bold text-purple-600">{renewalDueCount}</span>
          <span className="text-xs text-slate-500 font-medium">within 30d</span>
        </div>
        <div className="mt-1 text-[11px] text-purple-600 font-medium flex items-center gap-1">
          <span>Expiry / renewal alerts</span>
        </div>
      </div>

      {/* 4. Missed Visits Alert */}
      <div 
        id="amc-stat-missed-visits"
        onClick={() => onFilterClick && onFilterClick('missed_visits')}
        className={`bg-white rounded-xl p-4 border transition-all cursor-pointer ${
          activeFilter === 'missed_visits' 
            ? 'border-rose-600 ring-2 ring-rose-600/20 shadow-sm' 
            : 'border-slate-200 hover:border-slate-300 shadow-xs'
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Missed Visits</span>
          <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
            <AlertTriangle className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-2xl font-bold text-rose-600">{missedVisitsCount}</span>
          <span className="text-xs text-slate-500 font-medium">overdue</span>
        </div>
        <div className="mt-1 text-[11px] text-rose-600 font-medium flex items-center gap-1">
          <span>Requires rescheduling</span>
        </div>
      </div>

      {/* 5. Visits Quota Pool */}
      <div 
        id="amc-stat-visits-pool"
        className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs"
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Visits Pool</span>
          <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Clock className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-2xl font-bold text-slate-900">{totalVisitsRemaining}</span>
          <span className="text-xs text-slate-500 font-medium">remaining</span>
        </div>
        <div className="mt-1 text-[11px] text-slate-500 font-medium flex items-center gap-1">
          <span>Auto-deduct on service</span>
        </div>
      </div>

      {/* 6. Total AMC Revenue */}
      <div 
        id="amc-stat-revenue"
        className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs"
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">AMC Revenue</span>
          <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <IndianRupee className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-2 flex items-baseline gap-1">
          <span className="text-2xl font-bold text-slate-900">₹{totalRevenue.toLocaleString('en-IN')}</span>
        </div>
        <div className="mt-1 text-[11px] text-emerald-600 font-medium flex items-center gap-1">
          <span>Total collected</span>
        </div>
      </div>
    </div>
  );
};
