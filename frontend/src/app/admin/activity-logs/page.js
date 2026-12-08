'use client';

import React, { useState, useEffect, useCallback } from 'react';
import AdminHeader from '../../../components/AdminHeader';
import FeedbackBanner from '../../../components/FeedbackBanner';
import ConfirmModal from '../../../components/ConfirmModal';
import { api } from '../../../lib/api';
import { useAuth } from '../../../context/AuthContext';
import {
  ShieldCheck,
  RefreshCw,
  Clock,
  User,
  Lock,
  Search,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Trash2,
} from 'lucide-react';

const OUTCOME_BADGES = {
  Success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Denied: 'bg-red-50 text-red-700 border-red-200',
  Failed: 'bg-amber-50 text-amber-800 border-amber-200',
};

const MODULES_FILTER = [
  'all',
  'dashboard',
  'sales',
  'products',
  'orders',
  'returns',
  'customers',
  'media_farms',
  'content',
  'settings',
];

function formatReadableValue(val) {
  if (val === null || val === undefined) return 'None';
  if (typeof val === 'boolean') return val ? 'Yes' : 'No';
  if (typeof val !== 'object') return String(val);
  if (Array.isArray(val)) return val.length ? val.map((v) => formatReadableValue(v)).join(', ') : 'None';
  const parts = Object.entries(val)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => {
      const label = k
        .replace(/([A-Z])/g, ' $1')
        .replace(/^./, (c) => c.toUpperCase())
        .trim();
      const formatted = k.toLowerCase().includes('price') || k.toLowerCase().includes('amount')
        ? `₹${v}`
        : formatReadableValue(v);
      return `${label}: ${formatted}`;
    });
  return parts.length ? parts.join(' • ') : 'None';
}

function getActionHeadline(log) {
  const act = String(log.actionType || '').toUpperCase();
  const afterName = log.details?.updatedValues?.name || log.details?.newValues?.name || log.entityRef;
  if (act === 'PRODUCT_CREATED') return `Product Created${afterName ? `: ${afterName}` : ''}`;
  if (act === 'PRODUCT_UPDATED') return `Product Edited${afterName ? `: ${afterName}` : ''}`;
  if (act === 'PRODUCT_DELETED') return `Product Deleted${afterName ? `: ${afterName}` : ''}`;
  return log.summary;
}

