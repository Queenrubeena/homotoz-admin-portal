import React from 'react';
import { Customer, Order } from '../../types';
import { Users, UserCheck, Clock, UserPlus, ShoppingBag } from 'lucide-react';

interface CustomerSummaryCardsProps {
  customers: Customer[];
  orders: Order[];
}

export const CustomerSummaryCards: React.FC<CustomerSummaryCardsProps> = ({ customers = [], orders = [] }) => {
  const custList = customers || [];
  const orderList = orders || [];
  const totalCustomers = custList.length;

  const activeCustomers = custList.filter(
    (c) => (c.status === 'Active' || c.accountStatus === 'Active' || (c as any).status === 'ACTIVE') &&
           c.status !== 'Blocked' && c.accountStatus !== 'Blocked'
  ).length;

  // Check if a date string/timestamp is today (local time)
  const isDateToday = (dateStr?: string) => {
    if (!dateStr) return false;
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return false;
      const today = new Date();
      return (
        d.getDate() === today.getDate() &&
        d.getMonth() === today.getMonth() &&
        d.getFullYear() === today.getFullYear()
      );
    } catch {
      return false;
    }
  };

  // Customers logged in today
  const loggedInToday = custList.filter(
    (c) => isDateToday(c.lastLoginAt) || isDateToday(c.lastActiveAt)
  ).length;

  // New customers registered today (or in last 24h)
  const newToday = custList.filter(
    (c) => isDateToday(c.createdAt) || isDateToday(c.registeredDate)
  ).length;

  // Customers with at least 1 order (dynamically computed from orders collection or customer record)
  const customersWithOrders = custList.filter((c) => {
    const custId = c.uid || c.id;
    const phone = c.phoneNumber || c.phone;
    const hasOrder = orderList.some(
      (o) =>
        (o.customerId && (o.customerId === custId || o.customerId === c.id)) ||
        (phone && o.customerPhone && o.customerPhone.replace(/\D/g, '').endsWith(phone.replace(/\D/g, '').slice(-10))) ||
        (c.name && o.customerName && o.customerName.toLowerCase() === c.name.toLowerCase())
    );
    return hasOrder || (c.totalOrders && c.totalOrders > 0);
  }).length;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
      {/* 1. Total Customers */}
      <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs hover:border-blue-300 transition-colors">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Customers</span>
          <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
            <Users className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-2 flex items-baseline justify-between">
          <span className="text-2xl font-bold text-slate-900">{totalCustomers}</span>
          <span className="text-xs text-slate-500">Firebase Auth</span>
        </div>
      </div>

      {/* 2. Active Accounts */}
      <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs hover:border-emerald-300 transition-colors">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Active Accounts</span>
          <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <UserCheck className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-2 flex items-baseline justify-between">
          <span className="text-2xl font-bold text-emerald-700">{activeCustomers}</span>
          <span className="text-xs font-medium text-emerald-600">
            {totalCustomers > 0 ? `${Math.round((activeCustomers / totalCustomers) * 100)}% active` : '100%'}
          </span>
        </div>
      </div>

      {/* 3. Logged In Today */}
      <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs hover:border-indigo-300 transition-colors">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Logged In Today</span>
          <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Clock className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-2 flex items-baseline justify-between">
          <span className="text-2xl font-bold text-indigo-700">{loggedInToday}</span>
          <span className="text-xs text-slate-500">Real-time session</span>
        </div>
      </div>

      {/* 4. New Today */}
      <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs hover:border-amber-300 transition-colors">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">New Today</span>
          <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
            <UserPlus className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-2 flex items-baseline justify-between">
          <div className="flex items-center gap-2">
            <span className="text-2xl font-bold text-amber-700">{newToday}</span>
            {newToday > 0 && (
              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 animate-pulse">
                NEW
              </span>
            )}
          </div>
          <span className="text-xs text-slate-500">Last 24h</span>
        </div>
      </div>

      {/* 5. With Orders */}
      <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs hover:border-purple-300 transition-colors">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">With Orders</span>
          <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
            <ShoppingBag className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-2 flex items-baseline justify-between">
          <span className="text-2xl font-bold text-purple-700">{customersWithOrders}</span>
          <span className="text-xs font-medium text-purple-600">
            {totalCustomers > 0 ? `${Math.round((customersWithOrders / totalCustomers) * 100)}% converted` : '0%'}
          </span>
        </div>
      </div>
    </div>
  );
};
