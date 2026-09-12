import React, { useState } from 'react';
import { CatalogReadinessStats, CatalogReadinessFilter, CatalogItemAudit } from '../../types';
import {
  AlertTriangle,
  CheckCircle2,
  Image as ImageIcon,
  DollarSign,
  Tag,
  PauseCircle,
  Sparkles,
  Zap,
  ArrowRight,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  Filter,
  RefreshCw,
  SlidersHorizontal,
  ExternalLink,
  Edit2
} from 'lucide-react';

interface CatalogReadinessAuditProps {
  stats: CatalogReadinessStats;
  currentFilter: CatalogReadinessFilter;
  onFilterChange: (filter: CatalogReadinessFilter) => void;
  title?: string;
  subtitle?: string;
  onQuickFixPrice?: (audit: CatalogItemAudit) => void;
  onQuickFixImage?: (audit: CatalogItemAudit) => void;
  flaggedItems?: CatalogItemAudit[];
}

export const CatalogReadinessAudit: React.FC<CatalogReadinessAuditProps> = ({
  stats,
  currentFilter,
  onFilterChange,
  title = 'Catalog Launch Readiness',
  subtitle = 'Verify all SKUs meet production launch requirements before customer app rollout',
  onQuickFixPrice,
  onQuickFixImage,
  flaggedItems = []
}) => {
  const [showFlaggedDrawer, setShowFlaggedDrawer] = useState(false);

  const isComplete = stats.readinessPercent === 100;
  const isHigh = stats.readinessPercent >= 85;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden mb-6">
      {/* Top Banner: Real-time Live Sync & Launch Status */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-850 to-blue-950 text-white px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-inner ${
            isComplete ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
          }`}>
            {isComplete ? <ShieldCheck className="w-5 h-5" /> : <Zap className="w-5 h-5" />}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold tracking-tight text-white">{title}</h3>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                isComplete 
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' 
                  : isHigh 
                    ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30' 
                    : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
              }`}>
                {isComplete ? 'Launch Ready (100%)' : `${stats.readinessPercent}% Production Ready`}
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-0.5 line-clamp-1">{subtitle}</p>
          </div>
        </div>

        {/* Live sync callout */}
        <div className="flex items-center gap-2 text-[11px] bg-white/10 backdrop-blur-xs px-3 py-1.5 rounded-xl border border-white/10 text-slate-200">
          <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span>
            <strong>Live Firestore Sync:</strong> Prices & images push live to Android without APK rebuild.
          </span>
        </div>
      </div>

      {/* Main Readiness Gauge & Filter Pills */}
      <div className="p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          {/* Progress Bar & Summary */}
          <div className="flex-1 min-w-[240px]">
            <div className="flex items-center justify-between text-xs mb-1.5 font-semibold">
              <span className="text-slate-700">
                Production-Ready SKUs: <strong className="text-slate-900">{stats.productionReady}</strong> / {stats.totalSkus}
              </span>
              <span className={`font-bold ${
                isComplete ? 'text-emerald-600' : isHigh ? 'text-blue-600' : 'text-amber-600'
              }`}>
                {stats.readinessPercent}%
              </span>
            </div>
            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden flex">
              <div
                className={`h-full transition-all duration-500 rounded-full ${
                  isComplete ? 'bg-emerald-500' : isHigh ? 'bg-blue-600' : 'bg-amber-500'
                }`}
                style={{ width: `${stats.readinessPercent}%` }}
              />
            </div>
            <div className="flex items-center gap-3 text-[11px] text-slate-500 mt-1.5">
              <span>GST Included Prices: <strong>Authoritative</strong></span>
              <span>•</span>
              <span>Cloud Photos: <strong>Live In Storage</strong></span>
              <span>•</span>
              <span>Customer App Hardcoding: <strong>None (0%)</strong></span>
            </div>
          </div>

          {/* Quick Drawer Toggle */}
          {flaggedItems.length > 0 && (
            <button
              type="button"
              onClick={() => setShowFlaggedDrawer(!showFlaggedDrawer)}
              className="px-3.5 py-2 text-xs font-bold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition-all flex items-center gap-1.5 self-start lg:self-auto shrink-0"
            >
              <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
              <span>{showFlaggedDrawer ? 'Hide Audit Log' : `View ${flaggedItems.length} Flagged SKUs`}</span>
              {showFlaggedDrawer ? <ChevronUp className="w-3.5 h-3.5 text-slate-400" /> : <ChevronDown className="w-3.5 h-3.5 text-slate-400" />}
            </button>
          )}
        </div>

        {/* Readiness Filter Pills */}
        <div className="pt-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
            <Filter className="w-3 h-3" />
            <span>Filter Catalog by Production Readiness</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* All SKUs */}
            <button
              type="button"
              onClick={() => onFilterChange('all')}
              className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 border ${
                currentFilter === 'all'
                  ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <span>All Catalog Items</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                currentFilter === 'all' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
              }`}>
                {stats.totalSkus}
              </span>
            </button>

            {/* Missing Price Filter */}
            <button
              type="button"
              onClick={() => onFilterChange('missing_price')}
              className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 border ${
                currentFilter === 'missing_price'
                  ? 'bg-rose-600 text-white border-rose-600 shadow-xs ring-2 ring-rose-200'
                  : stats.missingPrice > 0
                    ? 'bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <DollarSign className={`w-3.5 h-3.5 ${currentFilter === 'missing_price' ? 'text-white' : 'text-rose-600'}`} />
              <span>Missing Price</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                currentFilter === 'missing_price' ? 'bg-white/20 text-white' : 'bg-rose-200 text-rose-900 font-extrabold'
              }`}>
                {stats.missingPrice}
              </span>
            </button>

            {/* Missing Image Filter */}
            <button
              type="button"
              onClick={() => onFilterChange('missing_image')}
              className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 border ${
                currentFilter === 'missing_image'
                  ? 'bg-amber-600 text-white border-amber-600 shadow-xs ring-2 ring-amber-200'
                  : stats.missingImage > 0
                    ? 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <ImageIcon className={`w-3.5 h-3.5 ${currentFilter === 'missing_image' ? 'text-white' : 'text-amber-600'}`} />
              <span>Missing / Placeholder Image</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                currentFilter === 'missing_image' ? 'bg-white/20 text-white' : 'bg-amber-200 text-amber-900 font-extrabold'
              }`}>
                {stats.missingImage}
              </span>
            </button>

            {/* Missing Category or Variant */}
            <button
              type="button"
              onClick={() => onFilterChange('missing_category_variant')}
              className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 border ${
                currentFilter === 'missing_category_variant'
                  ? 'bg-purple-600 text-white border-purple-600 shadow-xs ring-2 ring-purple-200'
                  : stats.missingCategoryVariant > 0
                    ? 'bg-purple-50 text-purple-800 border-purple-200 hover:bg-purple-100'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Tag className={`w-3.5 h-3.5 ${currentFilter === 'missing_category_variant' ? 'text-white' : 'text-purple-600'}`} />
              <span>Missing Category / Variant</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                currentFilter === 'missing_category_variant' ? 'bg-white/20 text-white' : 'bg-purple-200 text-purple-900 font-extrabold'
              }`}>
                {stats.missingCategoryVariant}
              </span>
            </button>

            {/* Inactive Items */}
            <button
              type="button"
              onClick={() => onFilterChange('inactive')}
              className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 border ${
                currentFilter === 'inactive'
                  ? 'bg-slate-700 text-white border-slate-700 shadow-xs ring-2 ring-slate-200'
                  : stats.inactive > 0
                    ? 'bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <PauseCircle className={`w-3.5 h-3.5 ${currentFilter === 'inactive' ? 'text-white' : 'text-slate-500'}`} />
              <span>Inactive Items</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                currentFilter === 'inactive' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-800'
              }`}>
                {stats.inactive}
              </span>
            </button>

            {/* Production Ready Filter */}
            <button
              type="button"
              onClick={() => onFilterChange('ready')}
              className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 border ${
                currentFilter === 'ready'
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs ring-2 ring-emerald-200'
                  : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
              }`}
            >
              <CheckCircle2 className={`w-3.5 h-3.5 ${currentFilter === 'ready' ? 'text-white' : 'text-emerald-600'}`} />
              <span>Production Ready</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                currentFilter === 'ready' ? 'bg-white/20 text-white' : 'bg-emerald-200 text-emerald-900 font-extrabold'
              }`}>
                {stats.productionReady}
              </span>
            </button>
          </div>
        </div>

        {/* Active Filter Notification Bar */}
        {currentFilter !== 'all' && (
          <div className="mt-3 p-2.5 bg-blue-50 border border-blue-200 rounded-xl flex items-center justify-between text-xs text-blue-900">
            <div className="flex items-center gap-2 font-medium">
              <SlidersHorizontal className="w-3.5 h-3.5 text-blue-600" />
              <span>
                Filtering view to: <strong>{currentFilter.replace(/_/g, ' ').toUpperCase()}</strong>
              </span>
            </div>
            <button
              type="button"
              onClick={() => onFilterChange('all')}
              className="text-[11px] font-bold text-blue-700 hover:text-blue-900 underline"
            >
              Clear Filter
            </button>
          </div>
        )}

        {/* Collapsible Flagged Items Quick Audit Drawer */}
        {showFlaggedDrawer && flaggedItems.length > 0 && (
          <div className="mt-4 border-t border-slate-100 pt-4">
            <h4 className="text-xs font-bold text-slate-900 mb-2 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span>Catalog Audit Detail: {flaggedItems.length} items requiring attention before launch</span>
            </h4>
            <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl bg-slate-50/50">
              {flaggedItems.map((audit) => (
                <div key={audit.id} className="p-3 flex items-center justify-between gap-3 hover:bg-white transition-colors">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-white border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                      {audit.imageUrl && !audit.hasMissingImage ? (
                        <img
                          src={audit.imageUrl}
                          alt={audit.name}
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <ImageIcon className="w-5 h-5 text-amber-500 opacity-60" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-bold text-slate-900 truncate">{audit.name}</span>
                        <span className="px-1.5 py-0.2 text-[9px] font-mono bg-slate-200 text-slate-700 rounded-md">
                          {audit.id}
                        </span>
                        <span className="px-1.5 py-0.2 text-[9px] font-semibold bg-blue-100 text-blue-800 rounded-md">
                          {audit.type === 'product' ? 'Product' : 'Service'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5 flex-wrap">
                        <span>Brand: <strong>{audit.brand}</strong></span>
                        <span>•</span>
                        <span>Cat: <strong>{audit.category}</strong></span>
                        <span>•</span>
                        <span>Price: <strong>₹{audit.finalCustomerPrice} (GST inc.)</strong></span>
                      </div>
                      {/* Reason chips */}
                      <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                        {audit.readinessReasons.map((r, i) => (
                          <span
                            key={i}
                            className="px-2 py-0.5 bg-rose-50 border border-rose-200 text-rose-800 text-[10px] font-bold rounded-md"
                          >
                            ⚠️ {r}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    {audit.hasMissingPrice && onQuickFixPrice && (
                      <button
                        type="button"
                        onClick={() => onQuickFixPrice(audit)}
                        className="px-2.5 py-1 text-[11px] font-bold bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors flex items-center gap-1"
                      >
                        <DollarSign className="w-3 h-3" />
                        <span>Fix Price</span>
                      </button>
                    )}
                    {audit.hasMissingImage && onQuickFixImage && (
                      <button
                        type="button"
                        onClick={() => onQuickFixImage(audit)}
                        className="px-2.5 py-1 text-[11px] font-bold bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200 rounded-lg transition-colors flex items-center gap-1"
                      >
                        <ImageIcon className="w-3 h-3" />
                        <span>Upload Photo</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
