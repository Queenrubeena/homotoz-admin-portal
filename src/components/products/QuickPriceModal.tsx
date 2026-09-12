import React, { useState, useMemo, useEffect } from 'react';
import { Product, ServiceItem, ProductUnitType, PRODUCT_UNIT_TYPES } from '../../types';
import { Modal } from '../common/Modal';
import { Loader2, Check, Sparkles, AlertCircle } from 'lucide-react';

const COMMON_UNIT_TYPES = [
  'Per Piece',
  'Per Meter',
  'Per Roll',
  'Per Pack',
  'Per Set',
  'Per Camera',
  'Per Visit',
  'Per Point',
  'Per Service',
  'Per System',
  'Per Year',
  'Per Month'
];

interface QuickPriceModalProps {
  product?: Product | null;
  item?: (Product | ServiceItem) | null;
  onClose: () => void;
  onUpdatePrice: (id: string, newBasePrice: number, newGstPercent: number, newUnitType: any) => Promise<void>;
  addToast: (type: 'success' | 'error' | 'warning' | 'info', title: string, msg: string) => void;
}

export const QuickPriceModal: React.FC<QuickPriceModalProps> = ({
  product,
  item,
  onClose,
  onUpdatePrice,
  addToast
}) => {
  const targetItem = item || product;
  if (!targetItem) return null;

  const itemName = 'productName' in targetItem && targetItem.productName 
    ? targetItem.productName 
    : ('serviceName' in targetItem && targetItem.serviceName 
      ? targetItem.serviceName 
      : targetItem.name || 'Item');

  const itemId = 'productId' in targetItem && targetItem.productId ? targetItem.productId : targetItem.id;
  const itemBrand = targetItem.brand || 'Homotoz';
  const itemCategory = targetItem.category || ('categoryName' in targetItem ? targetItem.categoryName : 'General');

  const getInitialBasePrice = () => {
    if (targetItem.basePrice !== undefined) return targetItem.basePrice;
    if ('price' in targetItem && targetItem.price !== undefined) return targetItem.price;
    if ('pricePerUnit' in targetItem && targetItem.pricePerUnit !== undefined) return targetItem.pricePerUnit;
    if ('servicePrice' in targetItem && targetItem.servicePrice !== undefined) return targetItem.servicePrice;
    return 0;
  };

  const [basePrice, setBasePrice] = useState<number>(getInitialBasePrice());
  const [gstPercent, setGstPercent] = useState<number>(targetItem.gstPercent || targetItem.gstRate || 18);
  const [unitType, setUnitType] = useState<string>(targetItem.unitType || 'Per Piece');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (targetItem) {
      setBasePrice(getInitialBasePrice());
      setGstPercent(targetItem.gstPercent || targetItem.gstRate || 18);
      setUnitType(targetItem.unitType || 'Per Piece');
      setError(null);
    }
  }, [targetItem]);

  const gstAmount = useMemo(() => {
    const base = Number(basePrice) || 0;
    const rate = Number(gstPercent) || 0;
    return Math.round((base * rate) / 100);
  }, [basePrice, gstPercent]);

  const finalPrice = useMemo(() => {
    return (Number(basePrice) || 0) + gstAmount;
  }, [basePrice, gstAmount]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (basePrice < 0) {
      setError('Price cannot be negative');
      return;
    }
    setIsSaving(true);
    setError(null);
    try {
      await onUpdatePrice(targetItem.id, basePrice, gstPercent, unitType);
      addToast('success', 'Price Updated', `New price for ${itemName} set to ₹${finalPrice} / ${unitType}`);
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to update price');
      addToast('error', 'Update Failed', err?.message || 'Failed to update price');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title="Quick Price & Unit Master Update"
      subtitle={`Adjust authoritative pricing rates for ${itemName}`}
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
          <div className="text-xs font-bold text-slate-800">{itemName}</div>
          <div className="text-[11px] text-slate-500 font-mono mt-0.5">
            SKU: {itemId} | Brand: {itemBrand} | Cat: {itemCategory}
          </div>
        </div>

        {/* Live sync note */}
        <div className="p-2.5 bg-blue-50/70 border border-blue-200 rounded-xl text-blue-900 text-xs flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-blue-600 shrink-0" />
          <span className="text-[11px]">
            <strong>Production Launch:</strong> Android app loads this price live from Firestore. No hardcoded prices in app.
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Base Price (excl. GST)
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">₹</span>
              <input
                type="number"
                min="0"
                required
                value={basePrice}
                onChange={(e) => setBasePrice(Math.max(0, Number(e.target.value)))}
                className="w-full pl-7 pr-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold text-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-blue-800 mb-1">
              Final Customer Price (GST inc.)
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-blue-500">₹</span>
              <input
                type="number"
                min="0"
                value={finalPrice}
                onChange={(e) => {
                  const targetFinal = Math.max(0, Number(e.target.value));
                  const calculatedBase = Math.round((targetFinal * 100) / (100 + Number(gstPercent || 18)));
                  setBasePrice(calculatedBase);
                }}
                className="w-full pl-7 pr-3 py-2 text-xs border border-blue-300 bg-blue-50/30 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold text-blue-900"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">GST Rate (%)</label>
            <select
              value={gstPercent}
              onChange={(e) => setGstPercent(Number(e.target.value))}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white font-semibold text-slate-800"
            >
              <option value={18}>18% (Standard CCTV, Services & Hardware)</option>
              <option value={12}>12% (Telecom / Network Gear)</option>
              <option value={28}>28% (Luxury / Gate Automation)</option>
              <option value={5}>5% (Basic Sensors)</option>
              <option value={0}>0% (Exempt)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Unit Type</label>
            <select
              value={unitType}
              onChange={(e) => setUnitType(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white font-semibold text-slate-800"
            >
              {COMMON_UNIT_TYPES.map((u) => (
                <option key={u} value={u}>{u}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Live Calculation */}
        <div className="p-3.5 bg-blue-50 rounded-xl border border-blue-200 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold text-blue-950 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-blue-600" />
              Authoritative Final Customer Price (GST included)
            </div>
            <div className="text-[10px] text-slate-600">
              Base (₹{basePrice.toLocaleString('en-IN')}) + GST {gstPercent}% (₹{gstAmount.toLocaleString('en-IN')})
            </div>
          </div>
          <div className="text-right">
            <div className="text-base font-extrabold text-blue-700">₹{finalPrice.toLocaleString('en-IN')}</div>
            <div className="text-[10px] font-bold text-blue-600">{unitType}</div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
          <button
            type="button"
            disabled={isSaving}
            onClick={onClose}
            className="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl shadow-xs transition-all cursor-pointer flex items-center gap-1.5"
          >
            {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
            <span>Save Pricing</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};
