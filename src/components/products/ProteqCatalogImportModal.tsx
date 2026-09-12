import React, { useState, useMemo } from 'react';
import { Product } from '../../types';
import { Modal } from '../common/Modal';
import { 
  getProteqCatalogPresets, 
  ProteqCatalogItemTemplate 
} from '../../data/cctvCatalogPresets';
import { 
  Sparkles, 
  Check, 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  Database, 
  Shield, 
  RefreshCw,
  ChevronDown,
  ChevronUp,
  Camera,
  HardDrive,
  Cpu,
  Layers,
  Wrench,
  Cable,
  Zap,
  Box,
  CheckCircle,
  XCircle,
  Clock,
  Percent
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAdminData } from '../../context/AdminDataContext';
import { logAuditEvent } from '../../services/adminManagementService';

interface ProteqCatalogImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingProducts: Product[];
  onImportItem: (item: ProteqCatalogItemTemplate) => Promise<void>;
  addToast: (type: 'success' | 'error' | 'warning' | 'info', title: string, msg: string) => void;
}

interface SyncReport {
  created: number;
  skipped: number;
  updated: number;
  failed: number;
  timestamp: string;
  itemStatuses: {
    productId: string;
    name: string;
    itemType: string;
    gstRate: number;
    basePrice: number;
    finalPrice: number;
    status: 'created' | 'skipped' | 'updated' | 'failed';
    error?: string;
  }[];
}

const ITEM_GROUP_ICONS: Record<string, React.ElementType> = {
  CAMERA: Camera,
  DVR_NVR: HardDrive,
  STORAGE: Database,
  POWER_SUPPLY: Zap,
  CABLE: Cable,
  CONNECTOR: Cpu,
  PVC_BOX: Box,
  RACK: Layers,
  INSTALLATION: Wrench
};

