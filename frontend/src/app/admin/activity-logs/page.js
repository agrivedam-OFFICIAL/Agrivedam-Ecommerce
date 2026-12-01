"use client";

import React, { useState, useEffect, useCallback } from 'react';
import AdminHeader from '../../../components/AdminHeader';
import FeedbackBanner from '../../../components/FeedbackBanner';
import { api } from '../../../lib/api';
import { ShieldCheck, RefreshCw, Filter, Clock, Download, XCircle, Truck, Bell } from 'lucide-react';

const ACTION_BADGE_MAP = {
  ORDER_CANCELLED: { label: 'Order Cancelled', cls: 'bg-rose-100 text-rose-800 border-rose-200', icon: XCircle },
  EXPORT: { label: 'Excel Export', cls: 'bg-emerald-100 text-emerald-800 border-emerald-200', icon: Download },
  TRACKING_UPDATED: { label: 'Status / Tracking', cls: 'bg-amber-100 text-amber-800 border-amber-200', icon: Truck },
  ALERT_RESOLVED: { label: 'Alert Resolved', cls: 'bg-blue-100 text-blue-800 border-blue-200', icon: Bell },
  ORDER_DELETED: { label: 'Order Deleted', cls: 'bg-red-100 text-red-800 border-red-200', icon: XCircle },
  ADMIN_LOGIN: { label: 'Admin Sign-In', cls: 'bg-purple-100 text-purple-800 border-purple-200', icon: ShieldCheck },
};

export default function AdminActivityLogsPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionType, setActionType] = useState('all');
  const [feedback, setFeedback] = useState({ text: '', type: '' });

  const loadLogs = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.getAdminActivityLogs({ actionType, limit: 150 });
      if (res?.success) {
        setLogs(res.logs || []);
      } else {
        setFeedback({ text: res?.message || 'Failed to load activity logs', type: 'error' });
      }
    } catch (err) {
      setFeedback({ text: 'Unable to connect to audit log endpoint', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [actionType]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  return (
    <>
      <AdminHeader
        title="Admin Activity & Accountability Logs"
        subtitle="Immutable audit trail for logins, Excel exports, tracking updates, alert resolutions & cancellations"
      />

      <main className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
        {feedback.text && (
          <FeedbackBanner
            message={feedback.text}
            type={feedback.type}
            onClose={() => setFeedback({ text: '', type: '' })}
          />
        )}

        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs">
            <Filter className="w-4 h-4 text-gray-400" />
            <span className="font-bold text-gray-700">Filter Activity Type:</span>
            <select
              value={actionType}
              onChange={(e) => setActionType(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-gray-200 bg-gray-50 font-bold text-gray-800"
            >
              <option value="all">All Activities</option>
              <option value="ORDER_CANCELLED">Order Cancellations</option>
              <option value="TRACKING_UPDATED">Status & Tracking Updates</option>
              <option value="EXPORT">Dashboard Excel Exports</option>
              <option value="ALERT_RESOLVED">Alert Resolutions</option>
              <option value="ADMIN_LOGIN">Admin Logins</option>
              <option value="ORDER_DELETED">Order Deletions</option>
            </select>
          </div>

          <button
            type="button"
            onClick={loadLogs}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-agri-green text-white text-xs font-bold hover:bg-agri-green-light transition cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Logs</span>
          </button>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="divide-y divide-gray-100">
            {loading ? (
              <div className="p-10 text-center text-sm text-gray-400">Loading audit logs...</div>
            ) : logs.length === 0 ? (
              <div className="p-10 text-center text-sm text-gray-500">
                No activity logs recorded yet for this filter.
              </div>
            ) : (
              logs.map((log) => {
                const cfg = ACTION_BADGE_MAP[log.actionType] || {
                  label: log.actionType,
                  cls: 'bg-gray-100 text-gray-700 border-gray-200',
                  icon: Clock,
                };
                const BadgeIcon = cfg.icon;
                return (
                  <div key={log._id || `${log.createdAt}_${log.summary}`} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-gray-50/70 transition text-xs">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold ${cfg.cls}`}>
                          <BadgeIcon className="w-3 h-3" />
                          <span>{cfg.label}</span>
                        </span>
                        <span className="font-bold text-gray-900">{log.actorName || 'Admin'}</span>
                        <span className="px-1.5 py-0.5 rounded bg-gray-100 text-gray-600 text-[10px] uppercase font-bold">
                          {log.actorRole || 'admin'}
                        </span>
                        {log.entityRef && (
                          <span className="font-mono text-[11px] text-agri-green font-bold">#{log.entityRef}</span>
                        )}
                      </div>
                      <p className="text-gray-700 font-medium">{log.summary}</p>
                    </div>

                    <div className="text-[11px] text-gray-400 shrink-0">
                      {new Date(log.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </main>
    </>
  );
}
