import React, { useState, useMemo, useEffect } from 'react';
import { useAdminData } from '../../context/AdminDataContext';
import { Customer, CustomerAccountStatus } from '../../types';
import { CustomerSummaryCards } from '../customers/CustomerSummaryCards';
import { CustomerTable } from '../customers/CustomerTable';
import { Customer360ProfileModal } from '../customers/Customer360ProfileModal';
import { CustomerLedgerModal } from '../ledger/CustomerLedgerModal';
import { Modal } from '../common/Modal';
import {
  Users,
  Search,
  Filter,
  RefreshCw,
  SlidersHorizontal,
  X,
  Plus,
  ShieldCheck,
  UserCheck,
  UserX,
  MapPin,
  Smartphone,
  Calendar,
  Layers,
  FileSpreadsheet
} from 'lucide-react';

export const CustomersPage: React.FC = () => {
  const {
    customers,
    orders,
    payments,
    serviceComplaints,
    customerActivities,
    updateCustomer,
    updateCustomerStatus,
    updateCustomerNotes,
    selectedCustomerIdForDetail,
    setSelectedCustomerIdForDetail,
    setSelectedOrderIdForDetail,
    setActiveSection,
    searchQuery: globalSearchQuery
  } = useAdminData();

  // Search & Filter State
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [activityFilter, setActivityFilter] = useState<string>('ALL');
  const [ordersFilter, setOrdersFilter] = useState<string>('ALL');
  const [cityFilter, setCityFilter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'orders' | 'spend'>('newest');

  // Modals
  const [viewingCustomer, setViewingCustomer] = useState<Customer | null>(null);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [selectedLedgerCustomerId, setSelectedLedgerCustomerId] = useState<string | null>(null);
  const [editFormData, setEditFormData] = useState({
    fullName: '',
    phone: '',
    email: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    status: 'Active' as CustomerAccountStatus,
    notes: ''
  });
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // Auto-open 360 profile if triggered globally via selectedCustomerIdForDetail
  useEffect(() => {
    if (selectedCustomerIdForDetail) {
      const target = customers.find(
        (c) => c.id === selectedCustomerIdForDetail || c.uid === selectedCustomerIdForDetail
      );
      if (target) {
        setViewingCustomer(target);
      }
      setSelectedCustomerIdForDetail(null);
    }
  }, [selectedCustomerIdForDetail, customers, setSelectedCustomerIdForDetail]);

  // Keep viewingCustomer in sync with real-time updates
  useEffect(() => {
    if (viewingCustomer) {
      const updated = customers.find(
        (c) => c.id === viewingCustomer.id || c.uid === viewingCustomer.uid
      );
      if (updated) {
        setViewingCustomer(updated);
      }
    }
  }, [customers]);

  // Unique list of dynamic cities from real data
  const availableCities = useMemo(() => {
    const set = new Set<string>();
    customers.forEach((c) => {
      if (c.city && c.city.trim()) set.add(c.city.trim());
    });
    return Array.from(set).sort();
  }, [customers]);

  // Check if a date matches today (local time)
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

  // Filter & Search Logic
  const filteredCustomers = useMemo(() => {
    const query = (searchTerm || globalSearchQuery || '').toLowerCase().trim();

    return customers.filter((c) => {
      const uid = (c.uid || c.userId || c.id || '').toLowerCase();
      const name = (c.fullName || c.name || '').toLowerCase();
      const phone = (c.phoneNumber || c.phone || '').toLowerCase();
      const email = (c.email || '').toLowerCase();
      const city = (c.city || '').toLowerCase();
      const state = (c.state || '').toLowerCase();

      // Search match
      if (query) {
        const matches =
          uid.includes(query) ||
          name.includes(query) ||
          phone.includes(query) ||
          email.includes(query) ||
          city.includes(query) ||
          state.includes(query);
        if (!matches) return false;
      }

      // Status filter
      const custStatus = (c.accountStatus || c.status || 'Active').toUpperCase();
      if (statusFilter !== 'ALL') {
        if (statusFilter === 'ACTIVE' && custStatus !== 'ACTIVE') return false;
        if (statusFilter === 'INACTIVE' && custStatus !== 'INACTIVE') return false;
        if (statusFilter === 'BLOCKED' && custStatus !== 'BLOCKED') return false;
      }

      // Activity filter
      if (activityFilter === 'LOGGED_IN_TODAY') {
        if (!isDateToday(c.lastLoginAt) && !isDateToday(c.lastActiveAt)) return false;
      } else if (activityFilter === 'NEW_TODAY') {
        if (!isDateToday(c.createdAt) && !isDateToday(c.registeredDate)) return false;
      }

      // Orders filter
      const cleanPhone = (c.phoneNumber || c.phone || '').replace(/\D/g, '').slice(-10);
      const custId = c.uid || c.id;
      const matchingOrdersCount = orders.filter((o) => {
        if (o.customerId && (o.customerId === custId || o.customerId === c.id)) return true;
        if (cleanPhone && o.customerPhone && o.customerPhone.replace(/\D/g, '').endsWith(cleanPhone)) return true;
        return false;
      }).length || c.totalOrders || 0;

      if (ordersFilter === 'WITH_ORDERS' && matchingOrdersCount === 0) return false;
      if (ordersFilter === 'NO_ORDERS' && matchingOrdersCount > 0) return false;

      // City filter
      if (cityFilter !== 'ALL') {
        if (!c.city || c.city.toLowerCase() !== cityFilter.toLowerCase()) return false;
      }

      return true;
    }).sort((a, b) => {
      if (sortBy === 'newest') {
        const timeA = new Date(a.createdAt || a.registeredDate || 0).getTime();
        const timeB = new Date(b.createdAt || b.registeredDate || 0).getTime();
        return timeB - timeA;
      }
      if (sortBy === 'oldest') {
        const timeA = new Date(a.createdAt || a.registeredDate || 0).getTime();
        const timeB = new Date(b.createdAt || b.registeredDate || 0).getTime();
        return timeA - timeB;
      }
      if (sortBy === 'spend') {
        return (b.totalSpent || 0) - (a.totalSpent || 0);
      }
      if (sortBy === 'orders') {
        return (b.totalOrders || 0) - (a.totalOrders || 0);
      }
      return 0;
    });
  }, [customers, orders, searchTerm, globalSearchQuery, statusFilter, activityFilter, ordersFilter, cityFilter, sortBy]);

  // Open Edit Customer modal
  const handleOpenEdit = (customer: Customer) => {
    setEditingCustomer(customer);
    setEditFormData({
      fullName: customer.fullName || customer.name || '',
      phone: customer.phoneNumber || customer.phone || '',
      email: customer.email || '',
      address: customer.address || '',
      city: customer.city || '',
      state: customer.state || '',
      pincode: customer.pincode || '',
      status: customer.status || 'Active',
      notes: customer.notes || ''
    });
  };

  // Submit Edit Customer
  const handleSubmitEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCustomer) return;
    setIsSavingEdit(true);
    try {
      await updateCustomer(editingCustomer.id, {
        name: editFormData.fullName,
        fullName: editFormData.fullName,
        phone: editFormData.phone,
        phoneNumber: editFormData.phone,
        email: editFormData.email,
        address: editFormData.address,
        city: editFormData.city,
        state: editFormData.state,
        pincode: editFormData.pincode,
        status: editFormData.status,
        accountStatus: editFormData.status,
        notes: editFormData.notes
      });
      setEditingCustomer(null);
    } finally {
      setIsSavingEdit(false);
    }
  };

  // Toggle quick status
  const handleToggleQuickStatus = async (customer: Customer) => {
    const current = customer.status || 'Active';
    const next: CustomerAccountStatus = current === 'Active' ? 'Inactive' : 'Active';
    await updateCustomerStatus(customer.uid || customer.id, next);
  };

  // Navigate to order detail in Orders module
  const handleOpenOrder = (orderId: string) => {
    setSelectedOrderIdForDetail(orderId);
    setActiveSection('Orders');
  };

  const hasActiveFilters =
    statusFilter !== 'ALL' ||
    activityFilter !== 'ALL' ||
    ordersFilter !== 'ALL' ||
    cityFilter !== 'ALL' ||
    searchTerm.length > 0;

  const resetFilters = () => {
    setSearchTerm('');
    setStatusFilter('ALL');
    setActivityFilter('ALL');
    setOrdersFilter('ALL');
    setCityFilter('ALL');
    setSortBy('newest');
  };

  return (
    <div className="space-y-6 pb-12">
      {/* PAGE HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Customer Management</h1>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
              <ShieldCheck className="w-3.5 h-3.5" />
              Customer 360
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Real-time customer registry, Firebase Phone OTP authentication status, order history, and activity timeline.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setActiveSection('Customer Ledger')}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-sm transition-all cursor-pointer"
        >
          <FileSpreadsheet className="w-4 h-4" />
          <span>Customer Ledger & Receivables</span>
        </button>
      </div>

      {/* SUMMARY METRIC CARDS */}
      <CustomerSummaryCards customers={customers} orders={orders} />

      {/* SEARCH, FILTERS & CONTROLS */}
      <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          {/* Search Bar */}
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search Name, Phone, Email, UID..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Account Status Filter */}
          <div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active Accounts</option>
              <option value="INACTIVE">Inactive Accounts</option>
              <option value="BLOCKED">Blocked Accounts</option>
            </select>
          </div>

          {/* Activity Filter */}
          <div>
            <select
              value={activityFilter}
              onChange={(e) => setActivityFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            >
              <option value="ALL">All Activity</option>
              <option value="LOGGED_IN_TODAY">Logged In Today</option>
              <option value="NEW_TODAY">New (Joined Today)</option>
            </select>
          </div>

          {/* Orders Filter */}
          <div>
            <select
              value={ordersFilter}
              onChange={(e) => setOrdersFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            >
              <option value="ALL">All Orders Count</option>
              <option value="WITH_ORDERS">With Orders (≥1)</option>
              <option value="NO_ORDERS">No Orders (0)</option>
            </select>
          </div>

          {/* Sort By */}
          <div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            >
              <option value="newest">Sort: Newest First</option>
              <option value="oldest">Sort: Oldest First</option>
              <option value="spend">Sort: Highest Spend</option>
              <option value="orders">Sort: Most Orders</option>
            </select>
          </div>
        </div>

        {/* Secondary Filter Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-slate-400 font-medium">Filter by City:</span>
            <button
              onClick={() => setCityFilter('ALL')}
              className={`px-2.5 py-1 rounded-full text-xs font-semibold transition-colors ${
                cityFilter === 'ALL'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              All Cities
            </button>
            {availableCities.map((city) => (
              <button
                key={city}
                onClick={() => setCityFilter(city)}
                className={`px-2.5 py-1 rounded-full text-xs font-semibold transition-colors ${
                  cityFilter === city
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {city}
              </button>
            ))}
          </div>

          {hasActiveFilters && (
            <button
              onClick={resetFilters}
              className="text-xs font-semibold text-rose-600 hover:text-rose-700 hover:underline flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" />
              Reset All Filters
            </button>
          )}
        </div>
      </div>

      {/* CUSTOMER TABLE */}
      <CustomerTable
        customers={filteredCustomers}
        orders={orders}
        onView360={(c) => setViewingCustomer(c)}
        onEdit={(c) => handleOpenEdit(c)}
        onToggleStatus={(c) => handleToggleQuickStatus(c)}
        onOpenLedger={(c) => setSelectedLedgerCustomerId(c.uid || c.id)}
      />

      {/* CUSTOMER 360 PROFILE MODAL */}
      <Customer360ProfileModal
        customer={viewingCustomer}
        isOpen={Boolean(viewingCustomer)}
        onClose={() => setViewingCustomer(null)}
        orders={orders}
        payments={payments}
        serviceComplaints={serviceComplaints}
        customerActivities={customerActivities}
        onUpdateStatus={updateCustomerStatus}
        onUpdateNotes={updateCustomerNotes}
        onOpenOrder={handleOpenOrder}
      />

      {/* CUSTOMER LEDGER MODAL */}
      {selectedLedgerCustomerId && (
        <CustomerLedgerModal
          isOpen={Boolean(selectedLedgerCustomerId)}
          onClose={() => setSelectedLedgerCustomerId(null)}
          customerIdOrPhone={selectedLedgerCustomerId}
        />
      )}

      {/* EDIT CUSTOMER MODAL */}
      {editingCustomer && (
        <Modal
          isOpen={Boolean(editingCustomer)}
          onClose={() => setEditingCustomer(null)}
          title="Edit Customer Profile"
          subtitle={`UID: ${editingCustomer.uid || editingCustomer.id}`}
          maxWidth="lg"
        >
          <form onSubmit={handleSubmitEdit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={editFormData.fullName}
                  onChange={(e) => setEditFormData({ ...editFormData, fullName: e.target.value })}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number</label>
                <input
                  type="text"
                  required
                  value={editFormData.phone}
                  onChange={(e) => setEditFormData({ ...editFormData, phone: e.target.value })}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
                <input
                  type="email"
                  value={editFormData.email}
                  onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
                  placeholder="Optional"
                  className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Account Status</label>
                <select
                  value={editFormData.status}
                  onChange={(e) => setEditFormData({ ...editFormData, status: e.target.value as CustomerAccountStatus })}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                  <option value="Blocked">Blocked</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Service Address</label>
                <input
                  type="text"
                  value={editFormData.address}
                  onChange={(e) => setEditFormData({ ...editFormData, address: e.target.value })}
                  placeholder="Street, Building, Landmark"
                  className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
                <input
                  type="text"
                  value={editFormData.city}
                  onChange={(e) => setEditFormData({ ...editFormData, city: e.target.value })}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Postal Pincode</label>
                <input
                  type="text"
                  value={editFormData.pincode}
                  onChange={(e) => setEditFormData({ ...editFormData, pincode: e.target.value })}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Admin Notes</label>
                <textarea
                  rows={2}
                  value={editFormData.notes}
                  onChange={(e) => setEditFormData({ ...editFormData, notes: e.target.value })}
                  placeholder="Remarks..."
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditingCustomer(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSavingEdit}
                className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors disabled:opacity-50"
              >
                {isSavingEdit ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
