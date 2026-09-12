import React, { useState, useMemo } from 'react';
import { 
  X, 
  User, 
  Mail, 
  Phone, 
  ShieldCheck, 
  CheckCircle2, 
  Clock, 
  Activity, 
  Edit3, 
  Power, 
  ShoppingBag, 
  Wrench, 
  Star, 
  MapPin, 
  Calendar, 
  Briefcase, 
  Check, 
  AlertCircle,
  Award,
  Layers,
  FileText,
  BadgeAlert,
  ChevronRight,
  Sparkles
} from 'lucide-react';
import { Technician, Order, ServiceComplaintRequest, ProductCategory } from '../../types';
import { Badge } from './Badge';

interface TechnicianDetailsModalProps {
  technician: Technician;
  orders: Order[];
  serviceComplaints: ServiceComplaintRequest[];
  onClose: () => void;
  onEdit: (tech: Technician) => void;
  onToggleActive: (techId: string) => void;
  onStatusChange: (techId: string, status: Technician['currentStatus']) => void;
  initialTab?: 'overview' | 'assignments' | 'history';
}

export const TechnicianDetailsModal: React.FC<TechnicianDetailsModalProps> = ({
  technician,
  orders = [],
  serviceComplaints = [],
  onClose,
  onEdit,
  onToggleActive,
  onStatusChange,
  initialTab = 'overview'
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'assignments' | 'history'>(initialTab);

  // Active / in-progress assigned orders
  const activeOrders = useMemo(() => {
    return (orders || []).filter(
      (o) =>
        (o.technicianId === technician.id || o.technicianName?.toLowerCase() === technician.name?.toLowerCase()) &&
        o.status !== 'Completed' &&
        o.status !== 'Cancelled'
    );
  }, [orders, technician]);

  // Completed order jobs
  const completedOrders = useMemo(() => {
    return (orders || []).filter(
      (o) =>
        (o.technicianId === technician.id || o.technicianName?.toLowerCase() === technician.name?.toLowerCase()) &&
        o.status === 'Completed'
    );
  }, [orders, technician]);

  // Active complaints assigned
  const activeComplaints = useMemo(() => {
    return (serviceComplaints || []).filter(
      (c) =>
        c.technicianName?.toLowerCase() === technician.name?.toLowerCase() &&
        c.status !== 'Resolved' &&
        c.status !== 'Closed'
    );
  }, [serviceComplaints, technician]);

  // Completed / resolved complaints
  const resolvedComplaints = useMemo(() => {
    return (serviceComplaints || []).filter(
      (c) =>
        c.technicianName?.toLowerCase() === technician.name?.toLowerCase() &&
        (c.status === 'Resolved' || c.status === 'Closed')
    );
  }, [serviceComplaints, technician]);

  const getStatusBadge = (status: Technician['currentStatus'], isActive: boolean) => {
    if (!isActive || status === 'Inactive') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-800 text-slate-400 border border-slate-700">
          <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
          Inactive
        </span>
      );
    }
    switch (status) {
      case 'Available':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Available for Dispatch
          </span>
        );
      case 'Busy':
      case 'Assigned':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
            On Field Job (Busy)
          </span>
        );
      case 'Offline':
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-700/40 text-slate-300 border border-slate-600">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
            Offline (Off-Duty)
          </span>
        );
    }
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return 'N/A';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-sm overflow-hidden animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden text-slate-100">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/80 shrink-0">
          <div className="flex items-center gap-3.5">
            <div className="relative w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center font-bold text-lg text-white shadow-md shadow-blue-600/20 border border-blue-400/30 shrink-0 overflow-hidden">
              {technician.photoUrl || technician.avatarUrl ? (
                <img 
                  src={technician.photoUrl || technician.avatarUrl} 
                  alt={technician.name}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                technician.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()
              )}
            </div>

            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h3 className="text-base font-bold text-white">{technician.name}</h3>
                <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-blue-500/10 text-blue-400 border border-blue-500/20">
                  {technician.id}
                </span>
                {getStatusBadge(technician.currentStatus, technician.isActive)}
              </div>
              <div className="flex items-center gap-3 mt-1 text-xs text-slate-400 flex-wrap">
                <span className="flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  {technician.phone}
                </span>
                {technician.email && (
                  <span className="flex items-center gap-1">
                    <Mail className="w-3.5 h-3.5 text-slate-400" />
                    {technician.email}
                  </span>
                )}
                <span className="flex items-center gap-1 text-amber-400 font-semibold">
                  <Star className="w-3.5 h-3.5 fill-amber-400" />
                  {technician.rating || 5.0} Rating
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onEdit(technician)}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              Edit Profile
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-1 px-6 border-b border-slate-800 bg-slate-900/90 shrink-0">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-4 py-3 text-xs font-semibold flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'overview'
                ? 'border-blue-500 text-blue-400 bg-blue-500/5'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <User className="w-4 h-4" />
            Technician Profile & Skills
          </button>
          <button
            onClick={() => setActiveTab('assignments')}
            className={`px-4 py-3 text-xs font-semibold flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'assignments'
                ? 'border-blue-500 text-blue-400 bg-blue-500/5'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Briefcase className="w-4 h-4" />
            Active Assignments
            {(activeOrders.length > 0 || activeComplaints.length > 0) && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                {activeOrders.length + activeComplaints.length}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`px-4 py-3 text-xs font-semibold flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'history'
                ? 'border-blue-500 text-blue-400 bg-blue-500/5'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Award className="w-4 h-4" />
            Completed Job History
            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-slate-800 text-slate-300 border border-slate-700">
              {technician.completedJobsCount || completedOrders.length}
            </span>
          </button>
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              
              {/* Quick Metrics Bar */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 bg-slate-950/60 border border-slate-800 rounded-xl">
                  <div className="text-[11px] text-slate-400 font-medium">Field Experience</div>
                  <div className="text-lg font-bold text-white mt-0.5">{technician.experienceYears} Years</div>
                  <div className="text-[10px] text-slate-500 mt-0.5">Certified Engineer</div>
                </div>

                <div className="p-3.5 bg-slate-950/60 border border-slate-800 rounded-xl">
                  <div className="text-[11px] text-slate-400 font-medium">Completed Jobs</div>
                  <div className="text-lg font-bold text-emerald-400 mt-0.5">
                    {technician.completedJobsCount || completedOrders.length}
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">Installations & Visits</div>
                </div>

                <div className="p-3.5 bg-slate-950/60 border border-slate-800 rounded-xl">
                  <div className="text-[11px] text-slate-400 font-medium">Customer Rating</div>
                  <div className="text-lg font-bold text-amber-400 mt-0.5 flex items-center gap-1">
                    <Star className="w-4 h-4 fill-amber-400" />
                    {technician.rating || 5.0} / 5.0
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">Verified Feedback</div>
                </div>

                <div className="p-3.5 bg-slate-950/60 border border-slate-800 rounded-xl">
                  <div className="text-[11px] text-slate-400 font-medium">Duty Availability</div>
                  <div className="text-lg font-bold text-blue-400 mt-0.5">
                    {technician.availability || 'Full-Time'}
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">Roster Status</div>
                </div>
              </div>

              {/* Specializations & Skills */}
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-blue-400" />
                    Domain Certifications & Specializations
                  </h4>
                  <span className="text-[11px] text-slate-400 font-medium">
                    {technician.specialization?.length || 0} Specializations
                  </span>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  {technician.specialization && technician.specialization.length > 0 ? (
                    technician.specialization.map((spec) => (
                      <span
                        key={spec}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-500/10 text-blue-300 border border-blue-500/30 flex items-center gap-1.5"
                      >
                        <Check className="w-3 h-3 text-blue-400" />
                        {spec}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-slate-500 italic">No specific categories assigned.</span>
                  )}
                </div>
              </div>

              {/* Information Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* Contact & Location Details */}
                <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-3">
                  <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-purple-400" />
                    Contact & Service Area
                  </h4>

                  <div className="space-y-2.5 text-xs text-slate-300">
                    <div className="flex justify-between py-1 border-b border-slate-800/80">
                      <span className="text-slate-400">Primary Phone:</span>
                      <span className="font-semibold text-white">{technician.phone}</span>
                    </div>

                    <div className="flex justify-between py-1 border-b border-slate-800/80">
                      <span className="text-slate-400">Email Address:</span>
                      <span className="font-semibold text-white">{technician.email || 'None registered'}</span>
                    </div>

                    <div className="flex justify-between py-1 border-b border-slate-800/80">
                      <span className="text-slate-400">Assigned Service Hub:</span>
                      <span className="font-semibold text-purple-300">{technician.serviceArea || technician.currentLocation || 'Bengaluru Core'}</span>
                    </div>

                    {technician.emergencyPhone && (
                      <div className="flex justify-between py-1 border-b border-slate-800/80">
                        <span className="text-slate-400">Emergency Contact:</span>
                        <span className="font-semibold text-amber-300">{technician.emergencyPhone}</span>
                      </div>
                    )}

                    {technician.address && (
                      <div className="flex justify-between py-1 border-b border-slate-800/80">
                        <span className="text-slate-400">Base Address:</span>
                        <span className="font-semibold text-white truncate max-w-[200px]">{technician.address}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Identity & Administration */}
                <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-3">
                  <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-emerald-400" />
                    Employment & Account Status
                  </h4>

                  <div className="space-y-2.5 text-xs text-slate-300">
                    <div className="flex justify-between py-1 border-b border-slate-800/80">
                      <span className="text-slate-400">Joined Roster:</span>
                      <span className="font-semibold text-white">{formatDate(technician.joiningDate || technician.createdAt)}</span>
                    </div>

                    <div className="flex justify-between py-1 border-b border-slate-800/80">
                      <span className="text-slate-400">Last Active Presence:</span>
                      <span className="font-semibold text-emerald-300">{technician.lastActiveAt ? formatDate(technician.lastActiveAt) : 'Live Today'}</span>
                    </div>

                    <div className="flex justify-between py-1 border-b border-slate-800/80">
                      <span className="text-slate-400">ID Verification Ref:</span>
                      <span className="font-semibold text-white">{technician.idProofNumber || 'VERIFIED-DOCS-HOMOTOZ'}</span>
                    </div>

                    <div className="flex justify-between py-1 border-b border-slate-800/80">
                      <span className="text-slate-400">Account State:</span>
                      <span className={`font-bold ${technician.isActive ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {technician.isActive ? 'Active (Operational)' : 'Deactivated / Inactive'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Status Controls & Action Bar */}
              <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-bold text-white">Live Status Management</div>
                  <div className="text-[11px] text-slate-400">
                    Dispatchers can toggle between field availability or offline status.
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <select
                    value={technician.currentStatus}
                    onChange={(e) => onStatusChange(technician.id, e.target.value as Technician['currentStatus'])}
                    disabled={!technician.isActive}
                    className="text-xs font-semibold bg-slate-900 border border-slate-700 text-white rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500 disabled:opacity-50"
                  >
                    <option value="Available">Available (Ready for Dispatch)</option>
                    <option value="Busy">Busy (On Active Job)</option>
                    <option value="Offline">Offline (Off Duty)</option>
                    <option value="Inactive">Inactive</option>
                  </select>

                  <button
                    onClick={() => onToggleActive(technician.id)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                      technician.isActive
                        ? 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30'
                        : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                    }`}
                  >
                    <Power className="w-3.5 h-3.5" />
                    {technician.isActive ? 'Deactivate Technician' : 'Activate Technician'}
                  </button>
                </div>
              </div>

              {technician.notes && (
                <div className="p-3.5 bg-slate-950/40 border border-slate-800 rounded-xl text-xs text-slate-400">
                  <span className="font-semibold text-slate-300 block mb-1">Internal Notes / Skill Remarks:</span>
                  {technician.notes}
                </div>
              )}
            </div>
          )}

          {activeTab === 'assignments' && (
            <div className="space-y-6">
              
              {/* Active Installation / Product Orders */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
                    <ShoppingBag className="w-4 h-4 text-blue-400" />
                    Active Customer Orders & Installations ({activeOrders.length})
                  </h4>
                  <span className="text-[11px] text-slate-400">Requires Field Execution</span>
                </div>

                <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950/60">
                  {activeOrders.length === 0 ? (
                    <div className="p-8 text-center text-xs text-slate-400">
                      <CheckCircle2 className="w-6 h-6 mx-auto mb-2 text-emerald-500/60" />
                      No ongoing installation or hardware orders currently assigned.
                    </div>
                  ) : (
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-900/90 text-slate-400 uppercase text-[10px] font-semibold">
                        <tr>
                          <th className="px-4 py-2.5">Order ID</th>
                          <th className="px-4 py-2.5">Customer & Service Area</th>
                          <th className="px-4 py-2.5">Items / Package</th>
                          <th className="px-4 py-2.5">Total & Balance</th>
                          <th className="px-4 py-2.5">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60">
                        {activeOrders.map((ord) => (
                          <tr key={ord.id} className="hover:bg-slate-900/40 transition-colors">
                            <td className="px-4 py-3 font-bold text-blue-400">{ord.id}</td>
                            <td className="px-4 py-3">
                              <div className="font-semibold text-white">{ord.customerName}</div>
                              <div className="text-[11px] text-slate-400 truncate max-w-xs">{ord.serviceAddress}</div>
                              <div className="text-[10px] text-slate-500">{ord.customerPhone}</div>
                            </td>
                            <td className="px-4 py-3 font-medium text-slate-300">{ord.itemSummary}</td>
                            <td className="px-4 py-3">
                              <div className="font-bold text-white">₹{ord.totalAmount?.toLocaleString()}</div>
                              <div className="text-[10px] text-amber-400">Bal: ₹{ord.balanceAmount?.toLocaleString()}</div>
                            </td>
                            <td className="px-4 py-3">
                              <Badge status={ord.status} size="sm" />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>

              {/* Active Service Complaints & Repair Tickets */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
                    <Wrench className="w-4 h-4 text-rose-400" />
                    Active Troubleshooting & Service Tickets ({activeComplaints.length})
                  </h4>
                  <span className="text-[11px] text-slate-400">On-Site Inspections</span>
                </div>

                <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950/60">
                  {activeComplaints.length === 0 ? (
                    <div className="p-8 text-center text-xs text-slate-400">
                      <CheckCircle2 className="w-6 h-6 mx-auto mb-2 text-emerald-500/60" />
                      No active service complaint tickets currently dispatched.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-800 p-3 space-y-2">
                      {activeComplaints.map((c) => (
                        <div key={c.id} className="p-3 bg-slate-900/60 rounded-lg flex items-start justify-between gap-3 text-xs">
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-bold text-blue-400">{c.id}</span>
                              <span className="font-semibold text-white">{c.serviceName}</span>
                              <Badge status={c.urgency} size="sm" />
                            </div>
                            <p className="text-slate-300 mt-1">{c.issueDescription}</p>
                            <div className="text-[11px] text-slate-400 mt-1 flex items-center gap-2">
                              <span>Customer: {c.customerName}</span>
                              <span>•</span>
                              <span>{c.customerPhone}</span>
                            </div>
                          </div>
                          <Badge status={c.status} size="sm" />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

            </div>
          )}

          {activeTab === 'history' && (
            <div className="space-y-6">
              
              {/* Completed Jobs Summary */}
              <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-white">Lifetime Service Milestones</div>
                  <div className="text-[11px] text-slate-400">All recorded installations and resolved tickets in HOMOTOZ.</div>
                </div>
                <div className="text-right">
                  <span className="text-xl font-bold text-emerald-400">
                    {technician.completedJobsCount || completedOrders.length + resolvedComplaints.length}
                  </span>
                  <span className="text-[10px] text-slate-400 block">Total Jobs Closed</span>
                </div>
              </div>

              {/* Past Completed Orders */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  Completed Customer Orders ({completedOrders.length})
                </h4>

                <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950/60">
                  {completedOrders.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-400">
                      No past completed orders recorded in database for this technician yet.
                    </div>
                  ) : (
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-900/90 text-slate-400 uppercase text-[10px] font-semibold">
                        <tr>
                          <th className="px-4 py-2.5">Order ID</th>
                          <th className="px-4 py-2.5">Customer</th>
                          <th className="px-4 py-2.5">Item Summary</th>
                          <th className="px-4 py-2.5">Completed Date</th>
                          <th className="px-4 py-2.5">Order Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60">
                        {completedOrders.map((ord) => (
                          <tr key={ord.id} className="hover:bg-slate-900/40 transition-colors">
                            <td className="px-4 py-3 font-bold text-blue-400">{ord.id}</td>
                            <td className="px-4 py-3">
                              <div className="font-semibold text-white">{ord.customerName}</div>
                              <div className="text-[10px] text-slate-500">{ord.customerPhone}</div>
                            </td>
                            <td className="px-4 py-3 text-slate-300">{ord.itemSummary}</td>
                            <td className="px-4 py-3 text-slate-400">{formatDate(ord.bookingDate)}</td>
                            <td className="px-4 py-3 font-bold text-emerald-400">₹{ord.totalAmount?.toLocaleString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>

              {/* Resolved Service Complaints */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-purple-400" />
                  Resolved Complaint & Check-up Tickets ({resolvedComplaints.length})
                </h4>

                <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950/60">
                  {resolvedComplaints.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-400">
                      No resolved complaint tickets logged.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-800 p-3 space-y-2">
                      {resolvedComplaints.map((c) => (
                        <div key={c.id} className="p-3 bg-slate-900/60 rounded-lg flex items-start justify-between gap-3 text-xs">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-blue-400">{c.id}</span>
                              <span className="font-semibold text-white">{c.serviceName}</span>
                              <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 font-semibold">
                                Resolved
                              </span>
                            </div>
                            <p className="text-slate-300 mt-1">{c.issueDescription}</p>
                            <div className="text-[10px] text-slate-400 mt-1">
                              Customer: {c.customerName} ({c.customerPhone})
                            </div>
                          </div>
                          <span className="text-[11px] text-slate-400">{formatDate(c.date)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-3.5 border-t border-slate-800 bg-slate-950/90 shrink-0 text-xs">
          <div className="text-slate-400 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-blue-400" />
            <span>HOMOTOZ Certified Field Engineer • ID: {technician.id}</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg font-semibold transition-colors cursor-pointer"
          >
            Close Profile
          </button>
        </div>

      </div>
    </div>
  );
};