export default function AdminActivityLogsPage() {
  const { isHead, canPerformAction } = useAuth();
  const canDeleteLogs = isHead || canPerformAction('settings', 'delete');
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [scope, setScope] = useState('all');
  const [feedback, setFeedback] = useState({ text: '', type: '' });
  const [deleteTarget, setDeleteTarget] = useState(null); // { mode: 'single' | 'all', id?, label }
  const [deleting, setDeleting] = useState(false);

  const [actionType, setActionType] = useState('all');
  const [moduleFilter, setModuleFilter] = useState('all');
  const [outcomeFilter, setOutcomeFilter] = useState('all');
  const [actorIdFilter, setActorIdFilter] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [search, setSearch] = useState('');

  const [actors, setActors] = useState([]);

  const loadLogs = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.getAdminActivityLogs({
        actionType,
        module: moduleFilter,
        outcome: outcomeFilter,
        actorId: isHead ? actorIdFilter : undefined,
        startDate,
        endDate,
        search,
        limit: 200,
      });
      if (res && res.success) {
        setLogs(res.logs || []);
        setScope(res.scope || (isHead ? 'all' : 'self'));
      }
    } finally {
      setLoading(false);
    }
  }, [actionType, moduleFilter, outcomeFilter, actorIdFilter, startDate, endDate, search, isHead]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  useEffect(() => {
    if (!isHead) return;
    api.getStaffAccounts().then((res) => {
      if (res?.success) {
        setActors(res.staff || []);
      }
    }).catch(() => {});
  }, [isHead]);

  const confirmDeleteLogs = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res =
        deleteTarget.mode === 'all'
          ? await api.deleteAllAdminActivityLogs()
          : await api.deleteAdminActivityLog(deleteTarget.id);
      if (res?.success) {
        setFeedback({
          text: deleteTarget.mode === 'all' ? 'All activity logs deleted successfully!' : 'Activity log deleted successfully!',
          type: 'success',
        });
        setDeleteTarget(null);
        await loadLogs();
      } else {
        setFeedback({ text: res?.message || 'Failed to delete activity log(s).', type: 'error' });
      }
    } catch (err) {
      setFeedback({ text: err?.message || 'Error deleting activity log(s).', type: 'error' });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <AdminHeader
        title="Activity & Security Audit Logs"
        subtitle={
          isHead
            ? 'Trail of every Head & Manager action, permission change & denied attempt'
            : 'Record of your own administrative activity'
        }
      />

      <main className="p-4 sm:p-6 lg:p-8 space-y-5">
        <FeedbackBanner feedback={feedback} onClose={() => setFeedback({ text: '', type: '' })} />

        {/* Audit Notice Banner */}
        <div className="bg-[#01422e] text-white rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-start gap-3 text-xs">
            <Lock className="w-5 h-5 text-agri-gold shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-white">
                Security &amp; Activity Audit Ledger ({scope === 'all' ? 'All Staff Scope' : 'Own Activity Only'})
              </p>
              <p className="text-white/80 text-[11px] mt-0.5">
                Audit records include event IDs, before/after state snapshots, and outcomes; passwords and OTPs are never logged.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-center">
            {canDeleteLogs && logs.length > 0 && (
              <button
                type="button"
                onClick={() => setDeleteTarget({ mode: 'all', label: `all ${logs.length} activity logs` })}
                className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition shadow-xs"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete All Logs</span>
              </button>
            )}
            <button
              onClick={loadLogs}
              className="px-3.5 py-2 rounded-xl bg-agri-gold text-[#01422e] text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Rich Multi-Facet Filter Bar (Date range, Actor, Module, Action, Outcome, Search) */}
        <div className="bg-white rounded-2xl border border-[#dfcbba] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs shadow-2xs">
          <div>
            <label className="block text-[10px] font-bold text-stone-500 uppercase mb-1">Start Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#dfcbba] bg-white"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-stone-500 uppercase mb-1">End Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#dfcbba] bg-white"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-stone-500 uppercase mb-1">Module</label>
            <select
              value={moduleFilter}
              onChange={(e) => setModuleFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#dfcbba] bg-white"
            >
              {MODULES_FILTER.map((m) => (
                <option key={m} value={m}>
                  {m === 'all' ? 'All Modules' : m}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-bold text-stone-500 uppercase mb-1">Outcome</label>
            <select
              value={outcomeFilter}
              onChange={(e) => setOutcomeFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#dfcbba] bg-white"
            >
              <option value="all">All Outcomes</option>
              <option value="Success">Success</option>
              <option value="Denied">Denied</option>
              <option value="Failed">Failed</option>
            </select>
          </div>
          {isHead && (
            <div>
              <label className="block text-[10px] font-bold text-stone-500 uppercase mb-1">Actor</label>
              <select
                value={actorIdFilter}
                onChange={(e) => setActorIdFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#dfcbba] bg-white"
              >
                <option value="all">All Staff Actors</option>
                {actors.map((a) => (
                  <option key={a._id} value={a._id}>
                    {a.name} ({a.role})
                  </option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label className="block text-[10px] font-bold text-stone-500 uppercase mb-1">Action / Search</label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Event ID, summary, entity..."
                className="w-full pl-8 pr-3 py-2 rounded-xl border border-[#dfcbba]"
              />
            </div>
          </div>
        </div>

        {/* Logs List */}
        <div className="bg-white rounded-2xl border border-[#dfcbba] shadow-xs overflow-hidden">
          {loading ? (
            <div className="p-10 text-center text-xs text-stone-500">Loading tamper-resistant audit logs...</div>
          ) : logs.length === 0 ? (
            <div className="p-10 text-center text-xs text-stone-500">No audit records match your selected filters.</div>
          ) : (
            <div className="divide-y divide-stone-100">
              {logs.map((log, i) => {
                const outcome = log.outcome || 'Success';
                const hasPrev = log.details?.previousValues !== undefined;
                const hasNew = log.details?.updatedValues !== undefined || log.details?.newValues !== undefined;
                const updatedVals = log.details?.updatedValues ?? log.details?.newValues;

                return (
                  <div key={log._id || log.eventId || i} className="p-4 sm:p-5 hover:bg-[#fcfbf9] transition">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${OUTCOME_BADGES[outcome] || OUTCOME_BADGES.Success}`}>
                          {outcome}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-agri-cream text-[#01422e] border border-[#dfcbba]">
                          {log.actionType}
                        </span>
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-stone-100 text-stone-600">
                          {log.module || log.entityType || 'general'}
                        </span>
                        {log.entityRef && (
                          <span className="text-xs font-mono font-semibold text-stone-700">{log.entityRef}</span>
                        )}
                      </div>
                      <div className="text-[11px] text-stone-400 flex items-center gap-2 font-mono shrink-0">
                        {log.eventId && <span className="text-[10px] bg-stone-100 px-1.5 py-0.5 rounded text-stone-600">{log.eventId}</span>}
                        <Clock className="w-3 h-3" />
                        <span>{log.createdAt ? new Date(log.createdAt).toLocaleString('en-IN') : ''}</span>
                        {canDeleteLogs && (log._id || log.eventId) && (
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteTarget({
                                mode: 'single',
                                id: log._id || log.eventId,
                                label: getActionHeadline(log) || log.eventId || 'this log',
                              })
                            }
                            className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition cursor-pointer ml-1"
                            title="Delete Log"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <p className="text-sm font-medium text-stone-900 mt-1.5">{getActionHeadline(log)}</p>
                    {log.reason && (
                      <p className="text-xs text-red-700 mt-1 font-medium">Reason: {log.reason}</p>
                    )}

                    <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-stone-500">
                      <span className="inline-flex items-center gap-1">
                        <User className="w-3.5 h-3.5" />
                        <strong className="text-stone-700">{log.actorName || 'Admin'}</strong> ({log.actorRole || 'head'})
                      </span>
                      {log.requestId && <span className="font-mono text-[10px] text-stone-400">Req: {log.requestId}</span>}
                    </div>

                    {(hasPrev || hasNew) && (
                      <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        {hasPrev && (
                          <div className="bg-red-50/60 border border-red-200 rounded-xl px-3 py-2 text-stone-700">
                            <span className="font-bold text-red-700 mr-1.5">Before:</span>
                            <span>{formatReadableValue(log.details.previousValues)}</span>
                          </div>
                        )}
                        {hasNew && (
                          <div className="bg-emerald-50/60 border border-emerald-200 rounded-xl px-3 py-2 text-stone-700">
                            <span className="font-bold text-emerald-700 mr-1.5">After:</span>
                            <span>{formatReadableValue(updatedVals)}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <ConfirmModal
          isOpen={Boolean(deleteTarget)}
          title={deleteTarget?.mode === 'all' ? 'Delete All Activity Logs' : 'Delete Activity Log'}
          message={
            deleteTarget?.mode === 'all'
              ? 'Are you sure you want to permanently delete all activity logs from the database?'
              : `Are you sure you want to delete activity log "${deleteTarget?.label || ''}"?`
          }
          confirmText={deleteTarget?.mode === 'all' ? 'Delete All Logs' : 'Delete Log'}
          cancelText="Cancel"
          loading={deleting}
          onConfirm={confirmDeleteLogs}
          onCancel={() => setDeleteTarget(null)}
        />
      </main>
    </>
  );
}