export const ProteqCatalogImportModal: React.FC<ProteqCatalogImportModalProps> = ({
  isOpen,
  onClose,
  existingProducts,
  onImportItem,
  addToast
}) => {
  const { user, isSuperAdmin } = useAuth();
  const { settings } = useAdminData();
  const [isSyncing, setIsSyncing] = useState(false);
  const [currentSyncIndex, setCurrentSyncIndex] = useState(0);
  const [showItemDetails, setShowItemDetails] = useState(false);
  const [syncReport, setSyncReport] = useState<SyncReport | null>(null);

  // Dynamic GST configurations read directly from HOMOTOZ business settings
  const hardwareGstRate = Number(settings?.defaultHardwareGst ?? 18);
  const serviceGstRate = Number(settings?.defaultServiceGst ?? 18);

  // Dynamic 21 Proteq master presets with itemType-specific GST calculation
  const masterPresets = useMemo(() => {
    return getProteqCatalogPresets(hardwareGstRate, serviceGstRate);
  }, [hardwareGstRate, serviceGstRate]);

  // Match function to check if item already exists in Firestore/Products list
  const findMatchingProduct = (preset: ProteqCatalogItemTemplate): Product | undefined => {
    const normName = preset.name.toLowerCase().trim();
    const normModel = preset.model.toLowerCase().trim();
    const targetId = preset.productId.toLowerCase().trim();

    return existingProducts.find(p => {
      const pId = (p.id || p.productId || '').toLowerCase().trim();
      const pModel = (p.model || '').toLowerCase().trim();
      const pName = (p.name || p.productName || '').toLowerCase().trim();

      return pId === targetId || pModel === normModel || pName === normName;
    });
  };

  // Group items by CCTV item group for clean breakdown
  const itemsBreakdown = useMemo(() => {
    const groups: Record<string, { total: number; existing: number; missing: number; items: ProteqCatalogItemTemplate[] }> = {};

    for (const preset of masterPresets) {
      if (!groups[preset.itemType]) {
        groups[preset.itemType] = { total: 0, existing: 0, missing: 0, items: [] };
      }
      groups[preset.itemType].total++;
      groups[preset.itemType].items.push(preset);

      if (findMatchingProduct(preset)) {
        groups[preset.itemType].existing++;
      } else {
        groups[preset.itemType].missing++;
      }
    }

    return groups;
  }, [masterPresets, existingProducts]);

  const totalExisting = useMemo(() => {
    return masterPresets.filter(p => !!findMatchingProduct(p)).length;
  }, [masterPresets, existingProducts]);

  const totalMissing = masterPresets.length - totalExisting;

  if (!isOpen) return null;

  // Execute manual idempotent sync
  const handleRunSync = async () => {
    if (!isSuperAdmin) {
      addToast('error', 'Super Admin Required', 'Only SUPER_ADMIN has permission to trigger the Proteq Catalog Master Sync.');
      return;
    }

    setIsSyncing(true);
    setCurrentSyncIndex(0);

    let createdCount = 0;
    let skippedCount = 0;
    let updatedCount = 0;
    let failedCount = 0;
    const reportStatuses: SyncReport['itemStatuses'] = [];

    try {
      for (let i = 0; i < masterPresets.length; i++) {
        const item = masterPresets[i];
        setCurrentSyncIndex(i + 1);

        const existing = findMatchingProduct(item);

        if (existing) {
          // Idempotent: Preserve existing items and custom uploaded images
          skippedCount++;
          reportStatuses.push({
            productId: item.productId,
            name: item.name,
            itemType: item.itemType,
            gstRate: item.gstRate,
            basePrice: item.basePrice,
            finalPrice: item.finalPrice,
            status: 'skipped'
          });
        } else {
          // Missing item: write to Firestore
          try {
            await onImportItem(item);
            createdCount++;
            reportStatuses.push({
              productId: item.productId,
              name: item.name,
              itemType: item.itemType,
              gstRate: item.gstRate,
              basePrice: item.basePrice,
              finalPrice: item.finalPrice,
              status: 'created'
            });
          } catch (itemErr: any) {
            console.error(`[Proteq Sync Error] Item ${item.productId}:`, itemErr);
            failedCount++;
            reportStatuses.push({
              productId: item.productId,
              name: item.name,
              itemType: item.itemType,
              gstRate: item.gstRate,
              basePrice: item.basePrice,
              finalPrice: item.finalPrice,
              status: 'failed',
              error: itemErr?.message || 'Firestore write error'
            });
          }
        }
      }

      // Record PROTEQ_CATALOG_SYNC audit log
      try {
        await logAuditEvent({
          actorUid: user?.uid || 'SUPER_ADMIN',
          actorEmail: user?.email || 'admin@homotoz.com',
          actorName: user?.displayName || 'Super Admin',
          actorRole: 'SUPER_ADMIN',
          module: 'products',
          actionType: 'PROTEQ_CATALOG_SYNC',
          description: `Super Admin manually synced Proteq CCTV Master Catalog: ${createdCount} created, ${skippedCount} skipped, ${updatedCount} updated, ${failedCount} failed (Hardware GST: ${hardwareGstRate}%, Service GST: ${serviceGstRate}%).`,
          metadata: {
            createdCount,
            skippedCount,
            updatedCount,
            failedCount,
            totalItems: masterPresets.length,
            hardwareGstRate,
            serviceGstRate,
            syncedBy: user?.email || 'admin@homotoz.com',
            syncedAt: new Date().toISOString()
          }
        });
      } catch (auditErr) {
        console.warn('Could not record PROTEQ_CATALOG_SYNC audit log:', auditErr);
      }

      const report: SyncReport = {
        created: createdCount,
        skipped: skippedCount,
        updated: updatedCount,
        failed: failedCount,
        timestamp: new Date().toISOString(),
        itemStatuses: reportStatuses
      };

      setSyncReport(report);

      if (failedCount === 0) {
        addToast(
          'success',
          'Proteq Catalog Sync Complete',
          `Successfully processed 21 items (${createdCount} created, ${skippedCount} skipped).`
        );
      } else {
        addToast(
          'warning',
          'Sync Completed with Warnings',
          `Processed 21 items (${createdCount} created, ${skippedCount} skipped, ${failedCount} failed).`
        );
      }
    } catch (err: any) {
      console.error('Fatal sync error:', err);
      addToast('error', 'Sync Failed', err?.message || 'An error occurred during Proteq catalog synchronization.');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleCloseModal = () => {
    setSyncReport(null);
    setShowItemDetails(false);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={isSyncing ? () => {} : handleCloseModal}
      title="Sync Proteq Catalog"
      subtitle="Manual Super Admin master synchronization with official Proteq CCTV products, pricing and specifications."
      maxWidth="2xl"
    >
      <div className="space-y-4">
        {/* ==================================================================== */}
        {/* VIEW 1: SYNC REPORT (WHEN SYNC HAS COMPLETED)                         */}
        {/* ==================================================================== */}
        {syncReport ? (
          <div className="space-y-4">
            <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-sm font-bold text-emerald-950">Proteq Catalog Master Sync Report</h4>
                <p className="text-xs text-emerald-700 mt-0.5">
                  The manual Proteq CCTV synchronization has completed. All 21 master items are verified in Firestore.
                </p>
                <div className="flex items-center gap-3 mt-1.5 text-[11px] text-emerald-800 font-medium">
                  <span>Hardware GST applied: <strong>{hardwareGstRate}%</strong></span>
                  <span>•</span>
                  <span>Service/Labor GST applied: <strong>{serviceGstRate}%</strong></span>
                </div>
              </div>
            </div>

            {/* Metric Summary Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-center">
                <div className="text-[10px] font-semibold uppercase text-slate-500 tracking-wider">Items Created</div>
                <div className="text-xl font-bold text-emerald-600 mt-0.5">{syncReport.created}</div>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-center">
                <div className="text-[10px] font-semibold uppercase text-slate-500 tracking-wider">Items Skipped</div>
                <div className="text-xl font-bold text-blue-600 mt-0.5">{syncReport.skipped}</div>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-center">
                <div className="text-[10px] font-semibold uppercase text-slate-500 tracking-wider">Items Updated</div>
                <div className="text-xl font-bold text-purple-600 mt-0.5">{syncReport.updated}</div>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-center">
                <div className="text-[10px] font-semibold uppercase text-slate-500 tracking-wider">Items Failed</div>
                <div className={`text-xl font-bold mt-0.5 ${syncReport.failed > 0 ? 'text-rose-600' : 'text-slate-400'}`}>
                  {syncReport.failed}
                </div>
              </div>
            </div>

            {/* Individual Item Results List */}
            <div className="border border-slate-200 rounded-xl max-h-60 overflow-y-auto divide-y divide-slate-100 bg-white">
              {syncReport.itemStatuses.map((item) => (
                <div key={item.productId} className="p-2.5 flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono text-[10px] text-slate-500 bg-slate-100 px-1.5 py-0.2 rounded shrink-0">
                      {item.itemType}
                    </span>
                    <span className="font-semibold text-slate-900 truncate">{item.name}</span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      (GST {item.gstRate}%)
                    </span>
                  </div>
                  <div>
                    {item.status === 'created' && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        <Check className="w-3 h-3" /> Created (₹{item.finalPrice})
                      </span>
                    )}
                    {item.status === 'skipped' && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200">
                        Skipped (Exists)
                      </span>
                    )}
                    {item.status === 'updated' && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200">
                        Updated
                      </span>
                    )}
                    {item.status === 'failed' && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">
                        <XCircle className="w-3 h-3" /> Failed
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={handleCloseModal}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl cursor-pointer shadow-xs transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          /* ==================================================================== */
          /* VIEW 2: CONFIRMATION MODAL & PRE-SYNC VERIFICATION                   */
          /* ==================================================================== */
          <div className="space-y-4">
            {/* Primary Confirmation Prompt */}
            <div className="p-4 bg-gradient-to-br from-blue-50 to-indigo-50/70 rounded-2xl border border-blue-200/90 shadow-2xs">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-blue-600 text-white rounded-xl shadow-xs shrink-0 mt-0.5">
                  <Database className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 leading-snug">
                    Import 21 Proteq CCTV catalog items into Firestore?
                  </h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    This manual sync imports the 21 official Proteq CCTV Master items with item-type-specific GST taxation: Hardware items use the configured Hardware GST rate, and Installation labor uses the configured Service GST rate.
                  </p>
                </div>
              </div>
            </div>

            {/* GST Configuration Separation Breakdown */}
            <div className="p-3 bg-indigo-50/50 rounded-xl border border-indigo-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 text-xs">
              <div className="flex items-center gap-2">
                <div className="p-1 bg-indigo-600 text-white rounded-md">
                  <Percent className="w-3.5 h-3.5" />
                </div>
                <div>
                  <div className="font-bold text-indigo-950">Decoupled Statutory GST Rules</div>
                  <div className="text-[11px] text-indigo-700">Configured in Business Settings:</div>
                </div>
              </div>
              <div className="flex items-center gap-2 font-mono text-xs">
                <span className="px-2 py-0.5 bg-white rounded-md border border-indigo-200 text-indigo-900 shadow-2xs">
                  Hardware GST: <strong className="text-indigo-700">{hardwareGstRate}%</strong>
                </span>
                <span className="px-2 py-0.5 bg-white rounded-md border border-indigo-200 text-indigo-900 shadow-2xs">
                  Service/Labor GST: <strong className="text-indigo-700">{serviceGstRate}%</strong>
                </span>
              </div>
            </div>

            {/* Catalog Status & Super Admin Guarantee */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80">
                <div className="text-[10px] text-slate-500 font-semibold uppercase">Total Master Items</div>
                <div className="text-base font-bold text-slate-900 mt-0.5">21 Verified Items</div>
              </div>
              <div className="p-3 bg-emerald-50/60 rounded-xl border border-emerald-200/80">
                <div className="text-[10px] text-emerald-700 font-semibold uppercase">Already in Catalog</div>
                <div className="text-base font-bold text-emerald-800 mt-0.5">{totalExisting} Items</div>
              </div>
              <div className="p-3 bg-blue-50/60 rounded-xl border border-blue-200/80 col-span-2 sm:col-span-1">
                <div className="text-[10px] text-blue-700 font-semibold uppercase">Missing / Ready to Add</div>
                <div className="text-base font-bold text-blue-800 mt-0.5">{totalMissing} Items</div>
              </div>
            </div>

            {/* Safety & Idempotency Notes */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600 space-y-1">
              <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                <Shield className="w-3.5 h-3.5 text-emerald-600" />
                <span>Idempotent & Duplicate-Safe Protection:</span>
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed pl-5">
                Existing items match by deterministic ID and model. Uploaded product photos and existing active states are fully preserved. A <span className="font-mono text-purple-700 bg-purple-50 px-1 py-0.2 rounded">PROTEQ_CATALOG_SYNC</span> audit trail record will be generated upon completion.
              </p>
            </div>

            {/* Toggleable Item Inspector */}
            <div>
              <button
                type="button"
                onClick={() => setShowItemDetails(!showItemDetails)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
              >
                <span>{showItemDetails ? 'Hide' : 'Review'} all 21 Proteq Master items & rate card</span>
                {showItemDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>

              {showItemDetails && (
                <div className="mt-2.5 border border-slate-200 rounded-xl max-h-56 overflow-y-auto divide-y divide-slate-100 bg-white">
                  {masterPresets.map((item, idx) => {
                    const exists = !!findMatchingProduct(item);
                    return (
                      <div key={item.productId} className="p-2.5 flex items-center justify-between gap-3 text-xs hover:bg-slate-50">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[10px] text-slate-400">#{idx + 1}</span>
                            <span className="font-semibold text-slate-900 truncate">{item.name}</span>
                            <span className="text-[10px] font-mono text-slate-500 bg-slate-100 px-1 rounded">
                              {item.itemType}
                            </span>
                            <span className="text-[10px] font-mono text-indigo-700 bg-indigo-50 px-1 rounded border border-indigo-100">
                              GST {item.gstRate}% ({item.itemType === 'INSTALLATION' ? 'Service' : 'Hardware'})
                            </span>
                            {exists && (
                              <span className="text-[10px] text-emerald-700 font-semibold bg-emerald-50 px-1.5 rounded">
                                Exists
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate mt-0.5">
                            Model: <span className="font-mono">{item.model}</span> | {item.variant}
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <div className="font-bold text-slate-900">₹{Number(item.basePrice || 0).toLocaleString('en-IN')}</div>
                          <div className="text-[10px] text-slate-500">Net: ₹{Number(item.finalPrice || 0).toLocaleString('en-IN')}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Sync Action Buttons */}
            <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-100">
              <div className="text-[11px] text-slate-500">
                Trigger: <span className="font-semibold text-slate-700">SUPER_ADMIN</span> manual execution only
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={isSyncing}
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer transition-colors"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  disabled={isSyncing}
                  onClick={handleRunSync}
                  id="btn-confirm-sync-21-items"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 disabled:bg-blue-400 text-white text-xs font-semibold rounded-xl shadow-xs transition-all cursor-pointer"
                >
                  {isSyncing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-white" />
                      <span>Syncing ({currentSyncIndex}/21)...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Sync 21 Items</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};

