"use client";

import React, { useEffect, useState } from 'react';
import AdminHeader from '../../../components/AdminHeader';
import FeedbackBanner from '../../../components/FeedbackBanner';
import ModuleAccessDenied from '../../../components/admin/ModuleAccessDenied';
import { api } from '../../../lib/api';
import { useAuth } from '../../../context/AuthContext';
import {
  MessageSquare,
  Save,
  Send,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  List,
  ShieldCheck,
  X,
} from 'lucide-react';

const DEFAULT_SETTINGS = {
  enabled: true,
  provider: 'msg91',
  receiverNumber: '+919610058300',
  senderNumber: '',
  templateName: 'agrivedam_admin_new_order',
  templateLanguage: 'en',
  newOrderEnabled: true,
  codOrderEnabled: true,
  onlinePaidEnabled: true,
  failedPaymentEnabled: false,
  cancellationEnabled: false,
  autoRetry: true,
  maxRetries: 3,
};

function statusBadgeCls(status) {
  switch (status) {
    case 'Delivered':
    case 'Read':
      return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    case 'Sent':
      return 'bg-teal-50 text-teal-800 border-teal-200';
    case 'Pending':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'Failed':
      return 'bg-rose-50 text-rose-800 border-rose-200';
    default:
      return 'bg-stone-100 text-stone-600 border-stone-200';
  }
}

