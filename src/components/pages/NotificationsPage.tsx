import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useAdminData } from '../../context/AdminDataContext';
import {
  NotificationEventType,
  NotificationChannel,
  NotificationDeliveryChannel,
  NotificationSettings,
  NotificationTemplate,
  NotificationLog,
  GatewayProviderType,
  SendTestNotificationParams
} from '../../types';
import {
  fetchNotificationSettings,
  updateNotificationSettings,
  sendTestNotificationViaBackend,
  retryNotificationViaBackend,
  fetchNotificationLogs,
  GatewayStatusResponse
} from '../../services/notificationService';
import {
  DEFAULT_NOTIFICATION_SETTINGS,
  DEFAULT_NOTIFICATION_TEMPLATES,
  DEFAULT_EVENT_CONFIGS,
  EVENT_METADATA,
  AVAILABLE_TEMPLATE_VARIABLES
} from '../../data/notificationDefaults';
import {
  Bell,
  MessageSquare,
  Smartphone,
  CheckCircle2,
  AlertCircle,
  Clock,
  RotateCw,
  Send,
  Sliders,
  FileText,
  Radio,
  Settings2,
  Search,
  Filter,
  RefreshCw,
  Plus,
  Edit2,
  Trash2,
  Copy,
  ExternalLink,
  Shield,
  Zap,
  Info,
  ChevronDown,
  X,
  Play,
  ArrowUpRight,
  Database,
  Lock
} from 'lucide-react';

