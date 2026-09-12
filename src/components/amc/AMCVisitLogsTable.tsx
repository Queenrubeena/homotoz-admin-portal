import React, { useState } from 'react';
import { AMCVisit, AMCVisitStatus, Technician } from '../../types';
import { Badge } from '../common/Badge';
import { 
  Search, 
  Calendar, 
  Clock, 
  User, 
  Phone, 
  CheckCircle2, 
  AlertTriangle, 
  UserCheck, 
  CalendarCheck2, 
  FileText, 
  Wrench,
  XCircle,
  Plus
} from 'lucide-react';

interface AMCVisitLogsTableProps {
  visits: AMCVisit[];
  technicians: Technician[];
  onCompleteVisit: (visit: AMCVisit) => void;
  onAssignTechnician: (visit: AMCVisit) => void;
  onCancelVisit: (visit: AMCVisit) => void;
  onOpenScheduleModal: () => void;
}

export const AMCVisitLogsTable: React.FC<AMCVisitLogsTableProps> = ({
  visits,
  technicians,
  onCompleteVisit,
  onAssignTechnician,
  onCancelVisit,
  onOpenScheduleModal
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');

  const todayStr = new Date().toISOString().split('T')[0];

  const filteredVisits = visits.filter((visit) => {
    // Search
    const matchesSearch = 
      (visit.visitNumber || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (visit.customerName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (visit.customerPhone || '').includes(searchTerm) ||
      (visit.technicianName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (visit.subscriptionNumber || '').toLowerCase().includes(searchTerm.toLowerCase());

    if (!matchesSearch) return false;

    // Type filter
    if (typeFilter !== 'all' && visit.visitType !== typeFilter) return false;

    // Status filter
    if (statusFilter === 'all') return true;
    if (statusFilter === 'missed') {
      return (visit.status === 'Scheduled' || visit.status === 'Assigned') && visit.scheduledDate && visit.scheduledDate < todayStr;
    }
    return visit.status === statusFilter;
  }).sort((a, b) => new Date(b.scheduledDate || '').getTime() - new Date(a.scheduledDate || '').getTime());

  const getVisitStatusBadgeVariant = (status: AMCVisitStatus): 'success' | 'warning' | 'danger' | 'info' | 'default' => {
    switch (status) {
      case 'Completed': return 'success';
      case 'In_Progress': return 'info';
      case 'Assigned': return 'warning';
      case 'Scheduled': return 'default';
      case 'Cancelled': return 'default';
      case 'Missed': return 'danger';
      default: return 'default';
    }
  };

  const getVisitTypeBadge = (type: AMCVisit['visitType']) => {
    switch (type) {
      case 'Routine_Maintenance':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">Routine Maintenance</span>;
      case 'Breakdown_Call':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">Breakdown Call</span>;
      case 'Emergency_Support':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">Emergency Support</span>;
      case 'Installation_Audit':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-purple-50 text-purple-700 border border-purple-200">Installation Audit</span>;
      default:
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-50 text-slate-700 border border-slate-200">{type}</span>;
    }
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
      {/* Table Header Controls */}
      <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-slate-50/50">
        <div className="flex flex-1 items-center gap-3">
          {/* Search Bar */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="amc-visit-search-input"
              type="text"
              placeholder="Search visits by customer, phone, technician, visit #..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 placeholder:text-slate-400"
            />
          </div>

          {/* Status Filter */}
          <select
            id="amc-visit-status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 text-slate-700"
          >
            <option value="all">All Visit Statuses</option>
            <option value="missed">⚠️ Overdue / Missed</option>
            <option value="Scheduled">Scheduled</option>
            <option value="Assigned">Technician Assigned</option>
            <option value="In_Progress">In Progress</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>

          {/* Visit Type Filter */}
          <select
            id="amc-visit-type-filter"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="hidden md:block px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 text-slate-700"
          >
            <option value="all">All Service Types</option>
            <option value="Routine_Maintenance">Routine Maintenance</option>
            <option value="Breakdown_Call">Breakdown Call</option>
            <option value="Emergency_Support">Emergency Support</option>
            <option value="Installation_Audit">Installation Audit</option>
          </select>
        </div>

        {/* Schedule Visit Button */}
        <button
          id="btn-schedule-amc-visit"
          onClick={onOpenScheduleModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Schedule Visit</span>
        </button>
      </div>

      {/* Visits Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200 text-xs uppercase tracking-wider">
              <th className="py-3 px-4">Visit ID / Sequence</th>
              <th className="py-3 px-4">Customer & Location</th>
              <th className="py-3 px-4">Service Type</th>
              <th className="py-3 px-4">Scheduled Date & Slot</th>
              <th className="py-3 px-4">Technician</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4">Remarks</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-slate-700">
            {filteredVisits.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-slate-400">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <CalendarCheck2 className="w-10 h-10 text-slate-300" />
                    <p className="text-base font-medium text-slate-600">No AMC visits found</p>
                    <p className="text-xs text-slate-400 max-w-sm">
                      Schedule a routine or breakdown maintenance visit for an active AMC subscription.
                    </p>
                    <button
                      onClick={onOpenScheduleModal}
                      className="mt-2 inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Schedule Visit
                    </button>
                  </div>
                </td>
              </tr>
            ) : (
              filteredVisits.map((visit) => {
                const isOverdue = (visit.status === 'Scheduled' || visit.status === 'Assigned') && visit.scheduledDate && visit.scheduledDate < todayStr;
                const isCompleted = visit.status === 'Completed';

                return (
                  <tr key={visit.id} className="hover:bg-slate-50/80 transition-colors">
                    {/* 1. Visit ID & Sequence */}
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900 font-mono text-xs">
                        #{visit.visitNumber || visit.id}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        Visit #{visit.visitSequenceNumber || 1}
                      </div>
                      {visit.subscriptionNumber && (
                        <div className="text-[11px] text-blue-600 font-mono">
                          AMC: {visit.subscriptionNumber}
                        </div>
                      )}
                    </td>

                    {/* 2. Customer & Location */}
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-slate-900">{visit.customerName}</div>
                      <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                        <Phone className="w-3 h-3 text-slate-400" />
                        <span>{visit.customerPhone}</span>
                      </div>
                      {visit.customerAddress && (
                        <div className="text-xs text-slate-400 truncate max-w-[180px] mt-0.5" title={visit.customerAddress}>
                          {visit.customerAddress}
                        </div>
                      )}
                    </td>

                    {/* 3. Service Type */}
                    <td className="py-3.5 px-4">
                      {getVisitTypeBadge(visit.visitType)}
                    </td>

                    {/* 4. Scheduled Date & Slot */}
                    <td className="py-3.5 px-4 text-xs">
                      <div className="font-medium text-slate-900 flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>{visit.scheduledDate ? new Date(visit.scheduledDate).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' }) : 'N/A'}</span>
                      </div>
                      <div className="text-slate-500 flex items-center gap-1.5 mt-0.5">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span>{visit.scheduledTimeSlot || 'Standard Slot (10 AM - 1 PM)'}</span>
                      </div>
                      {isOverdue && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-rose-600 mt-1">
                          <AlertTriangle className="w-3 h-3" /> Overdue visit
                        </span>
                      )}
                    </td>

                    {/* 5. Technician */}
                    <td className="py-3.5 px-4">
                      {visit.technicianName ? (
                        <div>
                          <div className="font-medium text-slate-900 flex items-center gap-1.5">
                            <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                            <span>{visit.technicianName}</span>
                          </div>
                          {visit.technicianPhone && (
                            <div className="text-xs text-slate-500 mt-0.5">
                              {visit.technicianPhone}
                            </div>
                          )}
                          {!isCompleted && (
                            <button
                              onClick={() => onAssignTechnician(visit)}
                              className="text-[11px] font-medium text-blue-600 hover:text-blue-700 underline mt-0.5 cursor-pointer"
                            >
                              Reassign
                            </button>
                          )}
                        </div>
                      ) : (
                        <button
                          onClick={() => onAssignTechnician(visit)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors cursor-pointer"
                        >
                          <User className="w-3.5 h-3.5" />
                          <span>Assign Technician</span>
                        </button>
                      )}
                    </td>

                    {/* 6. Status */}
                    <td className="py-3.5 px-4">
                      <Badge variant={getVisitStatusBadgeVariant(visit.status)}>
                        {visit.status.replace('_', ' ')}
                      </Badge>
                      {visit.completedDate && (
                        <div className="text-[10px] text-slate-400 mt-1">
                          Done: {new Date(visit.completedDate).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}
                        </div>
                      )}
                    </td>

                    {/* 7. Remarks */}
                    <td className="py-3.5 px-4 text-xs text-slate-500 max-w-[200px]">
                      {visit.technicianRemarks ? (
                        <div className="truncate" title={visit.technicianRemarks}>
                          {visit.technicianRemarks}
                        </div>
                      ) : visit.notes ? (
                        <div className="truncate text-slate-400 italic" title={visit.notes}>
                          Note: {visit.notes}
                        </div>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                      {visit.checklist && visit.checklist.length > 0 && (
                        <div className="text-[10px] text-emerald-600 font-medium mt-0.5">
                          ✓ {visit.checklist.filter((c) => c.done).length}/{visit.checklist.length} checklist items
                        </div>
                      )}
                    </td>

                    {/* 8. Actions */}
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {!isCompleted && visit.status !== 'Cancelled' && (
                          <button
                            title="Complete Service Visit & Auto-Deduct Quota"
                            onClick={() => onCompleteVisit(visit)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-md transition-colors cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Complete</span>
                          </button>
                        )}

                        {visit.status !== 'Completed' && visit.status !== 'Cancelled' && (
                          <button
                            title="Cancel Service Visit"
                            onClick={() => onCancelVisit(visit)}
                            className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        )}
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
