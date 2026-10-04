import React, { useState, useEffect, useMemo } from 'react';
import { 
  History, 
  Search, 
  Filter, 
  Calendar, 
  Shield, 
  ArrowUpDown, 
  Download, 
  RefreshCw, 
  Eye, 
  ChevronRight, 
  ChevronDown, 
  Clock, 
  User, 
  FileText, 
  CheckCircle, 
  AlertCircle, 
  Database,
  ExternalLink,
  Layers,
  X
} from 'lucide-react';
import { AuditLog, AuditLogAction, PermissionModule } from '../../types';
import { 
  fetchAuditLogsFromFirestore, 
  subscribeToAuditLogs 
} from '../../services/adminManagementService';
import { useAuth } from '../../context/AuthContext';
import { AccessDeniedGuard } from '../common/AccessDeniedGuard';

const ACTION_COLORS: Partial<Record<AuditLogAction, { bg: string; text: string; border: string }>> = {
  CREATE: { bg: 'bg-emerald-500/10', text: 'text-emerald-600', border: 'border-emerald-500/20' },
  UPDATE: { bg: 'bg-blue-500/10', text: 'text-blue-600', border: 'border-blue-500/20' },
  DELETE: { bg: 'bg-rose-500/10', text: 'text-rose-600', border: 'border-rose-500/20' },
  STATUS_CHANGE: { bg: 'bg-amber-500/10', text: 'text-amber-600', border: 'border-amber-500/20' },
  LOGIN: { bg: 'bg-teal-500/10', text: 'text-teal-600', border: 'border-teal-500/20' },
  LOGOUT: { bg: 'bg-slate-100', text: 'text-slate-600', border: 'border-slate-300' },
  PERMISSION_CHANGE: { bg: 'bg-purple-500/10', text: 'text-purple-600', border: 'border-purple-500/20' },
  SETTINGS_CHANGE: { bg: 'bg-indigo-500/10', text: 'text-indigo-600', border: 'border-indigo-500/20' },
  TECHNICIAN_ASSIGNED: { bg: 'bg-blue-500/10', text: 'text-blue-700', border: 'border-blue-500/20' },
  TECHNICIAN_REASSIGNED: { bg: 'bg-indigo-500/10', text: 'text-indigo-700', border: 'border-indigo-500/20' },
  TECHNICIAN_UNASSIGNED: { bg: 'bg-rose-500/10', text: 'text-rose-700', border: 'border-rose-500/20' },
  PAYMENT_RECORDED: { bg: 'bg-emerald-500/10', text: 'text-emerald-700', border: 'border-emerald-500/20' },
  PAYMENT_ADJUSTED: { bg: 'bg-amber-500/10', text: 'text-amber-700', border: 'border-amber-500/20' },
  PAYMENT_VOIDED: { bg: 'bg-rose-500/10', text: 'text-rose-700', border: 'border-rose-500/20' },
  PAYMENT_STATUS_CHANGED: { bg: 'bg-teal-500/10', text: 'text-teal-700', border: 'border-teal-500/20' },
  STAFF_CREATED: { bg: 'bg-emerald-500/10', text: 'text-emerald-700', border: 'border-emerald-500/20' },
  STAFF_ACTIVATED: { bg: 'bg-teal-500/10', text: 'text-teal-700', border: 'border-teal-500/20' },
  STAFF_DEACTIVATED: { bg: 'bg-rose-500/10', text: 'text-rose-700', border: 'border-rose-500/20' },
  STAFF_ROLE_CHANGED: { bg: 'bg-purple-500/10', text: 'text-purple-700', border: 'border-purple-500/20' },
  STAFF_PERMISSION_CHANGED: { bg: 'bg-amber-500/10', text: 'text-amber-700', border: 'border-amber-500/20' },
  PASSWORD_RESET: { bg: 'bg-amber-500/10', text: 'text-amber-700', border: 'border-amber-500/20' },
  STAFF_PASSWORD_RESET: { bg: 'bg-amber-500/10', text: 'text-amber-700', border: 'border-amber-500/20' },
  PRODUCT_CREATED: { bg: 'bg-emerald-500/10', text: 'text-emerald-700', border: 'border-emerald-500/20' },
  PRODUCT_UPDATED: { bg: 'bg-blue-500/10', text: 'text-blue-700', border: 'border-blue-500/20' },
  PRICE_CHANGED: { bg: 'bg-indigo-500/10', text: 'text-indigo-700', border: 'border-indigo-500/20' },
  IMAGE_CHANGED: { bg: 'bg-teal-500/10', text: 'text-teal-700', border: 'border-teal-500/20' },
  STATUS_CHANGED: { bg: 'bg-amber-500/10', text: 'text-amber-700', border: 'border-amber-500/20' },
  PROTEQ_CATALOG_SYNC: { bg: 'bg-purple-500/10', text: 'text-purple-700', border: 'border-purple-500/20' },
  PRAMA_CATALOG_SYNC: { bg: 'bg-purple-500/10', text: 'text-purple-700', border: 'border-purple-500/20' },
  EXPENSE_CREATED: { bg: 'bg-emerald-500/10', text: 'text-emerald-700', border: 'border-emerald-500/20' },
  EXPENSE_UPDATED: { bg: 'bg-blue-500/10', text: 'text-blue-700', border: 'border-blue-500/20' },
  EXPENSE_DELETED: { bg: 'bg-rose-500/10', text: 'text-rose-700', border: 'border-rose-500/20' },
  SUPPLIER_CREATED: { bg: 'bg-emerald-500/10', text: 'text-emerald-700', border: 'border-emerald-500/20' },
  SUPPLIER_UPDATED: { bg: 'bg-blue-500/10', text: 'text-blue-700', border: 'border-blue-500/20' },
  SUPPLIER_DELETED: { bg: 'bg-rose-500/10', text: 'text-rose-700', border: 'border-rose-500/20' },
  SUPPLIER_STATUS_CHANGED: { bg: 'bg-amber-500/10', text: 'text-amber-700', border: 'border-amber-500/20' },
  SUPPLIER_PAYMENT: { bg: 'bg-teal-500/10', text: 'text-teal-700', border: 'border-teal-500/20' },
  PURCHASE_CREATED: { bg: 'bg-emerald-500/10', text: 'text-emerald-700', border: 'border-emerald-500/20' },
  PURCHASE_UPDATED: { bg: 'bg-blue-500/10', text: 'text-blue-700', border: 'border-blue-500/20' },
  PURCHASE_DELETED: { bg: 'bg-rose-500/10', text: 'text-rose-700', border: 'border-rose-500/20' },
  PURCHASE_STATUS_CHANGED: { bg: 'bg-amber-500/10', text: 'text-amber-700', border: 'border-amber-500/20' },
  PURCHASE_PAYMENT_RECORDED: { bg: 'bg-teal-500/10', text: 'text-teal-700', border: 'border-teal-500/20' },
  STOCK_ADJUSTED: { bg: 'bg-purple-500/10', text: 'text-purple-700', border: 'border-purple-500/20' },
  STOCK_IN: { bg: 'bg-emerald-500/10', text: 'text-emerald-700', border: 'border-emerald-500/20' },
  STOCK_OUT: { bg: 'bg-amber-500/10', text: 'text-amber-700', border: 'border-amber-500/20' },
  STOCK_AUDIT: { bg: 'bg-indigo-500/10', text: 'text-indigo-700', border: 'border-indigo-500/20' },
  STOCK_IN_PURCHASE: { bg: 'bg-emerald-500/10', text: 'text-emerald-700', border: 'border-emerald-500/20' },
  STOCK_OUT_ORDER: { bg: 'bg-blue-500/10', text: 'text-blue-700', border: 'border-blue-500/20' },
  LEDGER_ENTRY_RECORDED: { bg: 'bg-blue-500/10', text: 'text-blue-700', border: 'border-blue-500/20' },
  CUSTOMER_REFUND_RECORDED: { bg: 'bg-amber-500/10', text: 'text-amber-700', border: 'border-amber-500/20' },
  CREDIT_NOTE_ISSUED: { bg: 'bg-indigo-500/10', text: 'text-indigo-700', border: 'border-indigo-500/20' },
  DEBIT_NOTE_ISSUED: { bg: 'bg-purple-500/10', text: 'text-purple-700', border: 'border-purple-500/20' },
  SUPPLIER_PAYOUT_RECORDED: { bg: 'bg-emerald-500/10', text: 'text-emerald-700', border: 'border-emerald-500/20' },
  AMC_CREATED: { bg: 'bg-blue-500/10', text: 'text-blue-700', border: 'border-blue-500/20' },
  AMC_ACTIVATED: { bg: 'bg-emerald-500/10', text: 'text-emerald-700', border: 'border-emerald-500/20' },
  AMC_RENEWED: { bg: 'bg-purple-500/10', text: 'text-purple-700', border: 'border-purple-500/20' },
  AMC_CANCELLED: { bg: 'bg-rose-500/10', text: 'text-rose-700', border: 'border-rose-500/20' },
  AMC_UPDATED: { bg: 'bg-indigo-500/10', text: 'text-indigo-700', border: 'border-indigo-500/20' },
  AMC_STATUS_CHANGED: { bg: 'bg-amber-500/10', text: 'text-amber-700', border: 'border-amber-500/20' },
  AMC_SUBSCRIPTION_CREATED: { bg: 'bg-blue-500/10', text: 'text-blue-700', border: 'border-blue-500/20' },
  AMC_SUBSCRIPTION_ACTIVATED: { bg: 'bg-emerald-500/10', text: 'text-emerald-700', border: 'border-emerald-500/20' },
  AMC_SUBSCRIPTION_RENEWED: { bg: 'bg-purple-500/10', text: 'text-purple-700', border: 'border-purple-500/20' },
  AMC_SUBSCRIPTION_CANCELLED: { bg: 'bg-rose-500/10', text: 'text-rose-700', border: 'border-rose-500/20' },
  AMC_SUBSCRIPTION_UPDATED: { bg: 'bg-indigo-500/10', text: 'text-indigo-700', border: 'border-indigo-500/20' },
  AMC_VISIT_SCHEDULED: { bg: 'bg-blue-500/10', text: 'text-blue-700', border: 'border-blue-500/20' },
  AMC_VISIT_ASSIGNED: { bg: 'bg-indigo-500/10', text: 'text-indigo-700', border: 'border-indigo-500/20' },
  AMC_VISIT_COMPLETED: { bg: 'bg-emerald-500/10', text: 'text-emerald-700', border: 'border-emerald-500/20' },
  AMC_VISIT_CANCELLED: { bg: 'bg-rose-500/10', text: 'text-rose-700', border: 'border-rose-500/20' },
  AMC_PLAN_CREATED: { bg: 'bg-emerald-500/10', text: 'text-emerald-700', border: 'border-emerald-500/20' },
  AMC_PLAN_UPDATED: { bg: 'bg-blue-500/10', text: 'text-blue-700', border: 'border-blue-500/20' },
  AMC_PLAN_DELETED: { bg: 'bg-rose-500/10', text: 'text-rose-700', border: 'border-rose-500/20' }
};

