import React, { useState } from 'react';
import { Customer, Order } from '../../types';
import { Badge } from '../common/Badge';
import {
  Eye,
  Edit2,
  Phone,
  Copy,
  Check,
  ShieldCheck,
  MapPin,
  Calendar,
  Clock,
  Sparkles,
  UserX,
  UserCheck,
  FileSpreadsheet
} from 'lucide-react';

interface CustomerTableProps {
  customers: Customer[];
  orders: Order[];
  onView360: (customer: Customer) => void;
  onEdit: (customer: Customer) => void;
  onToggleStatus: (customer: Customer) => void;
  onOpenLedger?: (customer: Customer) => void;
}

export const CustomerTable: React.FC<CustomerTableProps> = ({
  customers = [],
  orders = [],
  onView360,
  onEdit,
  onToggleStatus,
  onOpenLedger
}) => {
  const custList = customers || [];
  const orderList = orders || [];
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyUid = (uid: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(uid);
    setCopiedId(uid);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Helper to check if customer is NEW (joined within last 48 hours)
  const isNewCustomer = (dateStr?: string) => {
    if (!dateStr) return false;
    try {
      const created = new Date(dateStr).getTime();
      if (isNaN(created)) return false;
      const now = Date.now();
      return now - created < 48 * 60 * 60 * 1000;
    } catch {
      return false;
    }
  };

  const formatDateTime = (dateStr?: string) => {
    if (!dateStr) return 'Never';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return String(dateStr);
      const now = new Date();
      const isToday =
        d.getDate() === now.getDate() &&
        d.getMonth() === now.getMonth() &&
        d.getFullYear() === now.getFullYear();

      if (isToday) {
        return `Today, ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true })}`;
      }

      return d.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      });
    } catch {
      return String(dateStr);
    }
  };

  const formatDateOnly = (dateStr?: string) => {
    if (!dateStr) return '—';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return String(dateStr);
      return d.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      });
    } catch {
      return String(dateStr);
    }
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
            <tr>
              <th className="px-4 py-3.5">Customer & UID</th>
              <th className="px-4 py-3.5">Phone & Auth</th>
              <th className="px-4 py-3.5">City / State</th>
              <th className="px-4 py-3.5">Status</th>
              <th className="px-4 py-3.5">Last Login</th>
              <th className="px-4 py-3.5">Last Active</th>
              <th className="px-4 py-3.5 text-center">Orders</th>
              <th className="px-4 py-3.5 text-right">Total Value</th>
              <th className="px-4 py-3.5 text-right">Due</th>
              <th className="px-4 py-3.5">Joined</th>
              <th className="px-4 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700">
            {custList.length === 0 ? (
              <tr>
                <td colSpan={11} className="px-4 py-12 text-center text-slate-400">
                  No customers found matching your criteria.
                </td>
              </tr>
            ) : (
              custList.map((c) => {
                const uid = c.uid || c.userId || c.id;
                const phone = c.phoneNumber || c.phone || '';
                const cleanPhone = phone.replace(/\D/g, '').slice(-10);
                const name = c.fullName || c.name || 'Customer';
                const isNew = isNewCustomer(c.createdAt || c.registeredDate);

                // Compute real matching orders for this customer
                const custOrders = orderList.filter((o) => {
                  if (o.customerId && (o.customerId === uid || o.customerId === c.id)) return true;
                  if (cleanPhone && o.customerPhone && o.customerPhone.replace(/\D/g, '').endsWith(cleanPhone)) return true;
                  if (c.fullName && o.customerName && o.customerName.toLowerCase() === c.fullName.toLowerCase()) return true;
                  return false;
                });

                const ordersCount = custOrders.length || c.totalOrders || 0;
                const totalSpend = custOrders.reduce((sum, o) => sum + (o.finalAmount || o.totalAmount || 0), 0) || c.totalSpent || 0;
                const totalPaid = custOrders.reduce((sum, o) => sum + (o.advancePaid || o.totalReceived || 0), 0);
                const dueAmount = Math.max(0, totalSpend - totalPaid);

                const status = c.accountStatus || c.status || 'Active';

                return (
                  <tr
                    key={c.id}
                    className="hover:bg-blue-50/40 transition-colors group cursor-pointer"
                    onClick={() => onView360(c)}
                  >
                    {/* Customer & UID */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white font-bold text-xs shadow-xs shrink-0">
                          {name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                              {name}
                            </span>
                            {isNew && (
                              <span className="inline-flex items-center px-1.5 py-0.2 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                                NEW
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1 mt-0.5" onClick={(e) => e.stopPropagation()}>
                            <span className="text-[11px] font-mono text-slate-400 truncate max-w-[110px]" title={uid}>
                              {uid}
                            </span>
                            <button
                              onClick={(e) => handleCopyUid(uid, e)}
                              title="Copy UID"
                              className="p-0.5 text-slate-400 hover:text-slate-700 transition-colors"
                            >
                              {copiedId === uid ? (
                                <Check className="w-3 h-3 text-emerald-500" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Phone & Auth */}
                    <td className="px-4 py-3">
                      <div>
                        <span className="font-medium text-slate-900 block">{phone || '—'}</span>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                            <ShieldCheck className="w-3 h-3" />
                            OTP Auth
                          </span>
                          {phone && (
                            <a
                              href={`https://wa.me/${cleanPhone}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="text-[10px] text-emerald-600 hover:underline font-medium"
                            >
                              WhatsApp
                            </a>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* City / State */}
                    <td className="px-4 py-3">
                      <span className="text-slate-800 font-medium block">
                        {c.city || (c.address ? 'Bengaluru' : 'Location not set')}
                      </span>
                      {c.state && <span className="text-[11px] text-slate-400 block">{c.state}</span>}
                    </td>

                    {/* Status */}
                    <td className="px-4 py-3">
                      <Badge status={status} />
                    </td>

                    {/* Last Login */}
                    <td className="px-4 py-3 text-slate-600 font-medium">
                      {formatDateTime(c.lastLoginAt)}
                    </td>

                    {/* Last Active */}
                    <td className="px-4 py-3 text-slate-600">
                      {formatDateTime(c.lastActiveAt)}
                    </td>

                    {/* Orders Count */}
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`inline-flex items-center justify-center px-2 py-0.5 rounded-full text-xs font-bold ${
                          ordersCount > 0
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {ordersCount}
                      </span>
                    </td>

                    {/* Total Value */}
                    <td className="px-4 py-3 text-right font-bold text-slate-900">
                      ₹{totalSpend.toLocaleString('en-IN')}
                    </td>

                    {/* Due */}
                    <td className="px-4 py-3 text-right">
                      {dueAmount > 0 ? (
                        <span className="font-bold text-amber-700">₹{dueAmount.toLocaleString('en-IN')}</span>
                      ) : (
                        <span className="text-slate-400 font-medium">₹0</span>
                      )}
                    </td>

                    {/* Joined */}
                    <td className="px-4 py-3 text-slate-600">
                      {formatDateOnly(c.createdAt || c.registeredDate)}
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1.5">
                        {onOpenLedger && (
                          <button
                            onClick={() => onOpenLedger(c)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors"
                            title="Open Customer Ledger & Receivables"
                          >
                            <FileSpreadsheet className="w-3.5 h-3.5 text-blue-600" />
                            <span>Ledger</span>
                          </button>
                        )}
                        <button
                          onClick={() => onView360(c)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition-colors"
                          title="Open Customer 360 Profile"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>360 Profile</span>
                        </button>
                        <button
                          onClick={() => onEdit(c)}
                          className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 hover:text-slate-900 transition-colors"
                          title="Edit Customer Info"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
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
