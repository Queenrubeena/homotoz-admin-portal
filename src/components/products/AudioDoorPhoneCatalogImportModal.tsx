import React, { useState, useMemo } from 'react';
import { Modal } from '../common/Modal';
import { useAdminData } from '../../context/AdminDataContext';
import { 
  RAW_YASHICOM_AUDIO_DOOR_PHONE_MASTER_DEFINITIONS,
  YashicomAudioDoorPhoneMasterTemplate,
  calculateGstForYashicomItem
} from '../../data/homeSecurityPresets';
import { 
  Check, 
  RefreshCw, 
  Sparkles, 
  ShieldCheck, 
  Layers, 
  AlertCircle, 
  Tag, 
  CheckCircle2, 
  Phone,
  Lock,
  Zap,
  Wrench,
  AlertTriangle
} from 'lucide-react';

interface AudioDoorPhoneCatalogImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportSingleItem: (item: YashicomAudioDoorPhoneMasterTemplate) => Promise<void>;
  onImportAllItems: (items: YashicomAudioDoorPhoneMasterTemplate[]) => Promise<void>;
}

export const AudioDoorPhoneCatalogImportModal: React.FC<AudioDoorPhoneCatalogImportModalProps> = ({
  isOpen,
  onClose,
  onImportSingleItem,
  onImportAllItems
}) => {
  const { products, settings, addToast } = useAdminData();
  const [importingId, setImportingId] = useState<string | null>(null);
  const [isBulkImporting, setIsBulkImporting] = useState(false);

  const hardwareGstRate = Number(settings?.defaultHardwareGst ?? 18);
  const serviceGstRate = Number(settings?.defaultServiceGst ?? 18);

  // Determine existing status in Firestore
  const itemsWithStatus = useMemo(() => {
    return RAW_YASHICOM_AUDIO_DOOR_PHONE_MASTER_DEFINITIONS.map((template) => {
      const existing = products.find(
        (p) =>
          p.id === template.productId ||
          p.productId === template.productId ||
          (p.category === 'Home Security' && p.name === template.name)
      );

      const gst = calculateGstForYashicomItem(template, hardwareGstRate, serviceGstRate);
      const gstAmount = Math.round((template.basePrice * gst.gstRate) / 100);

      return {
        ...template,
        gstRate: gst.gstRate,
        gstAmount: gstAmount,
        finalPrice: gst.finalPrice,
        isExisting: !!existing,
        existingPrice: existing ? (existing.basePrice ?? existing.price) : null,
        existingUnit: existing ? existing.unitType : null,
        existingActive: existing ? (existing.active !== undefined ? existing.active : existing.isActive) : null
      };
    });
  }, [products, hardwareGstRate, serviceGstRate]);

  const existingCount = itemsWithStatus.filter((i) => i.isExisting).length;
  const totalCount = itemsWithStatus.length;

  const handleImportSingle = async (item: YashicomAudioDoorPhoneMasterTemplate) => {
    setImportingId(item.productId);
    try {
      await onImportSingleItem(item);
      addToast('success', 'Master Item Synced', `"${item.name}" synced to Firestore.`);
    } catch (e: any) {
      addToast('error', 'Sync Failed', e?.message || `Failed to sync ${item.name}`);
    } finally {
      setImportingId(null);
    }
  };

  const handleImportAll = async () => {
    setIsBulkImporting(true);
    try {
      await onImportAllItems(RAW_YASHICOM_AUDIO_DOOR_PHONE_MASTER_DEFINITIONS);
      addToast(
        'success',
        'Audio Door Phone Kit Synced',
        `Successfully synced all ${totalCount} Yashicom Single Floor Kit items into Firestore.`
      );
      onClose();
    } catch (e: any) {
      addToast('error', 'Bulk Sync Failed', e?.message || 'Failed to sync Audio Door Phone catalog');
    } finally {
      setIsBulkImporting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Yashicom Audio Door Phone Single Floor Kit Master Catalog"
      maxWidth="max-w-4xl"
    >
      <div className="space-y-4">
        {/* Header Notice Banner */}
        <div className="p-4 bg-gradient-to-r from-blue-900 to-indigo-900 text-white rounded-2xl flex items-start justify-between gap-4 shadow-md">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="p-1.5 bg-blue-500/30 rounded-lg text-blue-300">
                <Phone className="w-5 h-5" />
              </span>
              <h3 className="font-bold text-sm">Yashicom Single Floor Kit (Home Security)</h3>
            </div>
            <p className="text-xs text-blue-200/90 leading-relaxed">
              Official catalog definitions loaded dynamically into Firestore and streamed live to the Android Customer App without APK rebuilds.
            </p>
            <div className="flex items-center gap-3 pt-1 text-[11px] font-mono text-blue-300">
              <span>Category: Home Security</span>
              <span>•</span>
              <span>Subcategory: Audio Door Phone</span>
              <span>•</span>
              <span>Brand: Yashicom</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleImportAll}
            disabled={isBulkImporting}
            className="shrink-0 px-4 py-2.5 bg-blue-500 hover:bg-blue-400 text-white text-xs font-bold rounded-xl shadow-lg transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {isBulkImporting ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Syncing Master...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Sync All 6 Master Items</span>
              </>
            )}
          </button>
        </div>

        {/* Welder Notice Indicator */}
        <div className="p-3 bg-amber-50 border border-amber-300 rounded-xl flex items-start gap-2.5 text-xs text-amber-900">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold text-amber-950">Mandatory Customer Notice Enforced:</span>
            <p className="text-[11px] text-amber-800 mt-0.5">
              &ldquo;Electronic lock welding ke liye customer ko welder arrange karna hoga.&rdquo;
            </p>
          </div>
        </div>

        {/* Catalog Items Table */}
        <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
          <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200 flex items-center justify-between text-xs font-semibold text-slate-700">
            <span>Yashicom Kit Items ({existingCount} / {totalCount} in Firestore)</span>
            <span className="text-[11px] text-slate-500 font-normal">
              Hardware GST: {hardwareGstRate}% | Service GST: {serviceGstRate}%
            </span>
          </div>

          <div className="divide-y divide-slate-100 max-h-[420px] overflow-y-auto">
            {itemsWithStatus.map((item) => (
              <div
                key={item.productId}
                className="p-3.5 hover:bg-slate-50/80 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="w-12 h-12 object-cover rounded-xl border border-slate-200 shrink-0 bg-slate-100"
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = 'none';
                    }}
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-slate-900">{item.name}</span>
                      <span className="text-[10px] px-2 py-0.5 bg-blue-50 text-blue-700 font-semibold rounded-md border border-blue-200">
                        {item.brand}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 bg-slate-100 text-slate-600 font-medium rounded-md">
                        {item.unitType}
                      </span>
                      {item.isExisting ? (
                        <span className="text-[10px] px-2 py-0.5 bg-emerald-50 text-emerald-700 font-bold rounded-md flex items-center gap-1">
                          <Check className="w-3 h-3" /> Live in Firestore
                        </span>
                      ) : (
                        <span className="text-[10px] px-2 py-0.5 bg-amber-50 text-amber-700 font-bold rounded-md">
                          Not Synced
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 truncate max-w-md mt-0.5">
                      {item.description}
                    </p>
                    <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                      Model: {item.model} | Scope: {item.specifications}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                  <div className="text-right">
                    {item.isExisting && item.existingPrice !== null ? (
                      <div>
                        <div className="font-black text-slate-900 text-sm font-mono">
                          {item.existingPrice > 0 ? `₹${item.existingPrice.toLocaleString('en-IN')}` : 'Price Pending (₹0)'}
                        </div>
                        <div className="text-[10px] text-emerald-600 font-medium">
                          Custom Admin Price (Preserved)
                        </div>
                      </div>
                    ) : item.basePrice > 0 ? (
                      <div>
                        <div className="font-black text-slate-900 text-sm font-mono">
                          ₹{item.basePrice.toLocaleString('en-IN')}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          + ₹{item.gstAmount} GST ({item.gstRate}%) = ₹{item.finalPrice}
                        </div>
                      </div>
                    ) : (
                      <div>
                        <div className="font-bold text-amber-700 text-xs bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                          Price Pending
                        </div>
                        <div className="text-[10px] text-slate-400">
                          Set manually in Admin
                        </div>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleImportSingle(item)}
                    disabled={importingId === item.productId || isBulkImporting}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1 cursor-pointer ${
                      item.isExisting
                        ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
                        : 'bg-blue-600 hover:bg-blue-500 text-white shadow-xs'
                    }`}
                  >
                    {importingId === item.productId ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : item.isExisting ? (
                      <RefreshCw className="w-3.5 h-3.5" />
                    ) : (
                      <Check className="w-3.5 h-3.5" />
                    )}
                    <span>{item.isExisting ? 'Update' : 'Import'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between pt-2">
          <div className="text-xs text-slate-500 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-blue-600" />
            <span>Admin edits immediately propagate to Android Customer Mobile App in real time.</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-xs"
          >
            Close
          </button>
        </div>
      </div>
    </Modal>
  );
};
