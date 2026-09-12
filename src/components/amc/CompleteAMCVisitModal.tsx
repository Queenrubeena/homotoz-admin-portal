import React, { useState } from 'react';
import { AMCVisit } from '../../types';
import { 
  X, 
  CheckCircle2, 
  Wrench, 
  FileText, 
  UserCheck, 
  Clock, 
  ShieldCheck, 
  Check, 
  Plus, 
  Trash2 
} from 'lucide-react';

interface CompleteAMCVisitModalProps {
  isOpen: boolean;
  onClose: () => void;
  visit: AMCVisit | null;
  onComplete: (visitId: string, completionData: {
    technicianRemarks: string;
    checklist?: Array<{ item: string; done: boolean }>;
    customerFeedbackRating?: number;
    completionNotes?: string;
  }) => Promise<void>;
}

export const CompleteAMCVisitModal: React.FC<CompleteAMCVisitModalProps> = ({
  isOpen,
  onClose,
  visit,
  onComplete
}) => {
  const [remarks, setRemarks] = useState('All preventative maintenance checks completed satisfactorily. Device optics cleaned and firmware verified.');
  const [rating, setRating] = useState<number>(5);
  const [checklist, setChecklist] = useState<Array<{ item: string; done: boolean }>>([
    { item: 'Physical inspection & lens/sensor cleaning', done: true },
    { item: 'Power supply & battery backup health check', done: true },
    { item: 'Cabling & connector tightness verification', done: true },
    { item: 'Firmware & recording/storage playback test', done: true },
    { item: 'Mobile app connectivity & alert testing', done: true }
  ]);
  const [newItemText, setNewItemText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  React.useEffect(() => {
    if (isOpen && visit) {
      if (visit.checklist && visit.checklist.length > 0) {
        setChecklist(visit.checklist.map((c) => ({ ...c, done: true })));
      }
    }
  }, [isOpen, visit]);

  if (!isOpen || !visit) return null;

  const handleToggleChecklist = (index: number) => {
    setChecklist(
      checklist.map((c, i) => (i === index ? { ...c, done: !c.done } : c))
    );
  };

  const handleAddChecklistItem = () => {
    if (newItemText.trim()) {
      setChecklist([...checklist, { item: newItemText.trim(), done: true }]);
      setNewItemText('');
    }
  };

  const handleRemoveChecklistItem = (index: number) => {
    setChecklist(checklist.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await onComplete(visit.id, {
        technicianRemarks: remarks.trim(),
        checklist,
        customerFeedbackRating: rating
      });
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="fixed inset-0" onClick={onClose} />
      <div 
        className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden z-10 my-4 flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center text-white shadow-md">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Complete AMC Service Visit</h2>
              <p className="text-xs text-slate-400">Record technician remarks and deduct 1 visit entitlement from contract</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Visit Information Banner */}
          <div className="bg-emerald-50/60 p-4 rounded-xl border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div>
              <div className="font-bold text-slate-900 text-sm">{visit.customerName}</div>
              <div className="text-slate-600 mt-0.5">Visit #{visit.visitSequenceNumber || 1} • Contract #{visit.subscriptionNumber}</div>
              <div className="text-slate-500 mt-0.5">{visit.serviceCategory} • {visit.visitType?.replace('_', ' ')}</div>
            </div>
            <div className="text-right">
              <span className="font-semibold text-emerald-800">
                Technician: {visit.technicianName || 'Field Technician'}
              </span>
              <div className="text-slate-500 mt-0.5">Scheduled: {visit.scheduledDate}</div>
            </div>
          </div>

          {/* Checklist Verification */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700">
              Service Checklist Items Completed ({checklist.filter((c) => c.done).length}/{checklist.length})
            </label>
            <div className="space-y-1.5">
              {checklist.map((item, idx) => (
                <div
                  key={idx}
                  onClick={() => handleToggleChecklist(idx)}
                  className={`flex items-center justify-between p-2.5 rounded-lg border text-xs transition-all cursor-pointer ${
                    item.done
                      ? 'bg-emerald-50/70 border-emerald-300 text-emerald-900'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div className={`w-4 h-4 rounded flex items-center justify-center border ${
                      item.done ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-slate-300'
                    }`}>
                      {item.done && <Check className="w-3 h-3" />}
                    </div>
                    <span className={item.done ? 'font-medium' : ''}>{item.item}</span>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRemoveChecklistItem(idx);
                    }}
                    className="text-slate-400 hover:text-rose-600 p-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            {/* Add Custom Item */}
            <div className="flex gap-2 pt-1">
              <input
                type="text"
                value={newItemText}
                onChange={(e) => setNewItemText(e.target.value)}
                placeholder="Add custom task item..."
                className="flex-1 px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddChecklistItem();
                  }
                }}
              />
              <button
                type="button"
                onClick={handleAddChecklistItem}
                className="px-3 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors cursor-pointer"
              >
                Add Item
              </button>
            </div>
          </div>

          {/* Technician Remarks */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Technician Remarks & Actions Taken *</label>
            <textarea
              rows={3}
              required
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Detail observations, firmware versions, camera realignment or parts replaced..."
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:outline-none"
            />
          </div>

          {/* Customer Satisfaction Rating */}
          <div className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-200">
            <span className="text-xs font-semibold text-slate-700">Customer Satisfaction Rating</span>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className={`text-lg transition-colors cursor-pointer ${
                    rating >= star ? 'text-amber-400' : 'text-slate-300'
                  }`}
                >
                  ★
                </button>
              ))}
              <span className="text-xs font-bold text-slate-700 ml-1.5">{rating} / 5</span>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-xs transition-colors cursor-pointer disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{isSubmitting ? 'Finalizing Visit...' : 'Complete Service Visit'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
