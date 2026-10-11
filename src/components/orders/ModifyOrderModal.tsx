import React, { useState, useMemo } from 'react';
import { Order, OrderItem, Product, ServiceItem } from '../../types';
import { Modal } from '../common/Modal';
import {
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  Search,
  Filter,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Package,
  Wrench,
  HardDrive,
  Sparkles,
  Info,
  DollarSign,
  Layers,
  RotateCcw,
  Tag,
  ShieldCheck,
  ChevronRight,
  Loader2
} from 'lucide-react';

export interface ModifyOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: Order;
  catalogProducts: Product[];
  catalogServices: ServiceItem[];
  onSave: (params: { orderId: string; items: OrderItem[]; reason?: string }) => Promise<void>;
  isSaving?: boolean;
}

/**
 * Helper to resolve live customer price from a catalog item or order item
 */
export function getLiveCustomerPrice(item: any): number {
  if (item?.finalCustomerPrice !== undefined && item?.finalCustomerPrice !== null && Number(item.finalCustomerPrice) > 0) {
    return Number(item.finalCustomerPrice);
  }
  if (item?.finalPrice !== undefined && item?.finalPrice !== null && Number(item.finalPrice) > 0) {
    return Number(item.finalPrice);
  }
  if (item?.price !== undefined && item?.price !== null && Number(item.price) > 0) {
    return Number(item.price);
  }
  if (item?.unitPrice !== undefined && item?.unitPrice !== null && Number(item.unitPrice) > 0) {
    return Number(item.unitPrice);
  }
  return 0;
}

