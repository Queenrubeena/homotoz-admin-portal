import React, { useState } from 'react';
import { useAdminData } from '../../context/AdminDataContext';
import { CompanySettings } from '../../types';
import {
  Settings,
  Building,
  FileText,
  CreditCard,
  UserCheck,
  Bell,
  Save,
  Shield,
  CheckCircle2,
  Lock,
  Phone,
  Mail,
  MapPin,
  Percent
} from 'lucide-react';

type SettingsSection = 'company' | 'gst' | 'advance' | 'admin' | 'notifications';

export const SettingsPage: React.FC = () => {
  const { settings, updateSettings, addToast } = useAdminData();

  const [activeTab, setActiveTab] = useState<SettingsSection>('company');
  const [formState, setFormState] = useState<CompanySettings>({ ...settings });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings(formState);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Portal & Company Configuration</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure legal entity metadata, tax GST rules, booking advance percentage, and security controls.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Settings Navigation Sub-menu */}
        <div className="lg:col-span-3 space-y-1">
          {[
            { id: 'company', label: 'Company Information', icon: Building },
            { id: 'gst', label: 'GST & Tax Settings', icon: FileText },
            { id: 'advance', label: 'Booking Advance Policy', icon: CreditCard },
            { id: 'admin', label: 'Admin Account & Security', icon: Shield },
            { id: 'notifications', label: 'Alerts & Notifications', icon: Bell }
          ].map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id as SettingsSection)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer text-left ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Right Settings Content Form */}
        <div className="lg:col-span-9 bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
          <form onSubmit={handleSave} className="space-y-6">
            {/* 1. COMPANY INFORMATION */}
            {activeTab === 'company' && (
              <div className="space-y-4">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Building className="w-4 h-4 text-blue-600" />
                    Company Profile & Headquarters
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Official business identity used on tax receipts and customer communications.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Company Display Name</label>
                    <input
                      type="text"
                      value={formState.companyName}
                      onChange={(e) => setFormState({ ...formState, companyName: e.target.value })}
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Legal Registered Entity</label>
                    <input
                      type="text"
                      value={formState.legalEntity}
                      onChange={(e) => setFormState({ ...formState, legalEntity: e.target.value })}
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Company Tagline</label>
                    <input
                      type="text"
                      value={formState.tagline}
                      onChange={(e) => setFormState({ ...formState, tagline: e.target.value })}
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Main Phone / IVR</label>
                    <input
                      type="text"
                      value={formState.phone}
                      onChange={(e) => setFormState({ ...formState, phone: e.target.value })}
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Official Email</label>
                    <input
                      type="email"
                      value={formState.email}
                      onChange={(e) => setFormState({ ...formState, email: e.target.value })}
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Emergency Support Helpline</label>
                    <input
                      type="text"
                      value={formState.supportPhone}
                      onChange={(e) => setFormState({ ...formState, supportPhone: e.target.value })}
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:border-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Head Office Address</label>
                  <textarea
                    rows={2}
                    value={formState.address}
                    onChange={(e) => setFormState({ ...formState, address: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:border-blue-500"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
                    <input
                      type="text"
                      value={formState.city}
                      onChange={(e) => setFormState({ ...formState, city: e.target.value })}
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">State</label>
                    <input
                      type="text"
                      value={formState.state}
                      onChange={(e) => setFormState({ ...formState, state: e.target.value })}
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">PIN Code</label>
                    <input
                      type="text"
                      value={formState.pincode}
                      onChange={(e) => setFormState({ ...formState, pincode: e.target.value })}
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* 2. GST & TAX SETTINGS */}
            {activeTab === 'gst' && (
              <div className="space-y-4">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-blue-600" />
                    GSTIN & Statutory Tax Configuration
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Configure default HSN / SAC codes and applicable GST slab rates for hardware and installation services.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">GSTIN Number *</label>
                    <input
                      type="text"
                      value={formState.gstin}
                      onChange={(e) => setFormState({ ...formState, gstin: e.target.value })}
                      className="w-full px-3 py-2 text-xs font-mono font-bold border border-slate-200 rounded-lg uppercase"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Hardware GST Rate (%)</label>
                    <input
                      type="number"
                      value={formState.defaultHardwareGst}
                      onChange={(e) => setFormState({ ...formState, defaultHardwareGst: Number(e.target.value) })}
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Service & Labor GST Rate (%)</label>
                    <input
                      type="number"
                      value={formState.defaultServiceGst}
                      onChange={(e) => setFormState({ ...formState, defaultServiceGst: Number(e.target.value) })}
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">HSN Code (CCTV & Electronic)</label>
                    <input
                      type="text"
                      value={formState.hsnCctv}
                      onChange={(e) => setFormState({ ...formState, hsnCctv: e.target.value })}
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">HSN Code (Gate Automation)</label>
                    <input
                      type="text"
                      value={formState.hsnGate}
                      onChange={(e) => setFormState({ ...formState, hsnGate: e.target.value })}
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">SAC Code (Installation Services)</label>
                    <input
                      type="text"
                      value={formState.sacService}
                      onChange={(e) => setFormState({ ...formState, sacService: e.target.value })}
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-mono"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* 3. BOOKING ADVANCE POLICY */}
            {activeTab === 'advance' && (
              <div className="space-y-4">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-blue-600" />
                    Booking Advance & Settlement Configuration
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Define the required down-payment percentage for customer app bookings before technician assignment.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Required Advance Down-Payment (%)
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={formState.bookingAdvancePercentage}
                        onChange={(e) => setFormState({ ...formState, bookingAdvancePercentage: Number(e.target.value) })}
                        className="w-full pl-3 pr-8 py-2 text-xs font-bold border border-slate-200 rounded-lg"
                      />
                      <Percent className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Minimum Flat Advance Floor (INR)
                    </label>
                    <input
                      type="number"
                      value={formState.minAdvanceAmount}
                      onChange={(e) => setFormState({ ...formState, minAdvanceAmount: Number(e.target.value) })}
                      className="w-full px-3 py-2 text-xs font-bold border border-slate-200 rounded-lg"
                    />
                  </div>
                </div>

                <div className="space-y-3 pt-2">
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formState.allowCashOnDelivery}
                      onChange={(e) => setFormState({ ...formState, allowCashOnDelivery: e.target.checked })}
                      className="rounded text-blue-600 focus:ring-blue-500"
                    />
                    Enable "Cash on Service" option for trusted repeat customers
                  </label>
                </div>
              </div>
            )}

            {/* 4. ADMIN ACCOUNT */}
            {activeTab === 'admin' && (
              <div className="space-y-4">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Shield className="w-4 h-4 text-blue-600" />
                    Super Admin Profile & Access Level
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Manage admin credentials, role authorization, and security parameters.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Admin Display Name</label>
                    <input
                      type="text"
                      value={formState.adminName}
                      onChange={(e) => setFormState({ ...formState, adminName: e.target.value })}
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Admin Email Address</label>
                    <input
                      type="email"
                      value={formState.adminEmail}
                      onChange={(e) => setFormState({ ...formState, adminEmail: e.target.value })}
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Assigned Role</label>
                    <input
                      type="text"
                      disabled
                      value={formState.adminRole}
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-slate-50 text-slate-500 font-semibold"
                    />
                  </div>
                </div>

                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-600">
                  <div className="font-bold text-slate-900">Future Firebase Auth Synchronization:</div>
                  <p className="mt-1">
                    When Firebase is connected in Phase 2, this admin email will serve as the primary Super Admin Firebase Auth UID with Firestore rules privileges.
                  </p>
                </div>
              </div>
            )}

            {/* 5. NOTIFICATIONS SETTINGS */}
            {activeTab === 'notifications' && (
              <div className="space-y-4">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Bell className="w-4 h-4 text-blue-600" />
                    Automated Notifications & Dispatch Triggers
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Configure customer and technician transactional notification channels.
                  </p>
                </div>

                <div className="space-y-3">
                  <label className="flex items-center gap-3 p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formState.smsNotifications}
                      onChange={(e) => setFormState({ ...formState, smsNotifications: e.target.checked })}
                      className="rounded text-blue-600"
                    />
                    <div>
                      <div>SMS OTP & Order Status Updates</div>
                      <div className="text-[11px] text-slate-500 font-normal">
                        Send transactional SMS upon booking confirmation and advance receipt.
                      </div>
                    </div>
                  </label>

                  <label className="flex items-center gap-3 p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formState.whatsappAlerts}
                      onChange={(e) => setFormState({ ...formState, whatsappAlerts: e.target.checked })}
                      className="rounded text-blue-600"
                    />
                    <div>
                      <div>WhatsApp Business API Alerts</div>
                      <div className="text-[11px] text-slate-500 font-normal">
                        Send instant technician live tracking card and invoice PDF via WhatsApp.
                      </div>
                    </div>
                  </label>

                  <label className="flex items-center gap-3 p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formState.emailInvoicing}
                      onChange={(e) => setFormState({ ...formState, emailInvoicing: e.target.checked })}
                      className="rounded text-blue-600"
                    />
                    <div>
                      <div>Automated GST Tax Invoicing by Email</div>
                      <div className="text-[11px] text-slate-500 font-normal">
                        Email verified tax invoices directly to registered customer email address.
                      </div>
                    </div>
                  </label>
                </div>
              </div>
            )}

            {/* Save Button Bar */}
            <div className="pt-4 border-t border-slate-100 flex items-center justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm shadow-blue-600/20 transition-colors cursor-pointer"
              >
                <Save className="w-4 h-4" />
                Save Settings
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
