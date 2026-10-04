import React, { useState, useMemo, useEffect } from 'react';
import { Product, ServiceItem, ProductUnitType, PRODUCT_UNIT_TYPES } from '../../types';
import { Modal } from '../common/Modal';
import { Loader2, Check, Sparkles, AlertCircle, DollarSign } from 'lucide-react';
import { calculateCostProfitPricing, getInitialCostAndProfit, CostProfitPricing } from '../../utils/pricingUtils';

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
  onUpdatePrice: (
    id: string, 
    newBasePrice: number, 
    newGstPercent: number, 
    newUnitType: any,
    pricingUpdates?: CostProfitPricing
  ) => Promise<void>;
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

  const rawItemName = 'productName' in targetItem && targetItem.productName 
    ? targetItem.productName 
    : ('serviceName' in targetItem && targetItem.serviceName 
      ? targetItem.serviceName 
      : targetItem.name || 'Item');
  const itemName = rawItemName.replace(/\bProteq\b/gi, 'Prama');

  const itemId = 'productId' in targetItem && targetItem.productId ? targetItem.productId : targetItem.id;
  const rawBrand = targetItem.brand || 'Homotoz';
  const itemBrand = rawBrand === 'Proteq' ? 'Prama' : rawBrand;
  const itemCategory = targetItem.category || ('categoryName' in targetItem ? targetItem.categoryName : 'General');

  const initialPricing = getInitialCostAndProfit(targetItem as any, {
    basePrice: targetItem.basePrice
  });

  const [productCost, setProductCost] = useState<number>(initialPricing.productCost);
  const [profitAmount, setProfitAmount] = useState<number>(initialPricing.profitAmount);
  const [gstPercent, setGstPercent] = useState<number>(targetItem.gstPercent || targetItem.gstRate || initialPricing.gstRate || 18);
  const [unitType, setUnitType] = useState<string>(targetItem.unitType || 'Per Piece');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (targetItem) {
      const p = getInitialCostAndProfit(targetItem as any, {
        basePrice: targetItem.basePrice
      });
      setProductCost(p.productCost);
      setProfitAmount(p.profitAmount);
      setGstPercent(targetItem.gstPercent || targetItem.gstRate || p.gstRate || 18);
      setUnitType(targetItem.unitType || 'Per Piece');
      setError(null);
    }
  }, [targetItem]);

  // GST calculated ONLY on Profit, NOT on Product Cost
  // Final Customer Price = Product Cost + Profit + GST Amount
  const pricingResult = useMemo(() => {
    return calculateCostProfitPricing(productCost, profitAmount, gstPercent);
  }, [productCost, profitAmount, gstPercent]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (productCost < 0) {
      setError('Product Cost cannot be negative');
      return;
    }
    if (profitAmount < 0) {
      setError('Profit cannot be negative');
      return;
    }
    if (gstPercent < 0 || gstPercent > 100) {
      setError('GST % must be between 0% and 100%');
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      await onUpdatePrice(
        targetItem.id, 
        pricingResult.productCost + pricingResult.profitAmount, 
        gstPercent, 
        unitType,
        pricingResult
      );
      addToast('success', 'Price Updated', `New price for ${itemName} set to ₹${pricingResult.finalCustomerPrice.toLocaleString('en-IN')} / ${unitType}`);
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
      title="Quick Price & Cost Master Update"
      subtitle={`Adjust authoritative cost & profit rates for ${itemName}`}
      maxWidth="lg"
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
            <strong>Production Pricing:</strong> GST is calculated ONLY on Profit. Final price updates live on Android.
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Product Cost (₹) <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">₹</span>
              <input
                type="number"
                min="0"
                step="0.01"
                required
                value={productCost}
                onChange={(e) => setProductCost(Math.max(0, Number(e.target.value)))}
                className="w-full pl-7 pr-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold text-slate-900"
              />
            </div>
            <p className="text-[10px] text-slate-400 mt-0.5">Procurement cost (admin editable)</p>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Profit Margin (₹) <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">₹</span>
              <input
                type="number"
                min="0"
                step="0.01"
                required
                value={profitAmount}
                onChange={(e) => setProfitAmount(Math.max(0, Number(e.target.value)))}
                className="w-full pl-7 pr-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold text-slate-900"
              />
            </div>
            <p className="text-[10px] text-slate-400 mt-0.5">Margin before tax (admin editable)</p>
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
              <option value={18}>18% (Standard Rate on Profit)</option>
              <option value={12}>12% (Telecom / Network Gear)</option>
              <option value={28}>28% (Luxury / Gate Automation)</option>
              <option value={5}>5% (Basic Sensors)</option>
              <option value={0}>0% (Exempt)</option>
            </select>
            <p className="text-[10px] text-slate-400 mt-0.5">Applied strictly on Profit</p>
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

        {/* Live Calculation Breakdown */}
        <div className="p-4 bg-gradient-to-r from-blue-50 to-indigo-50/50 rounded-xl border border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="text-[11px] font-bold text-blue-950 flex items-center gap-1.5">
              <DollarSign className="w-3.5 h-3.5 text-blue-600" />
              <span>Calculation Breakdown</span>
              <span className="text-[9px] font-extrabold uppercase bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded border border-emerald-200">
                GST on Profit Only
              </span>
            </div>
            <div className="text-xs text-slate-600 font-mono">
              ₹{productCost.toLocaleString('en-IN')} (Cost) + ₹{profitAmount.toLocaleString('en-IN')} (Profit) + ₹{pricingResult.gstAmount.toFixed(2)} (GST {gstPercent}%)
            </div>
          </div>
          <div className="sm:text-right bg-white px-3.5 py-2 rounded-xl border border-blue-200 shadow-2xs">
            <div className="text-[10px] font-bold text-slate-500 uppercase">Final Customer Price</div>
            <div className="text-xl font-black text-blue-700">₹{pricingResult.finalCustomerPrice.toLocaleString('en-IN')}</div>
            <div className="text-[10px] font-bold text-blue-600">{unitType} • Read-only</div>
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
