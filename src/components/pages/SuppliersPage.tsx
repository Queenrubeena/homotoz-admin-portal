import React, { useState, useMemo } from 'react';
import { useAdminData } from '../../context/AdminDataContext';
import { useAuth } from '../../context/AuthContext';
import { Supplier, Purchase } from '../../types';
import { formatAnyDate } from '../../utils/dateUtils';
import {
  Building2,
  Plus,
  Search,
  Filter,
  Phone,
  Mail,
  MapPin,
  FileText,
  DollarSign,
  Edit2,
  Trash2,
  Eye,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ShoppingBag,
  ExternalLink,
  ChevronRight,
  User,
  Hash,
  Download,
  X,
  CreditCard
} from 'lucide-react';

interface SuppliersPageProps {
  onNavigateToPurchases?: (supplierId?: string) => void;
}

export const SuppliersPage: React.FC<SuppliersPageProps> = ({ onNavigateToPurchases }) => {
  const {
    suppliers,
    purchases,
    addSupplier,
    updateSupplier,
    deleteSupplier,
    setActiveSection,
    addToast
  } = useAdminData();

  const { isSuperAdmin, hasPermission } = useAuth();

  // Permissions
  const canCreate = isSuperAdmin || hasPermission('suppliers', 'create');
  const canEdit = isSuperAdmin || hasPermission('suppliers', 'edit');
  const canDelete = isSuperAdmin || hasPermission('suppliers', 'delete');

  // Filter & Search states
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Active' | 'Inactive'>('ALL');
  const [dueFilter, setDueFilter] = useState<'ALL' | 'HAS_DUE'>('ALL');

  // Modals state
  const [isAddEditModalOpen, setIsAddEditModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [viewingSupplier, setViewingSupplier] = useState<Supplier | null>(null);
  const [deletingSupplierId, setDeletingSupplierId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form State
  const [formData, setFormData] = useState<{
    name: string;
    contactPerson: string;
    phone: string;
    email: string;
    gstin: string;
    address: string;
    status: 'Active' | 'Inactive';
    notes: string;
  }>({
    name: '',
    contactPerson: '',
    phone: '',
    email: '',
    gstin: '',
    address: '',
    status: 'Active',
    notes: ''
  });

  // Calculate dynamic supplier ledger totals from actual purchases
  const suppliersWithCalculatedLedger = useMemo(() => {
    return suppliers.map((sup) => {
      const supName = (sup.name || '').toLowerCase();
      const supPurchases = purchases.filter(
        (p) => p.supplierId === sup.id || p.supplierId === sup.supplierId || (supName && (p.supplierName || '').toLowerCase() === supName)
      );

      const computedPurchasesTotal = supPurchases.reduce((sum, p) => sum + Number(p.grandTotal || 0), 0);
      const computedPaidTotal = supPurchases.reduce((sum, p) => sum + Number(p.amountPaid || 0), 0);
      const computedDueTotal = supPurchases.reduce((sum, p) => sum + Number(p.balanceDue || 0), 0);

      return {
        ...sup,
        totalPurchases: computedPurchasesTotal > 0 ? computedPurchasesTotal : Number(sup.totalPurchases || 0),
        totalPaid: computedPaidTotal > 0 ? computedPaidTotal : Number(sup.totalPaid || 0),
        totalDue: computedDueTotal > 0 ? computedDueTotal : Number(sup.totalDue || 0),
        billsCount: supPurchases.length
      };
    });
  }, [suppliers, purchases]);

  // Filtered suppliers list
  const filteredSuppliers = useMemo(() => {
    return suppliersWithCalculatedLedger.filter((sup) => {
      // Search
      const query = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !query ||
        (sup.name ? sup.name.toLowerCase().includes(query) : false) ||
        (sup.contactPerson || '').toLowerCase().includes(query) ||
        (sup.phone ? sup.phone.toLowerCase().includes(query) : false) ||
        (sup.gstin || '').toLowerCase().includes(query) ||
        (sup.email || '').toLowerCase().includes(query) ||
        (sup.address || '').toLowerCase().includes(query);

      // Status
      const matchesStatus = statusFilter === 'ALL' || sup.status === statusFilter;

      // Due
      const matchesDue = dueFilter === 'ALL' || (dueFilter === 'HAS_DUE' && Number(sup.totalDue || 0) > 0);

      return matchesSearch && matchesStatus && matchesDue;
    });
  }, [suppliersWithCalculatedLedger, searchQuery, statusFilter, dueFilter]);

  // Aggregated KPIs
  const totalSuppliersCount = suppliers.length;
  const activeSuppliersCount = suppliers.filter((s) => s.status === 'Active').length;
  const totalPurchasesAmount = suppliersWithCalculatedLedger.reduce((sum, s) => sum + Number(s.totalPurchases || 0), 0);
  const totalOutstandingDue = suppliersWithCalculatedLedger.reduce((sum, s) => sum + Number(s.totalDue || 0), 0);
  const totalPaidToSuppliers = suppliersWithCalculatedLedger.reduce((sum, s) => sum + Number(s.totalPaid || 0), 0);

  // Handlers
  const handleOpenAdd = () => {
    setEditingSupplier(null);
    setFormData({
      name: '',
      contactPerson: '',
      phone: '',
      email: '',
      gstin: '',
      address: '',
      status: 'Active',
      notes: ''
    });
    setIsAddEditModalOpen(true);
  };

  const handleOpenEdit = (sup: Supplier) => {
    setEditingSupplier(sup);
    setFormData({
      name: sup.name || '',
      contactPerson: sup.contactPerson || '',
      phone: sup.phone || '',
      email: sup.email || '',
      gstin: sup.gstin || '',
      address: sup.address || '',
      status: sup.status || 'Active',
      notes: sup.notes || ''
    });
    setIsAddEditModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      addToast('error', 'Validation Error', 'Supplier company/vendor name is required.');
      return;
    }
    if (!formData.phone.trim()) {
      addToast('error', 'Validation Error', 'Contact phone number is required.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingSupplier) {
        await updateSupplier(editingSupplier.id, {
          name: formData.name.trim(),
          contactPerson: formData.contactPerson.trim(),
          phone: formData.phone.trim(),
          email: formData.email.trim(),
          gstin: formData.gstin.trim().toUpperCase(),
          address: formData.address.trim(),
          status: formData.status,
          notes: formData.notes.trim()
        });
      } else {
        await addSupplier({
          name: formData.name.trim(),
          contactPerson: formData.contactPerson.trim(),
          phone: formData.phone.trim(),
          email: formData.email.trim(),
          gstin: formData.gstin.trim().toUpperCase(),
          address: formData.address.trim(),
          status: formData.status,
          notes: formData.notes.trim(),
          totalPurchases: 0,
          totalPaid: 0,
          totalDue: 0
        });
      }
      setIsAddEditModalOpen(false);
      setEditingSupplier(null);
    } catch (err: any) {
      console.error('Supplier save failed:', err);
      addToast('error', 'Action Failed', err.message || 'Could not save supplier information.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingSupplierId) return;
    try {
      await deleteSupplier(deletingSupplierId);
      setDeletingSupplierId(null);
      if (viewingSupplier?.id === deletingSupplierId) {
        setViewingSupplier(null);
      }
    } catch (err: any) {
      console.error('Supplier delete failed:', err);
    }
  };

  const handleCreatePOForSupplier = (supplierId: string) => {
    if (onNavigateToPurchases) {
      onNavigateToPurchases(supplierId);
    } else {
      setActiveSection('Purchases');
    }
  };

  // Supplier purchase history list
  const viewingSupplierPurchases = useMemo(() => {
    if (!viewingSupplier) return [];
    const viewingName = (viewingSupplier.name || '').toLowerCase();
    return purchases.filter(
      (p) =>
        p.supplierId === viewingSupplier.id ||
        p.supplierId === viewingSupplier.supplierId ||
        (viewingName && (p.supplierName || '').toLowerCase() === viewingName)
    );
  }, [viewingSupplier, purchases]);

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Building2 className="w-7 h-7 text-blue-600" />
            Suppliers & Vendor Directory
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage authorized hardware suppliers, track vendor GSTINs, payment ledgers, and purchase orders.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {canCreate && (
            <button
              onClick={handleOpenAdd}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg shadow-sm transition-all cursor-pointer hover:shadow-blue-600/20"
            >
              <Plus className="w-4 h-4" />
              Add New Supplier
            </button>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Suppliers</p>
            <h3 className="text-2xl font-bold text-slate-900 mt-1">{totalSuppliersCount}</h3>
            <p className="text-xs text-emerald-600 font-medium mt-1">
              {activeSuppliersCount} Active Vendors
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Building2 className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Purchases</p>
            <h3 className="text-2xl font-bold text-slate-900 mt-1">
              ₹{totalPurchasesAmount.toLocaleString('en-IN')}
            </h3>
            <p className="text-xs text-slate-500 font-medium mt-1">
              Cumulative Procurement Value
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <ShoppingBag className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Paid to Vendors</p>
            <h3 className="text-2xl font-bold text-slate-900 mt-1">
              ₹{totalPaidToSuppliers.toLocaleString('en-IN')}
            </h3>
            <p className="text-xs text-emerald-600 font-medium mt-1">
              Settled Invoices
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Outstanding Balance Due</p>
            <h3 className={`text-2xl font-bold mt-1 ${totalOutstandingDue > 0 ? 'text-rose-600' : 'text-slate-900'}`}>
              ₹{totalOutstandingDue.toLocaleString('en-IN')}
            </h3>
            <p className="text-xs text-slate-500 font-medium mt-1">
              {totalOutstandingDue > 0 ? 'Payable to Suppliers' : 'All Dues Cleared'}
            </p>
          </div>
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${totalOutstandingDue > 0 ? 'bg-rose-50 text-rose-600' : 'bg-slate-100 text-slate-500'}`}>
            <AlertCircle className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by vendor, phone, GSTIN..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          {/* Status Filter */}
          <div className="inline-flex rounded-lg bg-slate-100 p-0.5 border border-slate-200 text-xs font-medium text-slate-600">
            <button
              onClick={() => setStatusFilter('ALL')}
              className={`px-3 py-1.5 rounded-md transition-all ${
                statusFilter === 'ALL' ? 'bg-white text-slate-900 shadow-xs font-semibold' : 'hover:text-slate-900'
              }`}
            >
              All ({suppliers.length})
            </button>
            <button
              onClick={() => setStatusFilter('Active')}
              className={`px-3 py-1.5 rounded-md transition-all ${
                statusFilter === 'Active' ? 'bg-white text-emerald-700 shadow-xs font-semibold' : 'hover:text-slate-900'
              }`}
            >
              Active ({suppliers.filter((s) => s.status === 'Active').length})
            </button>
            <button
              onClick={() => setStatusFilter('Inactive')}
              className={`px-3 py-1.5 rounded-md transition-all ${
                statusFilter === 'Inactive' ? 'bg-white text-slate-700 shadow-xs font-semibold' : 'hover:text-slate-900'
              }`}
            >
              Inactive ({suppliers.filter((s) => s.status === 'Inactive').length})
            </button>
          </div>

          {/* Due filter toggle */}
          <button
            onClick={() => setDueFilter(dueFilter === 'ALL' ? 'HAS_DUE' : 'ALL')}
            className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-all flex items-center gap-1.5 ${
              dueFilter === 'HAS_DUE'
                ? 'bg-rose-50 border-rose-300 text-rose-700 font-semibold shadow-xs'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <AlertCircle className="w-3.5 h-3.5 text-rose-500" />
            With Due Only
          </button>
        </div>
      </div>

      {/* Suppliers Table */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
        {filteredSuppliers.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-400 mb-3">
              <Building2 className="w-8 h-8" />
            </div>
            <h3 className="text-base font-bold text-slate-900">No Suppliers Found</h3>
            <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">
              {searchQuery || statusFilter !== 'ALL' || dueFilter !== 'ALL'
                ? 'Try adjusting your search criteria or clear your active filters.'
                : 'Get started by adding your first authorized hardware supplier.'}
            </p>
            {canCreate && (
              <button
                onClick={handleOpenAdd}
                className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg shadow-sm transition-all"
              >
                <Plus className="w-4 h-4" />
                Add First Supplier
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/80 border-b border-slate-200 text-xs uppercase font-semibold text-slate-500 tracking-wider">
                <tr>
                  <th className="px-5 py-3.5">Vendor / Company</th>
                  <th className="px-5 py-3.5">Contact Details</th>
                  <th className="px-5 py-3.5">GSTIN / Tax ID</th>
                  <th className="px-5 py-3.5 text-right">Purchases Total</th>
                  <th className="px-5 py-3.5 text-right">Balance Due</th>
                  <th className="px-5 py-3.5 text-center">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredSuppliers.map((sup) => (
                  <tr key={sup.id} className="hover:bg-slate-50/60 transition-colors group">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-sm shrink-0 border border-blue-100">
                          {sup.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-semibold text-slate-900 group-hover:text-blue-600 transition-colors flex items-center gap-2">
                            <span>{sup.name}</span>
                            {sup.billsCount ? (
                              <span className="text-[10px] px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded font-medium">
                                {sup.billsCount} Bills
                              </span>
                            ) : null}
                          </div>
                          {sup.contactPerson && (
                            <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                              <User className="w-3 h-3 text-slate-400" />
                              {sup.contactPerson}
                            </p>
                          )}
                          {sup.address && (
                            <p className="text-xs text-slate-400 truncate max-w-[200px] mt-0.5">
                              {sup.address}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      <div className="space-y-1 text-xs">
                        <div className="flex items-center gap-1.5 font-medium text-slate-800">
                          <Phone className="w-3.5 h-3.5 text-slate-400" />
                          <span>{sup.phone}</span>
                        </div>
                        {sup.email && (
                          <div className="flex items-center gap-1.5 text-slate-500">
                            <Mail className="w-3.5 h-3.5 text-slate-400" />
                            <span className="truncate max-w-[160px]">{sup.email}</span>
                          </div>
                        )}
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      {sup.gstin ? (
                        <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-100 border border-slate-200 text-xs font-mono font-medium text-slate-700">
                          <Hash className="w-3 h-3 text-slate-400" />
                          {sup.gstin}
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400 italic">Unregistered / Not set</span>
                      )}
                    </td>

                    <td className="px-5 py-4 text-right">
                      <div className="font-semibold text-slate-900">
                        ₹{Number(sup.totalPurchases || 0).toLocaleString('en-IN')}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Paid: ₹{Number(sup.totalPaid || 0).toLocaleString('en-IN')}
                      </div>
                    </td>

                    <td className="px-5 py-4 text-right">
                      {Number(sup.totalDue || 0) > 0 ? (
                        <div>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-600 border border-rose-200">
                            ₹{Number(sup.totalDue).toLocaleString('en-IN')}
                          </span>
                          <p className="text-[10px] text-rose-500 font-medium mt-0.5">Due Payment</p>
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3" />
                          Nil Due
                        </span>
                      )}
                    </td>

                    <td className="px-5 py-4 text-center">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${
                          sup.status === 'Active'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border border-slate-200'
                        }`}
                      >
                        {sup.status === 'Active' ? 'Active' : 'Inactive'}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setViewingSupplier(sup)}
                          title="View Details & Ledger"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </button>

                        <button
                          onClick={() => handleCreatePOForSupplier(sup.id)}
                          title="Create Purchase Bill"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 transition-colors"
                        >
                          <Plus className="w-4 h-4" />
                        </button>

                        {canEdit && (
                          <button
                            onClick={() => handleOpenEdit(sup)}
                            title="Edit Supplier"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-amber-600 hover:bg-amber-50 transition-colors"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                        )}

                        {canDelete && (
                          <button
                            onClick={() => setDeletingSupplierId(sup.id)}
                            title="Delete Supplier"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ADD / EDIT SUPPLIER MODAL */}
      {isAddEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in duration-150 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    {editingSupplier ? 'Edit Supplier Profile' : 'Add New Supplier'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {editingSupplier ? 'Update vendor details and registration' : 'Record official vendor & procurement contact'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsAddEditModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Supplier / Vendor Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Hikvision India Pvt Ltd, SecureEye Distributors"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Contact Person Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Rajesh Sharma"
                    value={formData.contactPerson}
                    onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Phone / Mobile <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="e.g. +91 98765 43210"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    placeholder="e.g. sales@vendor.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    GSTIN / Tax Registration Number
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 29ABCDE1234F1Z5"
                    value={formData.gstin}
                    onChange={(e) => setFormData({ ...formData, gstin: e.target.value.toUpperCase() })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 font-mono uppercase focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Business Address / Warehouse Location
                  </label>
                  <textarea
                    rows={2}
                    placeholder="e.g. Plot 42, Electronic City Phase 1, Bengaluru, Karnataka 560100"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 resize-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Vendor Status
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as 'Active' | 'Inactive' })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  >
                    <option value="Active">Active Vendor</option>
                    <option value="Inactive">Inactive / Suspended</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Internal Notes / Credit Terms
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 30 days credit, 2% cash discount"
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsAddEditModalOpen(false)}
                  className="px-4 py-2.5 rounded-lg border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold rounded-lg shadow-sm transition-all flex items-center gap-2"
                >
                  {isSubmitting ? (
                    <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : null}
                  {editingSupplier ? 'Save Changes' : 'Register Supplier'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SUPPLIER DETAILS & LEDGER MODAL */}
      {viewingSupplier && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in duration-150 my-8 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-lg border border-blue-100">
                  {viewingSupplier.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h3 className="text-xl font-bold text-slate-900">{viewingSupplier.name}</h3>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold ${
                        viewingSupplier.status === 'Active' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {viewingSupplier.status}
                    </span>
                    {viewingSupplier.gstin && (
                      <span className="text-xs font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                        GST: {viewingSupplier.gstin}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <button
                onClick={() => setViewingSupplier(null)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-4 space-y-5">
              {/* Financial Ledger Cards */}
              <div className="grid grid-cols-3 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div className="text-center">
                  <p className="text-xs text-slate-400 font-semibold uppercase">Total Billed</p>
                  <p className="text-base font-bold text-slate-900 mt-0.5">
                    ₹{Number(viewingSupplier.totalPurchases || 0).toLocaleString('en-IN')}
                  </p>
                </div>
                <div className="text-center border-x border-slate-200">
                  <p className="text-xs text-slate-400 font-semibold uppercase">Total Paid</p>
                  <p className="text-base font-bold text-emerald-600 mt-0.5">
                    ₹{Number(viewingSupplier.totalPaid || 0).toLocaleString('en-IN')}
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-xs text-slate-400 font-semibold uppercase">Balance Due</p>
                  <p className={`text-base font-bold mt-0.5 ${Number(viewingSupplier.totalDue || 0) > 0 ? 'text-rose-600' : 'text-slate-900'}`}>
                    ₹{Number(viewingSupplier.totalDue || 0).toLocaleString('en-IN')}
                  </p>
                </div>
              </div>

              {/* Vendor Info Details */}
              <div className="space-y-2 text-sm text-slate-700 bg-white p-4 rounded-xl border border-slate-200">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Vendor Information</h4>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-slate-400 block">Contact Person:</span>
                    <span className="font-semibold text-slate-800">{viewingSupplier.contactPerson || 'N/A'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Phone Number:</span>
                    <span className="font-semibold text-slate-800">{viewingSupplier.phone}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Email Address:</span>
                    <span className="font-semibold text-slate-800">{viewingSupplier.email || 'N/A'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">GSTIN:</span>
                    <span className="font-mono font-semibold text-slate-800">{viewingSupplier.gstin || 'N/A'}</span>
                  </div>
                  <div className="col-span-2">
                    <span className="text-slate-400 block">Address:</span>
                    <span className="font-medium text-slate-800">{viewingSupplier.address || 'N/A'}</span>
                  </div>
                  {viewingSupplier.notes && (
                    <div className="col-span-2">
                      <span className="text-slate-400 block">Notes:</span>
                      <span className="text-slate-700 italic">{viewingSupplier.notes}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Purchase History Section */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Purchase Bills History ({viewingSupplierPurchases.length})
                  </h4>
                  <button
                    onClick={() => {
                      const supId = viewingSupplier.id;
                      setViewingSupplier(null);
                      handleCreatePOForSupplier(supId);
                    }}
                    className="text-xs text-blue-600 hover:text-blue-700 font-semibold flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Create New Bill
                  </button>
                </div>

                {viewingSupplierPurchases.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-6 border border-dashed border-slate-200 rounded-lg">
                    No purchase bills recorded yet for this supplier.
                  </p>
                ) : (
                  <div className="border border-slate-200 rounded-lg overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold">
                        <tr>
                          <th className="px-3 py-2">Bill #</th>
                          <th className="px-3 py-2">Date</th>
                          <th className="px-3 py-2 text-right">Amount</th>
                          <th className="px-3 py-2 text-right">Due</th>
                          <th className="px-3 py-2 text-center">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {viewingSupplierPurchases.map((p) => (
                          <tr key={p.id} className="hover:bg-slate-50">
                            <td className="px-3 py-2.5 font-semibold text-slate-800">{p.billNumber}</td>
                            <td className="px-3 py-2.5 text-slate-500">{formatAnyDate(p.purchaseDate || p.createdAt)}</td>
                            <td className="px-3 py-2.5 text-right font-semibold text-slate-900">
                              ₹{Number(p.grandTotal).toLocaleString('en-IN')}
                            </td>
                            <td className="px-3 py-2.5 text-right text-rose-600 font-semibold">
                              {Number(p.balanceDue || 0) > 0 ? `₹${Number(p.balanceDue).toLocaleString('en-IN')}` : '-'}
                            </td>
                            <td className="px-3 py-2.5 text-center">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                                  p.paymentStatus === 'Paid'
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : p.paymentStatus === 'Partially Paid'
                                    ? 'bg-amber-50 text-amber-700'
                                    : 'bg-rose-50 text-rose-700'
                                }`}
                              >
                                {p.paymentStatus}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  const sup = viewingSupplier;
                  setViewingSupplier(null);
                  handleOpenEdit(sup);
                }}
                className="px-4 py-2 border border-slate-200 text-xs font-semibold text-slate-700 rounded-lg hover:bg-slate-50 transition-colors"
              >
                Edit Profile
              </button>
              <button
                type="button"
                onClick={() => setViewingSupplier(null)}
                className="px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deletingSupplierId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in duration-150">
            <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-4">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 text-center">Remove Supplier Record?</h3>
            <p className="text-sm text-slate-500 text-center mt-2">
              Are you sure you want to delete this supplier from your vendor database? This action is recorded in audit logs.
            </p>
            <div className="mt-6 flex items-center justify-center gap-3">
              <button
                onClick={() => setDeletingSupplierId(null)}
                className="px-4 py-2.5 rounded-lg border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDelete}
                className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold rounded-lg shadow-sm transition-all"
              >
                Yes, Delete Supplier
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
