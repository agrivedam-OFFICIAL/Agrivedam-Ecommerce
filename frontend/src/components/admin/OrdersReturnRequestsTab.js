"use client";

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { api } from '../../lib/api';
import {
  Search,
  RefreshCw,
  CheckCircle2,
  XCircle,
  X,
  Eye,
  Package,
  User as UserIcon,
  ZoomIn,
  ShieldCheck,
  AlertTriangle,
  Settings,
} from 'lucide-react';

const REJECTION_REASONS = [
  'Insufficient photographic evidence',
  'Return request outside the eligible period',
  'Product does not meet return policy',
  'Issue could not be verified',
  'Incorrect product information',
  'Other',
];

function classifyStatusBucket(status = '') {
  const s = String(status || '').toLowerCase();
  if (['requested', 'under_review', 'evidence_requested', 'escalated', 'reopened'].includes(s)) return 'pending';
  if (['approved', 'pickup_scheduled', 'pickup_waived', 'in_transit_return', 'received', 'inspection_pending'].includes(s)) return 'approved';
  if (s === 'rejected') return 'rejected';
  if (['completed', 'closed', 'resolved', 'replacement_pending'].includes(s)) return 'completed';
  return 'pending';
}

function statusPill(status = '') {
  const bucket = classifyStatusBucket(status);
  if (bucket === 'pending') return { label: 'Pending Approval', cls: 'bg-amber-50 text-amber-900 border-amber-200' };
  if (bucket === 'approved') return { label: 'Approved', cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' };
  if (bucket === 'rejected') return { label: 'Rejected', cls: 'bg-rose-50 text-rose-800 border-rose-200' };
  return { label: 'Completed', cls: 'bg-blue-50 text-blue-800 border-blue-200' };
}

export default function OrdersReturnRequestsTab({ canEditOrders = false, onPendingCountChange, onFeedback }) {
  const [returns, setReturns] = useState([]);
  const [ordersById, setOrdersById] = useState(new Map());
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'pending' | 'approved' | 'rejected' | 'completed'
  const [productFilter, setProductFilter] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Review modal state
  const [selectedRet, setSelectedRet] = useState(null);
  const [lightboxUrl, setLightboxUrl] = useState('');
  const [approveModalOpen, setApproveModalOpen] = useState(false);
  const [approveAndRestock, setApproveAndRestock] = useState(false);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectReasonPreset, setRejectReasonPreset] = useState(REJECTION_REASONS[0]);
  const [rejectCustomNote, setRejectCustomNote] = useState('');
  const [actionBusy, setActionBusy] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const [retRes, ordRes] = await Promise.all([
        api.getAdminReturnsDashboard({ caseType: 'customer_return' }),
        api.getOrders().catch(() => ({ success: false, orders: [] })),
      ]);
      const list = Array.isArray(retRes?.returns)
        ? retRes.returns.filter((r) => !r.caseType || r.caseType === 'customer_return')
        : [];
      list.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
      setReturns(list);

      const pendingCount = list.filter((r) => classifyStatusBucket(r.status) === 'pending').length;
      if (onPendingCountChange) onPendingCountChange(pendingCount);

      const map = new Map();
      (ordRes?.orders || []).forEach((o) => {
        if (o._id) map.set(String(o._id), o);
        if (o.orderNumber) map.set(String(o.orderNumber).replace(/^#/, ''), o);
      });
      setOrdersById(map);
    } catch (err) {
      if (onFeedback) onFeedback({ text: err.message || 'Failed to load return requests.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const kpis = useMemo(() => {
    return returns.reduce(
      (acc, r) => {
        const b = classifyStatusBucket(r.status);
        acc[b] = (acc[b] || 0) + 1;
        return acc;
      },
      { pending: 0, approved: 0, rejected: 0, completed: 0 }
    );
  }, [returns]);

  const productOptions = useMemo(() => {
    const names = new Set();
    returns.forEach((r) => (r.items || []).forEach((it) => it?.name && names.add(it.name)));
    return Array.from(names).sort();
  }, [returns]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return returns.filter((r) => {
      if (statusFilter !== 'all' && classifyStatusBucket(r.status) !== statusFilter) return false;
      if (productFilter !== 'all' && !(r.items || []).some((it) => it.name === productFilter)) return false;
      if (startDate && new Date(r.createdAt) < new Date(`${startDate}T00:00:00`)) return false;
      if (endDate && new Date(r.createdAt) > new Date(`${endDate}T23:59:59`)) return false;
      if (q) {
        const match =
          String(r.returnNumber || '').toLowerCase().includes(q) ||
          String(r.orderNumber || '').toLowerCase().includes(q) ||
          String(r.customerName || '').toLowerCase().includes(q) ||
          String(r.customerPhone || '').toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [returns, statusFilter, productFilter, startDate, endDate, search]);

  const handleApprove = async () => {
    if (!selectedRet) return;
    setActionBusy(true);
    try {
      const res = await api.decideReturn(selectedRet._id || selectedRet.returnNumber, {
        action: 'approve',
        approveAndRestock,
        reason: approveAndRestock ? 'Approved & restocked after receipt' : 'Approved — recorded under Pending Returns',
      });
      if (res?.success) {
        setSelectedRet(res.returnRequest);
        setApproveModalOpen(false);
        setApproveAndRestock(false);
        if (onFeedback) {
          onFeedback({
            text: approveAndRestock
              ? `Return ${selectedRet.returnNumber} approved and variant stock restocked.`
              : `Return ${selectedRet.returnNumber} approved & recorded under Pending Returns.`,
            type: 'success',
          });
        }
        loadData();
      } else {
        if (onFeedback) onFeedback({ text: res?.message || 'Approval failed.', type: 'error' });
      }
    } catch (err) {
      if (onFeedback) onFeedback({ text: err.message || 'Approval error.', type: 'error' });
    } finally {
      setActionBusy(false);
    }
  };

  const handleReject = async (e) => {
    e.preventDefault();
    if (!selectedRet) return;
    const fullReason = rejectCustomNote.trim()
      ? `${rejectReasonPreset}: ${rejectCustomNote.trim()}`
      : rejectReasonPreset;
    setActionBusy(true);
    try {
      const res = await api.decideReturn(selectedRet._id || selectedRet.returnNumber, {
        action: 'reject',
        reason: fullReason,
      });
      if (res?.success) {
        setSelectedRet(res.returnRequest);
        setRejectModalOpen(false);
        setRejectCustomNote('');
        if (onFeedback) onFeedback({ text: `Return ${selectedRet.returnNumber} rejected. Customer notified.`, type: 'success' });
        loadData();
      } else {
        if (onFeedback) onFeedback({ text: res?.message || 'Rejection failed.', type: 'error' });
      }
    } catch (err) {
      if (onFeedback) onFeedback({ text: err.message || 'Rejection error.', type: 'error' });
    } finally {
      setActionBusy(false);
    }
  };

  const handleInspectStock = async (mode) => {
    if (!selectedRet) return;
    setActionBusy(true);
    try {
      const isSellable = mode === 'restock';
      const res = await api.inspectReturn(selectedRet._id || selectedRet.returnNumber, {
        outcome: isSellable ? 'passed' : 'failed',
        sealStatus: isSellable ? 'unopened_intact' : 'damaged',
        disposition: isSellable ? 'approved_restock' : 'damaged',
        skuVerified: true,
        quantityVerified: true,
        findings: isSellable
          ? 'Received & passed inspection — eligible for resale; added to available stock.'
          : 'Received damaged/opened/unsuitable — moved to non-sellable stock.',
      });
      if (res?.success) {
        setSelectedRet(res.returnRequest);
        if (onFeedback) {
          onFeedback({
            text: isSellable
              ? 'Variant stock restocked & pending return cleared.'
              : 'Moved to non-sellable stock (never resold).',
            type: 'success',
          });
        }
        loadData();
      } else {
        if (onFeedback) onFeedback({ text: res?.message || 'Inspection update failed.', type: 'error' });
      }
    } catch (err) {
      if (onFeedback) onFeedback({ text: err.message || 'Inspection error.', type: 'error' });
    } finally {
      setActionBusy(false);
    }
  };

  const linkedOrder = selectedRet
    ? ordersById.get(String(selectedRet.orderId)) || ordersById.get(String(selectedRet.orderNumber || '').replace(/^#/, ''))
    : null;

  return (
    <div className="space-y-4 text-xs">
      {/* 4 Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { key: 'pending', label: 'Pending Approval', count: kpis.pending, cls: 'bg-amber-50 border-amber-200 text-amber-900' },
          { key: 'approved', label: 'Approved', count: kpis.approved, cls: 'bg-emerald-50 border-emerald-200 text-emerald-900' },
          { key: 'rejected', label: 'Rejected', count: kpis.rejected, cls: 'bg-rose-50 border-rose-200 text-rose-900' },
          { key: 'completed', label: 'Completed', count: kpis.completed, cls: 'bg-blue-50 border-blue-200 text-blue-900' },
        ].map((card) => (
          <button
            key={card.key}
            type="button"
            onClick={() => setStatusFilter(statusFilter === card.key ? 'all' : card.key)}
            className={`p-4 rounded-2xl border text-left transition cursor-pointer ${card.cls} ${
              statusFilter === card.key ? 'ring-2 ring-[#01422e]' : ''
            }`}
          >
            <p className="text-[11px] font-bold uppercase tracking-wider opacity-80">{card.label}</p>
            <p className="font-serif font-bold text-2xl mt-1">{String(card.count).padStart(2, '0')}</p>
          </button>
        ))}
      </div>

      {/* Filters & Controls */}
      <div className="bg-white rounded-2xl border border-[#dfcbba] p-3.5 flex flex-wrap items-center gap-2.5 shadow-2xs">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Order ID, Return ID, customer or mobile..."
            className="w-full pl-8 pr-3 py-2 rounded-xl border border-gray-200 bg-[#fcfbf9]"
          />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-2 rounded-xl border border-gray-200 bg-white font-semibold">
          <option value="all">All Statuses</option>
          <option value="pending">Pending Approval</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="completed">Completed</option>
        </select>
        <select value={productFilter} onChange={(e) => setProductFilter(e.target.value)} className="px-3 py-2 rounded-xl border border-gray-200 bg-white">
          <option value="all">All Products</option>
          {productOptions.map((name) => <option key={name} value={name}>{name}</option>)}
        </select>
        <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="px-2.5 py-2 rounded-xl border border-gray-200 bg-white" />
        <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="px-2.5 py-2 rounded-xl border border-gray-200 bg-white" />
        <button type="button" onClick={loadData} className="p-2 rounded-xl bg-gray-100 hover:bg-gray-200 cursor-pointer" title="Refresh">
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
        <Link href="/admin/returns" className="px-3 py-2 rounded-xl bg-[#f5efe6] border border-[#dfcbba] text-[#01422e] font-bold inline-flex items-center gap-1.5 whitespace-nowrap">
          <Settings className="w-3.5 h-3.5" /> Return Policy &amp; Settings
        </Link>
      </div>

      {/* Return Requests Table */}
      <div className="bg-white rounded-2xl border border-[#dfcbba] overflow-x-auto shadow-xs">
        <table className="w-full text-left border-collapse min-w-[780px]">
          <thead className="bg-[#f5efe6] text-gray-700 border-b border-[#dfcbba]">
            <tr>
              <th className="py-3 px-4 font-bold">Return ID</th>
              <th className="py-3 px-4 font-bold">Order ID</th>
              <th className="py-3 px-4 font-bold">Customer</th>
              <th className="py-3 px-4 font-bold">Product</th>
              <th className="py-3 px-4 font-bold text-center">Qty</th>
              <th className="py-3 px-4 font-bold">Status</th>
              <th className="py-3 px-4 font-bold text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              <tr><td colSpan={7} className="py-10 text-center text-gray-500">Loading return requests...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={7} className="py-10 text-center text-gray-500">No return requests found.</td></tr>
            ) : (
              filtered.map((ret) => {
                const pill = statusPill(ret.status);
                const bucket = classifyStatusBucket(ret.status);
                const totalQty = (ret.items || []).reduce((acc, it) => acc + Number(it.returnQuantity || 1), 0);
                const productLabel = (ret.items || []).map((it) => it.name).join(', ');
                return (
                  <tr key={ret._id || ret.returnNumber} className="hover:bg-stone-50">
                    <td className="py-3 px-4 font-mono font-bold text-[#01422e]">{ret.returnNumber}</td>
                    <td className="py-3 px-4 font-mono text-gray-700">{ret.orderNumber}</td>
                    <td className="py-3 px-4">
                      <p className="font-bold text-gray-900">{ret.customerName || 'Customer'}</p>
                      <p className="text-[10.5px] text-gray-500 font-mono">{ret.customerPhone}</p>
                    </td>
                    <td className="py-3 px-4 max-w-[240px]">
                      <p className="font-medium text-gray-900 line-clamp-2">{productLabel || '—'}</p>
                      <p className="text-[10px] text-gray-400">{new Date(ret.createdAt).toLocaleDateString('en-IN', { dateStyle: 'medium' })}</p>
                    </td>
                    <td className="py-3 px-4 text-center font-mono font-bold">{totalQty}</td>
                    <td className="py-3 px-4">
                      <span className={`inline-block px-2.5 py-0.5 rounded-full border text-[10px] font-bold ${pill.cls}`}>
                        {pill.label}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedRet(ret)}
                        className={`px-3 py-1.5 rounded-xl font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer ${
                          bucket === 'pending'
                            ? 'bg-[#01422e] text-agri-gold hover:bg-[#025a3f]'
                            : 'bg-stone-100 text-gray-800 hover:bg-stone-200 border border-stone-300'
                        }`}
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>{bucket === 'pending' ? 'Review' : 'View'}</span>
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Review Detail Panel Modal */}
      {selectedRet && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-[#dfcbba] my-auto">
            <div className="bg-[#01422e] text-white px-5 py-4 flex items-center justify-between sticky top-0 z-10">
              <div>
                <h3 className="font-serif font-bold text-base">
                  Return Review — <span className="font-mono text-agri-gold">{selectedRet.returnNumber}</span>
                </h3>
                <p className="text-[11px] text-[#EEDCCD]/80 font-mono">Order ID: {selectedRet.orderNumber}</p>
              </div>
              <button type="button" onClick={() => setSelectedRet(null)} className="p-1 text-white/80 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Left — Customer & Order Details */}
                <div className="p-4 rounded-2xl bg-[#fcfbf9] border border-[#dfcbba] space-y-2">
                  <h4 className="font-bold text-[#01422e] uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                    <UserIcon className="w-3.5 h-3.5" /> Customer &amp; Order Details
                  </h4>
                  <p className="font-bold text-gray-900">{selectedRet.customerName}</p>
                  <p className="font-mono text-gray-700">{selectedRet.customerPhone}</p>
                  <p className="text-gray-600">{selectedRet.customerEmail || '—'}</p>
                  {linkedOrder?.customerDetails?.address && (
                    <p className="text-[11px] text-gray-600 border-t border-gray-100 pt-1.5 leading-snug">
                      {linkedOrder.customerDetails.address.street}
                      {linkedOrder.customerDetails.address.landmark ? `, ${linkedOrder.customerDetails.address.landmark}` : ''}
                      <br />
                      {[linkedOrder.customerDetails.address.city, linkedOrder.customerDetails.address.state].filter(Boolean).join(', ')} – {linkedOrder.customerDetails.address.pincode}
                    </p>
                  )}
                  <div className="pt-2 border-t border-gray-100 space-y-1 text-[11px]">
                    <div className="flex justify-between"><span className="text-gray-500">Order ID</span><strong className="font-mono">{selectedRet.orderNumber}</strong></div>
                    <div className="flex justify-between"><span className="text-gray-500">Return ID</span><strong className="font-mono">{selectedRet.returnNumber}</strong></div>
                    <div className="flex justify-between"><span className="text-gray-500">Order Date</span><span>{linkedOrder?.createdAt ? new Date(linkedOrder.createdAt).toLocaleDateString('en-IN') : '—'}</span></div>
                    <div className="flex justify-between"><span className="text-gray-500">Delivery Date</span><span>{selectedRet.deliveryDate ? new Date(selectedRet.deliveryDate).toLocaleDateString('en-IN') : '—'}</span></div>
                    <div className="flex justify-between"><span className="text-gray-500">Return Requested</span><span>{new Date(selectedRet.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</span></div>
                    <div className="flex justify-between"><span className="text-gray-500">Payment Method</span><strong className="uppercase">{selectedRet.paymentMethod}</strong></div>
                    <div className="flex justify-between"><span className="text-gray-500">Refund Status</span><strong className="capitalize">{String(selectedRet.refund?.status || 'pending').replace('_', ' ')}</strong></div>
                  </div>
                </div>

                {/* Right — Product & Return Details */}
                <div className="p-4 rounded-2xl bg-[#fcfbf9] border border-[#dfcbba] space-y-3">
                  <h4 className="font-bold text-[#01422e] uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                    <Package className="w-3.5 h-3.5" /> Product &amp; Return Details
                  </h4>
                  <div className="space-y-2">
                    {(selectedRet.items || []).map((it, idx) => (
                      <div key={idx} className="p-2.5 rounded-xl bg-white border border-gray-200 flex items-start gap-2.5">
                        <img src={it.image || '/logo.png'} alt={it.name} className="w-12 h-12 rounded-lg object-cover border shrink-0" />
                        <div className="min-w-0 flex-1 space-y-0.5 text-[11px]">
                          <p className="font-bold text-gray-900">{it.name}</p>
                          <p className="text-gray-500">
                            Variant: <strong>{it.variant || 'Standard'}</strong> • Ordered: <strong>{it.orderedQuantity}</strong> • Return Qty: <strong className="text-[#01422e]">{it.returnQuantity}</strong>
                          </p>
                          <p className="text-gray-600">Paid Refundable: <strong className="font-mono text-[#01422e]">₹{it.eligibleRefundAmount || (it.unitPrice * it.returnQuantity)}</strong></p>
                          {it.itemStatus && (
                            <span className="inline-block px-2 py-0.5 rounded bg-stone-100 text-[9.5px] font-bold uppercase text-stone-700">
                              Item: {it.itemStatus} {it.inventoryAdjusted ? '(Inventory Updated)' : ''}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="space-y-1 text-[11px] border-t border-gray-100 pt-2">
                    <p><span className="text-gray-500">Reason:</span> <strong className="capitalize">{String(selectedRet.reasonCategory || '').replace('_', ' ')}</strong></p>
                    {selectedRet.reasonNotes && <p className="text-gray-700 bg-white border rounded-lg p-2">{selectedRet.reasonNotes}</p>}
                    {selectedRet.decision?.status === 'rejected' && selectedRet.decision?.reason && (
                      <p className="text-rose-800 bg-rose-50 border border-rose-200 rounded-lg p-2 font-medium">
                        Rejection Reason: {selectedRet.decision.reason}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Uploaded Photographs (direct preview + click to enlarge/zoom) */}
              <div className="p-4 rounded-2xl bg-[#fcfbf9] border border-[#dfcbba] space-y-2">
                <h4 className="font-bold text-[#01422e] uppercase tracking-wider text-[11px]">
                  Uploaded Photographs ({(selectedRet.evidence || []).length})
                </h4>
                {(selectedRet.evidence || []).length === 0 ? (
                  <p className="text-gray-400 italic">No photographs uploaded.</p>
                ) : (
                  <div className="flex flex-wrap gap-3">
                    {selectedRet.evidence.map((ev, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setLightboxUrl(ev.url)}
                        className="relative group w-24 h-24 rounded-xl overflow-hidden border border-[#dfcbba] bg-white cursor-pointer"
                        title="Click to enlarge"
                      >
                        {ev.type === 'video' ? (
                          <video src={ev.url} className="w-full h-full object-cover" />
                        ) : (
                          <img src={ev.url} alt={`Evidence ${i + 1}`} className="w-full h-full object-cover group-hover:scale-105 transition" />
                        )}
                        <span className="absolute inset-0 bg-black/0 group-hover:bg-black/35 flex items-center justify-center transition">
                          <ZoomIn className="w-5 h-5 text-white opacity-0 group-hover:opacity-100" />
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Bottom Admin Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-gray-100">
                <div className="text-[11px] text-gray-500 inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#01422e]" />
                  <span>Approval, physical restocking, and refund remain strictly separate steps.</span>
                </div>
                {canEditOrders && (
                  <div className="flex flex-wrap items-center gap-2">
                    {classifyStatusBucket(selectedRet.status) === 'pending' && (
                      <>
                        <button
                          type="button"
                          onClick={() => setRejectModalOpen(true)}
                          disabled={actionBusy}
                          className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          <XCircle className="w-4 h-4" /> Reject Return
                        </button>
                        <button
                          type="button"
                          onClick={() => setApproveModalOpen(true)}
                          disabled={actionBusy}
                          className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          <CheckCircle2 className="w-4 h-4" /> Approve Return
                        </button>
                      </>
                    )}
                    {classifyStatusBucket(selectedRet.status) === 'approved' &&
                      (selectedRet.items || []).some((it) => !it.inventoryAdjusted && it.itemStatus !== 'rejected') && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleInspectStock('non_sellable')}
                            disabled={actionBusy}
                            className="px-3.5 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 font-bold cursor-pointer disabled:opacity-50"
                          >
                            Move to Non-Sellable Stock
                          </button>
                          <button
                            type="button"
                            onClick={() => handleInspectStock('restock')}
                            disabled={actionBusy}
                            className="px-4 py-2 rounded-xl bg-[#01422e] hover:bg-[#025a3f] text-agri-gold font-bold cursor-pointer disabled:opacity-50"
                          >
                            Receive &amp; Restock (Sellable)
                          </button>
                        </>
                      )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Approve Confirmation Popup */}
      {approveModalOpen && selectedRet && (
        <div className="fixed inset-0 z-[60] bg-black/70 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-emerald-200">
            <h4 className="font-serif font-bold text-base text-[#01422e]">Confirm Return Approval</h4>
            <p className="text-gray-600">
              Return <strong>{selectedRet.returnNumber}</strong> (Order <strong>{selectedRet.orderNumber}</strong>):
            </p>
            <ul className="space-y-1 bg-stone-50 border rounded-xl p-3">
              {(selectedRet.items || []).map((it, i) => (
                <li key={i} className="text-[11px] flex justify-between">
                  <span><strong>{it.name}</strong> ({it.variant || 'Standard'})</span>
                  <span className="font-mono font-bold">Qty: {it.returnQuantity}</span>
                </li>
              ))}
            </ul>
            <label className="flex items-start gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200 cursor-pointer">
              <input
                type="checkbox"
                checked={approveAndRestock}
                onChange={(e) => setApproveAndRestock(e.target.checked)}
                className="mt-0.5 accent-[#01422e]"
              />
              <span className="text-[11px] text-amber-900">
                <strong>Approve &amp; Restock immediately</strong> (only check if already physically received, unopened, and eligible for resale). Otherwise recorded under <strong>Pending Returns</strong>.
              </span>
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setApproveModalOpen(false)} className="px-4 py-2 rounded-xl border font-bold cursor-pointer">Cancel</button>
              <button type="button" onClick={handleApprove} disabled={actionBusy} className="px-5 py-2 rounded-xl bg-emerald-700 text-white font-bold cursor-pointer disabled:opacity-50">
                {actionBusy ? 'Approving...' : 'Confirm Approval'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Reason Popup */}
      {rejectModalOpen && selectedRet && (
        <div className="fixed inset-0 z-[60] bg-black/70 flex items-center justify-center p-4">
          <form onSubmit={handleReject} className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-rose-200">
            <h4 className="font-serif font-bold text-base text-rose-800 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5" /> Reject Return Request
            </h4>
            <div>
              <label className="block font-bold text-gray-700 mb-1">Rejection Reason *</label>
              <select
                value={rejectReasonPreset}
                onChange={(e) => setRejectReasonPreset(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white"
              >
                {REJECTION_REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div>
              <label className="block font-bold text-gray-700 mb-1">Additional Explanation</label>
              <textarea
                rows={3}
                value={rejectCustomNote}
                onChange={(e) => setRejectCustomNote(e.target.value)}
                placeholder="Explain clearly why this request could not be approved (shown to customer)..."
                className="w-full p-3 rounded-xl border border-gray-300"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setRejectModalOpen(false)} className="px-4 py-2 rounded-xl border font-bold cursor-pointer">Cancel</button>
              <button type="submit" disabled={actionBusy} className="px-5 py-2 rounded-xl bg-rose-600 text-white font-bold cursor-pointer disabled:opacity-50">
                {actionBusy ? 'Rejecting...' : 'Confirm Rejection'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Image Lightbox */}
      {lightboxUrl && (
        <div className="fixed inset-0 z-[70] bg-black/85 flex items-center justify-center p-4" onClick={() => setLightboxUrl('')}>
          <button type="button" onClick={() => setLightboxUrl('')} className="absolute top-4 right-4 p-2 rounded-full bg-white/15 text-white cursor-pointer">
            <X className="w-6 h-6" />
          </button>
          <img
            src={lightboxUrl}
            alt="Zoomed evidence"
            className="max-w-full max-h-[88vh] object-contain rounded-xl shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