export const NotificationsPage: React.FC = () => {
  const { hasPermission, isSuperAdmin } = useAuth();
  const { customers, orders, technicians, amcSubscriptions, serviceComplaints } = useAdminData();

  // Permission checks
  const canEdit = isSuperAdmin || hasPermission('notifications', 'edit');

  // Loading & Data States
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [refreshingLogs, setRefreshingLogs] = useState(false);
  const [settings, setSettings] = useState<NotificationSettings>(DEFAULT_NOTIFICATION_SETTINGS);
  const [gatewayStatus, setGatewayStatus] = useState<GatewayStatusResponse | null>(null);
  const [logs, setLogs] = useState<NotificationLog[]>([]);
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);

  // Active Tab
  const [activeTab, setActiveTab] = useState<'events' | 'templates' | 'gateway' | 'test' | 'logs'>('events');

  // Template Modal
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<NotificationTemplate | null>(null);
  const [templateForm, setTemplateForm] = useState<Partial<NotificationTemplate>>({
    name: '',
    eventType: 'ORDER_PLACED',
    channel: 'SMS',
    body: '',
    dltTemplateId: '',
    isActive: true
  });

  // Test Message State
  const [testChannel, setTestChannel] = useState<NotificationDeliveryChannel>('SMS');
  const [testPhone, setTestPhone] = useState('+91 98765 43210');
  const [testRecipientName, setTestRecipientName] = useState('Rahul Verma');
  const [testSelectedEvent, setTestSelectedEvent] = useState<NotificationEventType>('ORDER_PLACED');
  const [testUseCustomMessage, setTestUseCustomMessage] = useState(false);
  const [testCustomMessageText, setTestCustomMessageText] = useState('');
  const [sendingTest, setSendingTest] = useState(false);
  const [testResult, setTestResult] = useState<any>(null);

  // Log Filters
  const [logSearchQuery, setLogSearchQuery] = useState('');
  const [logStatusFilter, setLogStatusFilter] = useState<'ALL' | 'Delivered' | 'Sent' | 'Failed'>('ALL');
  const [logChannelFilter, setLogChannelFilter] = useState<'ALL' | 'SMS' | 'WHATSAPP'>('ALL');
  const [logEventFilter, setLogEventFilter] = useState<string>('ALL');
  const [selectedLogDetail, setSelectedLogDetail] = useState<NotificationLog | null>(null);
  const [retryingLogId, setRetryingLogId] = useState<string | null>(null);

  const showToast = (text: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Initial Load
  const loadData = async () => {
    setLoading(true);
    try {
      const [settingsRes, logsRes] = await Promise.all([
        fetchNotificationSettings().catch(() => ({
          success: true,
          settings: DEFAULT_NOTIFICATION_SETTINGS,
          gatewayStatus: null as any
        })),
        fetchNotificationLogs(100).catch(() => [])
      ]);

      if (settingsRes.settings) {
        setSettings(settingsRes.settings);
        setGatewayStatus(settingsRes.gatewayStatus);
      }
      setLogs(logsRes);
    } catch (err: any) {
      console.error('Failed to load notification configurations:', err);
      showToast('Failed to load notification settings. Loaded factory defaults.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const refreshLogs = async () => {
    setRefreshingLogs(true);
    try {
      const updatedLogs = await fetchNotificationLogs(100);
      setLogs(updatedLogs);
      showToast('Notification delivery logs refreshed.', 'info');
    } catch (err: any) {
      showToast('Failed to refresh logs.', 'error');
    } finally {
      setRefreshingLogs(false);
    }
  };

  // Save Settings to Backend
  const handleSaveSettings = async (newSettings: NotificationSettings) => {
    setSaving(true);
    try {
      const res = await updateNotificationSettings(newSettings);
      setSettings(res.settings);
      setGatewayStatus(res.gatewayStatus);
      showToast('Notification rules & settings successfully saved.');
    } catch (err: any) {
      showToast(err?.message || 'Failed to save notification settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  // Toggle Master Switch
  const toggleMaster = () => {
    if (!canEdit) return;
    const updated = { ...settings, masterEnabled: !settings.masterEnabled };
    setSettings(updated);
    handleSaveSettings(updated);
  };

  // Toggle SMS
  const toggleSms = () => {
    if (!canEdit) return;
    const updated = { ...settings, smsEnabled: !settings.smsEnabled };
    setSettings(updated);
    handleSaveSettings(updated);
  };

  // Toggle WhatsApp
  const toggleWhatsApp = () => {
    if (!canEdit) return;
    const updated = { ...settings, whatsappEnabled: !settings.whatsappEnabled };
    setSettings(updated);
    handleSaveSettings(updated);
  };

  // Update Event Config
  const handleEventConfigChange = (
    eventType: NotificationEventType,
    changes: Partial<{ enabled: boolean; channel: NotificationChannel; smsTemplateId: string; whatsappTemplateId: string }>
  ) => {
    if (!canEdit) return;
    const existing = settings.eventConfigs[eventType] || DEFAULT_EVENT_CONFIGS[eventType];
    const updatedEventConfigs = {
      ...settings.eventConfigs,
      [eventType]: {
        ...existing,
        ...changes
      }
    };
    const updated = { ...settings, eventConfigs: updatedEventConfigs };
    setSettings(updated);
    handleSaveSettings(updated);
  };

  // Switch Provider
  const handleProviderChange = (provider: GatewayProviderType) => {
    if (!canEdit) return;
    const updated = { ...settings, gatewayProvider: provider };
    setSettings(updated);
    handleSaveSettings(updated);
  };

  // Send Test Message
  const handleSendTest = async () => {
    if (!testPhone) {
      showToast('Please provide a valid destination phone number.', 'error');
      return;
    }
    setSendingTest(true);
    setTestResult(null);

    try {
      const payload: SendTestNotificationParams = {
        channel: testChannel,
        recipientPhone: testPhone,
        recipientName: testRecipientName,
        eventType: testSelectedEvent,
        customMessage: testUseCustomMessage ? testCustomMessageText : undefined
      };

      const res = await sendTestNotificationViaBackend(payload);
      setTestResult(res);
      if (res.success) {
        showToast(`Test ${testChannel} successfully delivered!`, 'success');
        // Prepend log to state
        if (res.log) {
          setLogs((prev) => [res.log, ...prev]);
        }
      } else {
        showToast(`Test message failed: ${res.error || 'Gateway rejected payload'}`, 'error');
      }
    } catch (err: any) {
      setTestResult({ success: false, error: err?.message || 'Network exception' });
      showToast(`Test dispatch error: ${err?.message}`, 'error');
    } finally {
      setSendingTest(false);
    }
  };

  // Retry Failed Log
  const handleRetryLog = async (logId: string) => {
    setRetryingLogId(logId);
    try {
      const res = await retryNotificationViaBackend(logId);
      if (res.success && res.log) {
        showToast('Notification re-dispatched successfully.', 'success');
        setLogs((prev) => prev.map((l) => (l.id === logId ? res.log! : l)));
        if (selectedLogDetail?.id === logId) {
          setSelectedLogDetail(res.log);
        }
      } else {
        showToast(`Retry failed: ${res.error || 'Delivery rejected'}`, 'error');
      }
    } catch (err: any) {
      showToast(err?.message || 'Failed to retry notification.', 'error');
    } finally {
      setRetryingLogId(null);
    }
  };

  // Template Management
  const handleOpenAddTemplate = () => {
    setEditingTemplate(null);
    setTemplateForm({
      id: `TMPL-${Date.now()}`,
      name: '',
      eventType: 'ORDER_PLACED',
      channel: 'SMS',
      body: '',
      dltTemplateId: '',
      isActive: true
    });
    setIsTemplateModalOpen(true);
  };

  const handleOpenEditTemplate = (tmpl: NotificationTemplate) => {
    setEditingTemplate(tmpl);
    setTemplateForm({ ...tmpl });
    setIsTemplateModalOpen(true);
  };

  const handleSaveTemplate = () => {
    if (!templateForm.name || !templateForm.body) {
      showToast('Template Name and Message Body are required.', 'error');
      return;
    }

    const now = new Date().toISOString();
    let updatedTemplates = [...settings.templates];

    if (editingTemplate) {
      updatedTemplates = updatedTemplates.map((t) =>
        t.id === editingTemplate.id
          ? ({ ...t, ...templateForm, updatedAt: now } as NotificationTemplate)
          : t
      );
    } else {
      const newTmpl: NotificationTemplate = {
        id: templateForm.id || `TMPL-${Date.now()}`,
        name: templateForm.name!,
        eventType: templateForm.eventType as NotificationEventType,
        channel: templateForm.channel as NotificationDeliveryChannel,
        body: templateForm.body!,
        variables: templateForm.variables || (templateForm.body?.match(/\{\{([a-zA-Z0-9_]+)\}\}/g) || []).map((s) => s.replace(/[{}]/g, '')),
        dltTemplateId: templateForm.dltTemplateId || undefined,
        isActive: templateForm.isActive ?? true,
        updatedAt: now
      };
      updatedTemplates.push(newTmpl);
    }

    const updatedSettings = { ...settings, templates: updatedTemplates };
    setSettings(updatedSettings);
    handleSaveSettings(updatedSettings);
    setIsTemplateModalOpen(false);
  };

  const handleDeleteTemplate = (templateId: string) => {
    if (!canEdit) return;
    if (!confirm('Are you sure you want to delete this message template?')) return;

    const updatedTemplates = settings.templates.filter((t) => t.id !== templateId);
    const updatedSettings = { ...settings, templates: updatedTemplates };
    setSettings(updatedSettings);
    handleSaveSettings(updatedSettings);
    showToast('Template removed.');
  };

  const handleResetToDefaults = () => {
    if (!canEdit) return;
    if (!confirm('Reset all notification templates and event triggers to HOMOTOZ factory defaults?')) return;

    const updatedSettings: NotificationSettings = {
      ...DEFAULT_NOTIFICATION_SETTINGS,
      templates: DEFAULT_NOTIFICATION_TEMPLATES,
      eventConfigs: DEFAULT_EVENT_CONFIGS
    };
    setSettings(updatedSettings);
    handleSaveSettings(updatedSettings);
    showToast('Reset all notification templates to factory defaults.');
  };

  // Metrics
  const stats = useMemo(() => {
    const total = logs.length;
    const delivered = logs.filter((l) => l.status === 'Delivered').length;
    const sent = logs.filter((l) => l.status === 'Sent').length;
    const failed = logs.filter((l) => l.status === 'Failed').length;
    const smsCount = logs.filter((l) => l.channel === 'SMS').length;
    const waCount = logs.filter((l) => l.channel === 'WHATSAPP').length;
    return { total, delivered, sent, failed, smsCount, waCount };
  }, [logs]);

  // Filtered Logs
  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      if (logStatusFilter !== 'ALL' && log.status !== logStatusFilter) return false;
      if (logChannelFilter !== 'ALL' && log.channel !== logChannelFilter) return false;
      if (logEventFilter !== 'ALL' && log.eventType !== logEventFilter) return false;
      if (logSearchQuery.trim()) {
        const q = logSearchQuery.toLowerCase();
        const matchPhone = log.recipientPhone.toLowerCase().includes(q);
        const matchName = (log.recipientName || '').toLowerCase().includes(q);
        const matchMsg = log.message.toLowerCase().includes(q);
        const matchId = log.id.toLowerCase().includes(q);
        const matchEvent = log.eventId.toLowerCase().includes(q);
        if (!matchPhone && !matchName && !matchMsg && !matchId && !matchEvent) return false;
      }
      return true;
    });
  }, [logs, logStatusFilter, logChannelFilter, logEventFilter, logSearchQuery]);

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-50 overflow-hidden">
      {/* Toast Notification Banner */}
      {toastMessage && (
        <div
          className={`fixed top-4 right-4 z-50 flex items-center gap-3 px-4 py-3 rounded-lg shadow-xl text-sm font-medium border transition-all duration-300 ${
            toastMessage.type === 'success'
              ? 'bg-emerald-600 text-white border-emerald-500'
              : toastMessage.type === 'error'
              ? 'bg-rose-600 text-white border-rose-500'
              : 'bg-slate-800 text-white border-slate-700'
          }`}
        >
          {toastMessage.type === 'success' && <CheckCircle2 className="w-5 h-5 text-emerald-200" />}
          {toastMessage.type === 'error' && <AlertCircle className="w-5 h-5 text-rose-200" />}
          {toastMessage.type === 'info' && <Info className="w-5 h-5 text-blue-200" />}
          <span>{toastMessage.text}</span>
          <button onClick={() => setToastMessage(null)} className="ml-2 hover:opacity-75">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Top Header Banner */}
      <div className="bg-white border-b border-slate-200 px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-blue-50 text-blue-600 rounded-lg border border-blue-100">
              <MessageSquare className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
                Notifications & WhatsApp/SMS Automation
                <span className="text-xs px-2 py-0.5 font-semibold rounded bg-blue-100 text-blue-700 border border-blue-200">
                  Backend Secured
                </span>
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Manage automated event dispatches, multi-gateway provider routing, templates, and delivery status logs.
              </p>
            </div>
          </div>
        </div>

        {/* Master Controls & Global Toggles */}
        <div className="flex items-center flex-wrap gap-3">
          {/* Master Kill-Switch */}
          <div className="flex items-center gap-2 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200">
            <span className="text-xs font-semibold text-slate-700">Automation Engine</span>
            <button
              onClick={toggleMaster}
              disabled={!canEdit || saving}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                settings.masterEnabled ? 'bg-emerald-600' : 'bg-slate-300'
              } ${!canEdit ? 'opacity-60 cursor-not-allowed' : ''}`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  settings.masterEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* SMS Toggle */}
          <button
            onClick={toggleSms}
            disabled={!canEdit || saving}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
              settings.smsEnabled
                ? 'bg-blue-50 border-blue-200 text-blue-700'
                : 'bg-slate-100 border-slate-200 text-slate-400'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>SMS {settings.smsEnabled ? 'ON' : 'OFF'}</span>
          </button>

          {/* WhatsApp Toggle */}
          <button
            onClick={toggleWhatsApp}
            disabled={!canEdit || saving}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
              settings.whatsappEnabled
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                : 'bg-slate-100 border-slate-200 text-slate-400'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>WhatsApp {settings.whatsappEnabled ? 'ON' : 'OFF'}</span>
          </button>

          {/* Active Provider Badge */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-50 border border-indigo-200 text-indigo-700">
            <Radio className="w-3.5 h-3.5 text-indigo-600 animate-pulse" />
            <span>Gateway: <strong>{settings.gatewayProvider}</strong></span>
          </div>
        </div>
      </div>

      {/* Metric Cards Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 px-6 py-3 bg-white border-b border-slate-200">
        <div className="bg-slate-50 p-3 rounded-lg border border-slate-200/80">
          <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">Total Dispatches</p>
          <p className="text-xl font-bold text-slate-900 mt-1">{stats.total}</p>
        </div>
        <div className="bg-emerald-50 p-3 rounded-lg border border-emerald-100">
          <p className="text-[11px] font-medium text-emerald-700 uppercase tracking-wider">Delivered</p>
          <p className="text-xl font-bold text-emerald-800 mt-1">{stats.delivered}</p>
        </div>
        <div className="bg-blue-50 p-3 rounded-lg border border-blue-100">
          <p className="text-[11px] font-medium text-blue-700 uppercase tracking-wider">Sent / Queued</p>
          <p className="text-xl font-bold text-blue-800 mt-1">{stats.sent}</p>
        </div>
        <div className="bg-rose-50 p-3 rounded-lg border border-rose-100">
          <p className="text-[11px] font-medium text-rose-700 uppercase tracking-wider">Failed / Undelivered</p>
          <p className="text-xl font-bold text-rose-800 mt-1">{stats.failed}</p>
        </div>
        <div className="bg-slate-50 p-3 rounded-lg border border-slate-200/80">
          <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">SMS Channel</p>
          <p className="text-xl font-bold text-slate-800 mt-1">{stats.smsCount}</p>
        </div>
        <div className="bg-slate-50 p-3 rounded-lg border border-slate-200/80">
          <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">WhatsApp Channel</p>
          <p className="text-xl font-bold text-slate-800 mt-1">{stats.waCount}</p>
        </div>
      </div>

      {/* Navigation Tabs Bar */}
      <div className="bg-white border-b border-slate-200 px-6 flex items-center justify-between">
        <div className="flex items-center gap-1 overflow-x-auto">
          <button
            onClick={() => setActiveTab('events')}
            className={`px-4 py-3 text-xs font-semibold border-b-2 transition-all flex items-center gap-2 ${
              activeTab === 'events'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Zap className="w-4 h-4" />
            <span>Event Automation Matrix ({Object.keys(settings.eventConfigs || {}).length})</span>
          </button>

          <button
            onClick={() => setActiveTab('templates')}
            className={`px-4 py-3 text-xs font-semibold border-b-2 transition-all flex items-center gap-2 ${
              activeTab === 'templates'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Message Templates ({settings.templates?.length || 0})</span>
          </button>

          <button
            onClick={() => setActiveTab('gateway')}
            className={`px-4 py-3 text-xs font-semibold border-b-2 transition-all flex items-center gap-2 ${
              activeTab === 'gateway'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Settings2 className="w-4 h-4" />
            <span>Gateway & Gatekeepers</span>
          </button>

          <button
            onClick={() => setActiveTab('test')}
            className={`px-4 py-3 text-xs font-semibold border-b-2 transition-all flex items-center gap-2 ${
              activeTab === 'test'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Send className="w-4 h-4" />
            <span>Send Test Message</span>
          </button>

          <button
            onClick={() => setActiveTab('logs')}
            className={`px-4 py-3 text-xs font-semibold border-b-2 transition-all flex items-center gap-2 ${
              activeTab === 'logs'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>Delivery Logs ({logs.length})</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === 'logs' && (
            <button
              onClick={refreshLogs}
              disabled={refreshingLogs}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshingLogs ? 'animate-spin' : ''}`} />
              <span>Refresh Logs</span>
            </button>
          )}

          {activeTab === 'templates' && canEdit && (
            <div className="flex items-center gap-2">
              <button
                onClick={handleResetToDefaults}
                className="text-xs font-medium text-slate-600 hover:text-slate-900 px-2 py-1"
              >
                Reset Factory Templates
              </button>
              <button
                onClick={handleOpenAddTemplate}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 transition-colors shadow-sm"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Template</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main Tab Content Area */}
      <div className="flex-1 overflow-y-auto p-6">
        {loading ? (
          <div className="flex flex-col items-center justify-center h-64 text-slate-500">
            <RefreshCw className="w-8 h-8 animate-spin text-blue-600 mb-2" />
            <p className="text-sm font-medium">Loading notification rules & gateway status...</p>
          </div>
        ) : (
          <>
            {/* ------------------------------------------------------------- */}
            {/* TAB 1: EVENT AUTOMATION MATRIX */}
            {/* ------------------------------------------------------------- */}
            {activeTab === 'events' && (
              <div className="space-y-4 max-w-6xl mx-auto">
                <div className="bg-blue-50/60 border border-blue-200/80 rounded-xl p-4 flex items-start gap-3">
                  <Info className="w-5 h-5 text-blue-600 mt-0.5 shrink-0" />
                  <div className="text-xs text-blue-900 leading-relaxed">
                    <strong>Event Automation Pipeline:</strong> When business events occur in HOMOTOZ (such as order confirmation, technician dispatch, visit scheduling, or payment receipt), the backend checks these configuration rules, resolves customer opt-out preferences, validates deduplication keys, and dispatches messages via the active gateway.
                  </div>
                </div>

                <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="divide-y divide-slate-200">
                    {(Object.keys(EVENT_METADATA) as NotificationEventType[]).map((evtKey) => {
                      const meta = EVENT_METADATA[evtKey];
                      const cfg = settings.eventConfigs[evtKey] || DEFAULT_EVENT_CONFIGS[evtKey];
                      const isEventActive = settings.masterEnabled && (cfg?.enabled ?? true);

                      // Available SMS & WhatsApp templates for this event
                      const smsTemplates = settings.templates.filter((t) => t.eventType === evtKey && t.channel === 'SMS');
                      const waTemplates = settings.templates.filter((t) => t.eventType === evtKey && t.channel === 'WHATSAPP');

                      return (
                        <div
                          key={evtKey}
                          className={`p-5 transition-colors ${
                            isEventActive ? 'bg-white' : 'bg-slate-50/60'
                          }`}
                        >
                          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                            {/* Event Info */}
                            <div className="flex items-start gap-3.5 max-w-lg">
                              <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 border border-blue-100 font-bold text-sm">
                                {meta.icon}
                              </div>
                              <div>
                                <div className="flex items-center gap-2">
                                  <h3 className="text-sm font-bold text-slate-900">{meta.label}</h3>
                                  <span className="text-[10px] px-2 py-0.5 rounded font-mono font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                                    {evtKey}
                                  </span>
                                </div>
                                <p className="text-xs text-slate-500 mt-1">{meta.description}</p>
                                <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                                  <span className="text-[10px] text-slate-400 font-medium">Dynamic tokens:</span>
                                  {meta.variables.slice(0, 5).map((v) => (
                                    <code key={v} className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200 font-mono">
                                      {`{{${v}}}`}
                                    </code>
                                  ))}
                                  {meta.variables.length > 5 && (
                                    <span className="text-[10px] text-slate-400">+{meta.variables.length - 5} more</span>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Controls: Channel, Template Selectors, & Toggle */}
                            <div className="flex flex-wrap items-center gap-4 bg-slate-50 p-3 rounded-lg border border-slate-200/80">
                              {/* Channel Selector */}
                              <div>
                                <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                                  Channel Route
                                </label>
                                <select
                                  value={cfg?.channel || 'BOTH'}
                                  onChange={(e) =>
                                    handleEventConfigChange(evtKey, { channel: e.target.value as NotificationChannel })
                                  }
                                  disabled={!canEdit}
                                  className="text-xs font-semibold px-2.5 py-1.5 rounded-md bg-white border border-slate-200 text-slate-800 shadow-sm focus:ring-1 focus:ring-blue-500 outline-none"
                                >
                                  <option value="BOTH">Both (SMS + WhatsApp)</option>
                                  <option value="SMS">SMS Only</option>
                                  <option value="WHATSAPP">WhatsApp Only</option>
                                </select>
                              </div>

                              {/* Active SMS Template */}
                              {(cfg?.channel === 'BOTH' || cfg?.channel === 'SMS') && (
                                <div>
                                  <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                                    SMS Template
                                  </label>
                                  <select
                                    value={cfg?.smsTemplateId || (smsTemplates[0]?.id ?? '')}
                                    onChange={(e) =>
                                      handleEventConfigChange(evtKey, { smsTemplateId: e.target.value })
                                    }
                                    disabled={!canEdit}
                                    className="text-xs px-2.5 py-1.5 rounded-md bg-white border border-slate-200 text-slate-800 shadow-sm focus:ring-1 focus:ring-blue-500 outline-none max-w-[150px] truncate"
                                  >
                                    {smsTemplates.map((t) => (
                                      <option key={t.id} value={t.id}>
                                        {t.name}
                                      </option>
                                    ))}
                                    {smsTemplates.length === 0 && <option value="">Default System SMS</option>}
                                  </select>
                                </div>
                              )}

                              {/* Active WhatsApp Template */}
                              {(cfg?.channel === 'BOTH' || cfg?.channel === 'WHATSAPP') && (
                                <div>
                                  <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                                    WhatsApp Template
                                  </label>
                                  <select
                                    value={cfg?.whatsappTemplateId || (waTemplates[0]?.id ?? '')}
                                    onChange={(e) =>
                                      handleEventConfigChange(evtKey, { whatsappTemplateId: e.target.value })
                                    }
                                    disabled={!canEdit}
                                    className="text-xs px-2.5 py-1.5 rounded-md bg-white border border-slate-200 text-slate-800 shadow-sm focus:ring-1 focus:ring-blue-500 outline-none max-w-[150px] truncate"
                                  >
                                    {waTemplates.map((t) => (
                                      <option key={t.id} value={t.id}>
                                        {t.name}
                                      </option>
                                    ))}
                                    {waTemplates.length === 0 && <option value="">Default System WhatsApp</option>}
                                  </select>
                                </div>
                              )}

                              {/* Quick Test Trigger */}
                              <div className="self-end">
                                <button
                                  onClick={() => {
                                    setTestSelectedEvent(evtKey);
                                    setActiveTab('test');
                                  }}
                                  className="px-2.5 py-1.5 rounded-md text-xs font-medium text-blue-700 bg-blue-100/60 hover:bg-blue-100 border border-blue-200 transition-colors flex items-center gap-1"
                                >
                                  <Play className="w-3 h-3" />
                                  <span>Test</span>
                                </button>
                              </div>

                              {/* Enable / Disable Switch */}
                              <div className="flex flex-col items-center pl-2 border-l border-slate-200">
                                <span className="text-[10px] font-semibold text-slate-500 mb-1">
                                  {cfg?.enabled ? 'Active' : 'Disabled'}
                                </span>
                                <button
                                  onClick={() =>
                                    handleEventConfigChange(evtKey, { enabled: !(cfg?.enabled ?? true) })
                                  }
                                  disabled={!canEdit}
                                  className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors focus:outline-none ${
                                    cfg?.enabled ? 'bg-blue-600' : 'bg-slate-300'
                                  }`}
                                >
                                  <span
                                    className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                                      cfg?.enabled ? 'translate-x-4' : 'translate-x-1'
                                    }`}
                                  />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* ------------------------------------------------------------- */}
            {/* TAB 2: MESSAGE TEMPLATES STUDIO */}
            {/* ------------------------------------------------------------- */}
            {activeTab === 'templates' && (
              <div className="space-y-4 max-w-6xl mx-auto">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {settings.templates.map((tmpl) => {
                    const eventMeta = EVENT_METADATA[tmpl.eventType];
                    return (
                      <div
                        key={tmpl.id}
                        className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 flex flex-col justify-between hover:border-slate-300 transition-all"
                      >
                        <div>
                          {/* Template Header */}
                          <div className="flex items-start justify-between gap-3 mb-2">
                            <div>
                              <div className="flex items-center gap-2">
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                                    tmpl.channel === 'WHATSAPP'
                                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                      : 'bg-blue-100 text-blue-800 border border-blue-200'
                                  }`}
                                >
                                  {tmpl.channel}
                                </span>
                                <h4 className="text-sm font-bold text-slate-900">{tmpl.name}</h4>
                              </div>
                              <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                                Event: <strong className="text-slate-700">{eventMeta?.label || tmpl.eventType}</strong>
                              </p>
                            </div>

                            {/* DLT ID / Tag */}
                            {tmpl.dltTemplateId && (
                              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                                DLT: {tmpl.dltTemplateId}
                              </span>
                            )}
                          </div>

                          {/* Template Body Preview */}
                          <div className="mt-3 p-3 rounded-lg bg-slate-50 border border-slate-200/80 font-mono text-xs text-slate-800 leading-relaxed whitespace-pre-wrap">
                            {tmpl.body}
                          </div>
                        </div>

                        {/* Card Footer */}
                        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
                          <span>Chars: {tmpl.body.length}</span>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => {
                                setTestChannel(tmpl.channel);
                                setTestSelectedEvent(tmpl.eventType);
                                setTestUseCustomMessage(false);
                                setActiveTab('test');
                              }}
                              className="px-2.5 py-1 text-xs font-semibold text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded transition-colors"
                            >
                              Test Dispatch
                            </button>
                            {canEdit && (
                              <>
                                <button
                                  onClick={() => handleOpenEditTemplate(tmpl)}
                                  className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded transition-colors"
                                  title="Edit Template"
                                >
                                  <Edit2 className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleDeleteTemplate(tmpl.id)}
                                  className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded transition-colors"
                                  title="Delete Template"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ------------------------------------------------------------- */}
            {/* TAB 3: GATEWAY & CHANNELS */}
            {/* ------------------------------------------------------------- */}
            {activeTab === 'gateway' && (
              <div className="space-y-6 max-w-4xl mx-auto">
                {/* Provider Selector Card */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
                  <h3 className="text-base font-bold text-slate-900 mb-1">Active Gateway Provider</h3>
                  <p className="text-xs text-slate-500 mb-4">
                    Select which telephony and messaging gateway handles real-world outbound delivery. HOMOTOZ supports Twilio, Gupshup, Fast2SMS (DLT), MSG91, generic enterprise webhooks, and an zero-setup in-memory simulator.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {gatewayStatus?.availableProviders.map((prov) => {
                      const isSelected = settings.gatewayProvider === prov.id;
                      return (
                        <div
                          key={prov.id}
                          onClick={() => canEdit && handleProviderChange(prov.id as GatewayProviderType)}
                          className={`p-4 rounded-xl border-2 transition-all cursor-pointer flex flex-col justify-between ${
                            isSelected
                              ? 'border-blue-600 bg-blue-50/40 shadow-sm'
                              : 'border-slate-200 bg-white hover:border-slate-300'
                          } ${!canEdit ? 'opacity-75 cursor-not-allowed' : ''}`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2 mb-1.5">
                              <span className="text-sm font-bold text-slate-900">{prov.label}</span>
                              {isSelected && (
                                <span className="text-[10px] px-2 py-0.5 font-bold rounded-full bg-blue-600 text-white">
                                  ACTIVE
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-500 leading-relaxed">{prov.description}</p>
                          </div>

                          <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                            <div className="flex items-center gap-1.5">
                              {prov.supportsSms && (
                                <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                                  SMS
                                </span>
                              )}
                              {prov.supportsWhatsApp && (
                                <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-medium">
                                  WhatsApp
                                </span>
                              )}
                            </div>
                            <span
                              className={`font-semibold ${
                                prov.isConfigured ? 'text-emerald-600' : 'text-amber-600'
                              }`}
                            >
                              {prov.isConfigured ? '✓ Configured' : '⚠ Env Keys Needed'}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Gateway Server Environment Secrets Card */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
                  <div className="flex items-center gap-2 mb-2">
                    <Shield className="w-5 h-5 text-blue-600" />
                    <h3 className="text-base font-bold text-slate-900">Backend Gateway Credentials (Server-Only)</h3>
                  </div>
                  <p className="text-xs text-slate-500 mb-4">
                    In compliance with enterprise security mandates, raw API keys and auth tokens are never exposed in browser code or public Firestore documents. They are read from the Node.js server environment.
                  </p>

                  <div className="space-y-3 font-mono text-xs">
                    <div className="p-3 bg-slate-900 text-slate-200 rounded-lg space-y-1.5 overflow-x-auto">
                      <p className="text-slate-400 text-[11px] font-sans"># Gateway providers status:</p>
                      <p className="text-slate-300">Third-party SMS & WhatsApp gateways are optional and remain &quot;Not Configured&quot; by default.</p>
                      <p className="text-slate-400 text-[11px] font-sans"># The in-memory simulator is always active for test simulations and zero-setup previews.</p>
                    </div>
                  </div>
                </div>

                {/* Regulatory / Sender ID Settings Card */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
                  <h3 className="text-base font-bold text-slate-900">DLT & Channel Identifiers</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        SMS Sender ID (Header)
                      </label>
                      <input
                        type="text"
                        value={settings.senderId || 'HOMTOZ'}
                        onChange={(e) => setSettings({ ...settings, senderId: e.target.value })}
                        disabled={!canEdit}
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:ring-1 focus:ring-blue-500 outline-none"
                      />
                      <p className="text-[11px] text-slate-400 mt-1">6-character approved telecom sender header.</p>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        WhatsApp Business Number
                      </label>
                      <input
                        type="text"
                        value={settings.whatsappNumber || '+91 98765 43210'}
                        onChange={(e) => setSettings({ ...settings, whatsappNumber: e.target.value })}
                        disabled={!canEdit}
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:ring-1 focus:ring-blue-500 outline-none"
                      />
                      <p className="text-[11px] text-slate-400 mt-1">Verified WhatsApp Business WABA phone number.</p>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        DLT Entity / Principal ID
                      </label>
                      <input
                        type="text"
                        value={settings.dltEntityId || '1101452938472918'}
                        onChange={(e) => setSettings({ ...settings, dltEntityId: e.target.value })}
                        disabled={!canEdit}
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:ring-1 focus:ring-blue-500 outline-none font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Deduplication Window (Minutes)
                      </label>
                      <input
                        type="number"
                        value={settings.deduplicationWindowMinutes || 120}
                        onChange={(e) =>
                          setSettings({ ...settings, deduplicationWindowMinutes: parseInt(e.target.value) || 60 })
                        }
                        disabled={!canEdit}
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:ring-1 focus:ring-blue-500 outline-none font-mono"
                      />
                    </div>
                  </div>

                  {canEdit && (
                    <div className="pt-3 border-t border-slate-100 flex justify-end">
                      <button
                        onClick={() => handleSaveSettings(settings)}
                        disabled={saving}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg text-xs font-bold hover:bg-blue-700 transition-colors shadow-sm"
                      >
                        {saving ? 'Saving...' : 'Save Configuration'}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ------------------------------------------------------------- */}
            {/* TAB 4: SEND TEST MESSAGE */}
            {/* ------------------------------------------------------------- */}
            {activeTab === 'test' && (
              <div className="max-w-3xl mx-auto space-y-6">
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">Interactive Gateway Tester</h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Test end-to-end template interpolation and gateway dispatch with real or simulated phone numbers.
                      </p>
                    </div>
                    <span className="text-xs px-2.5 py-1 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 font-semibold">
                      Via {settings.gatewayProvider}
                    </span>
                  </div>

                  {/* Channel Picker */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-2">Delivery Channel</label>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setTestChannel('SMS')}
                        className={`p-3 rounded-lg border flex items-center justify-center gap-2 text-xs font-bold transition-all ${
                          testChannel === 'SMS'
                            ? 'bg-blue-50 border-blue-600 text-blue-700'
                            : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                        }`}
                      >
                        <Smartphone className="w-4 h-4" />
                        <span>SMS Text Message</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setTestChannel('WHATSAPP')}
                        className={`p-3 rounded-lg border flex items-center justify-center gap-2 text-xs font-bold transition-all ${
                          testChannel === 'WHATSAPP'
                            ? 'bg-emerald-50 border-emerald-600 text-emerald-700'
                            : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                        }`}
                      >
                        <MessageSquare className="w-4 h-4" />
                        <span>WhatsApp Business Message</span>
                      </button>
                    </div>
                  </div>

                  {/* Phone & Recipient Name */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Recipient Mobile Number (E.164)
                      </label>
                      <input
                        type="text"
                        value={testPhone}
                        onChange={(e) => setTestPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white focus:ring-1 focus:ring-blue-500 outline-none font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Recipient Full Name
                      </label>
                      <input
                        type="text"
                        value={testRecipientName}
                        onChange={(e) => setTestRecipientName(e.target.value)}
                        placeholder="Customer Name"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white focus:ring-1 focus:ring-blue-500 outline-none"
                      />
                    </div>
                  </div>

                  {/* Event Template vs Custom */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-xs font-bold text-slate-700">Message Content</label>
                      <label className="flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={testUseCustomMessage}
                          onChange={(e) => setTestUseCustomMessage(e.target.checked)}
                          className="rounded text-blue-600 focus:ring-blue-500"
                        />
                        <span>Custom Free-Text</span>
                      </label>
                    </div>

                    {!testUseCustomMessage ? (
                      <div>
                        <select
                          value={testSelectedEvent}
                          onChange={(e) => setTestSelectedEvent(e.target.value as NotificationEventType)}
                          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white focus:ring-1 focus:ring-blue-500 outline-none font-semibold text-slate-800 mb-2"
                        >
                          {(Object.keys(EVENT_METADATA) as NotificationEventType[]).map((ev) => (
                            <option key={ev} value={ev}>
                              {EVENT_METADATA[ev].label} ({ev})
                            </option>
                          ))}
                        </select>
                        <p className="text-[11px] text-slate-500">
                          Uses the active template for {EVENT_METADATA[testSelectedEvent]?.label} with realistic sample CCTV, Smart Lock, & AMC parameters.
                        </p>
                      </div>
                    ) : (
                      <textarea
                        rows={4}
                        value={testCustomMessageText}
                        onChange={(e) => setTestCustomMessageText(e.target.value)}
                        placeholder="Type custom test notification body..."
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white focus:ring-1 focus:ring-blue-500 outline-none font-mono"
                      />
                    )}
                  </div>

                  {/* Action Button */}
                  <div className="pt-2">
                    <button
                      onClick={handleSendTest}
                      disabled={sendingTest}
                      className="w-full py-2.5 rounded-lg bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 transition-colors shadow-sm flex items-center justify-center gap-2"
                    >
                      {sendingTest ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          <span>Dispatching Outbound Message...</span>
                        </>
                      ) : (
                        <>
                          <Send className="w-4 h-4" />
                          <span>Send Test {testChannel} Now</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Test Output Card */}
                {testResult && (
                  <div
                    className={`p-5 rounded-xl border shadow-sm ${
                      testResult.success
                        ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                        : 'bg-rose-50/70 border-rose-200 text-rose-950'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-2 font-bold text-sm">
                      {testResult.success ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                      ) : (
                        <AlertCircle className="w-5 h-5 text-rose-600" />
                      )}
                      <span>
                        {testResult.success
                          ? `Delivery Successful (${testResult.status})`
                          : 'Delivery Failed'}
                      </span>
                    </div>

                    {testResult.providerMessageId && (
                      <p className="text-xs font-mono mb-2">
                        Gateway Message ID: <strong>{testResult.providerMessageId}</strong>
                      </p>
                    )}

                    {testResult.message && (
                      <div className="p-3 bg-white/80 rounded-lg border border-slate-200/80 font-mono text-xs whitespace-pre-wrap text-slate-800">
                        {testResult.message}
                      </div>
                    )}

                    {testResult.error && (
                      <p className="text-xs font-mono text-rose-700 mt-2">Error: {testResult.error}</p>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* ------------------------------------------------------------- */}
            {/* TAB 5: DELIVERY HISTORY & LOGS */}
            {/* ------------------------------------------------------------- */}
            {activeTab === 'logs' && (
              <div className="space-y-4 max-w-7xl mx-auto">
                {/* Search & Filter Bar */}
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-3">
                  <div className="relative flex-1 w-full">
                    <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                    <input
                      type="text"
                      value={logSearchQuery}
                      onChange={(e) => setLogSearchQuery(e.target.value)}
                      placeholder="Search logs by recipient, phone, message content, ID..."
                      className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:ring-1 focus:ring-blue-500 outline-none"
                    />
                  </div>

                  <div className="flex items-center gap-2 w-full md:w-auto flex-wrap">
                    {/* Status Filter */}
                    <select
                      value={logStatusFilter}
                      onChange={(e) => setLogStatusFilter(e.target.value as any)}
                      className="text-xs px-2.5 py-2 rounded-lg border border-slate-200 bg-slate-50 font-medium text-slate-700 outline-none"
                    >
                      <option value="ALL">All Statuses</option>
                      <option value="Delivered">Delivered</option>
                      <option value="Sent">Sent</option>
                      <option value="Failed">Failed</option>
                    </select>

                    {/* Channel Filter */}
                    <select
                      value={logChannelFilter}
                      onChange={(e) => setLogChannelFilter(e.target.value as any)}
                      className="text-xs px-2.5 py-2 rounded-lg border border-slate-200 bg-slate-50 font-medium text-slate-700 outline-none"
                    >
                      <option value="ALL">All Channels</option>
                      <option value="SMS">SMS</option>
                      <option value="WHATSAPP">WhatsApp</option>
                    </select>

                    {/* Event Filter */}
                    <select
                      value={logEventFilter}
                      onChange={(e) => setLogEventFilter(e.target.value)}
                      className="text-xs px-2.5 py-2 rounded-lg border border-slate-200 bg-slate-50 font-medium text-slate-700 outline-none max-w-[160px] truncate"
                    >
                      <option value="ALL">All Events</option>
                      {(Object.keys(EVENT_METADATA) as NotificationEventType[]).map((ev) => (
                        <option key={ev} value={ev}>
                          {EVENT_METADATA[ev].label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Logs Table Card */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200 uppercase tracking-wider text-[10px]">
                        <tr>
                          <th className="py-3 px-4">Timestamp</th>
                          <th className="py-3 px-4">Event Type</th>
                          <th className="py-3 px-4">Channel</th>
                          <th className="py-3 px-4">Recipient</th>
                          <th className="py-3 px-4">Message Snippet</th>
                          <th className="py-3 px-4">Provider</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-4 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-normal text-slate-700">
                        {filteredLogs.length === 0 ? (
                          <tr>
                            <td colSpan={8} className="py-8 text-center text-slate-400">
                              No notification logs match your query.
                            </td>
                          </tr>
                        ) : (
                          filteredLogs.map((log) => {
                            const eventMeta = EVENT_METADATA[log.eventType];
                            return (
                              <tr key={log.id} className="hover:bg-slate-50/80 transition-colors">
                                <td className="py-3 px-4 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                                  {new Date(log.createdAt).toLocaleString('en-IN', {
                                    month: 'short',
                                    day: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit'
                                  })}
                                </td>
                                <td className="py-3 px-4 whitespace-nowrap">
                                  <span className="font-semibold text-slate-800">
                                    {eventMeta?.label || log.eventType}
                                  </span>
                                </td>
                                <td className="py-3 px-4 whitespace-nowrap">
                                  <span
                                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                      log.channel === 'WHATSAPP'
                                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                        : 'bg-blue-100 text-blue-800 border border-blue-200'
                                    }`}
                                  >
                                    {log.channel}
                                  </span>
                                </td>
                                <td className="py-3 px-4 whitespace-nowrap">
                                  <div className="font-semibold text-slate-900">{log.recipientName}</div>
                                  <div className="text-[11px] font-mono text-slate-500">{log.recipientPhone}</div>
                                </td>
                                <td className="py-3 px-4 max-w-xs truncate text-slate-600 font-mono text-[11px]">
                                  {log.message}
                                </td>
                                <td className="py-3 px-4 whitespace-nowrap font-mono text-[11px] text-slate-500">
                                  {log.provider}
                                </td>
                                <td className="py-3 px-4 whitespace-nowrap">
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1 ${
                                      log.status === 'Delivered'
                                        ? 'bg-emerald-100 text-emerald-800'
                                        : log.status === 'Sent'
                                        ? 'bg-blue-100 text-blue-800'
                                        : 'bg-rose-100 text-rose-800'
                                    }`}
                                  >
                                    {log.status === 'Delivered' && <CheckCircle2 className="w-3 h-3" />}
                                    {log.status === 'Sent' && <Send className="w-3 h-3" />}
                                    {log.status === 'Failed' && <AlertCircle className="w-3 h-3" />}
                                    <span>{log.status}</span>
                                  </span>
                                </td>
                                <td className="py-3 px-4 text-right whitespace-nowrap">
                                  <div className="flex items-center justify-end gap-1.5">
                                    <button
                                      onClick={() => setSelectedLogDetail(log)}
                                      className="px-2 py-1 text-[11px] font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded"
                                    >
                                      Details
                                    </button>
                                    {log.status === 'Failed' && canEdit && (
                                      <button
                                        onClick={() => handleRetryLog(log.id)}
                                        disabled={retryingLogId === log.id}
                                        className="px-2 py-1 text-[11px] font-bold text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded flex items-center gap-1"
                                      >
                                        <RotateCw className={`w-3 h-3 ${retryingLogId === log.id ? 'animate-spin' : ''}`} />
                                        <span>Retry</span>
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* ------------------------------------------------------------- */}
      {/* MODAL 1: ADD/EDIT TEMPLATE MODAL */}
      {/* ------------------------------------------------------------- */}
      {isTemplateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900">
                {editingTemplate ? 'Edit Message Template' : 'Create Message Template'}
              </h3>
              <button
                onClick={() => setIsTemplateModalOpen(false)}
                className="p-1 rounded hover:bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              {/* Template Name & Channel */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Template Name</label>
                  <input
                    type="text"
                    value={templateForm.name || ''}
                    onChange={(e) => setTemplateForm({ ...templateForm, name: e.target.value })}
                    placeholder="e.g., Order Confirmation SMS"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white focus:ring-1 focus:ring-blue-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Channel Route</label>
                  <select
                    value={templateForm.channel || 'SMS'}
                    onChange={(e) =>
                      setTemplateForm({ ...templateForm, channel: e.target.value as NotificationDeliveryChannel })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white focus:ring-1 focus:ring-blue-500 outline-none"
                  >
                    <option value="SMS">SMS Text</option>
                    <option value="WHATSAPP">WhatsApp Message</option>
                  </select>
                </div>
              </div>

              {/* Event Type & DLT Template ID */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Associated Event</label>
                  <select
                    value={templateForm.eventType || 'ORDER_PLACED'}
                    onChange={(e) =>
                      setTemplateForm({ ...templateForm, eventType: e.target.value as NotificationEventType })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white focus:ring-1 focus:ring-blue-500 outline-none"
                  >
                    {(Object.keys(EVENT_METADATA) as NotificationEventType[]).map((ev) => (
                      <option key={ev} value={ev}>
                        {EVENT_METADATA[ev].label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">DLT Template ID (Optional)</label>
                  <input
                    type="text"
                    value={templateForm.dltTemplateId || ''}
                    onChange={(e) => setTemplateForm({ ...templateForm, dltTemplateId: e.target.value })}
                    placeholder="e.g. 1107161829384729"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white focus:ring-1 focus:ring-blue-500 outline-none font-mono"
                  />
                </div>
              </div>

              {/* Variable Helper Pills */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">Available Dynamic Variables</label>
                <div className="flex flex-wrap gap-1.5 p-2 bg-slate-50 rounded-lg border border-slate-200">
                  {AVAILABLE_TEMPLATE_VARIABLES.map((v) => (
                    <button
                      key={v.token}
                      type="button"
                      onClick={() =>
                        setTemplateForm({
                          ...templateForm,
                          body: (templateForm.body || '') + ` {{${v.token}}}`
                        })
                      }
                      className="px-2 py-0.5 rounded bg-white hover:bg-blue-50 border border-slate-200 text-slate-700 hover:text-blue-600 font-mono text-[11px] transition-colors"
                      title={v.description}
                    >
                      {`{{${v.token}}}`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Template Body */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold text-slate-700">Message Template Body</label>
                  <span className="text-slate-400 font-mono text-[11px]">
                    Length: {templateForm.body?.length || 0} characters
                  </span>
                </div>
                <textarea
                  rows={6}
                  value={templateForm.body || ''}
                  onChange={(e) => setTemplateForm({ ...templateForm, body: e.target.value })}
                  placeholder="Type message body with {{variables}}..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white focus:ring-1 focus:ring-blue-500 outline-none font-mono leading-relaxed"
                />
              </div>
            </div>

            {/* Modal Actions */}
            <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsTemplateModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveTemplate}
                className="px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 shadow-sm"
              >
                Save Template
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODAL 2: LOG DETAILS MODAL */}
      {/* ------------------------------------------------------------- */}
      {selectedLogDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900">Notification Delivery Audit Record</h3>
              <button
                onClick={() => setSelectedLogDetail(null)}
                className="p-1 rounded hover:bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3 rounded-lg border border-slate-200 font-mono text-[11px]">
                <div>
                  <span className="text-slate-400 block">Log ID</span>
                  <span className="text-slate-900 font-semibold">{selectedLogDetail.id}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Event ID (Idempotency)</span>
                  <span className="text-slate-900 font-semibold">{selectedLogDetail.eventId}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Channel & Provider</span>
                  <span className="text-slate-900 font-semibold">
                    {selectedLogDetail.channel} via {selectedLogDetail.provider}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Provider Message ID</span>
                  <span className="text-slate-900 font-semibold">
                    {selectedLogDetail.providerMessageId || 'N/A'}
                  </span>
                </div>
              </div>

              <div>
                <span className="text-slate-500 font-bold block mb-1">Delivered Message Text</span>
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 font-mono text-xs whitespace-pre-wrap text-slate-800">
                  {selectedLogDetail.message}
                </div>
              </div>

              {selectedLogDetail.error && (
                <div className="p-3 bg-rose-50 rounded-lg border border-rose-200 text-rose-800 font-mono text-xs">
                  <strong>Error Trace:</strong> {selectedLogDetail.error}
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
              <span className="text-[11px] text-slate-400">
                Created: {new Date(selectedLogDetail.createdAt).toLocaleString()}
              </span>
              <button
                onClick={() => setSelectedLogDetail(null)}
                className="px-4 py-1.5 rounded-lg bg-slate-800 text-white text-xs font-semibold hover:bg-slate-900"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