export const ModifyOrderModal: React.FC<ModifyOrderModalProps> = ({
  isOpen,
  onClose,
  order,
  catalogProducts,
  catalogServices,
  onSave,
  isSaving = false
}) => {
  // Check read-only state for Completed or Cancelled orders
  const isReadOnly = useMemo(() => {
    const st = String(order.status || '').toLowerCase();
    return (
      st === 'completed' ||
      st === 'installation completed' ||
      st === 'installation_completed' ||
      st === 'closed' ||
      st === 'cancelled' ||
      st === 'canceled'
    );
  }, [order.status]);

  // Clone active order items on initialization
  const [items, setItems] = useState<OrderItem[]>(() => {
    return (order.items || []).map((i) => {
      const livePrice = getLiveCustomerPrice(i);
      const qty = Math.max(1, Number(i.quantity || 1));
      return {
        ...i,
        quantity: qty,
        unitPrice: livePrice,
        price: livePrice,
        totalPrice: livePrice * qty
      };
    });
  });

  const [reason, setReason] = useState<string>('');
  const [catalogSearch, setCatalogSearch] = useState<string>('');
  const [selectedCatalogCategory, setSelectedCatalogCategory] = useState<string>('All');
  const [saveError, setSaveError] = useState<string | null>(null);

  // Available HDD / Storage products from live catalog to allow changing storage capacity
  const hddStorageOptions = useMemo(() => {
    return catalogProducts.filter((p) => {
      const isHdd = (p.category || '').toLowerCase().includes('storage') ||
                    (p.category || '').toLowerCase().includes('hdd') ||
                    (p.name || '').toLowerCase().includes('hdd') ||
                    (p.name || '').toLowerCase().includes('hard drive') ||
                    !!p.capacity;
      return isHdd && p.active !== false;
    });
  }, [catalogProducts]);

  // Filtered live catalog items (Products + Services)
  const filteredCatalogItems = useMemo(() => {
    const query = catalogSearch.toLowerCase().trim();

    const productList = catalogProducts
      .filter((p) => p.active !== false && p.isActive !== false)
      .map((p) => ({
        id: p.id || p.productId || '',
        productId: p.productId || p.id,
        type: 'Product' as const,
        name: p.name,
        brand: p.brand || '',
        model: p.model || '',
        category: p.category || 'Hardware',
        finalCustomerPrice: getLiveCustomerPrice(p),
        imageUrl: p.imageUrl || '',
        capacity: p.capacity,
        description: p.description || ''
      }));

    const serviceList = catalogServices
      .filter((s) => s.active !== false && s.isActive !== false)
      .map((s) => ({
        id: s.id || s.serviceId || '',
        serviceId: s.serviceId || s.id,
        type: 'Service' as const,
        name: s.name || s.serviceName || 'Service Item',
        brand: 'Homotoz Certified',
        model: '',
        category: s.category || 'Service',
        finalCustomerPrice: getLiveCustomerPrice(s),
        imageUrl: s.imageUrl || '',
        capacity: undefined,
        description: s.description || ''
      }));

    const combined = [...productList, ...serviceList];

    return combined.filter((item) => {
      // Category filter
      if (selectedCatalogCategory !== 'All') {
        if (selectedCatalogCategory === 'Services') {
          if (item.type !== 'Service') return false;
        } else if (selectedCatalogCategory === 'Storage') {
          const isStorage = item.category.toLowerCase().includes('storage') ||
                            item.name.toLowerCase().includes('hdd') ||
                            item.name.toLowerCase().includes('hard drive') ||
                            !!item.capacity;
          if (!isStorage) return false;
        } else {
          if (!item.category.toLowerCase().includes(selectedCatalogCategory.toLowerCase())) {
            return false;
          }
        }
      }

      // Query filter
      if (!query) return true;
      return (
        item.name.toLowerCase().includes(query) ||
        item.brand.toLowerCase().includes(query) ||
        item.model.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query)
      );
    });
  }, [catalogProducts, catalogServices, catalogSearch, selectedCatalogCategory]);

  // Calculation Logic per instructions:
  // - Items Subtotal = sum(finalCustomerPrice × qty)
  // - Package Discount = 5%
  // - Grand Total = subtotal - discount
  // - Preserve already paid ₹999 booking advance
  // - Remaining payable = new grandTotal - already paid amount
  const calculations = useMemo(() => {
    const subtotal = items.reduce((sum, it) => {
      const price = getLiveCustomerPrice(it);
      const qty = Math.max(1, Number(it.quantity || 1));
      return sum + (price * qty);
    }, 0);

    const discountPercent = 5;
    const discountAmount = Math.round(subtotal * 0.05);
    const grandTotal = Math.max(0, subtotal - discountAmount);

    const oldGrandTotal = Number(order.totalAmount ?? order.finalAmount ?? 0);
    const oldSubtotal = Number(order.subtotal ?? (order.items || []).reduce((s, i) => s + (getLiveCustomerPrice(i) * Number(i.quantity || 1)), 0));

    // Preserve already paid booking advance (₹999 or total recorded payments)
    const alreadyPaid = Number(order.advancePaid ?? order.totalReceived ?? 999);
    const remainingPayable = Math.max(0, grandTotal - alreadyPaid);
    const refundDue = grandTotal < alreadyPaid ? (alreadyPaid - grandTotal) : 0;

    const paymentDifference = grandTotal - oldGrandTotal;
    const extraAmountPayable = paymentDifference > 0 ? paymentDifference : 0;
    const adjustmentDue = paymentDifference < 0 ? Math.abs(paymentDifference) : 0;

    return {
      subtotal,
      discountPercent,
      discountAmount,
      grandTotal,
      oldGrandTotal,
      oldSubtotal,
      alreadyPaid,
      remainingPayable,
      refundDue,
      paymentDifference,
      extraAmountPayable,
      adjustmentDue
    };
  }, [items, order]);

  // Detailed change diff preview
  const changesSummary = useMemo(() => {
    const oldItems = order.items || [];
    const added: string[] = [];
    const removed: string[] = [];
    const modified: string[] = [];

    // Find added
    items.forEach((ni) => {
      const nName = (ni.name || ni.productName || ni.title || '').trim().toLowerCase();
      const existing = oldItems.find((oi) => (oi.name || oi.productName || oi.title || '').trim().toLowerCase() === nName);
      if (!existing) {
        added.push(`Added: ${ni.quantity}x ${ni.name || ni.productName}`);
      } else if (Number(existing.quantity || 1) !== Number(ni.quantity || 1)) {
        modified.push(`Qty changed: ${ni.name || ni.productName} (${existing.quantity} → ${ni.quantity})`);
      }
    });

    // Find removed
    oldItems.forEach((oi) => {
      const oName = (oi.name || oi.productName || oi.title || '').trim().toLowerCase();
      const stillExists = items.find((ni) => (ni.name || ni.productName || ni.title || '').trim().toLowerCase() === oName);
      if (!stillExists) {
        removed.push(`Removed: ${oi.name || oi.productName}`);
      }
    });

    return { added, removed, modified, hasChanges: added.length > 0 || removed.length > 0 || modified.length > 0 || calculations.paymentDifference !== 0 };
  }, [items, order.items, calculations.paymentDifference]);

  // Handlers for modifying order items
  const handleQuantityChange = (index: number, delta: number) => {
    setItems((prev) => {
      const updated = [...prev];
      const target = updated[index];
      if (!target) return prev;
      const currentQty = Math.max(1, Number(target.quantity || 1));
      const newQty = Math.max(1, currentQty + delta);
      const unitPrice = getLiveCustomerPrice(target);
      updated[index] = {
        ...target,
        quantity: newQty,
        totalPrice: unitPrice * newQty
      };
      return updated;
    });
  };

  const handleRemoveItem = (index: number) => {
    if (items.length <= 1) {
      setSaveError('An order must contain at least one product or service.');
      return;
    }
    setSaveError(null);
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleAddCatalogItem = (catalogItem: any) => {
    setSaveError(null);
    // Check if item already exists in order
    const existingIndex = items.findIndex((i) => {
      const iId = i.productId || i.itemId || i.name;
      const cId = catalogItem.productId || catalogItem.serviceId || catalogItem.id || catalogItem.name;
      return (iId && cId && iId === cId) || ((i.name || '').toLowerCase() === (catalogItem.name || '').toLowerCase());
    });

    if (existingIndex >= 0) {
      // Increase quantity by 1
      handleQuantityChange(existingIndex, 1);
    } else {
      // Add new item
      const unitPrice = catalogItem.finalCustomerPrice;
      const newItem: OrderItem = {
        type: catalogItem.type,
        productId: catalogItem.productId,
        itemId: catalogItem.id,
        name: catalogItem.name,
        productName: catalogItem.name,
        title: catalogItem.name,
        brand: catalogItem.brand,
        model: catalogItem.model,
        category: catalogItem.category,
        capacity: catalogItem.capacity,
        quantity: 1,
        unitPrice: unitPrice,
        price: unitPrice,
        totalPrice: unitPrice
      };
      setItems((prev) => [...prev, newItem]);
    }
  };

  const handleStorageCapacityChange = (index: number, targetHddProductId: string) => {
    const targetHdd = catalogProducts.find((p) => (p.productId || p.id) === targetHddProductId);
    if (!targetHdd) return;

    setItems((prev) => {
      const updated = [...prev];
      const current = updated[index];
      const qty = Math.max(1, Number(current.quantity || 1));
      const livePrice = getLiveCustomerPrice(targetHdd);

      updated[index] = {
        ...current,
        productId: targetHdd.productId || targetHdd.id,
        name: targetHdd.name,
        productName: targetHdd.name,
        title: targetHdd.name,
        brand: targetHdd.brand || current.brand,
        model: targetHdd.model || current.model,
        capacity: targetHdd.capacity,
        unitPrice: livePrice,
        price: livePrice,
        totalPrice: livePrice * qty
      };
      return updated;
    });
  };

  const handleSave = async () => {
    if (isReadOnly) {
      setSaveError(`Order #${order.id} is ${order.status} and cannot be modified.`);
      return;
    }
    if (items.length === 0) {
      setSaveError('Order must contain at least one item.');
      return;
    }
    setSaveError(null);

    try {
      await onSave({
        orderId: order.id,
        items,
        reason: reason.trim() || undefined
      });
      onClose();
    } catch (err: any) {
      setSaveError(err?.message || 'Failed to save order modifications. Please try again.');
    }
  };

  if (!isOpen) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Modify Order: #${order.id}`}
      subtitle={`Customer: ${order.customerName} | Current Status: ${order.status}`}
      maxWidth="5xl"
    >
      <div className="space-y-6">
        {/* Read-only Alert if Completed or Cancelled */}
        {isReadOnly && (
          <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div className="text-xs text-rose-900">
              <strong className="font-bold text-sm block">Order is Read-Only ({order.status})</strong>
              Installation Completed and Cancelled orders cannot be modified. All specifications, hardware allocations, and financial records for this order are locked for audit integrity.
            </div>
          </div>
        )}

        {/* Error notification */}
        {saveError && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center justify-between text-xs text-rose-800">
            <span>{saveError}</span>
            <button
              onClick={() => setSaveError(null)}
              className="text-rose-600 hover:text-rose-900 font-bold ml-3"
            >
              ✕
            </button>
          </div>
        )}

        {/* Main 2-Column Work Area: Left = Current Order Items Under Edit, Right = Live Catalog Search */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* LEFT COLUMN: ACTIVE ITEMS IN ORDER (7 cols) */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4 text-blue-600" />
                  Order Items ({items.length})
                </h3>
                <p className="text-xs text-slate-500">Live final customer prices applied</p>
              </div>
              <span className="text-xs font-mono font-bold text-slate-700 bg-slate-100 px-2 py-1 rounded">
                Subtotal: ₹{calculations.subtotal.toLocaleString('en-IN')}
              </span>
            </div>

            <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
              {items.map((item, idx) => {
                const displayName = item.name || item.productName || item.title || 'Item';
                const itemPrice = getLiveCustomerPrice(item);
                const itemTotal = itemPrice * Number(item.quantity || 1);
                const isService = item.type === 'Service' || !!item.serviceName;
                const isStorage = (item.category || '').toLowerCase().includes('storage') ||
                                  displayName.toLowerCase().includes('hdd') ||
                                  displayName.toLowerCase().includes('hard drive') ||
                                  !!item.capacity;

                return (
                  <div
                    key={`${item.productId || item.itemId || idx}-${idx}`}
                    className="p-3.5 bg-white border border-slate-200 rounded-xl hover:border-slate-300 transition-colors shadow-2xs space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                              isService
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                                : 'bg-blue-50 text-blue-700 border border-blue-100'
                            }`}
                          >
                            {isService ? 'Service' : 'Product'}
                          </span>
                          {item.brand && (
                            <span className="text-[11px] text-slate-500 font-medium">
                              {item.brand}
                            </span>
                          )}
                        </div>
                        <h4 className="text-xs font-bold text-slate-900 mt-1 truncate">
                          {displayName}
                        </h4>
                        <div className="text-[11px] font-mono text-slate-600 mt-0.5">
                          ₹{itemPrice.toLocaleString('en-IN')} / unit
                        </div>
                      </div>

                      {/* Remove item button */}
                      {!isReadOnly && (
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(idx)}
                          disabled={items.length <= 1}
                          title={items.length <= 1 ? 'Order must contain at least 1 item' : 'Remove from order'}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    {/* Storage / Capacity Switcher for Hard Drives */}
                    {isStorage && hddStorageOptions.length > 0 && !isReadOnly && (
                      <div className="pt-1 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                        <span className="text-[11px] font-semibold text-slate-600 flex items-center gap-1">
                          <HardDrive className="w-3.5 h-3.5 text-slate-400" />
                          Storage Capacity:
                        </span>
                        <select
                          value={item.productId || ''}
                          onChange={(e) => handleStorageCapacityChange(idx, e.target.value)}
                          className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-slate-800 font-medium focus:outline-none focus:ring-1 focus:ring-blue-500"
                        >
                          {hddStorageOptions.map((opt) => (
                            <option key={opt.id || opt.productId} value={opt.productId || opt.id}>
                              {opt.name} — ₹{getLiveCustomerPrice(opt).toLocaleString('en-IN')}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {/* Quantity controls and Line Total */}
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-slate-500 font-medium">Quantity:</span>
                        {!isReadOnly ? (
                          <div className="flex items-center border border-slate-200 rounded-lg overflow-hidden bg-slate-50">
                            <button
                              type="button"
                              onClick={() => handleQuantityChange(idx, -1)}
                              disabled={Number(item.quantity || 1) <= 1}
                              className="px-2 py-1 hover:bg-slate-200 text-slate-700 transition-colors disabled:opacity-40 cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-3 py-1 text-xs font-bold text-slate-900 bg-white font-mono">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleQuantityChange(idx, 1)}
                              className="px-2 py-1 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        ) : (
                          <span className="font-bold text-slate-900 text-xs font-mono">
                            {item.quantity}
                          </span>
                        )}
                      </div>

                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 block">Line Total</span>
                        <span className="text-xs font-bold text-slate-900 font-mono">
                          ₹{itemTotal.toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* RIGHT COLUMN: LIVE FIRESTORE CATALOG SEARCH & ADD (5 cols) */}
          <div className="lg:col-span-5 space-y-3.5 bg-slate-50 p-4 rounded-xl border border-slate-200">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Plus className="w-4 h-4 text-emerald-600" />
                Add Products & Services
              </h3>
              <p className="text-xs text-slate-500">Search live Firestore catalog</p>
            </div>

            {/* Catalog search bar */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search camera, HDD, lock, installation..."
                value={catalogSearch}
                onChange={(e) => setCatalogSearch(e.target.value)}
                disabled={isReadOnly}
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-800"
              />
            </div>

            {/* Filter category pills */}
            <div className="flex flex-wrap gap-1">
              {['All', 'CCTV', 'Storage', 'Locks', 'Services'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCatalogCategory(cat)}
                  className={`text-[10px] font-semibold px-2 py-1 rounded-md transition-colors cursor-pointer ${
                    selectedCatalogCategory === cat
                      ? 'bg-blue-600 text-white'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Catalog items list */}
            <div className="space-y-2 max-h-[290px] overflow-y-auto pr-1">
              {filteredCatalogItems.length === 0 ? (
                <div className="text-center py-8 text-xs text-slate-500">
                  No matching items found in live catalog.
                </div>
              ) : (
                filteredCatalogItems.map((cItem) => {
                  const price = cItem.finalCustomerPrice;
                  return (
                    <div
                      key={`${cItem.id}-${cItem.type}`}
                      className="p-2.5 bg-white border border-slate-200 rounded-lg flex items-center justify-between gap-2.5 hover:border-slate-300 transition-colors"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
                          <span className="font-semibold text-slate-700">{cItem.brand || cItem.category}</span>
                          <span>•</span>
                          <span>{cItem.type}</span>
                        </div>
                        <div className="text-xs font-semibold text-slate-900 truncate">
                          {cItem.name}
                        </div>
                        <div className="text-xs font-bold text-slate-800 font-mono">
                          ₹{price.toLocaleString('en-IN')}
                        </div>
                      </div>

                      {!isReadOnly && (
                        <button
                          type="button"
                          onClick={() => handleAddCatalogItem(cItem)}
                          className="px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1 cursor-pointer shrink-0"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Add
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Change Reason / Admin Note */}
        {!isReadOnly && (
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
              <span>Change Reason / Modification Note (Optional):</span>
              <span className="text-[11px] text-slate-400 font-normal">Recorded in audit history</span>
            </label>
            <input
              type="text"
              placeholder="e.g. Customer requested upgrade from 2MP to 5MP camera + added 1TB HDD during pre-visit call"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full text-xs px-3 py-2 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
            />
          </div>
        )}

        {/* Financial Comparison & Summary Panel */}
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-2.5 bg-white rounded-lg border border-slate-200">
              <span className="text-[11px] text-slate-500 block">Items Subtotal</span>
              <span className="text-sm font-bold text-slate-900 font-mono">
                ₹{calculations.subtotal.toLocaleString('en-IN')}
              </span>
            </div>
            <div className="p-2.5 bg-white rounded-lg border border-slate-200">
              <span className="text-[11px] text-slate-500 block">Package Discount (5%)</span>
              <span className="text-sm font-bold text-emerald-700 font-mono">
                -₹{calculations.discountAmount.toLocaleString('en-IN')}
              </span>
            </div>
            <div className="p-2.5 bg-white rounded-lg border border-slate-200">
              <span className="text-[11px] text-slate-500 block">New Grand Total</span>
              <span className="text-sm font-bold text-slate-900 font-mono">
                ₹{calculations.grandTotal.toLocaleString('en-IN')}
              </span>
            </div>
            <div className="p-2.5 bg-white rounded-lg border border-slate-200">
              <span className="text-[11px] text-slate-500 block">Advance Paid (Preserved)</span>
              <span className="text-sm font-bold text-blue-700 font-mono">
                ₹{calculations.alreadyPaid.toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          {/* Differential Analysis Callout */}
          <div className="pt-2 border-t border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-600">Previous Order Total:</span>
                <span className="text-xs font-bold font-mono text-slate-700">
                  ₹{calculations.oldGrandTotal.toLocaleString('en-IN')}
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                <span className="text-xs font-semibold text-slate-600">New Order Total:</span>
                <span className="text-xs font-bold font-mono text-slate-900">
                  ₹{calculations.grandTotal.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="text-[11px] text-slate-500">
                Remaining Payable upon installation: <strong className="font-mono text-slate-800">₹{calculations.remainingPayable.toLocaleString('en-IN')}</strong>
              </div>
            </div>

            {/* Visual Callout for Difference */}
            {calculations.paymentDifference > 0 && (
              <div className="px-3.5 py-2 bg-blue-50 border border-blue-200 rounded-lg text-right">
                <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700 block">
                  Extra Amount Payable
                </span>
                <span className="text-sm font-bold text-blue-900 font-mono">
                  +₹{calculations.extraAmountPayable.toLocaleString('en-IN')}
                </span>
              </div>
            )}

            {calculations.paymentDifference < 0 && (
              <div className="px-3.5 py-2 bg-amber-50 border border-amber-200 rounded-lg text-right">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 block">
                  Adjustment / Refund Due
                </span>
                <span className="text-sm font-bold text-amber-900 font-mono">
                  -₹{calculations.adjustmentDue.toLocaleString('en-IN')}
                </span>
              </div>
            )}

            {calculations.paymentDifference === 0 && (
              <div className="px-3.5 py-2 bg-slate-100 border border-slate-200 rounded-lg text-right">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600 block">
                  Price Neutral
                </span>
                <span className="text-xs font-bold text-slate-800">
                  ₹0 difference
                </span>
              </div>
            )}
          </div>

          {/* Change preview list */}
          {changesSummary.hasChanges && (
            <div className="pt-2 border-t border-slate-200 text-[11px] space-y-1 text-slate-600">
              <span className="font-bold text-slate-700">Modification Summary:</span>
              <div className="flex flex-wrap gap-2">
                {changesSummary.added.map((a, i) => (
                  <span key={i} className="bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded border border-emerald-200">
                    {a}
                  </span>
                ))}
                {changesSummary.modified.map((m, i) => (
                  <span key={i} className="bg-blue-50 text-blue-800 px-2 py-0.5 rounded border border-blue-200">
                    {m}
                  </span>
                ))}
                {changesSummary.removed.map((r, i) => (
                  <span key={i} className="bg-rose-50 text-rose-800 px-2 py-0.5 rounded border border-rose-200">
                    {r}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Modal Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          {!isReadOnly && (
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving || items.length === 0}
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-colors flex items-center gap-2 cursor-pointer shadow-xs disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Saving Modifications...
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Save Order Modifications
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
};