export const AuditLogsPage: React.FC = () => {
  const { hasPermission } = useAuth();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedModule, setSelectedModule] = useState<string>('ALL');
  const [selectedAction, setSelectedAction] = useState<string>('ALL');
  const [selectedLogForDetail, setSelectedLogForDetail] = useState<AuditLog | null>(null);

  const canViewAudit = hasPermission('audit_logs', 'view');

  useEffect(() => {
    if (!canViewAudit) return;

    const unsub = subscribeToAuditLogs(
      (data) => {
        setLogs(data);
        setLoading(false);
      },
      150,
      (err) => {
        console.warn('Realtime audit listener notice:', err);
        fetchAuditLogsFromFirestore(150)
          .then((res) => {
            setLogs(res);
            setLoading(false);
          })
          .catch((fetchErr) => {
            console.warn('Fallback audit log fetch notice:', fetchErr);
            setLoading(false);
          });
      }
    );

    return () => unsub();
  }, [canViewAudit]);

  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch = 
        !searchQuery ||
        log.actorEmail.toLowerCase().includes(q) ||
        log.actorName?.toLowerCase().includes(q) ||
        log.description.toLowerCase().includes(q) ||
        log.targetId?.toLowerCase().includes(q) ||
        log.targetName?.toLowerCase().includes(q) ||
        log.id.toLowerCase().includes(q);

      const matchesModule = selectedModule === 'ALL' || log.module?.toLowerCase() === selectedModule.toLowerCase();
      const matchesAction = selectedAction === 'ALL' || log.actionType === selectedAction;

      return matchesSearch && matchesModule && matchesAction;
    });
  }, [logs, searchQuery, selectedModule, selectedAction]);

  if (!canViewAudit) {
    return <AccessDeniedGuard module="audit_logs" />;
  }

  const exportAsJSON = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(filteredLogs, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `homotoz_audit_trail_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const exportAsCSV = () => {
    const headers = ['Timestamp', 'Action Type', 'Module', 'Actor Email', 'Actor Role', 'Target ID', 'Description'];
    const rows = filteredLogs.map(l => [
      `"${l.timestamp}"`,
      `"${l.actionType}"`,
      `"${l.module}"`,
      `"${l.actorEmail}"`,
      `"${l.actorRole}"`,
      `"${l.targetId || ''}"`,
      `"${l.description.replace(/"/g, '""')}"`
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", encodeURI(csvContent));
    downloadAnchor.setAttribute("download", `homotoz_audit_trail_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900/60 p-6 rounded-2xl border border-slate-800">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="p-2 rounded-lg bg-teal-500/10 text-teal-400 border border-teal-500/20">
              <History className="w-5 h-5" />
            </span>
            <h1 className="text-2xl font-bold text-white tracking-tight">System Audit Trail</h1>
          </div>
          <p className="text-slate-400 text-sm">
            Immutable chronological ledger of all administrative logins, product catalog changes, order statuses, and staff updates.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={exportAsCSV}
            disabled={filteredLogs.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-colors disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            onClick={exportAsJSON}
            disabled={filteredLogs.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-600/20 hover:bg-teal-600/30 text-teal-300 text-xs font-semibold border border-teal-500/30 transition-colors disabled:opacity-50"
          >
            <Database className="w-3.5 h-3.5" />
            Export JSON
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800/80">
          <div className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-1">Total Audit Entries</div>
          <div className="text-2xl font-bold text-white">{logs.length}</div>
          <div className="text-xs text-slate-500 mt-1">Realtime Firestore ledger</div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800/80">
          <div className="text-xs font-medium text-emerald-400 uppercase tracking-wider mb-1">Creation & Updates</div>
          <div className="text-2xl font-bold text-emerald-400">
            {logs.filter(l => l.actionType === 'CREATE' || l.actionType === 'UPDATE').length}
          </div>
          <div className="text-xs text-slate-500 mt-1">State modifications</div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800/80">
          <div className="text-xs font-medium text-teal-400 uppercase tracking-wider mb-1">Auth & Sessions</div>
          <div className="text-2xl font-bold text-teal-400">
            {logs.filter(l => l.actionType === 'LOGIN' || l.actionType === 'LOGOUT').length}
          </div>
          <div className="text-xs text-slate-500 mt-1">Admin access events</div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800/80">
          <div className="text-xs font-medium text-purple-400 uppercase tracking-wider mb-1">Security & Staff</div>
          <div className="text-2xl font-bold text-purple-400">
            {logs.filter(l => l.actionType === 'PERMISSION_CHANGE' || l.module === 'staff').length}
          </div>
          <div className="text-xs text-slate-500 mt-1">Access policy changes</div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3 bg-slate-900/40 p-4 rounded-xl border border-slate-800">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by actor email, target ID, module, or description..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-950/60 border border-slate-800 rounded-lg pl-9 pr-4 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-teal-500"
          />
        </div>

        <div className="flex gap-2">
          <select
            value={selectedModule}
            onChange={(e) => setSelectedModule(e.target.value)}
            className="bg-slate-950/60 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-300 focus:outline-none focus:border-teal-500"
          >
            <option value="ALL">All Modules</option>
            <option value="products">Products</option>
            <option value="services">Services & Rate Card</option>
            <option value="orders">Orders & Bookings</option>
            <option value="customers">Customers</option>
            <option value="technicians">Technicians</option>
            <option value="payments">Payments</option>
            <option value="staff">Staff Management</option>
            <option value="settings">Settings</option>
          </select>

          <select
            value={selectedAction}
            onChange={(e) => setSelectedAction(e.target.value)}
            className="bg-slate-950/60 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-300 focus:outline-none focus:border-teal-500"
          >
            <option value="ALL">All Actions</option>
            <option value="CREATE">CREATE</option>
            <option value="UPDATE">UPDATE</option>
            <option value="DELETE">DELETE</option>
            <option value="STATUS_CHANGE">STATUS CHANGE</option>
            <option value="PRODUCT_CREATED">PRODUCT CREATED</option>
            <option value="PRODUCT_UPDATED">PRODUCT UPDATED</option>
            <option value="PRICE_CHANGED">PRICE CHANGED</option>
            <option value="IMAGE_CHANGED">IMAGE CHANGED</option>
            <option value="PRAMA_CATALOG_SYNC">PRAMA CATALOG SYNC</option>
            <option value="LOGIN">LOGIN</option>
            <option value="LOGOUT">LOGOUT</option>
            <option value="PERMISSION_CHANGE">PERMISSION CHANGE</option>
            <option value="SETTINGS_CHANGE">SETTINGS CHANGE</option>
          </select>
        </div>
      </div>

      {/* Audit Log Table */}
      <div className="bg-slate-900/50 rounded-2xl border border-slate-800 overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400 flex items-center justify-center gap-3">
            <RefreshCw className="w-5 h-5 animate-spin text-teal-500" />
            Streaming audit trail events from Firestore...
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <History className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <div className="text-white font-medium mb-1">No audit events match criteria</div>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Any admin operation like modifying catalog products, updating orders, or staff permissions will stream here instantly.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-300">
              <thead className="bg-slate-950/60 text-xs uppercase text-slate-400 font-semibold border-b border-slate-800">
                <tr>
                  <th className="px-6 py-4">Timestamp</th>
                  <th className="px-6 py-4">Action</th>
                  <th className="px-6 py-4">Module</th>
                  <th className="px-6 py-4">Actor</th>
                  <th className="px-6 py-4">Target / Resource</th>
                  <th className="px-6 py-4">Summary Description</th>
                  <th className="px-6 py-4 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-mono text-xs">
                {filteredLogs.map((log) => {
                  const actionStyle = ACTION_COLORS[log.actionType] || {
                    bg: 'bg-slate-800',
                    text: 'text-slate-400',
                    border: 'border-slate-700'
                  };

                  const dateObj = new Date(log.timestamp);
                  const formattedDate = dateObj.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
                  const formattedTime = dateObj.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' });

                  return (
                    <tr key={log.id} className="hover:bg-slate-800/30 transition-colors font-sans text-xs">
                      <td className="px-6 py-3.5 whitespace-nowrap">
                        <div className="font-mono text-slate-200 text-[11px]">{formattedDate}</div>
                        <div className="font-mono text-slate-500 text-[10px]">{formattedTime}</div>
                      </td>

                      <td className="px-6 py-3.5 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase tracking-wider ${actionStyle.bg} ${actionStyle.text} ${actionStyle.border}`}>
                          {log.actionType === 'PROTEQ_CATALOG_SYNC' ? 'PRAMA_CATALOG_SYNC' : log.actionType}
                        </span>
                      </td>

                      <td className="px-6 py-3.5 whitespace-nowrap">
                        <span className="capitalize font-medium text-slate-300 bg-slate-800/60 px-2 py-1 rounded text-[11px] border border-slate-700/50">
                          {log.module}
                        </span>
                      </td>

                      <td className="px-6 py-3.5">
                        <div className="font-medium text-white text-xs">{log.actorEmail}</div>
                        <div className="text-[10px] text-slate-500">{log.actorRole}</div>
                      </td>

                      <td className="px-6 py-3.5">
                        {log.targetId ? (
                          <div>
                            <span className="font-mono text-[11px] text-teal-400 bg-teal-950/40 px-1.5 py-0.5 rounded border border-teal-800/40">
                              {log.targetId}
                            </span>
                            {log.targetName && (
                              <div className="text-[10px] text-slate-400 truncate max-w-[140px] mt-0.5">
                                {log.targetName}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-600">—</span>
                        )}
                      </td>

                      <td className="px-6 py-3.5 max-w-xs">
                        <p className="text-xs text-slate-300 truncate" title={log.description}>
                          {log.description?.replace(/\bProteq\b/gi, 'Prama')}
                        </p>
                      </td>

                      <td className="px-6 py-3.5 text-right whitespace-nowrap">
                        <button
                          onClick={() => setSelectedLogForDetail(log)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-[11px] border border-slate-700 transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Log Detail Drawer / Modal */}
      {selectedLogForDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-6 my-8 max-h-[90vh] overflow-y-auto space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-teal-500/10 text-teal-400 border border-teal-500/20">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Audit Event Record</h3>
                  <p className="text-xs font-mono text-slate-400">{selectedLogForDetail.id}</p>
                </div>
              </div>

              <button
                onClick={() => setSelectedLogForDetail(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Event Summary Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs bg-slate-950/60 p-4 rounded-xl border border-slate-800">
              <div>
                <span className="text-slate-500 block mb-0.5">Timestamp:</span>
                <span className="text-slate-200 font-mono">{selectedLogForDetail.timestamp ? new Date(selectedLogForDetail.timestamp).toLocaleString() : '—'}</span>
              </div>
              <div>
                <span className="text-slate-500 block mb-0.5">Action:</span>
                <span className="font-bold text-teal-400">{selectedLogForDetail.actionType}</span>
              </div>
              <div>
                <span className="text-slate-500 block mb-0.5">Module:</span>
                <span className="text-slate-200 font-medium capitalize">{selectedLogForDetail.module}</span>
              </div>
              <div>
                <span className="text-slate-500 block mb-0.5">Actor:</span>
                <span className="text-slate-200 font-medium">{selectedLogForDetail.actorEmail}</span>
              </div>
              <div>
                <span className="text-slate-500 block mb-0.5">Actor Role:</span>
                <span className="text-slate-200">{selectedLogForDetail.actorRole}</span>
              </div>
              <div>
                <span className="text-slate-500 block mb-0.5">Target Resource:</span>
                <span className="text-amber-300 font-mono">{selectedLogForDetail.targetId || 'N/A'}</span>
              </div>
            </div>

            {/* Description */}
            <div>
              <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Description</h4>
              <div className="bg-slate-950/80 p-3.5 rounded-xl border border-slate-800 text-sm text-slate-200 leading-relaxed">
                {selectedLogForDetail.description}
              </div>
            </div>

            {/* State Diffs */}
            {(selectedLogForDetail.beforeState || selectedLogForDetail.afterState) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {selectedLogForDetail.beforeState && (
                  <div>
                    <h4 className="text-xs font-semibold text-rose-400 uppercase tracking-wider mb-1.5">Previous State</h4>
                    <pre className="bg-slate-950 p-3 rounded-xl border border-slate-800 text-rose-300/80 font-mono text-[11px] overflow-x-auto whitespace-pre-wrap">
                      {typeof selectedLogForDetail.beforeState === 'string'
                        ? selectedLogForDetail.beforeState
                        : JSON.stringify(selectedLogForDetail.beforeState, null, 2)}
                    </pre>
                  </div>
                )}

                {selectedLogForDetail.afterState && (
                  <div>
                    <h4 className="text-xs font-semibold text-emerald-400 uppercase tracking-wider mb-1.5">New / Updated State</h4>
                    <pre className="bg-slate-950 p-3 rounded-xl border border-slate-800 text-emerald-300/80 font-mono text-[11px] overflow-x-auto whitespace-pre-wrap">
                      {typeof selectedLogForDetail.afterState === 'string'
                        ? selectedLogForDetail.afterState
                        : JSON.stringify(selectedLogForDetail.afterState, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            )}

            {/* Metadata */}
            {selectedLogForDetail.metadata && (
              <div>
                <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Environment & Client Metadata</h4>
                <pre className="bg-slate-950 p-3 rounded-xl border border-slate-800 text-slate-400 font-mono text-[11px] overflow-x-auto whitespace-pre-wrap">
                  {JSON.stringify(selectedLogForDetail.metadata, null, 2)}
                </pre>
              </div>
            )}

            <div className="flex justify-end pt-2 border-t border-slate-800">
              <button
                onClick={() => setSelectedLogForDetail(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
