"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { api } from '../../lib/api';
import { Search, RefreshCw, CheckCircle2, XCircle, X, ZoomIn } from 'lucide-react';

function classifyBucket(status = '') {
  const s = String(status || '').toLowerCase();
  if (['requested', 'under_review', 'evidence_requested', 'escalated', 'reopened'].includes(s)) return 'pending';
  if (['approved', 'pickup_scheduled', 'pickup_waived', 'in_transit_return', 'received', 'inspection_pending', 'completed', 'closed', 'resolved', 'replacement_pending'].includes(s)) return 'approved';
  if (s === 'rejected') return 'rejected';
  return 'pending';
}

function badgeFor(status = '') {
  const b = classifyBucket(status);
  if (b === 'approved') return { label: 'Approved', cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' };
  if (b === 'rejected') return { label: 'Rejected', cls: 'bg-rose-50 text-rose-800 border-rose-200' };
  return { label: 'Pending Approval', cls: 'bg-amber-50 text-amber-900 border-amber-200' };
}

export default function OrdersReturnRequestsTab({ canEditOrders = false, onPendingCountChange, onFeedback }) {
  const [returns, setReturns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'pending' | 'approved' | 'rejected'
  const [busyId, setBusyId] = useState('');
  const [lightboxUrl, setLightboxUrl] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await api.getAdminReturnsDashboard({ caseType: 'customer_return' });
      const list = Array.isArray(res?.returns)
        ? res.returns.filter((r) => !r.caseType || r.caseType === 'customer_return')
        : [];
      list.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
      setReturns(list);
      const pending = list.filter((r) => classifyBucket(r.status) === 'pending').length;
      if (onPendingCountChange) onPendingCountChange(pending);
    } catch (err) {
      if (onFeedback) onFeedback({ text: err.message || 'Failed to load returns.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const kpis = useMemo(
    () =>
      returns.reduce(
        (acc, r) => {
          const b = classifyBucket(r.status);
          acc[b] = (acc[b] || 0) + 1;
          return acc;
        },
        { pending: 0, approved: 0, rejected: 0 }
      ),
    [returns]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return returns.filter((r) => {
      if (statusFilter !== 'all' && classifyBucket(r.status) !== statusFilter) return false;
      if (q) {
        const hit =
          String(r.orderNumber || '').toLowerCase().includes(q) ||
          String(r.returnNumber || '').toLowerCase().includes(q) ||
          String(r.customerName || '').toLowerCase().includes(q) ||
          String(r.customerPhone || '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [returns, statusFilter, search]);

  const handleDecision = async (ret, action) => {
    const id = ret._id || ret.returnNumber;
    setBusyId(id);
    try {
      const res = await api.decideReturn(id, {
        action,
        directProcess: true,
        ...(action === 'approve'
          ? { reason: 'Approved' }
          : { reason: 'Unfortunately, your product cannot be returned.' }),
      });
      if (res?.success) {
        const updated = res.returnRequest;
        setReturns((prev) => {
          const next = prev.map((r) => (r._id === updated._id || r.returnNumber === updated.returnNumber ? updated : r));
          if (onPendingCountChange) {
            onPendingCountChange(next.filter((x) => classifyBucket(x.status) === 'pending').length);
          }
          return next;
        });
        if (onFeedback) {
          onFeedback({
            text:
              action === 'approve'
                ? `Return approved for Order ${ret.orderNumber}. Customer notified.`
                : `Return rejected for Order ${ret.orderNumber}. Customer notified.`,
            type: 'success',
          });
        }
      } else {
        if (onFeedback) onFeedback({ text: res?.message || 'Action failed.', type: 'error' });
      }
    } catch (err) {
      if (onFeedback) onFeedback({ text: err.message || 'Network error.', type: 'error' });
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="space-y-4 text-xs">
      {/* Compact Summary Cards */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { key: 'pending', label: 'Pending Approval', count: kpis.pending, cls: 'bg-amber-50 border-amber-200 text-amber-900' },
          { key: 'approved', label: 'Approved', count: kpis.approved, cls: 'bg-emerald-50 border-emerald-200 text-emerald-900' },
          { key: 'rejected', label: 'Rejected', count: kpis.rejected, cls: 'bg-rose-50 border-rose-200 text-rose-900' },
        ].map((card) => (
          <button
            key={card.key}
            type="button"
            onClick={() => setStatusFilter(statusFilter === card.key ? 'all' : card.key)}
            className={`p-3.5 rounded-2xl border text-left transition cursor-pointer ${card.cls} ${
              statusFilter === card.key ? 'ring-2 ring-[#01422e]' : ''
            }`}
          >
            <p className="text-[10.5px] font-bold uppercase tracking-wider opacity-80">{card.label}</p>
            <p className="font-serif font-bold text-2xl mt-0.5">{String(card.count).padStart(2, '0')}</p>
          </button>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-[#dfcbba] p-3 flex flex-wrap items-center gap-2.5 shadow-2xs">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Order ID, customer name or mobile..."
            className="w-full pl-8 pr-3 py-2 rounded-xl border border-gray-200 bg-[#fcfbf9]"
          />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-2 rounded-xl border border-gray-200 bg-white font-semibold">
          <option value="all">All ({returns.length})</option>
          <option value="pending">Pending Approval</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
        <button type="button" onClick={loadData} className="p-2 rounded-xl bg-gray-100 hover:bg-gray-200 cursor-pointer" title="Refresh">
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Direct Returns Table: Order ID | Customer | Product | Photo | Status | Approve / Reject */}
      <div className="bg-white rounded-2xl border border-[#dfcbba] overflow-x-auto shadow-xs">
        <table className="w-full text-left border-collapse min-w-[820px]">
          <thead className="bg-[#f5efe6] text-gray-700 border-b border-[#dfcbba]">
            <tr>
              <th className="py-3 px-4 font-bold">Order ID</th>
              <th className="py-3 px-4 font-bold">Customer Details</th>
              <th className="py-3 px-4 font-bold">Product Details</th>
              <th className="py-3 px-4 font-bold">Uploaded Photo</th>
              <th className="py-3 px-4 font-bold">Status</th>
              <th className="py-3 px-4 font-bold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              <tr><td colSpan={6} className="py-10 text-center text-gray-500">Loading returns...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={6} className="py-10 text-center text-gray-500">No return requests found.</td></tr>
            ) : (
              filtered.map((ret) => {
                const rowId = ret._id || ret.returnNumber;
                const badge = badgeFor(ret.status);
                const isPending = classifyBucket(ret.status) === 'pending';
                const isBusy = busyId === rowId;
                const photos = (ret.evidence || []).filter((e) => e?.url);

                return (
                  <tr key={rowId} className="hover:bg-stone-50 align-top">
                    <td className="py-3 px-4 whitespace-nowrap">
                      <p className="font-mono font-bold text-[#01422e]">{ret.orderNumber}</p>
                      <p className="text-[10px] text-gray-400 mt-0.5">
                        {new Date(ret.createdAt).toLocaleDateString('en-IN', { dateStyle: 'medium' })}
                      </p>
                    </td>

                    <td className="py-3 px-4">
                      <p className="font-bold text-gray-900">{ret.customerName || 'Customer'}</p>
                      <p className="font-mono text-[11px] text-gray-600">{ret.customerPhone || '—'}</p>
                      {ret.customerEmail && <p className="text-[10.5px] text-gray-400">{ret.customerEmail}</p>}
                    </td>

                    <td className="py-3 px-4 max-w-[240px]">
                      <div className="space-y-1">
                        {(ret.items || []).map((it, idx) => (
                          <div key={idx} className="text-[11px]">
                            <span className="font-semibold text-gray-900">{it.name}</span>
                            {it.variant && <span className="text-gray-500"> ({it.variant})</span>}
                            <span className="text-[#01422e] font-bold"> × {it.returnQuantity || 1}</span>
                          </div>
                        ))}
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      {photos.length === 0 ? (
                        <span className="text-gray-400 italic text-[11px]">No photo</span>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {photos.map((ev, i) => (
                            <button
                              key={i}
                              type="button"
                              onClick={() => setLightboxUrl(ev.url)}
                              className="relative group w-12 h-12 rounded-lg overflow-hidden border border-[#dfcbba] bg-white cursor-pointer"
                              title="Click to enlarge"
                            >
                              <img src={ev.url} alt={`Return proof ${i + 1}`} className="w-full h-full object-cover" />
                              <span className="absolute inset-0 bg-black/0 group-hover:bg-black/35 flex items-center justify-center transition">
                                <ZoomIn className="w-3.5 h-3.5 text-white opacity-0 group-hover:opacity-100" />
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className={`inline-block px-2.5 py-1 rounded-full border text-[10px] font-bold ${badge.cls}`}>
                        {badge.label}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      {isPending && canEditOrders ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDecision(ret, 'approve')}
                            className="px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{isBusy ? 'Saving...' : 'Approve Return'}</span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDecision(ret, 'reject')}
                            className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Reject Return</span>
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] text-gray-400">Processed</span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Photo Lightbox */}
      {lightboxUrl && (
        <div className="fixed inset-0 z-[70] bg-black/85 flex items-center justify-center p-4" onClick={() => setLightboxUrl('')}>
          <button type="button" onClick={() => setLightboxUrl('')} className="absolute top-4 right-4 p-2 rounded-full bg-white/15 text-white cursor-pointer">
            <X className="w-6 h-6" />
          </button>
          <img
            src={lightboxUrl}
            alt="Zoomed return proof"
            className="max-w-full max-h-[88vh] object-contain rounded-xl shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
