import React, { useState, useEffect } from 'react';
import { AMCSubscription, AMCVisit, Technician } from '../../types';
import { 
  X, 
  CalendarPlus, 
  Calendar, 
  Clock, 
  UserCheck, 
  Wrench, 
  FileText, 
  CheckCircle2,
  ShieldCheck,
  AlertCircle
} from 'lucide-react';

interface ScheduleAMCVisitModalProps {
  isOpen: boolean;
  onClose: () => void;
  subscriptions: AMCSubscription[];
  technicians: Technician[];
  onScheduleVisit: (visitData: Omit<AMCVisit, 'id' | 'createdAt' | 'updatedAt'>) => Promise<AMCVisit>;
  preselectedSubscription?: AMCSubscription | null;
}

export const ScheduleAMCVisitModal: React.FC<ScheduleAMCVisitModalProps> = ({
  isOpen,
  onClose,
  subscriptions,
  technicians,
  onScheduleVisit,
  preselectedSubscription
}) => {
  const [selectedSubId, setSelectedSubId] = useState<string>('');
  const [visitType, setVisitType] = useState<AMCVisit['visitType']>('Routine_Maintenance');
  const [scheduledDate, setScheduledDate] = useState<string>('');
  const [scheduledTimeSlot, setScheduledTimeSlot] = useState<string>('Morning (10:00 AM - 01:00 PM)');
  const [selectedTechnicianId, setSelectedTechnicianId] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      setScheduledDate(tomorrow.toISOString().split('T')[0]);

      if (preselectedSubscription) {
        setSelectedSubId(preselectedSubscription.id);
      } else {
        const activeSubs = subscriptions.filter((s) => s.status === 'Active' && (s.visitsRemaining ?? 0) > 0);
        if (activeSubs.length > 0) {
          setSelectedSubId(activeSubs[0].id);
        }
      }

      const activeTechs = technicians.filter((t) => t.status === 'Available' || t.status === 'Active');
      if (activeTechs.length > 0) {
        setSelectedTechnicianId(activeTechs[0].id);
      }
    }
  }, [isOpen, preselectedSubscription, subscriptions, technicians]);

  if (!isOpen) return null;

  const currentSub = subscriptions.find((s) => s.id === selectedSubId) || preselectedSubscription;
  const activeSubs = subscriptions.filter((s) => s.status === 'Active');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentSub || !scheduledDate) return;

    setIsSubmitting(true);
    try {
      const selectedTech = technicians.find((t) => t.id === selectedTechnicianId);
      const visitNumber = `VISIT-${Date.now().toString().slice(-6)}`;
      const visitSeq = (currentSub.visitsUsed ?? 0) + 1;

      const visitPayload: Omit<AMCVisit, 'id' | 'createdAt' | 'updatedAt'> = {
        visitNumber,
        subscriptionId: currentSub.id,
        subscriptionNumber: currentSub.subscriptionNumber,
        customerId: currentSub.customerId,
        customerName: currentSub.customerName,
        customerPhone: currentSub.customerPhone,
        customerAddress: currentSub.customerAddress,
        serviceCategory: currentSub.serviceCategory,
        visitType,
        visitSequenceNumber: visitSeq,
        totalVisitsEntitled: currentSub.totalVisits,
        scheduledDate,
        scheduledTimeSlot,
        technicianId: selectedTech?.id || '',
        technicianName: selectedTech?.name || '',
        technicianPhone: selectedTech?.phone || '',
        status: selectedTech ? 'Assigned' : 'Scheduled',
        notes: notes.trim(),
        checklist: [
          { item: 'Physical inspection & lens/sensor cleaning', done: false },
          { item: 'Power supply & battery backup health check', done: false },
          { item: 'Cabling & connector tightness verification', done: false },
          { item: 'Firmware & recording/storage playback test', done: false },
          { item: 'Mobile app connectivity & alert testing', done: false }
        ]
      };

      await onScheduleVisit(visitPayload);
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
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-md">
              <CalendarPlus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Schedule AMC Service Visit</h2>
              <p className="text-xs text-slate-400">Assign technician for scheduled routine or breakdown visit</p>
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
          {/* Subscription Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Target AMC Subscription *</label>
            <select
              required
              value={selectedSubId}
              onChange={(e) => setSelectedSubId(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-600 font-semibold text-slate-800"
            >
              {activeSubs.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.customerName} ({s.customerPhone}) — {s.planName} [#{s.subscriptionNumber}] ({s.visitsRemaining ?? 0} visits left)
                </option>
              ))}
            </select>
          </div>

          {/* Current Quota Status */}
          {currentSub && (
            <div className="bg-blue-50/60 p-3.5 rounded-xl border border-blue-200 flex items-center justify-between text-xs">
              <div>
                <span className="font-semibold text-slate-900">Contract: {currentSub.planName}</span>
                <div className="text-slate-600 mt-0.5">{currentSub.customerAddress || 'No address specified'}</div>
              </div>
              <div className="text-right">
                <span className="font-bold text-blue-700">
                  Visit #{(currentSub.visitsUsed ?? 0) + 1} of {currentSub.totalVisits}
                </span>
                <div className="text-[11px] text-slate-500">
                  {currentSub.visitsRemaining ?? 0} visits remaining
                </div>
              </div>
            </div>
          )}

          {/* Visit Type */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Service Visit Type *</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { id: 'Routine_Maintenance', label: 'Routine Maintenance' },
                { id: 'Breakdown_Call', label: 'Breakdown Call' },
                { id: 'Emergency_Support', label: 'Emergency Support' },
                { id: 'Installation_Audit', label: 'Installation Audit' }
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setVisitType(t.id as any)}
                  className={`p-2.5 rounded-xl text-xs font-semibold border text-center transition-all cursor-pointer ${
                    visitType === t.id
                      ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Scheduled Date & Slot */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Scheduled Date *</label>
              <input
                type="date"
                required
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-600 font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Time Slot *</label>
              <select
                value={scheduledTimeSlot}
                onChange={(e) => setScheduledTimeSlot(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-600 font-medium"
              >
                <option value="Morning (10:00 AM - 01:00 PM)">Morning (10:00 AM - 01:00 PM)</option>
                <option value="Afternoon (01:00 PM - 04:00 PM)">Afternoon (01:00 PM - 04:00 PM)</option>
                <option value="Evening (04:00 PM - 07:00 PM)">Evening (04:00 PM - 07:00 PM)</option>
                <option value="Emergency Immediate (Within 2 Hours)">Emergency Immediate (Within 2 Hours)</option>
              </select>
            </div>
          </div>

          {/* Assign Technician */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Assign Service Technician</label>
            <select
              value={selectedTechnicianId}
              onChange={(e) => setSelectedTechnicianId(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-600 font-medium text-slate-800"
            >
              <option value="">-- Unassigned (Assign Later) --</option>
              {technicians.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.phone}) — {t.skills?.join(', ') || 'Smart Security'} [{t.status || 'Available'}]
                </option>
              ))}
            </select>
          </div>

          {/* Special Instructions */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Special Instructions & Issue Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Customer reported camera #3 in backyard has blurred lens after heavy rain..."
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-600"
            />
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
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors cursor-pointer disabled:opacity-50"
            >
              <CalendarPlus className="w-4 h-4" />
              <span>{isSubmitting ? 'Scheduling...' : 'Confirm Schedule'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
