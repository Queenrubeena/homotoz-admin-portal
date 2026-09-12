import React, { useState, useMemo } from 'react';
import { useAdminData } from '../../context/AdminDataContext';
import { useAuth } from '../../context/AuthContext';
import {
  Expense,
  ExpenseCategory,
  ExpensePaymentMode,
  EXPENSE_CATEGORIES,
  EXPENSE_PAYMENT_MODES
} from '../../types';
import { formatAnyDate } from '../../utils/dateUtils';
import {
  Receipt,
  Plus,
  Search,
  Filter,
  Download,
  Calendar,
  DollarSign,
  TrendingUp,
  TrendingDown,
  FileText,
  Trash2,
  Edit2,
  Eye,
  X,
  Upload,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
  Clock,
  ArrowRight,
  PieChart,
  Layers,
  Wallet,
  Building2,
  Truck,
  ShoppingBag,
  Briefcase,
  Megaphone,
  Wrench,
  HelpCircle,
  CreditCard,
  User,
  Tag
} from 'lucide-react';

export const ExpensesPage: React.FC = () => {
  const {
    expenses,
    addExpense,
    updateExpense,
    deleteExpense,
    getProfitLossSummary,
    addToast
  } = useAdminData();

  const { currentUser, adminProfile, isSuperAdmin, hasPermission } = useAuth();

  // Permissions check
  const canCreate = isSuperAdmin || hasPermission('expenses', 'create');
  const canEdit = isSuperAdmin || hasPermission('expenses', 'edit');
  const canDelete = isSuperAdmin || hasPermission('expenses', 'delete');

  // Active Main Tab: 'ledger' | 'pnl'
  const [activeTab, setActiveTab] = useState<'ledger' | 'pnl'>('ledger');

  // Filters State
  const [dateFilterRange, setDateFilterRange] = useState<'today' | 'this_month' | 'custom'>('this_month');
  const todayStr = new Date().toISOString().split('T')[0];
  const firstDayOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];
  
  const [customStartDate, setCustomStartDate] = useState<string>(firstDayOfMonth);
  const [customEndDate, setCustomEndDate] = useState<string>(todayStr);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedPaymentMode, setSelectedPaymentMode] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Modals state
  const [isAddEditModalOpen, setIsAddEditModalOpen] = useState<boolean>(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [viewingExpense, setViewingExpense] = useState<Expense | null>(null);
  const [deletingExpenseId, setDeletingExpenseId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Form State
  const [formData, setFormData] = useState<{
    date: string;
    category: ExpenseCategory;
    amount: string;
    paymentMode: ExpensePaymentMode;
    vendorPayee: string;
    description: string;
    referenceNumber: string;
    notes: string;
  }>({
    date: todayStr,
    category: 'Technician Travel/Fuel',
    amount: '',
    paymentMode: 'Cash',
    vendorPayee: '',
    description: '',
    referenceNumber: '',
    notes: ''
  });

  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptPreviewUrl, setReceiptPreviewUrl] = useState<string>('');

  // Calculate Real-Time P&L Summary based on chosen date filters
  const pnlSummary = useMemo(() => {
    return getProfitLossSummary({
      range: dateFilterRange,
      startDate: dateFilterRange === 'custom' ? customStartDate : undefined,
      endDate: dateFilterRange === 'custom' ? customEndDate : undefined
    });
  }, [getProfitLossSummary, dateFilterRange, customStartDate, customEndDate, expenses]);

  // Filtered Expenses List for the Ledger
  const filteredExpenses = useMemo(() => {
    return expenses.filter((e) => {
      const expDate = (e.date || e.createdAt || '').split('T')[0];

      // Date filtering
      if (dateFilterRange === 'today') {
        if (expDate !== todayStr) return false;
      } else if (dateFilterRange === 'this_month') {
        const monthPrefix = todayStr.substring(0, 7);
        if (!expDate.startsWith(monthPrefix)) return false;
      } else if (dateFilterRange === 'custom') {
        if (customStartDate && expDate < customStartDate) return false;
        if (customEndDate && expDate > customEndDate) return false;
      }

      // Category filtering
      if (selectedCategory !== 'all' && e.category !== selectedCategory) {
        return false;
      }

      // Payment Mode filtering
      if (selectedPaymentMode !== 'all' && e.paymentMode !== selectedPaymentMode) {
        return false;
      }

      // Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesDesc = (e.description || '').toLowerCase().includes(q);
        const matchesVendor = (e.vendorPayee || '').toLowerCase().includes(q);
        const matchesCategory = (e.category || '').toLowerCase().includes(q);
        const matchesRef = (e.referenceNumber || '').toLowerCase().includes(q);
        const matchesCreatedBy = (e.createdByName || e.createdByEmail || '').toLowerCase().includes(q);
        const matchesId = (e.id || e.expenseId || '').toLowerCase().includes(q);
        if (!matchesDesc && !matchesVendor && !matchesCategory && !matchesRef && !matchesCreatedBy && !matchesId) {
          return false;
        }
      }

      return true;
    });
  }, [expenses, dateFilterRange, todayStr, customStartDate, customEndDate, selectedCategory, selectedPaymentMode, searchQuery]);

  const totalFilteredAmount = useMemo(() => {
    return filteredExpenses.reduce((acc, curr) => acc + Number(curr.amount || 0), 0);
  }, [filteredExpenses]);

  // Open Modal for Add
  const handleOpenAddModal = () => {
    setEditingExpense(null);
    setFormData({
      date: todayStr,
      category: 'Technician Travel/Fuel',
      amount: '',
      paymentMode: 'Cash',
      vendorPayee: '',
      description: '',
      referenceNumber: '',
      notes: ''
    });
    setReceiptFile(null);
    setReceiptPreviewUrl('');
    setIsAddEditModalOpen(true);
  };

  // Open Modal for Edit
  const handleOpenEditModal = (expense: Expense) => {
    setEditingExpense(expense);
    setFormData({
      date: expense.date || todayStr,
      category: expense.category,
      amount: String(expense.amount || ''),
      paymentMode: expense.paymentMode || 'Cash',
      vendorPayee: expense.vendorPayee || '',
      description: expense.description || '',
      referenceNumber: expense.referenceNumber || '',
      notes: expense.notes || ''
    });
    setReceiptFile(null);
    setReceiptPreviewUrl(expense.receiptUrl || '');
    setIsAddEditModalOpen(true);
  };

  // Handle Receipt File Selection
  const handleReceiptChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 8 * 1024 * 1024) {
        addToast('error', 'File Too Large', 'Please upload a receipt image under 8MB.');
        return;
      }
      setReceiptFile(file);
      const url = URL.createObjectURL(file);
      setReceiptPreviewUrl(url);
    }
  };

  // Form Submit (Create or Update)
  const handleSubmitExpense = async (e: React.FormEvent) => {
    e.preventDefault();

    const amt = parseFloat(formData.amount);
    if (isNaN(amt) || amt <= 0) {
      addToast('error', 'Invalid Amount', 'Please enter a valid expense amount greater than 0.');
      return;
    }

    if (!formData.description.trim()) {
      addToast('error', 'Description Required', 'Please provide a brief description for this expense.');
      return;
    }

    setIsSubmitting(true);
    try {
      const staffName = adminProfile?.name || currentUser?.displayName || currentUser?.email || 'Admin';
      const staffEmail = currentUser?.email || 'admin@homotoz.com';
      const staffUid = currentUser?.uid || 'admin';

      if (editingExpense) {
        await updateExpense(
          editingExpense.id,
          {
            date: formData.date,
            category: formData.category,
            amount: amt,
            paymentMode: formData.paymentMode,
            vendorPayee: formData.vendorPayee.trim(),
            description: formData.description.trim(),
            referenceNumber: formData.referenceNumber.trim(),
            notes: formData.notes.trim()
          },
          receiptFile || undefined
        );
      } else {
        await addExpense(
          {
            expenseId: '',
            date: formData.date,
            category: formData.category,
            amount: amt,
            paymentMode: formData.paymentMode,
            vendorPayee: formData.vendorPayee.trim(),
            description: formData.description.trim(),
            referenceNumber: formData.referenceNumber.trim(),
            notes: formData.notes.trim(),
            receiptUrl: '',
            receiptFileName: '',
            createdByUid: staffUid,
            createdByName: staffName,
            createdByEmail: staffEmail,
            updatedAt: new Date().toISOString()
          },
          receiptFile || undefined
        );
      }

      setIsAddEditModalOpen(false);
    } catch (err: any) {
      console.error('Error saving expense:', err);
      addToast('error', 'Failed to Save', err?.message || 'Could not save expense details.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Confirm Delete
  const handleConfirmDelete = async () => {
    if (!deletingExpenseId) return;
    try {
      await deleteExpense(deletingExpenseId);
      setDeletingExpenseId(null);
    } catch (err: any) {
      console.error('Error deleting expense:', err);
      addToast('error', 'Delete Failed', err?.message || 'Could not delete expense.');
    }
  };

  // Category Icon & Color Helper
  const getCategoryBadge = (category: ExpenseCategory) => {
    switch (category) {
      case 'Technician Travel/Fuel':
        return {
          icon: Truck,
          bg: 'bg-amber-50 text-amber-700 border-amber-200',
          dot: 'bg-amber-500'
        };
      case 'Material Purchase':
        return {
          icon: ShoppingBag,
          bg: 'bg-blue-50 text-blue-700 border-blue-200',
          dot: 'bg-blue-600'
        };
      case 'Salary':
        return {
          icon: User,
          bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          dot: 'bg-emerald-500'
        };
      case 'Office Expense':
        return {
          icon: Building2,
          bg: 'bg-indigo-50 text-indigo-700 border-indigo-200',
          dot: 'bg-indigo-500'
        };
      case 'Marketing':
        return {
          icon: Megaphone,
          bg: 'bg-purple-50 text-purple-700 border-purple-200',
          dot: 'bg-purple-500'
        };
      case 'Tools/Repair':
        return {
          icon: Wrench,
          bg: 'bg-rose-50 text-rose-700 border-rose-200',
          dot: 'bg-rose-500'
        };
      default:
        return {
          icon: Tag,
          bg: 'bg-slate-100 text-slate-700 border-slate-200',
          dot: 'bg-slate-400'
        };
    }
  };

  // Payment Mode Badge Helper
  const getPaymentModeBadge = (mode: ExpensePaymentMode) => {
    switch (mode) {
      case 'UPI':
        return 'bg-violet-50 text-violet-700 border-violet-200';
      case 'Bank Transfer':
      case 'Net Banking':
        return 'bg-cyan-50 text-cyan-700 border-cyan-200';
      case 'Card':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'Cash':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  // Export CSV Helper
  const handleExportCSV = () => {
    if (filteredExpenses.length === 0) {
      addToast('info', 'No Data', 'No expenses available to export for the selected filter.');
      return;
    }

    const headers = ['Expense ID', 'Date', 'Category', 'Amount (INR)', 'Payment Mode', 'Vendor/Payee', 'Description', 'Reference #', 'Created By', 'Created At'];
    const rows = filteredExpenses.map((e) => [
      `"${e.id}"`,
      `"${e.date}"`,
      `"${e.category}"`,
      e.amount,
      `"${e.paymentMode}"`,
      `"${(e.vendorPayee || '').replace(/"/g, '""')}"`,
      `"${(e.description || '').replace(/"/g, '""')}"`,
      `"${(e.referenceNumber || '').replace(/"/g, '""')}"`,
      `"${(e.createdByName || e.createdByEmail || '').replace(/"/g, '""')}"`,
      `"${e.createdAt}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `homotoz_expenses_${dateFilterRange}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    addToast('success', 'Export Complete', 'Expenses CSV downloaded successfully.');
  };

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 text-xs font-bold bg-blue-50 text-blue-700 rounded-md border border-blue-100 flex items-center gap-1.5">
              <Receipt className="w-3.5 h-3.5" />
              FINANCIAL ACCOUNTING
            </span>
            <span className="text-xs text-slate-500 font-medium">Real-time Ledger & P&L Engine</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Expenses & Profit/Loss Management</h1>
          <p className="text-sm text-slate-500 mt-1 max-w-2xl">
            Track business operating expenses, material purchases, technician fuel, vendor payouts, and monitor net operating profitability.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-2 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg border border-slate-300 transition-colors cursor-pointer"
            title="Download CSV report of current filtered expenses"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>

          {canCreate && (
            <button
              onClick={handleOpenAddModal}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm shadow-blue-500/20 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Record Expense
            </button>
          )}
        </div>
      </div>

      {/* Real-time Profit & Loss Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Revenue */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs hover:border-slate-300 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Revenue</span>
            <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold text-slate-900">
              ₹{pnlSummary.totalRevenue.toLocaleString('en-IN')}
            </div>
            <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
              <span className="font-medium text-emerald-600">Delivered Orders & Payments</span>
            </p>
          </div>
        </div>

        {/* Total Expenses */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs hover:border-slate-300 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Expenses</span>
            <div className="p-2 rounded-lg bg-rose-50 text-rose-600">
              <Receipt className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold text-rose-600">
              ₹{pnlSummary.totalExpenses.toLocaleString('en-IN')}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {filteredExpenses.length} transaction{filteredExpenses.length === 1 ? '' : 's'} recorded
            </p>
          </div>
        </div>

        {/* Material Cost */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs hover:border-slate-300 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Material Cost</span>
            <div className="p-2 rounded-lg bg-blue-50 text-blue-600">
              <ShoppingBag className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold text-blue-700">
              ₹{pnlSummary.materialCost.toLocaleString('en-IN')}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {pnlSummary.totalExpenses > 0
                ? `${Math.round((pnlSummary.materialCost / pnlSummary.totalExpenses) * 100)}% of total expenses`
                : 'Direct hardware purchases'}
            </p>
          </div>
        </div>

        {/* Net Profit */}
        <div className={`p-5 rounded-xl border shadow-xs transition-colors ${
          pnlSummary.netProfit >= 0
            ? 'bg-gradient-to-br from-emerald-500/10 via-emerald-500/5 to-white border-emerald-200'
            : 'bg-gradient-to-br from-rose-500/10 via-rose-500/5 to-white border-rose-200'
        }`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700 uppercase tracking-wider">Net Profit</span>
            <div className={`p-2 rounded-lg ${
              pnlSummary.netProfit >= 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
            }`}>
              {pnlSummary.netProfit >= 0 ? <TrendingUp className="w-5 h-5" /> : <TrendingDown className="w-5 h-5" />}
            </div>
          </div>
          <div className="mt-3">
            <div className={`text-2xl font-bold ${
              pnlSummary.netProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'
            }`}>
              {pnlSummary.netProfit < 0 ? '-' : ''}₹{Math.abs(pnlSummary.netProfit).toLocaleString('en-IN')}
            </div>
            <div className="mt-1 flex items-center gap-1.5">
              <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                pnlSummary.netProfit >= 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
              }`}>
                {pnlSummary.profitMarginPercent.toFixed(1)}% Margin
              </span>
              <span className="text-[11px] text-slate-500 font-mono">Revenue - Expenses</span>
            </div>
          </div>
        </div>
      </div>

      {/* Controls & Filter Bar */}
      <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs space-y-3">
        {/* Row 1: Main Tabs & Date Range Selector */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Main View Tabs */}
          <div className="flex items-center p-1 bg-slate-100 rounded-lg shrink-0">
            <button
              onClick={() => setActiveTab('ledger')}
              className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                activeTab === 'ledger'
                  ? 'bg-white text-blue-600 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Receipt className="w-3.5 h-3.5" />
              Expenses Ledger ({filteredExpenses.length})
            </button>
            <button
              onClick={() => setActiveTab('pnl')}
              className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                activeTab === 'pnl'
                  ? 'bg-white text-blue-600 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <PieChart className="w-3.5 h-3.5" />
              P&L Statement & Analytics
            </button>
          </div>

          {/* Date Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center bg-slate-100 p-1 rounded-lg">
              <button
                onClick={() => setDateFilterRange('today')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  dateFilterRange === 'today'
                    ? 'bg-white text-slate-900 shadow-xs font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Today
              </button>
              <button
                onClick={() => setDateFilterRange('this_month')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  dateFilterRange === 'this_month'
                    ? 'bg-white text-slate-900 shadow-xs font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                This Month
              </button>
              <button
                onClick={() => setDateFilterRange('custom')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  dateFilterRange === 'custom'
                    ? 'bg-white text-slate-900 shadow-xs font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Custom Range
              </button>
            </div>

            {dateFilterRange === 'custom' && (
              <div className="flex items-center gap-1.5 bg-slate-50 p-1 rounded-lg border border-slate-200">
                <input
                  type="date"
                  value={customStartDate}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                  className="px-2 py-1 text-xs bg-white border border-slate-200 rounded text-slate-700"
                />
                <span className="text-xs text-slate-400">to</span>
                <input
                  type="date"
                  value={customEndDate}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                  className="px-2 py-1 text-xs bg-white border border-slate-200 rounded text-slate-700"
                />
              </div>
            )}
          </div>
        </div>

        {/* Row 2: Search, Category, and Payment Mode Dropdowns */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 pt-2 border-t border-slate-100">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search vendor, description, reference #, or creator..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-8 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="md:col-span-4">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full py-2 px-3 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
            >
              <option value="all">All Categories ({EXPENSE_CATEGORIES.length})</option>
              {EXPENSE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={selectedPaymentMode}
              onChange={(e) => setSelectedPaymentMode(e.target.value)}
              className="w-full py-2 px-3 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
            >
              <option value="all">All Payment Modes</option>
              {EXPENSE_PAYMENT_MODES.map((mode) => (
                <option key={mode} value={mode}>
                  {mode}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Main Tab 1: Expenses Ledger Table */}
      {activeTab === 'ledger' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 bg-slate-50/70">
            <div>
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Receipt className="w-4 h-4 text-blue-600" />
                Expenses Ledger Records
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Showing {filteredExpenses.length} of {expenses.length} total recorded outflow transactions
              </p>
            </div>
            <div className="text-xs font-semibold px-3 py-1 rounded-lg bg-blue-50 text-blue-800 border border-blue-100">
              Total Filtered Outflow: <span className="font-bold">₹{totalFilteredAmount.toLocaleString('en-IN')}</span>
            </div>
          </div>

          {filteredExpenses.length === 0 ? (
            <div className="p-12 text-center">
              <div className="w-14 h-14 mx-auto rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mb-3">
                <Receipt className="w-7 h-7" />
              </div>
              <h3 className="text-sm font-bold text-slate-900">No Expenses Found</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                {searchQuery || selectedCategory !== 'all' || selectedPaymentMode !== 'all'
                  ? 'No expense entries match your current search and filter criteria.'
                  : 'No expenses have been recorded for this time period yet.'}
              </p>
              {canCreate && (
                <button
                  onClick={handleOpenAddModal}
                  className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Record First Expense
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100/70 text-slate-600 font-semibold border-b border-slate-200">
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Vendor / Payee</th>
                    <th className="py-3 px-4">Description</th>
                    <th className="py-3 px-4">Payment Mode</th>
                    <th className="py-3 px-4">Receipt</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                    <th className="py-3 px-4">Recorded By</th>
                    <th className="py-3 px-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {filteredExpenses.map((expense) => {
                    const badge = getCategoryBadge(expense.category);
                    const CategoryIcon = badge.icon;
                    const modeBadge = getPaymentModeBadge(expense.paymentMode);

                    return (
                      <tr
                        key={expense.id}
                        className="hover:bg-slate-50/80 transition-colors group"
                      >
                        {/* Date */}
                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="font-semibold text-slate-900">{formatAnyDate(expense.date)}</div>
                          <div className="text-[10px] text-slate-400 font-mono">{expense.id}</div>
                        </td>

                        {/* Category */}
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium border ${badge.bg}`}>
                            <CategoryIcon className="w-3.5 h-3.5" />
                            {expense.category}
                          </span>
                        </td>

                        {/* Vendor / Payee */}
                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="font-semibold text-slate-900">
                            {expense.vendorPayee || '—'}
                          </div>
                          {expense.referenceNumber && (
                            <div className="text-[10px] text-slate-400">
                              Ref: {expense.referenceNumber}
                            </div>
                          )}
                        </td>

                        {/* Description */}
                        <td className="py-3 px-4 max-w-xs">
                          <div className="text-slate-800 line-clamp-2" title={expense.description}>
                            {expense.description}
                          </div>
                          {expense.notes && (
                            <div className="text-[10px] text-slate-400 line-clamp-1 italic mt-0.5">
                              {expense.notes}
                            </div>
                          )}
                        </td>

                        {/* Payment Mode */}
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border ${modeBadge}`}>
                            {expense.paymentMode}
                          </span>
                        </td>

                        {/* Receipt Thumbnail */}
                        <td className="py-3 px-4 whitespace-nowrap">
                          {expense.receiptUrl ? (
                            <button
                              onClick={() => setViewingExpense(expense)}
                              className="group/img relative w-9 h-9 rounded-md border border-slate-200 overflow-hidden bg-slate-100 flex items-center justify-center hover:ring-2 hover:ring-blue-500 transition-all cursor-pointer"
                              title="Click to view full receipt"
                            >
                              <img
                                src={expense.receiptUrl}
                                alt="Receipt"
                                className="w-full h-full object-cover"
                                referrerPolicy="no-referrer"
                              />
                              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/img:opacity-100 flex items-center justify-center text-white transition-opacity">
                                <Eye className="w-3.5 h-3.5" />
                              </div>
                            </button>
                          ) : (
                            <span className="text-[11px] text-slate-400 italic">No receipt</span>
                          )}
                        </td>

                        {/* Amount */}
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <span className="font-bold text-slate-900 text-sm">
                            ₹{Number(expense.amount || 0).toLocaleString('en-IN')}
                          </span>
                        </td>

                        {/* Recorded By */}
                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="font-medium text-slate-800 flex items-center gap-1">
                            <User className="w-3 h-3 text-slate-400" />
                            {expense.createdByName || expense.createdByEmail || 'Admin'}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {formatAnyDate(expense.createdAt)}
                          </div>
                        </td>

                        {/* Actions */}
                        <td className="py-3 px-4 text-center whitespace-nowrap">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => setViewingExpense(expense)}
                              className="p-1.5 rounded-md text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                              title="View full expense details"
                            >
                              <Eye className="w-4 h-4" />
                            </button>

                            {canEdit && (
                              <button
                                onClick={() => handleOpenEditModal(expense)}
                                className="p-1.5 rounded-md text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer"
                                title="Edit this expense"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                            )}

                            {canDelete && (
                              <button
                                onClick={() => setDeletingExpenseId(expense.id)}
                                className="p-1.5 rounded-md text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                                title="Delete expense"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Main Tab 2: Profit & Loss Statement & Analytics */}
      {activeTab === 'pnl' && (
        <div className="space-y-6">
          {/* P&L Statement Card */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-5 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <PieChart className="w-4 h-4 text-blue-600" />
                  Profit & Loss Statement (Operating Summary)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Financial reconciliation of revenue inflows and categorized outflow lines
                </p>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 rounded bg-slate-200/70 text-slate-700 capitalize">
                Period: {dateFilterRange === 'this_month' ? 'This Month' : dateFilterRange === 'today' ? 'Today' : 'Custom Range'}
              </span>
            </div>

            <div className="p-5 space-y-4">
              {/* Statement Lines Table */}
              <div className="rounded-lg border border-slate-200 overflow-hidden">
                <table className="w-full text-xs">
                  <thead className="bg-slate-100/70 text-slate-700 font-semibold border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-4 text-left">Statement Line Item</th>
                      <th className="py-2.5 px-4 text-left">Details / Scope</th>
                      <th className="py-2.5 px-4 text-right">Amount (INR)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {/* Gross Revenue */}
                    <tr className="bg-emerald-50/30">
                      <td className="py-3 px-4 font-bold text-slate-900 flex items-center gap-2">
                        <TrendingUp className="w-4 h-4 text-emerald-600" />
                        1. Total Revenue Inflows
                      </td>
                      <td className="py-3 px-4 text-slate-500">
                        Product sales, installation service charges, advance and final receipts
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-emerald-700 text-sm">
                        ₹{pnlSummary.totalRevenue.toLocaleString('en-IN')}
                      </td>
                    </tr>

                    {/* Material Cost (COGS) */}
                    <tr className="bg-blue-50/20">
                      <td className="py-3 px-4 font-semibold text-slate-800 pl-8 flex items-center gap-2">
                        <ShoppingBag className="w-3.5 h-3.5 text-blue-600" />
                        Less: Material & Hardware Purchase Costs
                      </td>
                      <td className="py-3 px-4 text-slate-500">
                        CCTV cameras, smart locks, gate motors, wiring, accessories procurement
                      </td>
                      <td className="py-3 px-4 text-right font-semibold text-blue-700">
                        (₹{pnlSummary.materialCost.toLocaleString('en-IN')})
                      </td>
                    </tr>

                    {/* Gross Profit Margin */}
                    <tr className="bg-slate-100/50 font-bold">
                      <td className="py-2.5 px-4 text-slate-900">
                        Gross Margin (Revenue - Material Cost)
                      </td>
                      <td className="py-2.5 px-4 text-slate-500 font-normal">
                        Direct margin before operational overheads
                      </td>
                      <td className="py-2.5 px-4 text-right text-slate-900">
                        ₹{(pnlSummary.totalRevenue - pnlSummary.materialCost).toLocaleString('en-IN')}
                      </td>
                    </tr>

                    {/* Operating Overheads Breakdown */}
                    {EXPENSE_CATEGORIES.filter((c) => c !== 'Material Purchase').map((cat) => {
                      const amt = pnlSummary.expensesByCategory[cat] || 0;
                      const badge = getCategoryBadge(cat);
                      const Icon = badge.icon;
                      return (
                        <tr key={cat} className="hover:bg-slate-50/60">
                          <td className="py-2.5 px-4 text-slate-700 pl-8 flex items-center gap-2">
                            <Icon className="w-3.5 h-3.5 text-slate-400" />
                            Less: {cat}
                          </td>
                          <td className="py-2.5 px-4 text-slate-400 italic">
                            Operating outflow
                          </td>
                          <td className="py-2.5 px-4 text-right text-slate-700 font-medium">
                            (₹{amt.toLocaleString('en-IN')})
                          </td>
                        </tr>
                      );
                    })}

                    {/* Total Operating Expenses */}
                    <tr className="bg-rose-50/30">
                      <td className="py-3 px-4 font-bold text-slate-900 flex items-center gap-2">
                        <Receipt className="w-4 h-4 text-rose-600" />
                        2. Total Operating Expenses (All Categories)
                      </td>
                      <td className="py-3 px-4 text-slate-500">
                        Combined materials, fuel, salaries, office, marketing, and repairs
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-rose-600 text-sm">
                        ₹{pnlSummary.totalExpenses.toLocaleString('en-IN')}
                      </td>
                    </tr>

                    {/* Net Profit Summary */}
                    <tr className={`${
                      pnlSummary.netProfit >= 0 ? 'bg-emerald-500/10' : 'bg-rose-500/10'
                    } font-bold text-sm`}>
                      <td className="py-3.5 px-4 text-slate-900 flex items-center gap-2">
                        {pnlSummary.netProfit >= 0 ? (
                          <TrendingUp className="w-5 h-5 text-emerald-600" />
                        ) : (
                          <TrendingDown className="w-5 h-5 text-rose-600" />
                        )}
                        3. Net Profit (Revenue - Total Expenses)
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 font-semibold">
                        Net Operating Margin: {pnlSummary.profitMarginPercent.toFixed(1)}%
                      </td>
                      <td className={`py-3.5 px-4 text-right ${
                        pnlSummary.netProfit >= 0 ? 'text-emerald-700 text-base' : 'text-rose-700 text-base'
                      }`}>
                        {pnlSummary.netProfit < 0 ? '-' : ''}₹{Math.abs(pnlSummary.netProfit).toLocaleString('en-IN')}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Expenses Breakdown by Category & Payment Mode */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Category Breakdown Progress */}
            <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 mb-4">
                <Tag className="w-4 h-4 text-blue-600" />
                Expenses Distribution by Category
              </h3>
              <div className="space-y-3.5">
                {EXPENSE_CATEGORIES.map((cat) => {
                  const amt = pnlSummary.expensesByCategory[cat] || 0;
                  const percent = pnlSummary.totalExpenses > 0 ? (amt / pnlSummary.totalExpenses) * 100 : 0;
                  const badge = getCategoryBadge(cat);
                  const Icon = badge.icon;

                  return (
                    <div key={cat} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                          <Icon className="w-3.5 h-3.5 text-slate-500" />
                          {cat}
                        </span>
                        <span className="font-bold text-slate-900">
                          ₹{amt.toLocaleString('en-IN')}{' '}
                          <span className="text-[11px] font-normal text-slate-400">({percent.toFixed(1)}%)</span>
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${badge.dot}`}
                          style={{ width: `${Math.min(100, Math.max(0, percent))}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Payment Mode Breakdown */}
            <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 mb-4">
                <Wallet className="w-4 h-4 text-blue-600" />
                Expenses by Payment Channel
              </h3>
              <div className="space-y-3.5">
                {EXPENSE_PAYMENT_MODES.map((mode) => {
                  const amt = pnlSummary.expensesByPaymentMode[mode] || 0;
                  const percent = pnlSummary.totalExpenses > 0 ? (amt / pnlSummary.totalExpenses) * 100 : 0;

                  return (
                    <div key={mode} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                          <CreditCard className="w-3.5 h-3.5 text-slate-500" />
                          {mode}
                        </span>
                        <span className="font-bold text-slate-900">
                          ₹{amt.toLocaleString('en-IN')}{' '}
                          <span className="text-[11px] font-normal text-slate-400">({percent.toFixed(1)}%)</span>
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-blue-600"
                          style={{ width: `${Math.min(100, Math.max(0, percent))}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Record / Edit Expense */}
      {isAddEditModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-xl my-8 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Receipt className="w-5 h-5 text-blue-600" />
                  {editingExpense ? 'Edit Expense Record' : 'Record Business Expense'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {editingExpense ? `Editing ${editingExpense.id}` : 'Log an operating outflow with real-time audit trail'}
                </p>
              </div>
              <button
                onClick={() => setIsAddEditModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form Body */}
            <form onSubmit={handleSubmitExpense} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Date */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Expense Date <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                  />
                </div>

                {/* Amount */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Amount (INR ₹) <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500">₹</span>
                    <input
                      type="number"
                      required
                      min="0.01"
                      step="any"
                      placeholder="0.00"
                      value={formData.amount}
                      onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                      className="w-full pl-7 pr-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Category */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Expense Category <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value as ExpenseCategory })}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                  >
                    {EXPENSE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Payment Mode */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Payment Mode <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={formData.paymentMode}
                    onChange={(e) => setFormData({ ...formData, paymentMode: e.target.value as ExpensePaymentMode })}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                  >
                    {EXPENSE_PAYMENT_MODES.map((mode) => (
                      <option key={mode} value={mode}>
                        {mode}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Vendor / Payee & Reference # */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Vendor / Payee Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., Bharat Petroleum, Hardware Depot, Ramesh"
                    value={formData.vendorPayee}
                    onChange={(e) => setFormData({ ...formData, vendorPayee: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Reference # / Invoice # / UPI Ref
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., INV-9842, UPI/592038102"
                    value={formData.referenceNumber}
                    onChange={(e) => setFormData({ ...formData, referenceNumber: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Description / Purpose <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Petrol for site visit to Baner, 4-core cable coil 100m"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                />
              </div>

              {/* Receipt Image Upload */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Receipt Image Upload (Optional)
                </label>
                <div className="flex items-start gap-3">
                  <div className="flex-1">
                    <label className="flex flex-col items-center justify-center p-3 border-2 border-dashed border-slate-300 rounded-lg hover:border-blue-500 bg-slate-50 hover:bg-blue-50/40 cursor-pointer transition-colors">
                      <Upload className="w-5 h-5 text-slate-400 mb-1" />
                      <span className="text-xs font-medium text-slate-600">
                        {receiptFile ? receiptFile.name : 'Upload bill / invoice receipt'}
                      </span>
                      <span className="text-[10px] text-slate-400">JPG, PNG, WebP up to 8MB</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleReceiptChange}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {receiptPreviewUrl && (
                    <div className="relative w-16 h-16 rounded-lg border border-slate-200 overflow-hidden bg-slate-100 shrink-0">
                      <img
                        src={receiptPreviewUrl}
                        alt="Receipt preview"
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setReceiptFile(null);
                          setReceiptPreviewUrl('');
                        }}
                        className="absolute top-0.5 right-0.5 p-0.5 bg-rose-600 text-white rounded-full hover:bg-rose-700"
                        title="Remove image"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Internal Notes */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Internal Remarks / Notes
                </label>
                <textarea
                  rows={2}
                  placeholder="Optional notes or manager approval reference"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                />
              </div>

              {/* Creator Info Stamp */}
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between text-[11px] text-slate-600">
                <span className="flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-slate-400" />
                  Recording as: <span className="font-semibold text-slate-800">{adminProfile?.name || currentUser?.displayName || currentUser?.email || 'Admin'}</span>
                </span>
                <span className="text-slate-400 font-mono">
                  {currentUser?.email}
                </span>
              </div>

              {/* Modal Actions */}
              <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddEditModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex items-center gap-2 px-5 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      {editingExpense ? 'Save Changes' : 'Record Expense'}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: View Expense Details & Full Receipt */}
      {viewingExpense && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-lg my-8 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-md bg-blue-100 text-blue-700">
                  <Receipt className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Expense Details</h3>
                  <p className="text-xs text-slate-500 font-mono">{viewingExpense.id}</p>
                </div>
              </div>
              <button
                onClick={() => setViewingExpense(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              {/* Top Banner with Amount */}
              <div className="p-4 rounded-xl bg-slate-900 text-white flex items-center justify-between">
                <div>
                  <span className="text-xs text-slate-400 uppercase tracking-wider">Outflow Amount</span>
                  <div className="text-2xl font-bold text-white mt-0.5">
                    ₹{Number(viewingExpense.amount || 0).toLocaleString('en-IN')}
                  </div>
                </div>
                <div className="text-right">
                  <span className="inline-block px-2.5 py-1 rounded-md text-[11px] font-semibold bg-white/10 text-white border border-white/20">
                    {viewingExpense.category}
                  </span>
                  <p className="text-[11px] text-slate-400 mt-1">Paid via {viewingExpense.paymentMode}</p>
                </div>
              </div>

              {/* Data Grid */}
              <div className="grid grid-cols-2 gap-3 p-3.5 bg-slate-50 rounded-lg border border-slate-200">
                <div>
                  <span className="text-slate-400 text-[11px]">Expense Date</span>
                  <p className="font-semibold text-slate-800 mt-0.5">{formatAnyDate(viewingExpense.date)}</p>
                </div>
                <div>
                  <span className="text-slate-400 text-[11px]">Vendor / Payee</span>
                  <p className="font-semibold text-slate-800 mt-0.5">{viewingExpense.vendorPayee || '—'}</p>
                </div>
                <div>
                  <span className="text-slate-400 text-[11px]">Reference / Invoice #</span>
                  <p className="font-semibold text-slate-800 mt-0.5">{viewingExpense.referenceNumber || '—'}</p>
                </div>
                <div>
                  <span className="text-slate-400 text-[11px]">Created By</span>
                  <p className="font-semibold text-slate-800 mt-0.5">{viewingExpense.createdByName || viewingExpense.createdByEmail || 'Admin'}</p>
                </div>
              </div>

              {/* Description */}
              <div>
                <span className="text-slate-500 font-semibold">Description</span>
                <p className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-slate-800 mt-1">
                  {viewingExpense.description}
                </p>
              </div>

              {viewingExpense.notes && (
                <div>
                  <span className="text-slate-500 font-semibold">Remarks & Notes</span>
                  <p className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-slate-600 mt-1 italic">
                    {viewingExpense.notes}
                  </p>
                </div>
              )}

              {/* Receipt Image */}
              {viewingExpense.receiptUrl ? (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-slate-500 font-semibold">Attached Bill / Receipt</span>
                    <a
                      href={viewingExpense.receiptUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-blue-600 hover:underline font-medium text-[11px]"
                    >
                      Open Full Size
                    </a>
                  </div>
                  <div className="rounded-lg border border-slate-200 overflow-hidden bg-slate-100 max-h-64 flex items-center justify-center">
                    <img
                      src={viewingExpense.receiptUrl}
                      alt="Receipt attached"
                      className="w-full max-h-64 object-contain"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                </div>
              ) : (
                <div className="p-3 rounded-lg bg-slate-50 border border-dashed border-slate-200 text-center text-slate-400 italic">
                  No receipt image attached to this record
                </div>
              )}

              {/* Timestamp & Audit metadata */}
              <div className="pt-2 border-t border-slate-100 text-[10px] text-slate-400 flex items-center justify-between">
                <span>Recorded: {formatAnyDate(viewingExpense.createdAt)}</span>
                <span>Updated: {formatAnyDate(viewingExpense.updatedAt)}</span>
              </div>
            </div>

            <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-end">
              <button
                onClick={() => setViewingExpense(null)}
                className="px-4 py-1.5 bg-slate-800 text-white rounded-lg text-xs font-semibold hover:bg-slate-900 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Delete Confirmation */}
      {deletingExpenseId && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-sm p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div className="text-center">
              <h3 className="text-base font-bold text-slate-900">Delete Expense Record?</h3>
              <p className="text-xs text-slate-500 mt-1">
                Are you sure you want to delete expense <span className="font-mono font-semibold text-slate-700">{deletingExpenseId}</span>? This action will be permanently recorded in backend audit logs.
              </p>
            </div>

            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                onClick={() => setDeletingExpenseId(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDelete}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors cursor-pointer"
              >
                Delete Record
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
