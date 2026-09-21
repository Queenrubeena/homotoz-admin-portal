import React, { useState, useMemo } from 'react';
import { useAdminData } from '../../context/AdminDataContext';
import { useAuth } from '../../context/AuthContext';
import { Purchase, PurchaseItem, Supplier, Product } from '../../types';
import { formatAnyDate } from '../../utils/dateUtils';
import {
  ShoppingCart,
  Plus,
  Search,
  Filter,
  Calendar,
  Building2,
  FileText,
  DollarSign,
  Edit2,
  Trash2,
  Eye,
  CheckCircle2,
  AlertCircle,
  Clock,
  Upload,
  Image as ImageIcon,
  Download,
  X,
  Printer,
  ChevronRight,
  CreditCard,
  Hash,
  Package,
  Layers,
  ArrowRight
} from 'lucide-react';

interface PurchasesPageProps {
  initialSupplierId?: string;
  isCreateModalOpenFromOutside?: boolean;
  onCloseCreateModalOutside?: () => void;
}

export const PurchasesPage: React.FC<PurchasesPageProps> = ({
  initialSupplierId,
  isCreateModalOpenFromOutside,
  onCloseCreateModalOutside
}) => {
  const {
    purchases,
    suppliers,
    products,
    createPurchase,
    updatePurchase,
    deletePurchase,
    addToast
  } = useAdminData();

  const { isSuperAdmin, hasPermission } = useAuth();

  // Permissions
  const canCreate = isSuperAdmin || hasPermission('purchases', 'create');
  const canEdit = isSuperAdmin || hasPermission('purchases', 'edit');
  const canDelete = isSuperAdmin || hasPermission('purchases', 'delete');

  // Filters State
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Paid' | 'Partially Paid' | 'Due'>('ALL');
  const [supplierFilter, setSupplierFilter] = useState<string>(initialSupplierId || 'ALL');
  const [dateFilterRange, setDateFilterRange] = useState<'all' | 'today' | 'this_month' | 'custom'>('this_month');

  const todayStr = new Date().toISOString().split('T')[0];
  const firstDayOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];
  const [customStartDate, setCustomStartDate] = useState(firstDayOfMonth);
  const [customEndDate, setCustomEndDate] = useState(todayStr);

  // Modals state
  const [isAddEditModalOpen, setIsAddEditModalOpen] = useState(isCreateModalOpenFromOutside || false);
  const [editingPurchase, setEditingPurchase] = useState<Purchase | null>(null);
  const [viewingPurchase, setViewingPurchase] = useState<Purchase | null>(null);
  const [deletingPurchaseId, setDeletingPurchaseId] = useState<string | null>(null);
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form State
  const [supplierId, setSupplierId] = useState<string>(initialSupplierId || (suppliers[0]?.id || ''));
  const [billNumber, setBillNumber] = useState<string>('');
  const [purchaseDate, setPurchaseDate] = useState<string>(todayStr);
  const [items, setItems] = useState<
    Array<{
      productId: string;
      productName: string;
      sku: string;
      quantity: number;
      purchasePrice: number;
      sellingPrice: number;
      gstRate: number;
      discount: number;
      total: number;
    }>
  >([]);
  const [amountPaid, setAmountPaid] = useState<string>('0');
  const [paymentMode, setPaymentMode] = useState<'Bank Transfer' | 'UPI' | 'Cash' | 'Cheque' | 'Card'>('Bank Transfer');
  const [referenceNumber, setReferenceNumber] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [invoiceFile, setInvoiceFile] = useState<File | null>(null);
  const [invoiceFilePreview, setInvoiceFilePreview] = useState<string | null>(null);

  // Filter purchases
  const filteredPurchases = useMemo(() => {
    const currentMonthPrefix = todayStr.substring(0, 7);

    return purchases.filter((p) => {
      // Search
      const query = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !query ||
        (p.billNumber ? p.billNumber.toLowerCase().includes(query) : false) ||
        (p.supplierName ? p.supplierName.toLowerCase().includes(query) : false) ||
        (p.items || []).some((item) => (item.productName ? item.productName.toLowerCase().includes(query) : false) || (item.sku ? item.sku.toLowerCase().includes(query) : false)) ||
        (p.notes || '').toLowerCase().includes(query);

      // Status
      const matchesStatus = statusFilter === 'ALL' || p.paymentStatus === statusFilter;

      // Supplier
      const matchesSupplier = supplierFilter === 'ALL' || p.supplierId === supplierFilter;

      // Date Range
      const cleanDate = (p.purchaseDate || p.createdAt || '').split('T')[0];
      let matchesDate = true;
      if (dateFilterRange === 'today') {
        matchesDate = cleanDate === todayStr;
      } else if (dateFilterRange === 'this_month') {
        matchesDate = cleanDate.startsWith(currentMonthPrefix);
      } else if (dateFilterRange === 'custom') {
        if (customStartDate && cleanDate < customStartDate) matchesDate = false;
        if (customEndDate && cleanDate > customEndDate) matchesDate = false;
      }

      return matchesSearch && matchesStatus && matchesSupplier && matchesDate;
    });
  }, [purchases, searchQuery, statusFilter, supplierFilter, dateFilterRange, customStartDate, customEndDate, todayStr]);

  // Financial aggregates
  const totalPurchasesAmount = useMemo(() => {
    return filteredPurchases.reduce((sum, p) => sum + Number(p.grandTotal || 0), 0);
  }, [filteredPurchases]);

  const totalPaidAmount = useMemo(() => {
    return filteredPurchases.reduce((sum, p) => sum + Number(p.amountPaid || 0), 0);
  }, [filteredPurchases]);

  const totalDueAmount = useMemo(() => {
    return filteredPurchases.reduce((sum, p) => sum + Number(p.balanceDue || 0), 0);
  }, [filteredPurchases]);

  const dueBillsCount = useMemo(() => {
    return filteredPurchases.filter((p) => Number(p.balanceDue || 0) > 0).length;
  }, [filteredPurchases]);

  // Form item calculation helper
  const calculateItemTotal = (qty: number, price: number, gstRate: number, discount: number) => {
    const discountedPrice = Math.max(0, qty * price - discount);
    const taxAmount = (discountedPrice * gstRate) / 100;
    return Math.round(discountedPrice + taxAmount);
  };

  // Form Subtotal, Tax, and Grand Total
  const formCalculations = useMemo(() => {
    let subtotal = 0;
    let taxTotal = 0;
    let discountTotal = 0;
    let grandTotal = 0;

    items.forEach((item) => {
      const lineBase = item.quantity * item.purchasePrice;
      const lineDiscount = item.discount || 0;
      const lineAfterDiscount = Math.max(0, lineBase - lineDiscount);
      const lineTax = (lineAfterDiscount * (item.gstRate || 0)) / 100;

      subtotal += lineBase;
      discountTotal += lineDiscount;
      taxTotal += lineTax;
      grandTotal += lineAfterDiscount + lineTax;
    });

    const parsedPaid = Number(amountPaid || 0);
    const balanceDue = Math.max(0, grandTotal - parsedPaid);

    return {
      subtotal: Math.round(subtotal),
      taxTotal: Math.round(taxTotal),
      discountTotal: Math.round(discountTotal),
      grandTotal: Math.round(grandTotal),
      balanceDue: Math.round(balanceDue)
    };
  }, [items, amountPaid]);

  // Open Add Modal
  const handleOpenAdd = () => {
    setEditingPurchase(null);
    setSupplierId(initialSupplierId || (suppliers[0]?.id || ''));
    setBillNumber(`BILL-${Date.now().toString().slice(-6)}`);
    setPurchaseDate(todayStr);
    setAmountPaid('0');
    setPaymentMode('Bank Transfer');
    setReferenceNumber('');
    setNotes('');
    setInvoiceFile(null);
    setInvoiceFilePreview(null);

    // Initial empty item row if products exist
    if (products.length > 0) {
      const firstProd = products[0];
      const initialPrice = Number(firstProd.purchasePrice || firstProd.basePrice || firstProd.price || 0);
      const initialGst = Number(firstProd.gstRate || 18);
      setItems([
        {
          productId: firstProd.productId || firstProd.id,
          productName: firstProd.name,
          sku: firstProd.sku || '',
          quantity: 1,
          purchasePrice: initialPrice,
          sellingPrice: Number(firstProd.sellingPrice || firstProd.price || 0),
          gstRate: initialGst,
          discount: 0,
          total: calculateItemTotal(1, initialPrice, initialGst, 0)
        }
      ]);
    } else {
      setItems([]);
    }

    setIsAddEditModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (purchase: Purchase) => {
    setEditingPurchase(purchase);
    setSupplierId(purchase.supplierId || '');
    setBillNumber(purchase.billNumber || '');
    setPurchaseDate(purchase.purchaseDate || todayStr);
    setAmountPaid(String(purchase.amountPaid || 0));
    setPaymentMode(purchase.paymentMode || 'Bank Transfer');
    setReferenceNumber(purchase.referenceNumber || '');
    setNotes(purchase.notes || '');
    setInvoiceFile(null);
    setInvoiceFilePreview(purchase.invoiceUrl || null);

    setItems(
      (purchase.items || []).map((item) => ({
        productId: item.productId,
        productName: item.productName,
        sku: item.sku || '',
        quantity: item.quantity,
        purchasePrice: item.purchasePrice,
        sellingPrice: item.sellingPrice || 0,
        gstRate: item.gstRate || 18,
        discount: item.discount || 0,
        total: item.total || calculateItemTotal(item.quantity, item.purchasePrice, item.gstRate || 18, item.discount || 0)
      }))
    );

    setIsAddEditModalOpen(true);
  };

  // Add Item to Form
  const handleAddItemRow = () => {
    if (products.length === 0) {
      addToast('warning', 'No Products in Catalog', 'Please add products to your catalog first.');
      return;
    }
    const defaultProd = products[0];
    const initialPrice = Number(defaultProd.purchasePrice || defaultProd.basePrice || defaultProd.price || 0);
    const initialGst = Number(defaultProd.gstRate || 18);

    setItems([
      ...items,
      {
        productId: defaultProd.productId || defaultProd.id,
        productName: defaultProd.name,
        sku: defaultProd.sku || '',
        quantity: 1,
        purchasePrice: initialPrice,
        sellingPrice: Number(defaultProd.sellingPrice || defaultProd.price || 0),
        gstRate: initialGst,
        discount: 0,
        total: calculateItemTotal(1, initialPrice, initialGst, 0)
      }
    ]);
  };

  const handleUpdateItemRow = (index: number, updates: Partial<typeof items[0]>) => {
    setItems((prev) => {
      const next = [...prev];
      const target = { ...next[index], ...updates };

      // If product changed, update name, sku, purchase price
      if (updates.productId) {
        const prod = products.find((p) => p.id === updates.productId || p.productId === updates.productId);
        if (prod) {
          target.productName = prod.name;
          target.sku = prod.sku || '';
          target.purchasePrice = Number(prod.purchasePrice || prod.basePrice || prod.price || target.purchasePrice);
          target.sellingPrice = Number(prod.sellingPrice || prod.price || target.sellingPrice);
          target.gstRate = Number(prod.gstRate || 18);
        }
      }

      target.total = calculateItemTotal(
        Number(target.quantity || 1),
        Number(target.purchasePrice || 0),
        Number(target.gstRate || 0),
        Number(target.discount || 0)
      );

      next[index] = target;
      return next;
    });
  };

  const handleRemoveItemRow = (index: number) => {
    setItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  // Image Upload Handler
  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setInvoiceFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setInvoiceFilePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Submit Purchase Form
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplierId) {
      addToast('error', 'Validation Error', 'Please select a supplier.');
      return;
    }
    if (!billNumber.trim()) {
      addToast('error', 'Validation Error', 'Bill / PO number is required.');
      return;
    }
    if (items.length === 0) {
      addToast('error', 'Validation Error', 'Please add at least one item to this purchase bill.');
      return;
    }

    const selectedSupplier = suppliers.find((s) => s.id === supplierId || s.supplierId === supplierId);
    const supplierName = selectedSupplier?.name || 'Unknown Supplier';

    setIsSubmitting(true);
    try {
      const formattedItems: PurchaseItem[] = items.map((item) => ({
        productId: item.productId,
        productName: item.productName,
        sku: item.sku,
        quantity: Number(item.quantity),
        purchasePrice: Number(item.purchasePrice),
        sellingPrice: Number(item.sellingPrice),
        gstRate: Number(item.gstRate),
        discount: Number(item.discount || 0),
        total: item.total
      }));

      const grandTotal = formCalculations.grandTotal;
      const parsedAmountPaid = Number(amountPaid || 0);
      const balanceDue = Math.max(0, grandTotal - parsedAmountPaid);
      const paymentStatus: Purchase['paymentStatus'] =
        parsedAmountPaid >= grandTotal && grandTotal > 0 ? 'Paid' : parsedAmountPaid > 0 ? 'Partially Paid' : 'Due';

      if (editingPurchase) {
        await updatePurchase(
          editingPurchase.id,
          {
            supplierId,
            supplierName,
            billNumber: billNumber.trim(),
            purchaseDate,
            items: formattedItems,
            subtotal: formCalculations.subtotal,
            taxTotal: formCalculations.taxTotal,
            discountTotal: formCalculations.discountTotal,
            grandTotal,
            amountPaid: parsedAmountPaid,
            balanceDue,
            paymentStatus,
            paymentMode,
            referenceNumber: referenceNumber.trim(),
            notes: notes.trim()
          },
          invoiceFile || undefined
        );
      } else {
        await createPurchase(
          {
            supplierId,
            supplierName,
            billNumber: billNumber.trim(),
            purchaseDate,
            items: formattedItems,
            subtotal: formCalculations.subtotal,
            taxTotal: formCalculations.taxTotal,
            discountTotal: formCalculations.discountTotal,
            grandTotal,
            amountPaid: parsedAmountPaid,
            balanceDue,
            paymentStatus,
            paymentMode,
            referenceNumber: referenceNumber.trim(),
            notes: notes.trim()
          },
          invoiceFile || undefined
        );
      }

      setIsAddEditModalOpen(false);
      setEditingPurchase(null);
      if (onCloseCreateModalOutside) {
        onCloseCreateModalOutside();
      }
    } catch (err: any) {
      console.error('Purchase bill save failed:', err);
      addToast('error', 'Action Failed', err.message || 'Could not save purchase bill.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingPurchaseId) return;
    try {
      await deletePurchase(deletingPurchaseId);
      setDeletingPurchaseId(null);
      if (viewingPurchase?.id === deletingPurchaseId) {
        setViewingPurchase(null);
      }
    } catch (err: any) {
      console.error('Delete purchase failed:', err);
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <ShoppingCart className="w-7 h-7 text-blue-600" />
            Purchases & PO Bills
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Create supplier purchase bills, record stock-in increments, track payment dues, and maintain vendor invoices.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {canCreate && (
            <button
              onClick={handleOpenAdd}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg shadow-sm transition-all cursor-pointer hover:shadow-blue-600/20"
            >
              <Plus className="w-4 h-4" />
              Create Purchase Bill
            </button>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Purchase Value</p>
            <h3 className="text-2xl font-bold text-slate-900 mt-1">
              ₹{totalPurchasesAmount.toLocaleString('en-IN')}
            </h3>
            <p className="text-xs text-slate-500 font-medium mt-1">
              {filteredPurchases.length} Total PO Bills
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <ShoppingCart className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Amount Paid</p>
            <h3 className="text-2xl font-bold text-emerald-600 mt-1">
              ₹{totalPaidAmount.toLocaleString('en-IN')}
            </h3>
            <p className="text-xs text-emerald-600 font-medium mt-1">
              Settled to Suppliers
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Balance Payable / Due</p>
            <h3 className={`text-2xl font-bold mt-1 ${totalDueAmount > 0 ? 'text-rose-600' : 'text-slate-900'}`}>
              ₹{totalDueAmount.toLocaleString('en-IN')}
            </h3>
            <p className="text-xs text-rose-500 font-medium mt-1">
              {dueBillsCount > 0 ? `${dueBillsCount} Invoices with Dues` : 'All Bills Paid'}
            </p>
          </div>
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${totalDueAmount > 0 ? 'bg-rose-50 text-rose-600' : 'bg-slate-100 text-slate-500'}`}>
            <AlertCircle className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Active Suppliers</p>
            <h3 className="text-2xl font-bold text-slate-900 mt-1">{suppliers.length}</h3>
            <p className="text-xs text-slate-500 font-medium mt-1">Authorized Vendors</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Building2 className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex flex-col lg:flex-row items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
          {/* Search Box */}
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search bill #, supplier, item..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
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

          {/* Supplier Selector */}
          <select
            value={supplierFilter}
            onChange={(e) => setSupplierFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-700 focus:bg-white focus:outline-none"
          >
            <option value="ALL">All Suppliers ({suppliers.length})</option>
            {suppliers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          {/* Payment Status Filter */}
          <div className="inline-flex rounded-lg bg-slate-100 p-0.5 border border-slate-200 text-xs font-medium text-slate-600">
            <button
              onClick={() => setStatusFilter('ALL')}
              className={`px-3 py-1.5 rounded-md transition-all ${
                statusFilter === 'ALL' ? 'bg-white text-slate-900 shadow-xs font-semibold' : 'hover:text-slate-900'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setStatusFilter('Paid')}
              className={`px-3 py-1.5 rounded-md transition-all ${
                statusFilter === 'Paid' ? 'bg-white text-emerald-700 shadow-xs font-semibold' : 'hover:text-slate-900'
              }`}
            >
              Paid
            </button>
            <button
              onClick={() => setStatusFilter('Partially Paid')}
              className={`px-3 py-1.5 rounded-md transition-all ${
                statusFilter === 'Partially Paid' ? 'bg-white text-amber-700 shadow-xs font-semibold' : 'hover:text-slate-900'
              }`}
            >
              Partial
            </button>
            <button
              onClick={() => setStatusFilter('Due')}
              className={`px-3 py-1.5 rounded-md transition-all ${
                statusFilter === 'Due' ? 'bg-white text-rose-700 shadow-xs font-semibold' : 'hover:text-slate-900'
              }`}
            >
              Due
            </button>
          </div>
        </div>

        {/* Date Filter Range */}
        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
          <div className="inline-flex rounded-lg bg-slate-100 p-0.5 border border-slate-200 text-xs font-medium text-slate-600">
            <button
              onClick={() => setDateFilterRange('today')}
              className={`px-2.5 py-1.5 rounded-md transition-all ${
                dateFilterRange === 'today' ? 'bg-white text-slate-900 shadow-xs font-semibold' : 'hover:text-slate-900'
              }`}
            >
              Today
            </button>
            <button
              onClick={() => setDateFilterRange('this_month')}
              className={`px-2.5 py-1.5 rounded-md transition-all ${
                dateFilterRange === 'this_month' ? 'bg-white text-slate-900 shadow-xs font-semibold' : 'hover:text-slate-900'
              }`}
            >
              This Month
            </button>
            <button
              onClick={() => setDateFilterRange('all')}
              className={`px-2.5 py-1.5 rounded-md transition-all ${
                dateFilterRange === 'all' ? 'bg-white text-slate-900 shadow-xs font-semibold' : 'hover:text-slate-900'
              }`}
            >
              All Time
            </button>
            <button
              onClick={() => setDateFilterRange('custom')}
              className={`px-2.5 py-1.5 rounded-md transition-all ${
                dateFilterRange === 'custom' ? 'bg-white text-slate-900 shadow-xs font-semibold' : 'hover:text-slate-900'
              }`}
            >
              Custom
            </button>
          </div>

          {dateFilterRange === 'custom' && (
            <div className="flex items-center gap-1.5 text-xs text-slate-600">
              <input
                type="date"
                value={customStartDate}
                onChange={(e) => setCustomStartDate(e.target.value)}
                className="px-2 py-1 bg-slate-50 border border-slate-200 rounded text-slate-800"
              />
              <span>to</span>
              <input
                type="date"
                value={customEndDate}
                onChange={(e) => setCustomEndDate(e.target.value)}
                className="px-2 py-1 bg-slate-50 border border-slate-200 rounded text-slate-800"
              />
            </div>
          )}
        </div>
      </div>

      {/* Purchases Table */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
        {filteredPurchases.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-400 mb-3">
              <ShoppingCart className="w-8 h-8" />
            </div>
            <h3 className="text-base font-bold text-slate-900">No Purchase Bills Found</h3>
            <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">
              {searchQuery || statusFilter !== 'ALL' || supplierFilter !== 'ALL'
                ? 'No purchase orders match your filters. Try resetting the search or date criteria.'
                : 'Start recording procurement invoices and incoming inventory stock.'}
            </p>
            {canCreate && (
              <button
                onClick={handleOpenAdd}
                className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg shadow-sm transition-all"
              >
                <Plus className="w-4 h-4" />
                Create First Purchase Bill
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/80 border-b border-slate-200 text-xs uppercase font-semibold text-slate-500 tracking-wider">
                <tr>
                  <th className="px-5 py-3.5">Bill # & Date</th>
                  <th className="px-5 py-3.5">Supplier / Vendor</th>
                  <th className="px-5 py-3.5">Procured Items</th>
                  <th className="px-5 py-3.5 text-right">Grand Total</th>
                  <th className="px-5 py-3.5 text-right">Paid / Balance Due</th>
                  <th className="px-5 py-3.5 text-center">Status</th>
                  <th className="px-5 py-3.5 text-center">Invoice</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPurchases.map((purchase) => (
                  <tr key={purchase.id} className="hover:bg-slate-50/60 transition-colors group">
                    <td className="px-5 py-4">
                      <div className="font-semibold text-slate-900 font-mono text-xs flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5 text-blue-500" />
                        <span>{purchase.billNumber}</span>
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {formatAnyDate(purchase.purchaseDate || purchase.createdAt)}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <div className="font-semibold text-slate-900">{purchase.supplierName}</div>
                      {purchase.paymentMode && (
                        <p className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                          <CreditCard className="w-3 h-3 text-slate-400" />
                          via {purchase.paymentMode}
                        </p>
                      )}
                    </td>

                    <td className="px-5 py-4">
                      <div className="text-xs text-slate-700">
                        <span className="font-semibold text-slate-900">
                          {purchase.items?.length || 0} Products
                        </span>
                        <div className="text-slate-500 truncate max-w-[220px] mt-0.5">
                          {purchase.items?.map((item) => `${item.quantity}x ${item.productName}`).join(', ')}
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4 text-right">
                      <div className="font-bold text-slate-900">
                        ₹{Number(purchase.grandTotal || 0).toLocaleString('en-IN')}
                      </div>
                      {Number(purchase.taxTotal || 0) > 0 && (
                        <p className="text-[10px] text-slate-400">
                          Incl. GST: ₹{Number(purchase.taxTotal).toLocaleString('en-IN')}
                        </p>
                      )}
                    </td>

                    <td className="px-5 py-4 text-right">
                      <div className="text-xs font-semibold text-emerald-600">
                        Paid: ₹{Number(purchase.amountPaid || 0).toLocaleString('en-IN')}
                      </div>
                      {Number(purchase.balanceDue || 0) > 0 ? (
                        <div className="text-xs font-bold text-rose-600 mt-0.5">
                          Due: ₹{Number(purchase.balanceDue).toLocaleString('en-IN')}
                        </div>
                      ) : (
                        <div className="text-[10px] text-slate-400 mt-0.5">Fully Settled</div>
                      )}
                    </td>

                    <td className="px-5 py-4 text-center">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${
                          purchase.paymentStatus === 'Paid'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : purchase.paymentStatus === 'Partially Paid'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}
                      >
                        {purchase.paymentStatus}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-center">
                      {purchase.invoiceUrl ? (
                        <button
                          onClick={() => setPreviewImageUrl(purchase.invoiceUrl || null)}
                          className="inline-flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 font-medium px-2 py-1 rounded bg-blue-50 border border-blue-100"
                        >
                          <ImageIcon className="w-3.5 h-3.5" />
                          View
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400 italic">None</span>
                      )}
                    </td>

                    <td className="px-5 py-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setViewingPurchase(purchase)}
                          title="View Printable PO"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </button>

                        {canEdit && (
                          <button
                            onClick={() => handleOpenEdit(purchase)}
                            title="Edit Purchase Bill"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-amber-600 hover:bg-amber-50 transition-colors"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                        )}

                        {canDelete && (
                          <button
                            onClick={() => setDeletingPurchaseId(purchase.id)}
                            title="Delete Bill"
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

      {/* CREATE / EDIT PURCHASE BILL MODAL */}
      {isAddEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-4xl w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in duration-150 my-8 max-h-[92vh] flex flex-col">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <ShoppingCart className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    {editingPurchase ? 'Edit Purchase Order Bill' : 'Create New Purchase Bill / PO'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {editingPurchase
                      ? 'Update bill details and items'
                      : 'Stock in hardware inventory directly from supplier purchase'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setIsAddEditModalOpen(false);
                  if (onCloseCreateModalOutside) onCloseCreateModalOutside();
                }}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto py-4 space-y-6">
              {/* Supplier & Bill Info */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Select Supplier <span className="text-rose-500">*</span>
                  </label>
                  <select
                    required
                    value={supplierId}
                    onChange={(e) => setSupplierId(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  >
                    {suppliers.length === 0 ? (
                      <option value="">No suppliers found (add supplier first)</option>
                    ) : (
                      suppliers.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.phone})
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Supplier Bill / Invoice # <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. INV-2026-981"
                    value={billNumber}
                    onChange={(e) => setBillNumber(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Purchase Date <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={purchaseDate}
                    onChange={(e) => setPurchaseDate(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Items Line Builder */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <Package className="w-4 h-4 text-blue-600" />
                      Hardware Products & Quantity ({items.length})
                    </h4>
                    <p className="text-xs text-slate-400">
                      Linking existing product catalog. Stock will automatically increment upon creation.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddItemRow}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold rounded-lg border border-blue-200 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Product Item
                  </button>
                </div>

                {items.length === 0 ? (
                  <div className="p-8 text-center border-2 border-dashed border-slate-200 rounded-xl bg-slate-50/50">
                    <Package className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <p className="text-sm font-semibold text-slate-700">No items added to this purchase bill</p>
                    <button
                      type="button"
                      onClick={handleAddItemRow}
                      className="mt-2 text-xs font-semibold text-blue-600 hover:text-blue-700"
                    >
                      + Click to Add First Item
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {items.map((item, index) => (
                      <div
                        key={index}
                        className="p-3.5 bg-slate-50/80 border border-slate-200 rounded-xl grid grid-cols-1 sm:grid-cols-12 gap-3 items-center"
                      >
                        {/* Product Selector */}
                        <div className="sm:col-span-4">
                          <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                            Product
                          </label>
                          <select
                            value={item.productId}
                            onChange={(e) => handleUpdateItemRow(index, { productId: e.target.value })}
                            className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                          >
                            {products.map((p) => (
                              <option key={p.id} value={p.productId || p.id}>
                                {p.name} ({p.category} | Stock: {p.stock ?? 0})
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* SKU */}
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                            SKU / Model
                          </label>
                          <input
                            type="text"
                            placeholder="SKU"
                            value={item.sku}
                            onChange={(e) => handleUpdateItemRow(index, { sku: e.target.value })}
                            className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 font-mono"
                          />
                        </div>

                        {/* Quantity */}
                        <div className="sm:col-span-1">
                          <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                            Qty
                          </label>
                          <input
                            type="number"
                            min="1"
                            value={item.quantity}
                            onChange={(e) =>
                              handleUpdateItemRow(index, { quantity: Math.max(1, parseInt(e.target.value) || 1) })
                            }
                            className="w-full px-2 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 text-center font-bold"
                          />
                        </div>

                        {/* Purchase Price */}
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                            Buy Price (₹)
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="any"
                            value={item.purchasePrice}
                            onChange={(e) =>
                              handleUpdateItemRow(index, { purchasePrice: Number(e.target.value) || 0 })
                            }
                            className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 font-semibold"
                          />
                        </div>

                        {/* GST % */}
                        <div className="sm:col-span-1">
                          <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                            GST %
                          </label>
                          <select
                            value={item.gstRate}
                            onChange={(e) => handleUpdateItemRow(index, { gstRate: Number(e.target.value) })}
                            className="w-full px-1.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 font-medium"
                          >
                            <option value="0">0%</option>
                            <option value="5">5%</option>
                            <option value="12">12%</option>
                            <option value="18">18%</option>
                            <option value="28">28%</option>
                          </select>
                        </div>

                        {/* Line Total & Remove */}
                        <div className="sm:col-span-2 flex items-center justify-between gap-2">
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                              Line Total
                            </label>
                            <span className="text-xs font-bold text-slate-900 block">
                              ₹{item.total.toLocaleString('en-IN')}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveItemRow(index)}
                            className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors mt-3"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Payment & Invoice Upload */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-200">
                {/* Payment settlement */}
                <div className="space-y-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Payment Settlement
                  </h4>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Amount Paid (₹)
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={amountPaid}
                        onChange={(e) => setAmountPaid(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 font-bold"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Payment Mode
                      </label>
                      <select
                        value={paymentMode}
                        onChange={(e) => setPaymentMode(e.target.value as any)}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-900"
                      >
                        <option value="Bank Transfer">Bank Transfer / NEFT</option>
                        <option value="UPI">UPI / QR Code</option>
                        <option value="Cash">Cash</option>
                        <option value="Cheque">Cheque</option>
                        <option value="Card">Corporate Card</option>
                      </select>
                    </div>

                    <div className="col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Payment Reference / UTR Number
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. UTR49281938210"
                        value={referenceNumber}
                        onChange={(e) => setReferenceNumber(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 font-mono"
                      />
                    </div>

                    <div className="col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Purchase Notes / Warranty Terms
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 2 years warranty on dome cameras"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-900"
                      />
                    </div>
                  </div>
                </div>

                {/* Upload Invoice Image */}
                <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Supplier Invoice / Bill Receipt
                  </h4>

                  <div className="flex items-center gap-4">
                    {invoiceFilePreview ? (
                      <div className="relative w-24 h-24 rounded-lg border border-slate-300 overflow-hidden shrink-0 bg-white">
                        <img
                          src={invoiceFilePreview}
                          alt="Invoice Preview"
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setInvoiceFile(null);
                            setInvoiceFilePreview(null);
                          }}
                          className="absolute top-1 right-1 p-1 bg-rose-600 text-white rounded-full shadow-xs"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <div className="w-24 h-24 rounded-lg border-2 border-dashed border-slate-300 flex items-center justify-center text-slate-400 shrink-0 bg-white">
                        <ImageIcon className="w-8 h-8" />
                      </div>
                    )}

                    <div className="flex-1 text-xs">
                      <label className="cursor-pointer inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-white border border-slate-300 font-semibold text-slate-700 hover:bg-slate-100 transition-colors shadow-xs">
                        <Upload className="w-4 h-4 text-blue-600" />
                        <span>Upload Bill Photo / PDF</span>
                        <input
                          type="file"
                          accept="image/*,application/pdf"
                          onChange={handleImageFileChange}
                          className="hidden"
                        />
                      </label>
                      <p className="text-slate-400 mt-1.5">JPG, PNG or PDF up to 10MB.</p>
                    </div>
                  </div>

                  {/* Summary Box */}
                  <div className="bg-white p-3.5 rounded-lg border border-slate-200 space-y-1.5 text-xs">
                    <div className="flex justify-between text-slate-600">
                      <span>Subtotal:</span>
                      <span className="font-semibold">₹{formCalculations.subtotal.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>GST Tax:</span>
                      <span className="font-semibold">₹{formCalculations.taxTotal.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between text-slate-900 font-bold text-sm pt-1.5 border-t border-slate-100">
                      <span>Grand Total:</span>
                      <span className="text-blue-600">₹{formCalculations.grandTotal.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between text-rose-600 font-semibold pt-1">
                      <span>Balance Due:</span>
                      <span>₹{formCalculations.balanceDue.toLocaleString('en-IN')}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddEditModalOpen(false);
                    if (onCloseCreateModalOutside) onCloseCreateModalOutside();
                  }}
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
                  {editingPurchase ? 'Save Bill Changes' : 'Create & Stock In'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PRINTABLE / VIEW PURCHASE ORDER BILL MODAL */}
      {viewingPurchase && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in duration-150 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-600" />
                <h3 className="text-lg font-bold text-slate-900">Purchase Bill Details</h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print PO
                </button>
                <button
                  onClick={() => setViewingPurchase(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="py-4 space-y-4">
              {/* Header Box */}
              <div className="flex justify-between items-start bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs">
                <div>
                  <h4 className="font-bold text-sm text-slate-900">HOMOTOZ SMART HOME SOLUTIONS</h4>
                  <p className="text-slate-500 mt-0.5">Procurement & Inventory Division</p>
                  <p className="text-slate-500">Bill #: <span className="font-mono font-bold text-slate-800">{viewingPurchase.billNumber}</span></p>
                  <p className="text-slate-500">Date: {formatAnyDate(viewingPurchase.purchaseDate || viewingPurchase.createdAt)}</p>
                </div>
                <div className="text-right">
                  <span
                    className={`inline-block px-2.5 py-1 rounded-full text-xs font-bold ${
                      viewingPurchase.paymentStatus === 'Paid'
                        ? 'bg-emerald-100 text-emerald-800'
                        : viewingPurchase.paymentStatus === 'Partially Paid'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {viewingPurchase.paymentStatus}
                  </span>
                  <p className="font-bold text-slate-900 mt-2 text-sm">{viewingPurchase.supplierName}</p>
                  {viewingPurchase.paymentMode && (
                    <p className="text-slate-500 mt-0.5">Paid via {viewingPurchase.paymentMode}</p>
                  )}
                </div>
              </div>

              {/* Itemized Table */}
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 border-b border-slate-200 text-slate-600 uppercase font-semibold">
                    <tr>
                      <th className="px-3 py-2.5">Product Name & SKU</th>
                      <th className="px-3 py-2.5 text-center">Qty</th>
                      <th className="px-3 py-2.5 text-right">Price</th>
                      <th className="px-3 py-2.5 text-right">GST</th>
                      <th className="px-3 py-2.5 text-right">Line Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(viewingPurchase.items || []).map((item, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="px-3 py-2.5">
                          <span className="font-semibold text-slate-800">{item.productName}</span>
                          {item.sku && <span className="text-slate-400 font-mono text-[10px] block">SKU: {item.sku}</span>}
                        </td>
                        <td className="px-3 py-2.5 text-center font-bold text-slate-900">{item.quantity}</td>
                        <td className="px-3 py-2.5 text-right text-slate-700">₹{Number(item.purchasePrice).toLocaleString('en-IN')}</td>
                        <td className="px-3 py-2.5 text-right text-slate-500">{item.gstRate || 0}%</td>
                        <td className="px-3 py-2.5 text-right font-semibold text-slate-900">₹{Number(item.total).toLocaleString('en-IN')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Totals */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-1 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal:</span>
                  <span>₹{Number(viewingPurchase.subtotal || 0).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Tax (GST):</span>
                  <span>₹{Number(viewingPurchase.taxTotal || 0).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-slate-900 font-bold text-sm pt-2 border-t border-slate-200">
                  <span>Grand Total:</span>
                  <span className="text-blue-600">₹{Number(viewingPurchase.grandTotal || 0).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-emerald-600 font-semibold pt-1">
                  <span>Amount Paid:</span>
                  <span>₹{Number(viewingPurchase.amountPaid || 0).toLocaleString('en-IN')}</span>
                </div>
                {Number(viewingPurchase.balanceDue || 0) > 0 && (
                  <div className="flex justify-between text-rose-600 font-bold pt-1">
                    <span>Balance Due:</span>
                    <span>₹{Number(viewingPurchase.balanceDue).toLocaleString('en-IN')}</span>
                  </div>
                )}
              </div>

              {viewingPurchase.invoiceUrl && (
                <div className="pt-2">
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Attached Receipt</p>
                  <img
                    src={viewingPurchase.invoiceUrl}
                    alt="Invoice"
                    className="max-h-48 rounded-lg border border-slate-200 object-contain bg-slate-50 cursor-pointer"
                    onClick={() => setPreviewImageUrl(viewingPurchase.invoiceUrl || null)}
                  />
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-end">
              <button
                type="button"
                onClick={() => setViewingPurchase(null)}
                className="px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* LIGHTBOX MODAL */}
      {previewImageUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs">
          <div className="relative max-w-3xl w-full bg-white rounded-xl overflow-hidden p-2">
            <button
              onClick={() => setPreviewImageUrl(null)}
              className="absolute top-3 right-3 p-1.5 bg-slate-900/70 text-white rounded-full hover:bg-slate-900"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={previewImageUrl}
              alt="Receipt Full Preview"
              className="max-h-[80vh] w-auto mx-auto object-contain rounded-lg"
            />
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deletingPurchaseId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in duration-150">
            <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-4">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 text-center">Delete Purchase Bill Record?</h3>
            <p className="text-sm text-slate-500 text-center mt-2">
              Are you sure you want to delete this purchase bill? This will be recorded in the audit log. Note: Stock adjustments should be reviewed if reverting items.
            </p>
            <div className="mt-6 flex items-center justify-center gap-3">
              <button
                onClick={() => setDeletingPurchaseId(null)}
                className="px-4 py-2.5 rounded-lg border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDelete}
                className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold rounded-lg shadow-sm transition-all"
              >
                Yes, Delete Bill
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
