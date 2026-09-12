import React, { useState } from 'react';
import { AMCPlan } from '../../types';
import { 
  X, 
  Plus, 
  Edit3, 
  Trash2, 
  Check, 
  ShieldCheck, 
  IndianRupee, 
  Clock, 
  Calendar, 
  CheckCircle2, 
  AlertCircle 
} from 'lucide-react';

interface AMCPlansModalProps {
  isOpen: boolean;
  onClose: () => void;
  plans: AMCPlan[];
  onCreatePlan: (planData: Omit<AMCPlan, 'id' | 'createdAt' | 'updatedAt'>) => Promise<AMCPlan>;
  onUpdatePlan: (id: string, updates: Partial<AMCPlan>) => Promise<AMCPlan | null>;
  onToggleActive: (id: string) => Promise<void>;
  onDeletePlan: (id: string) => Promise<void>;
}

export const AMCPlansModal: React.FC<AMCPlansModalProps> = ({
  isOpen,
  onClose,
  plans,
  onCreatePlan,
  onUpdatePlan,
  onToggleActive,
  onDeletePlan
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Form State
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [serviceCategory, setServiceCategory] = useState('CCTV');
  const [planPrice, setPlanPrice] = useState<number>(3999);
  const [gstRate, setGstRate] = useState<number>(18);
  const [durationMonths, setDurationMonths] = useState<number>(12);
  const [totalVisits, setTotalVisits] = useState<number>(4);
  const [routineFrequencyMonths, setRoutineFrequencyMonths] = useState<number>(3);
  const [breakdownCovered, setBreakdownCovered] = useState<boolean>(true);
  const [sparePartsIncluded, setSparePartsIncluded] = useState<boolean>(false);
  const [emergencySLAHours, setEmergencySLAHours] = useState<number>(24);
  const [featureInput, setFeatureInput] = useState('');
  const [features, setFeatures] = useState<string[]>([]);
  const [isActive, setIsActive] = useState<boolean>(true);

  if (!isOpen) return null;

  const resetForm = () => {
    setName('');
    setDescription('');
    setServiceCategory('CCTV');
    setPlanPrice(3999);
    setGstRate(18);
    setDurationMonths(12);
    setTotalVisits(4);
    setRoutineFrequencyMonths(3);
    setBreakdownCovered(true);
    setSparePartsIncluded(false);
    setEmergencySLAHours(24);
    setFeatureInput('');
    setFeatures([
      'Quarterly preventative maintenance visits',
      'Camera lens cleaning and alignment',
      'DVR/NVR firmware & storage health audit',
      'Priority emergency call support within 24 hours'
    ]);
    setIsActive(true);
    setEditingPlanId(null);
    setIsEditing(false);
  };

  const handleStartCreate = () => {
    resetForm();
    setIsEditing(true);
  };

  const handleStartEdit = (plan: AMCPlan) => {
    setEditingPlanId(plan.id);
    setName(plan.name);
    setDescription(plan.description || '');
    setServiceCategory(plan.serviceCategory || 'CCTV');
    setPlanPrice(plan.planPrice);
    setGstRate(plan.gstRate ?? 18);
    setDurationMonths(plan.durationMonths || 12);
    setTotalVisits(plan.totalVisits || 4);
    setRoutineFrequencyMonths(plan.routineFrequencyMonths || 3);
    setBreakdownCovered(plan.breakdownCovered !== false);
    setSparePartsIncluded(plan.sparePartsIncluded === true);
    setEmergencySLAHours(plan.emergencySLAHours || 24);
    setFeatures(plan.features || []);
    setIsActive(plan.isActive !== false);
    setIsEditing(true);
  };

  const handleAddFeature = () => {
    if (featureInput.trim()) {
      setFeatures([...features, featureInput.trim()]);
      setFeatureInput('');
    }
  };

  const handleRemoveFeature = (index: number) => {
    setFeatures(features.filter((_, i) => i !== index));
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setIsSaving(true);
    try {
      const planPayload = {
        name: name.trim(),
        description: description.trim(),
        serviceCategory,
        planPrice: Number(planPrice),
        gstRate: Number(gstRate),
        durationMonths: Number(durationMonths),
        totalVisits: Number(totalVisits),
        routineFrequencyMonths: Number(routineFrequencyMonths),
        breakdownCovered,
        sparePartsIncluded,
        emergencySLAHours: Number(emergencySLAHours),
        features,
        isActive
      };

      if (editingPlanId) {
        await onUpdatePlan(editingPlanId, planPayload);
      } else {
        await onCreatePlan(planPayload);
      }
      setIsEditing(false);
      resetForm();
    } finally {
      setIsSaving(false);
    }
  };

  const calculatedFinalPrice = Math.round(planPrice + (planPrice * gstRate) / 100);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="fixed inset-0" onClick={onClose} />
      <div 
        className="relative w-full max-w-4xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden z-10 my-4 flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-md">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">AMC Plans Management</h2>
              <p className="text-xs text-slate-400">Configure visit entitlements, frequencies, pricing & GST for Smart Home AMC</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {!isEditing ? (
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm font-semibold text-slate-700">Configured AMC Packages ({plans.length})</span>
                <button
                  id="btn-add-new-amc-plan"
                  onClick={handleStartCreate}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create AMC Plan</span>
                </button>
              </div>

              {/* Plans Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {plans.map((plan) => {
                  const finalAmount = Math.round(plan.planPrice + (plan.planPrice * (plan.gstRate ?? 18)) / 100);

                  return (
                    <div
                      key={plan.id}
                      className={`p-4 rounded-xl border transition-all ${
                        plan.isActive !== false
                          ? 'bg-white border-slate-200 shadow-xs hover:border-slate-300'
                          : 'bg-slate-50 border-slate-200 opacity-60'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-bold text-slate-900 text-base">{plan.name}</h3>
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                              {plan.serviceCategory || 'General'}
                            </span>
                          </div>
                          {plan.description && (
                            <p className="text-xs text-slate-500 mt-1">{plan.description}</p>
                          )}
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => handleStartEdit(plan)}
                            className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                            title="Edit Plan"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => onDeletePlan(plan.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            title="Delete Plan"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Pricing Bar */}
                      <div className="mt-3 flex items-baseline justify-between border-y border-slate-100 py-2">
                        <div>
                          <span className="text-xl font-bold text-slate-900">₹{finalAmount.toLocaleString('en-IN')}</span>
                          <span className="text-xs text-slate-400 font-normal"> / {plan.durationMonths || 12} mo (inc. {plan.gstRate ?? 18}% GST)</span>
                        </div>
                        <div className="text-right">
                          <span className="text-xs font-semibold text-slate-600">₹{plan.planPrice.toLocaleString('en-IN')} base</span>
                        </div>
                      </div>

                      {/* Entitlements Details */}
                      <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                        <div className="flex items-center gap-1.5 text-slate-600">
                          <Clock className="w-3.5 h-3.5 text-blue-600" />
                          <span><strong>{plan.totalVisits}</strong> Visits Total</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-slate-600">
                          <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Every <strong>{plan.routineFrequencyMonths}</strong> months</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-slate-600">
                          <Check className="w-3.5 h-3.5 text-blue-600" />
                          <span>{plan.breakdownCovered !== false ? 'Breakdown covered' : 'Routine only'}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-slate-600">
                          <ShieldCheck className="w-3.5 h-3.5 text-purple-600" />
                          <span>{plan.emergencySLAHours || 24}h SLA Emergency</span>
                        </div>
                      </div>

                      {/* Features List */}
                      {plan.features && plan.features.length > 0 && (
                        <div className="mt-3 pt-2 border-t border-slate-100 space-y-1">
                          {plan.features.slice(0, 3).map((f, i) => (
                            <div key={i} className="text-xs text-slate-600 flex items-start gap-1.5">
                              <span className="text-emerald-500 font-bold">✓</span>
                              <span>{f}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Active Status Toggle */}
                      <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between">
                        <span className={`text-xs font-semibold ${plan.isActive !== false ? 'text-emerald-600' : 'text-slate-400'}`}>
                          ● {plan.isActive !== false ? 'Active for Booking' : 'Archived / Disabled'}
                        </span>
                        <button
                          onClick={() => onToggleActive(plan.id)}
                          className="text-xs font-semibold text-blue-600 hover:text-blue-700 underline cursor-pointer"
                        >
                          {plan.isActive !== false ? 'Deactivate' : 'Activate'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            /* CREATE / EDIT FORM */
            <form onSubmit={handleSavePlan} className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                <h3 className="font-bold text-slate-900 text-base">
                  {editingPlanId ? 'Edit AMC Plan' : 'Create New AMC Plan'}
                </h3>
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  ← Back to Plans List
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Plan Name *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. CCTV Annual Shield Plan"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Service Category *</label>
                  <select
                    value={serviceCategory}
                    onChange={(e) => setServiceCategory(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-none"
                  >
                    <option value="CCTV">CCTV Surveillance</option>
                    <option value="Smart Door Locks">Smart Door Locks</option>
                    <option value="Home Automation">Home Automation</option>
                    <option value="Burglar Alarms">Burglar Alarms</option>
                    <option value="Motorized Gate">Motorized Gate Automation</option>
                    <option value="Comprehensive">Comprehensive Whole-Home</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Summary of what this AMC subscription covers..."
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>

              {/* Pricing & GST */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">Pricing & GST Config</span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Base Plan Price (₹) *</label>
                    <input
                      type="number"
                      min={0}
                      required
                      value={planPrice}
                      onChange={(e) => setPlanPrice(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-none font-semibold"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">GST Rate (%)</label>
                    <input
                      type="number"
                      min={0}
                      max={28}
                      value={gstRate}
                      onChange={(e) => setGstRate(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Total Customer Price</label>
                    <div className="px-3 py-2 text-sm bg-blue-50 border border-blue-200 rounded-lg font-bold text-blue-700">
                      ₹{calculatedFinalPrice.toLocaleString('en-IN')}
                    </div>
                  </div>
                </div>
              </div>

              {/* Visit Entitlements & Frequency */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">Entitlements & Routine Schedule</span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Duration (Months) *</label>
                    <input
                      type="number"
                      min={1}
                      max={60}
                      required
                      value={durationMonths}
                      onChange={(e) => setDurationMonths(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Total Visit Entitlement *</label>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      required
                      value={totalVisits}
                      onChange={(e) => setTotalVisits(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-none font-semibold text-blue-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Routine Frequency (Months) *</label>
                    <input
                      type="number"
                      min={1}
                      max={12}
                      required
                      value={routineFrequencyMonths}
                      onChange={(e) => setRoutineFrequencyMonths(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                  <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={breakdownCovered}
                      onChange={(e) => setBreakdownCovered(e.target.checked)}
                      className="rounded text-blue-600 focus:ring-blue-500"
                    />
                    <span>Include Breakdown Calls</span>
                  </label>

                  <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={sparePartsIncluded}
                      onChange={(e) => setSparePartsIncluded(e.target.checked)}
                      className="rounded text-blue-600 focus:ring-blue-500"
                    />
                    <span>Spare Parts Included</span>
                  </label>

                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-slate-700">Emergency SLA:</span>
                    <select
                      value={emergencySLAHours}
                      onChange={(e) => setEmergencySLAHours(Number(e.target.value))}
                      className="px-2 py-1 text-xs border border-slate-200 rounded bg-white"
                    >
                      <option value={12}>12 Hours</option>
                      <option value={24}>24 Hours</option>
                      <option value={48}>48 Hours</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Features List Config */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Plan Features & Deliverables</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={featureInput}
                    onChange={(e) => setFeatureInput(e.target.value)}
                    placeholder="Add deliverable (e.g. Lens cleaning & sensor testing)..."
                    className="flex-1 px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-none"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddFeature();
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={handleAddFeature}
                    className="px-3 py-2 text-xs font-semibold text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors cursor-pointer"
                  >
                    Add
                  </button>
                </div>

                <div className="mt-2 space-y-1">
                  {features.map((f, i) => (
                    <div key={i} className="flex items-center justify-between text-xs bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200">
                      <span>✓ {f}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveFeature(i)}
                        className="text-rose-500 hover:text-rose-700 font-bold"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Form Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  {isSaving ? 'Saving Plan...' : editingPlanId ? 'Update Plan' : 'Save Plan'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