export default function WhatsAppSettingsPage() {
  const { isHead } = useAuth();
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [envStatus, setEnvStatus] = useState({ authKeySet: false, senderSet: false, receiverSet: true });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [feedback, setFeedback] = useState({ text: '', type: '' });

  // Notification Logs
  const [logsOpen, setLogsOpen] = useState(false);
  const [logs, setLogs] = useState([]);
  const [logsLoading, setLogsLoading] = useState(false);
  const [logFilter, setLogFilter] = useState('all');
  const [logSearch, setLogSearch] = useState('');
  const [previewLog, setPreviewLog] = useState(null);

  const apiBase = (process.env.NEXT_PUBLIC_API_URL || 'https://agrivedam.com/api').replace(/\/+$/, '');
  const webhookUrl = `${apiBase}/whatsapp/webhook`;

  const loadSettings = async () => {
    try {
      setLoading(true);
      const res = await api.getWhatsAppSettings();
      if (res?.success) {
        setSettings({ ...DEFAULT_SETTINGS, ...(res.settings || {}) });
        if (res.envStatus) setEnvStatus(res.envStatus);
      }
    } catch (err) {
      setFeedback({ text: err.message || 'Failed to load WhatsApp settings.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const loadLogs = async (statusVal = logFilter, searchVal = logSearch) => {
    try {
      setLogsLoading(true);
      const res = await api.getWhatsAppLogs({ status: statusVal, orderNumber: searchVal, limit: 100 });
      if (res?.success) setLogs(res.logs || []);
    } catch (err) {
      setFeedback({ text: err.message || 'Failed to load notification logs.', type: 'error' });
    } finally {
      setLogsLoading(false);
    }
  };

  useEffect(() => {
    if (isHead) loadSettings();
  }, [isHead]);

  useEffect(() => {
    if (!feedback?.text) return;
    const t = setTimeout(() => setFeedback({ text: '', type: '' }), 6000);
    return () => clearTimeout(t);
  }, [feedback]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback({ text: '', type: '' });
    try {
      const res = await api.updateWhatsAppSettings(settings);
      if (res?.success) {
        setSettings({ ...DEFAULT_SETTINGS, ...(res.settings || settings) });
        if (res.envStatus) setEnvStatus(res.envStatus);
        setFeedback({ text: res.message || 'WhatsApp settings saved!', type: 'success' });
      } else {
        setFeedback({ text: res?.message || 'Failed to save settings.', type: 'error' });
      }
    } catch (err) {
      setFeedback({ text: err.message || 'Network error saving settings.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleSendTest = async () => {
    setTesting(true);
    setFeedback({ text: '', type: '' });
    try {
      const res = await api.sendTestWhatsApp();
      if (res?.success) {
        setFeedback({ text: res.message || 'Test message sent!', type: 'success' });
      } else {
        setFeedback({ text: res?.message || 'Test message failed.', type: 'error' });
      }
      if (logsOpen) loadLogs();
    } catch (err) {
      setFeedback({ text: err.message || 'Error sending test message.', type: 'error' });
    } finally {
      setTesting(false);
    }
  };

  const toggleField = (field) => {
    setSettings((prev) => ({ ...prev, [field]: !prev[field] }));
  };

  if (!isHead) {
    return <ModuleAccessDenied moduleTitle="WhatsApp Notification Settings" />;
  }

  return (
    <div className="min-h-screen bg-[#fcfbf9] pb-20">
      <AdminHeader
        title="WhatsApp Order Notifications"
        subtitle="Automated MSG91 WhatsApp Business API alerts to internal admin number only. Never messages customers."
      />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
        <FeedbackBanner feedback={feedback} onClose={() => setFeedback({ text: '', type: '' })} />

        {/* Server Environment Readiness */}
        <div className={`p-4 rounded-2xl border text-xs flex flex-wrap items-center justify-between gap-3 ${
          envStatus.authKeySet && envStatus.senderSet
            ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
            : 'bg-amber-50 border-amber-200 text-amber-900'
        }`}>
          <div className="flex items-start gap-2.5">
            {envStatus.authKeySet && envStatus.senderSet ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            )}
            <div className="space-y-0.5">
              <p className="font-bold">
                {envStatus.authKeySet && envStatus.senderSet
                  ? 'MSG91 WhatsApp Backend Configured'
                  : 'Server Environment Setup Pending'}
              </p>
              <p className="text-[11px] opacity-90">
                API Key (<code>MSG91_AUTH_KEY</code>): <strong>{envStatus.authKeySet ? 'Configured' : 'Missing in backend/.env'}</strong>
                {' • '}
                Sender Number: <strong>{envStatus.senderSet ? 'Configured' : 'Add below or in MSG91_WHATSAPP_SENDER'}</strong>
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/80 border text-[10px] font-bold">
            <ShieldCheck className="w-3.5 h-3.5" /> Head Admin Only
          </span>
        </div>

        {loading ? (
          <div className="py-12 text-center text-xs text-gray-500">Loading WhatsApp settings...</div>
        ) : (
          <form onSubmit={handleSave} className="bg-white rounded-3xl border border-[#dfcbba] p-5 sm:p-7 shadow-xs space-y-6 text-xs">
            {/* Master Toggle & Numbers */}
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-gray-100">
                <div>
                  <h3 className="font-bold text-sm text-[#01422e] flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-emerald-700" />
                    Enable WhatsApp Notifications
                  </h3>
                  <p className="text-[11px] text-gray-500">Master switch for automated internal new-order alerts.</p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleField('enabled')}
                  className={`w-12 h-6 rounded-full transition relative cursor-pointer ${settings.enabled ? 'bg-[#01422e]' : 'bg-gray-300'}`}
                >
                  <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition ${settings.enabled ? 'left-6' : 'left-0.5'}`} />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Receiver Number (Admin WhatsApp)</label>
                  <input
                    type="text"
                    value={settings.receiverNumber}
                    onChange={(e) => setSettings((p) => ({ ...p, receiverNumber: e.target.value }))}
                    placeholder="+919610058300"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 font-mono"
                    required
                  />
                  <p className="text-[10px] text-gray-400 mt-1">Default: +91 9610058300 (your receiving WhatsApp Business number).</p>
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Sender Number (MSG91 API Number)</label>
                  <input
                    type="text"
                    value={settings.senderNumber}
                    onChange={(e) => setSettings((p) => ({ ...p, senderNumber: e.target.value }))}
                    placeholder="Separate API-enabled WhatsApp number (optional if set in .env)"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Approved Template Name</label>
                  <input
                    type="text"
                    value={settings.templateName}
                    onChange={(e) => setSettings((p) => ({ ...p, templateName: e.target.value }))}
                    placeholder="agrivedam_admin_new_order"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 font-mono"
                    required
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Template Language Code</label>
                  <input
                    type="text"
                    value={settings.templateLanguage}
                    onChange={(e) => setSettings((p) => ({ ...p, templateLanguage: e.target.value }))}
                    placeholder="en"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Event Toggles */}
            <div className="space-y-3 pt-4 border-t border-gray-100">
              <h4 className="font-bold text-[#01422e] text-xs uppercase tracking-wider">Notification Triggers</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[
                  ['newOrderEnabled', 'New Order Notification', 'Send when a confirmed order is saved'],
                  ['codOrderEnabled', 'COD Order Notification', 'Send on confirmed Cash on Delivery orders'],
                  ['onlinePaidEnabled', 'Online Paid Order Notification', 'Send only after payment signature verification'],
                  ['failedPaymentEnabled', 'Failed Payment Notification', 'Recommended OFF (avoid noisy alerts)'],
                  ['cancellationEnabled', 'Cancellation Notification', 'Optional alert when an order is cancelled'],
                  ['autoRetry', 'Automatic Retry', 'Retry temporary network/provider failures'],
                ].map(([key, label, desc]) => (
                  <label
                    key={key}
                    className="flex items-center justify-between gap-3 p-3 rounded-2xl border border-[#dfcbba] bg-[#fcfbf9] cursor-pointer"
                  >
                    <div>
                      <p className="font-bold text-gray-800">{label}</p>
                      <p className="text-[10.5px] text-gray-500">{desc}</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={Boolean(settings[key])}
                      onChange={() => toggleField(key)}
                      className="w-4 h-4 accent-[#01422e] shrink-0"
                    />
                  </label>
                ))}
              </div>

              <div className="flex items-center gap-3 pt-1">
                <label className="font-bold text-gray-700">Maximum Retries:</label>
                <input
                  type="number"
                  min={1}
                  max={5}
                  value={settings.maxRetries}
                  onChange={(e) => setSettings((p) => ({ ...p, maxRetries: Number(e.target.value) || 3 }))}
                  className="w-20 px-3 py-1.5 rounded-xl border border-gray-300 font-mono"
                />
                <span className="text-[11px] text-gray-500">(Recommended: 3)</span>
              </div>
            </div>

            {/* MSG91 Webhook URL helper */}
            <div className="p-3.5 rounded-2xl bg-[#EEDCCD]/40 border border-[#01422e]/15 space-y-1">
              <p className="font-bold text-[#01422e] text-[11px]">MSG91 Delivery Status Webhook URL</p>
              <p className="font-mono text-[11px] text-[#01422e] break-all">{webhookUrl}</p>
              <p className="text-[10px] text-gray-600">Configure this URL in MSG91 → WhatsApp → Webhooks to track Sent / Delivered / Read / Failed statuses live.</p>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-gray-100">
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 rounded-xl bg-[#01422e] hover:bg-[#025a3f] text-[#EEDCCD] font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                <span>{saving ? 'Saving...' : 'Save Changes'}</span>
              </button>

              <button
                type="button"
                onClick={handleSendTest}
                disabled={testing}
                className="px-5 py-2.5 rounded-xl bg-[#F5B91E] hover:brightness-95 text-[#01422E] font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {testing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                <span>{testing ? 'Sending...' : 'Send Test Message'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setLogsOpen((prev) => {
                    const next = !prev;
                    if (next) loadLogs();
                    return next;
                  });
                }}
                className="px-5 py-2.5 rounded-xl border border-[#01422e]/25 bg-white hover:bg-stone-50 text-[#01422e] font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <List className="w-4 h-4" />
                <span>{logsOpen ? 'Hide Notification Logs' : 'View Notification Logs'}</span>
              </button>
            </div>
          </form>
        )}

        {/* Notification Logs Panel */}
        {logsOpen && (
          <div className="bg-white rounded-3xl border border-[#dfcbba] p-5 shadow-xs space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold text-sm text-[#01422e]">WhatsApp Notification Logs ({logs.length})</h3>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={logSearch}
                  onChange={(e) => setLogSearch(e.target.value)}
                  placeholder="Search Order ID..."
                  className="px-3 py-1.5 rounded-xl border border-gray-300"
                />
                <select
                  value={logFilter}
                  onChange={(e) => {
                    setLogFilter(e.target.value);
                    loadLogs(e.target.value, logSearch);
                  }}
                  className="px-3 py-1.5 rounded-xl border border-gray-300 bg-white"
                >
                  <option value="all">All Statuses</option>
                  <option value="Sent">Sent</option>
                  <option value="Delivered">Delivered</option>
                  <option value="Read">Read</option>
                  <option value="Failed">Failed</option>
                  <option value="Skipped">Skipped</option>
                </select>
                <button
                  type="button"
                  onClick={() => loadLogs(logFilter, logSearch)}
                  className="p-2 rounded-xl border bg-stone-50 hover:bg-stone-100 cursor-pointer"
                  title="Refresh Logs"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${logsLoading ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            <div className="overflow-x-auto max-h-96 overflow-y-auto">
              <table className="w-full text-left border-collapse min-w-[700px]">
                <thead className="bg-[#f5efe6] text-gray-700 sticky top-0">
                  <tr>
                    <th className="py-2.5 px-3 font-bold">Order ID</th>
                    <th className="py-2.5 px-3 font-bold">Event</th>
                    <th className="py-2.5 px-3 font-bold">Recipient</th>
                    <th className="py-2.5 px-3 font-bold">Status</th>
                    <th className="py-2.5 px-3 font-bold">Attempts</th>
                    <th className="py-2.5 px-3 font-bold">Timestamp</th>
                    <th className="py-2.5 px-3 font-bold text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {logsLoading ? (
                    <tr><td colSpan={7} className="py-8 text-center text-gray-500">Loading logs...</td></tr>
                  ) : logs.length === 0 ? (
                    <tr><td colSpan={7} className="py-8 text-center text-gray-500">No WhatsApp notifications logged yet.</td></tr>
                  ) : (
                    logs.map((log) => (
                      <tr key={log._id} className="hover:bg-stone-50">
                        <td className="py-2.5 px-3 font-mono font-bold text-[#01422e]">{log.orderNumber || '—'}</td>
                        <td className="py-2.5 px-3 capitalize">{String(log.eventType || '').replace('_', ' ')}</td>
                        <td className="py-2.5 px-3 font-mono">{log.recipientNumber || '—'}</td>
                        <td className="py-2.5 px-3">
                          <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${statusBadgeCls(log.status)}`}>
                            {log.status}
                          </span>
                          {log.failureReason && (
                            <p className="text-[10px] text-rose-600 mt-0.5 max-w-[240px] truncate" title={log.failureReason}>
                              {log.failureReason}
                            </p>
                          )}
                        </td>
                        <td className="py-2.5 px-3 font-mono">{log.attempts || 0}</td>
                        <td className="py-2.5 px-3 text-[11px] text-gray-500">
                          {new Date(log.createdAt).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => setPreviewLog(log)}
                            className="text-[#01422e] font-bold hover:underline cursor-pointer"
                          >
                            Preview
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Log Preview Modal */}
        {previewLog && (
          <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-lg w-full max-h-[85vh] overflow-y-auto shadow-2xl border border-[#dfcbba]">
              <div className="bg-[#01422e] text-white px-5 py-3 flex items-center justify-between">
                <h4 className="font-bold text-sm">WhatsApp Message — {previewLog.orderNumber}</h4>
                <button type="button" onClick={() => setPreviewLog(null)} className="cursor-pointer"><X className="w-5 h-5" /></button>
              </div>
              <div className="p-5 space-y-3 text-xs">
                <div className="flex flex-wrap gap-2">
                  <span className={`px-2.5 py-0.5 rounded-full border font-bold ${statusBadgeCls(previewLog.status)}`}>{previewLog.status}</span>
                  {previewLog.messageId && <span className="font-mono text-gray-500">Msg ID: {previewLog.messageId}</span>}
                </div>
                {previewLog.failureReason && (
                  <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800">{previewLog.failureReason}</div>
                )}
                <pre className="whitespace-pre-wrap font-sans bg-[#EEDCCD]/35 border border-[#dfcbba] rounded-2xl p-4 text-[12px] leading-relaxed text-[#01422e]">
                  {previewLog.payloadPreview || 'No preview stored.'}
                </pre>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
