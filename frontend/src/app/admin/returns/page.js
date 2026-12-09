"use client";

import React, { useState, useEffect, useCallback, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import AdminHeader from '../../../components/AdminHeader';
import FeedbackBanner from '../../../components/FeedbackBanner';
import ConfirmModal from '../../../components/ConfirmModal';
import ReturnDetailModal from '../../../components/admin/returns/ReturnDetailModal';
import ReturnPolicyModal from '../../../components/admin/returns/ReturnPolicyModal';
import { exportReturnsWorkbook } from '../../../components/admin/returnsExcelExport';
import { api } from '../../../lib/api';
import { useAuth } from '../../../context/AuthContext';
import {
  RotateCcw,
  Download,
  RefreshCw,
  Search,
  AlertTriangle,
  ShieldCheck,
  Eye,
  Plus,
  BarChart3,
  FileSpreadsheet,
  Truck,
  Clock,
  ShieldAlert,
  X,
  Trash2,
} from 'lucide-react';

const DATE_PRESETS = [
  { id: 'all', label: 'All Dates' },
  { id: 'today', label: 'Today' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
  { id: 'yearly', label: 'Yearly' },
  { id: 'custom', label: 'Custom Range' },
];

function AdminReturnsContent() {
  const searchParams = useSearchParams();
  const initialCaseType = searchParams.get('caseType') || 'all';
  const initialBucket = searchParams.get('bucket') || 'all';
  const { isHead: isAuthHead, canPerformAction } = useAuth();
  const canAddReturn = isAuthHead || canPerformAction('returns', 'add');
  const canDeleteReturn = isAuthHead || canPerformAction('returns', 'delete');
  const canExportReturn = isAuthHead || canPerformAction('returns', 'export');

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ text: '', type: '' });

  useEffect(() => {
    if (!feedback?.text) return;
    const t = setTimeout(() => setFeedback({ text: '', type: '' }), 5000);
    return () => clearTimeout(t);
  }, [feedback]);
  const [viewMode, setViewMode] = useState('register'); // 'register' | 'reports'

  // Filters
  const [range, setRange] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [bucket, setBucket] = useState(initialBucket);
  const [caseType, setCaseType] = useState(initialCaseType);
  const [status, setStatus] = useState('all');
  const [reason, setReason] = useState('all');
  const [category, setCategory] = useState('all');
  const [paymentMode, setPaymentMode] = useState('all');
  const [assignedManager, setAssignedManager] = useState('all');
  const [refundMethod, setRefundMethod] = useState('all');
  const [search, setSearch] = useState('');

  // Modals
  const [selectedReturn, setSelectedReturn] = useState(null);
  const [policyOpen, setPolicyOpen] = useState(false);
  const [rtoModalOpen, setRtoModalOpen] = useState(false);
  const [rtoOrderRef, setRtoOrderRef] = useState('');
  const [rtoReason, setRtoReason] = useState('Undelivered / customer refused delivery');
  const [creatingRto, setCreatingRto] = useState(false);
  const [deleteReturnTarget, setDeleteReturnTarget] = useState(null);
  const [deletingReturn, setDeletingReturn] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.getAdminReturnsDashboard({
        range,
        startDate: range === 'custom' ? startDate : '',
        endDate: range === 'custom' ? endDate : '',
        bucket,
        caseType,
        status,
        reason,
        category,
        paymentMode,
        assignedManager,
        refundMethod,
        search,
      });
      if (res?.success) {
        setData(res);
        if (selectedReturn) {
          const fresh = (res.returns || []).find((r) => r._id === selectedReturn._id);
          if (fresh) setSelectedReturn(fresh);
        }
      } else {
        setFeedback({ text: res?.message || 'Unable to load Returns & Refunds data.', type: 'error' });
      }
    } catch {
      setFeedback({ text: 'Error connecting to Returns & Refunds service.', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [range, startDate, endDate, bucket, caseType, status, reason, category, paymentMode, assignedManager, refundMethod, search]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleExportExcel = () => {
    if (!data) return;
    const canViewPii = Boolean(data.permissions?.isHead || data.permissions?.duties?.includes('refund'));
    const fileName = exportReturnsWorkbook({
      returns: data.returns || [],
      summary: data.summary || {},
      reports: data.reports || {},
      period: data.period || { range },
      canViewPii,
    });
    setFeedback({ text: `Exported ${fileName} with item-level register & reconciliation summary!`, type: 'success' });
  };

  const handleLogRto = async (e) => {
    e.preventDefault();
    if (!rtoOrderRef.trim()) return;
    setCreatingRto(true);
    try {
      const res = await api.createAdminReturnCase({
        caseType: 'rto',
        orderNumber: rtoOrderRef.trim(),
        reasonCategory: 'delivery_issue',
        reasonNotes: rtoReason.trim(),
        preferredResolution: 'refund',
      });
      if (res?.success) {
        setFeedback({ text: res.message || 'RTO case logged.', type: 'success' });
        setRtoModalOpen(false);
        setRtoOrderRef('');
        loadDashboard();
      } else {
        setFeedback({ text: res?.message || 'Failed to log RTO case.', type: 'error' });
      }
    } catch {
      setFeedback({ text: 'Error logging RTO case.', type: 'error' });
    } finally {
      setCreatingRto(false);
    }
  };

  const confirmDeleteReturn = async () => {
    if (!deleteReturnTarget) return;
    setDeletingReturn(true);
    try {
      const res = await api.deleteReturnRequest(deleteReturnTarget.id);
      if (res?.success) {
        setFeedback({ text: `Return case "${deleteReturnTarget.returnNumber}" deleted successfully!`, type: 'success' });
        setDeleteReturnTarget(null);
        loadDashboard();
      } else {
        setFeedback({ text: res?.message || 'Failed to delete return case.', type: 'error' });
      }
    } catch (err) {
      setFeedback({ text: err?.message || 'Error deleting return case.', type: 'error' });
    } finally {
      setDeletingReturn(false);
    }
  };

  const qc = data?.queueCounts || {};
  const sm = data?.summary || {};
  const alerts = data?.alerts || {};
  const isHead = Boolean(data?.permissions?.isHead);

  const QUEUE_CARDS = [
    { key: 'newRequests', title: 'New requests', count: qc.newRequests ?? 0, tone: 'bg-[#f5efe6] border-[#dfcbba] text-[#01422e]' },
    { key: 'pendingApproval', title: 'Pending approval', count: qc.pendingApproval ?? 0, tone: 'bg-amber-50 border-amber-200 text-amber-900' },
    { key: 'pickupPending', title: 'Pickup pending', count: qc.pickupPending ?? 0, tone: 'bg-blue-50 border-blue-200 text-blue-900' },
    { key: 'inspectionPending', title: 'Inspection pending', count: qc.inspectionPending ?? 0, tone: 'bg-purple-50 border-purple-200 text-purple-900' },
    { key: 'refundPending', title: 'Refund pending', count: qc.refundPending ?? 0, tone: 'bg-orange-50 border-orange-200 text-orange-900' },
    { key: 'completed', title: 'Completed', count: qc.completed ?? 0, tone: 'bg-emerald-50 border-emerald-200 text-emerald-900' },
  ];

  return (
    <div className="min-h-screen bg-[#fcfbf9] pb-12">
      <AdminHeader
        title="Returns & Refunds"
        subtitle="Food-safe return lifecycle, inspection & quarantine, reverse pickup, payment reconciliation & RTO register"
      />

      <main className="p-4 sm:p-6 lg:p-8 space-y-6">
        <FeedbackBanner feedback={feedback} onClose={() => setFeedback({ text: '', type: '' })} />

        {/* Action Header Bar */}
        <div className="bg-white rounded-2xl border border-[#dfcbba] p-4 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setViewMode('register')}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition ${viewMode === 'register' ? 'bg-[#01422e] text-agri-gold' : 'bg-[#f5efe6] text-[#01422e]'}`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Return Register ({(data?.returns || []).length})</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('reports')}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition ${viewMode === 'reports' ? 'bg-[#01422e] text-agri-gold' : 'bg-[#f5efe6] text-[#01422e]'}`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Management Reports</span>
            </button>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {canAddReturn && (
              <button
                type="button"
                onClick={() => setRtoModalOpen(true)}
                className="px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Truck className="w-3.5 h-3.5" />
                <span>Log RTO Case</span>
              </button>
            )}
            {isHead && (
              <button
                type="button"
                onClick={() => setPolicyOpen(true)}
                className="px-3.5 py-2 rounded-xl bg-[#f5efe6] hover:bg-[#ece1d1] text-[#01422e] border border-[#dfcbba] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Policy &amp; Permissions</span>
              </button>
            )}
            {canExportReturn && (
              <button
                type="button"
                onClick={handleExportExcel}
                disabled={!data}
                className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Export Excel</span>
              </button>
            )}
            <button
              type="button"
              onClick={loadDashboard}
              className="p-2 rounded-xl border border-gray-200 hover:bg-gray-50 text-gray-600 cursor-pointer"
              title="Refresh"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Operational & SLA Alerts */}
        {(alerts.overdueDecisions?.length > 0 || alerts.pickupDelays?.length > 0 || alerts.failedRefunds?.length > 0 || alerts.unresolvedQualityComplaints?.length > 0) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            {alerts.overdueDecisions?.length > 0 && (
              <button type="button" onClick={() => setBucket('pendingApproval')} className="text-left p-3 rounded-2xl bg-amber-50 border border-amber-300 flex items-center gap-2.5 cursor-pointer hover:bg-amber-100">
                <Clock className="w-5 h-5 text-amber-700 flex-shrink-0" />
                <div>
                  <div className="font-bold text-amber-950">{alerts.overdueDecisions.length} Overdue Decisions</div>
                  <div className="text-[11px] text-amber-800 truncate">{alerts.overdueDecisions.join(', ')}</div>
                </div>
              </button>
            )}
            {alerts.pickupDelays?.length > 0 && (
              <button type="button" onClick={() => setBucket('pickupPending')} className="text-left p-3 rounded-2xl bg-blue-50 border border-blue-300 flex items-center gap-2.5 cursor-pointer hover:bg-blue-100">
                <Truck className="w-5 h-5 text-blue-700 flex-shrink-0" />
                <div>
                  <div className="font-bold text-blue-950">{alerts.pickupDelays.length} Pickup Delays</div>
                  <div className="text-[11px] text-blue-800 truncate">{alerts.pickupDelays.join(', ')}</div>
                </div>
              </button>
            )}
            {alerts.failedRefunds?.length > 0 && (
              <button type="button" onClick={() => setBucket('refundPending')} className="text-left p-3 rounded-2xl bg-red-50 border border-red-300 flex items-center gap-2.5 cursor-pointer hover:bg-red-100">
                <AlertTriangle className="w-5 h-5 text-red-700 flex-shrink-0" />
                <div>
                  <div className="font-bold text-red-950">{alerts.failedRefunds.length} Failed Refunds</div>
                  <div className="text-[11px] text-red-800 truncate">{alerts.failedRefunds.join(', ')}</div>
                </div>
              </button>
            )}
            {alerts.unresolvedQualityComplaints?.length > 0 && (
              <button type="button" onClick={() => setReason('quality_concern')} className="text-left p-3 rounded-2xl bg-rose-50 border border-rose-300 flex items-center gap-2.5 cursor-pointer hover:bg-rose-100">
                <ShieldAlert className="w-5 h-5 text-rose-700 flex-shrink-0" />
                <div>
                  <div className="font-bold text-rose-950">{alerts.unresolvedQualityComplaints.length} Unresolved Food Alerts</div>
                  <div className="text-[11px] text-rose-800 truncate">{alerts.unresolvedQualityComplaints.join(', ')}</div>
                </div>
              </button>
            )}
          </div>
        )}

        {/* Date Basis & KPI Summary */}
        <div className="bg-white rounded-2xl border border-[#dfcbba] p-4 space-y-4 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 flex-wrap">
              {DATE_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setRange(p.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${range === p.id ? 'bg-[#01422e] text-agri-gold' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
                >
                  {p.label}
                </button>
              ))}
              {range === 'custom' && (
                <div className="flex items-center gap-1.5 ml-1">
                  <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="px-2.5 py-1 rounded-lg border border-gray-300 text-xs" />
                  <span className="text-xs text-gray-500">to</span>
                  <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="px-2.5 py-1 rounded-lg border border-gray-300 text-xs" />
                </div>
              )}
            </div>
            <span className="text-[11px] font-semibold text-gray-500">
              Date basis: <strong className="text-[#01422e]">{data?.period?.label || 'All Dates'}</strong>
            </span>
          </div>

          {/* Separated Return / Refund / Replacement / RTO metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-[#f5efe6]/60 border border-[#dfcbba]">
              <span className="text-[10px] font-bold text-gray-500 uppercase">Customer Returns</span>
              <div className="text-xl font-black text-[#01422e]">{sm.customerReturnsCount ?? 0}</div>
            </div>
            <div className="p-3 rounded-xl bg-[#f5efe6]/60 border border-[#dfcbba]">
              <span className="text-[10px] font-bold text-gray-500 uppercase">RTO Cases</span>
              <div className="text-xl font-black text-amber-800">{sm.rtoCount ?? 0}</div>
            </div>
            <button
              type="button"
              onClick={() => { setCaseType(caseType === 'cancellation' ? 'all' : 'cancellation'); setViewMode('register'); }}
              className={`p-3 rounded-xl text-left border cursor-pointer transition ${caseType === 'cancellation' ? 'bg-rose-50 border-rose-400 ring-1 ring-rose-300' : 'bg-[#f5efe6]/60 border-[#dfcbba] hover:border-rose-300'}`}
            >
              <span className="text-[10px] font-bold text-gray-500 uppercase">Cancellations (Period)</span>
              <div className="text-xl font-black text-rose-700">{sm.cancellationsCount ?? 0}</div>
            </button>
            <div className="p-3 rounded-xl bg-[#f5efe6]/60 border border-[#dfcbba]">
              <span className="text-[10px] font-bold text-gray-500 uppercase">Settled Refunds</span>
              <div className="text-xl font-black text-emerald-700">₹{Number(sm.totalRefundAmount || 0).toLocaleString('en-IN')}</div>
            </div>
            <div className="p-3 rounded-xl bg-[#f5efe6]/60 border border-[#dfcbba]">
              <span className="text-[10px] font-bold text-gray-500 uppercase">Replacements</span>
              <div className="text-xl font-black text-[#01422e]">{sm.replacementCount ?? 0}</div>
            </div>
            <div className="p-3 rounded-xl bg-[#f5efe6]/60 border border-[#dfcbba]">
              <span className="text-[10px] font-bold text-gray-500 uppercase">Return Rate</span>
              <div className="text-xl font-black text-[#01422e]">{sm.returnRatePct ?? 0}%</div>
            </div>
          </div>
        </div>

        {/* 6 Clickable Queue Status Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {QUEUE_CARDS.map((card) => {
            const active = bucket === card.key;
            return (
              <button
                key={card.key}
                type="button"
                onClick={() => {
                  setBucket(active ? 'all' : card.key);
                  setViewMode('register');
                }}
                className={`p-4 rounded-2xl border text-left transition cursor-pointer ${card.tone} ${active ? 'ring-2 ring-[#01422e] shadow-md' : 'hover:shadow-xs'}`}
              >
                <div className="text-xs font-bold">{card.title}</div>
                <div className="text-2xl font-black mt-1 tabular-nums">{card.count}</div>
                <div className="text-[10px] opacity-75 mt-1">{active ? 'Showing filtered ✓' : 'Click to filter'}</div>
              </button>
            );
          })}
        </div>

        {viewMode === 'register' ? (
          <div className="bg-white rounded-3xl border border-[#dfcbba] p-5 space-y-4 shadow-2xs">
            {/* Filter Controls */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 text-xs">
              <div className="relative col-span-2">
                <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-gray-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Return ID, Order ID, SKU, customer..."
                  className="w-full pl-8 pr-3 py-2 rounded-xl border border-gray-200 bg-gray-50 text-xs"
                />
              </div>

              <select value={caseType} onChange={(e) => setCaseType(e.target.value)} className="px-2.5 py-2 rounded-xl border border-gray-200 bg-gray-50 font-semibold">
                <option value="all">All Case Types</option>
                <option value="customer_return">Customer Return</option>
                <option value="rto">RTO Case</option>
                <option value="cancellation">Cancellation</option>
              </select>

              <select value={reason} onChange={(e) => setReason(e.target.value)} className="px-2.5 py-2 rounded-xl border border-gray-200 bg-gray-50 font-semibold">
                <option value="all">All Reasons</option>
                <option value="damaged">Damaged</option>
                <option value="wrong_item">Wrong Item</option>
                <option value="missing_item">Missing Item</option>
                <option value="quality_concern">Quality Concern</option>
                <option value="expired_item">Expired Item</option>
                <option value="delivery_issue">Delivery Issue</option>
                <option value="other">Other</option>
              </select>

              <select value={paymentMode} onChange={(e) => setPaymentMode(e.target.value)} className="px-2.5 py-2 rounded-xl border border-gray-200 bg-gray-50 font-semibold">
                <option value="all">All Payments</option>
                <option value="Online">Online / Prepaid</option>
                <option value="COD">COD</option>
              </select>

              <select value={refundMethod} onChange={(e) => setRefundMethod(e.target.value)} className="px-2.5 py-2 rounded-xl border border-gray-200 bg-gray-50 font-semibold">
                <option value="all">All Refund Modes</option>
                <option value="original_payment">Original Payment</option>
                <option value="wallet_credit">Wallet Credit</option>
                <option value="cod_payout">COD Payout</option>
                <option value="replacement">Replacement</option>
              </select>

              <select value={category} onChange={(e) => setCategory(e.target.value)} className="px-2.5 py-2 rounded-xl border border-gray-200 bg-gray-50 font-semibold">
                <option value="all">All Categories</option>
                {(data?.filterOptions?.categories || []).map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>

              <select value={assignedManager} onChange={(e) => setAssignedManager(e.target.value)} className="px-2.5 py-2 rounded-xl border border-gray-200 bg-gray-50 font-semibold">
                <option value="all">All Managers</option>
                {(data?.filterOptions?.managers || []).map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </div>

            {bucket !== 'all' && (
              <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#f5efe6] text-xs font-bold text-[#01422e]">
                <span>Queue Filter Active: {QUEUE_CARDS.find((c) => c.key === bucket)?.title || bucket}</span>
                <button type="button" onClick={() => setBucket('all')} className="underline cursor-pointer">Clear Queue Filter</button>
              </div>
            )}

            {/* Return Request Register Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#01422e] text-agri-gold uppercase text-[10px] font-bold">
                  <tr>
                    <th className="py-3 px-3 rounded-tl-xl">Return ID</th>
                    <th className="py-3 px-3">Type</th>
                    <th className="py-3 px-3">Order ID</th>
                    <th className="py-3 px-3">Customer</th>
                    <th className="py-3 px-3">Items / SKU</th>
                    <th className="py-3 px-3">Reason</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3">Refund / Mode</th>
                    <th className="py-3 px-3 rounded-tr-xl text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {loading ? (
                    <tr><td colSpan={9} className="py-12 text-center text-gray-500">Loading return requests...</td></tr>
                  ) : (data?.returns || []).length === 0 ? (
                    <tr><td colSpan={9} className="py-12 text-center text-gray-500">No return, cancellation, or RTO cases match the active filters.</td></tr>
                  ) : (
                    (data?.returns || []).map((ret) => (
                      <tr key={ret._id || ret.returnNumber} className="hover:bg-[#f5efe6]/40">
                        <td className="py-3 px-3 font-mono font-bold text-[#01422e]">
                          {ret.returnNumber}
                          {ret.foodSafetyFlag && (
                            <span className="block text-[9px] text-rose-700 font-sans">Food Safety</span>
                          )}
                        </td>
                        <td className="py-3 px-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            ret.caseType === 'rto'
                              ? 'bg-amber-100 text-amber-900'
                              : ret.caseType === 'cancellation'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-gray-100 text-gray-800'
                          }`}>
                            {ret.caseType === 'rto' ? 'RTO' : ret.caseType === 'cancellation' ? 'Cancellation / Refund' : 'Return'}
                          </span>
                        </td>
                        <td className="py-3 px-3 font-mono text-gray-800">#{ret.orderNumber}</td>
                        <td className="py-3 px-3">
                          <div className="font-semibold text-gray-900">{ret.customerName}</div>
                          {ret.customerPhone && <div className="text-[10px] text-gray-500">{ret.customerPhone}</div>}
                        </td>
                        <td className="py-3 px-3">
                          {(ret.items || []).map((it, i) => (
                            <div key={i} className="truncate max-w-[200px]">
                              <strong>{it.returnQuantity}×</strong> {it.name} {it.sku ? `(${it.sku})` : ''}
                            </div>
                          ))}
                        </td>
                        <td className="py-3 px-3 capitalize">{String(ret.reasonCategory || '').replace('_', ' ')}</td>
                        <td className="py-3 px-3">
                          <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold uppercase">
                            {ret.status}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-bold text-emerald-700">₹{ret.refund?.approvedAmount ?? ret.refund?.calculatedAmount ?? 0}</div>
                          <div className="text-[10px] text-gray-500">{ret.refund?.status} ({ret.refund?.method})</div>
                        </td>
                        <td className="py-3 px-3 text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setSelectedReturn(ret)}
                              className="px-3 py-1.5 rounded-xl bg-[#01422e] text-agri-gold text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer hover:bg-[#025a3f]"
                            >
                              <Eye className="w-3.5 h-3.5" /> View
                            </button>
                            {canDeleteReturn && (
                              <button
                                type="button"
                                onClick={() => setDeleteReturnTarget({ id: ret._id || ret.returnNumber, returnNumber: ret.returnNumber })}
                                className="p-1.5 rounded-xl text-red-500 hover:text-red-700 hover:bg-red-50 border border-transparent hover:border-red-200 transition cursor-pointer"
                                title="Delete Return Case"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          /* MANAGEMENT REPORTS TAB */
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
            <div className="bg-white rounded-3xl border border-[#dfcbba] p-5 space-y-3">
              <h3 className="font-serif font-bold text-base text-[#01422e]">Reason-wise Returns</h3>
              <div className="space-y-2">
                {(data?.reports?.byReason || []).map((r) => (
                  <button
                    key={r.reason}
                    type="button"
                    onClick={() => { setReason(r.reason); setViewMode('register'); }}
                    className="w-full flex items-center justify-between p-2.5 rounded-xl bg-gray-50 hover:bg-[#f5efe6] cursor-pointer"
                  >
                    <span className="font-semibold capitalize">{String(r.reason).replace('_', ' ')}</span>
                    <span className="font-bold text-[#01422e]">{r.count} cases</span>
                  </button>
                ))}
                {(data?.reports?.byReason || []).length === 0 && <p className="text-gray-400">No reason breakdown yet.</p>}
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-[#dfcbba] p-5 space-y-3">
              <h3 className="font-serif font-bold text-base text-[#01422e]">Category-wise Returned Qty</h3>
              <div className="space-y-2">
                {(data?.reports?.byCategory || []).map((c) => (
                  <button
                    key={c.category}
                    type="button"
                    onClick={() => { setCategory(c.category); setViewMode('register'); }}
                    className="w-full flex items-center justify-between p-2.5 rounded-xl bg-gray-50 hover:bg-[#f5efe6] cursor-pointer"
                  >
                    <span className="font-semibold">{c.category}</span>
                    <span className="font-bold text-[#01422e]">{c.qty} units</span>
                  </button>
                ))}
                {(data?.reports?.byCategory || []).length === 0 && <p className="text-gray-400">No category breakdown yet.</p>}
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-[#dfcbba] p-5 space-y-3">
              <h3 className="font-serif font-bold text-base text-[#01422e]">Product Return Rate</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="text-[10px] uppercase text-gray-500 border-b">
                    <tr>
                      <th className="py-2">Product</th>
                      <th className="py-2">Returned</th>
                      <th className="py-2">Sold</th>
                      <th className="py-2">Rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {(data?.reports?.byProduct || []).map((p) => (
                      <tr key={p.name}>
                        <td className="py-2 font-semibold">{p.name}</td>
                        <td className="py-2">{p.returnedQty}</td>
                        <td className="py-2">{p.soldQty}</td>
                        <td className="py-2 font-bold text-[#01422e]">{p.returnRatePct}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-[#dfcbba] p-5 space-y-3">
              <h3 className="font-serif font-bold text-base text-[#01422e]">Manager-wise Decisions &amp; Refund Reconciliation</h3>
              <div className="space-y-2">
                {(data?.reports?.byManager || []).map((m) => (
                  <div key={m.manager} className="p-2.5 rounded-xl bg-gray-50 flex items-center justify-between">
                    <span className="font-bold text-gray-900">{m.manager}</span>
                    <span className="text-gray-600">
                      Cases: {m.total} | Approved: {m.approved} | Rejected: {m.rejected} | Refunds: ₹{m.refundTotal}
                    </span>
                  </div>
                ))}
              </div>
              <div className="pt-3 border-t border-gray-100 space-y-1 text-gray-700">
                <div>Prepaid Refunds Settled: <strong>₹{data?.reports?.refundReconciliation?.originalPaymentProcessed ?? 0}</strong></div>
                <div>Customer-Chosen Wallet Credits: <strong>₹{data?.reports?.refundReconciliation?.walletCreditProcessed ?? 0}</strong></div>
                <div>COD Verified Payouts: <strong>₹{data?.reports?.refundReconciliation?.codPayoutProcessed ?? 0}</strong></div>
                <div>Credit Notes Issued: <strong>{data?.reports?.refundReconciliation?.creditNotesIssued ?? 0}</strong> (₹{data?.reports?.refundReconciliation?.creditNotesTotal ?? 0})</div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Case Lifecycle Detail Modal */}
      <ReturnDetailModal
        isOpen={Boolean(selectedReturn)}
        onClose={() => setSelectedReturn(null)}
        returnRequest={selectedReturn}
        managers={data?.filterOptions?.managers || []}
        permissions={data?.permissions || {}}
        onUpdated={(updatedDoc) => {
          if (updatedDoc) setSelectedReturn(updatedDoc);
          loadDashboard();
        }}
      />

      {/* Head Policy & Duty Permissions Modal */}
      <ReturnPolicyModal
        isOpen={policyOpen}
        onClose={() => setPolicyOpen(false)}
        managers={data?.filterOptions?.managers || []}
        onSaved={() => loadDashboard()}
      />

      {/* Log RTO Modal */}
      {rtoModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <form onSubmit={handleLogRto} className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-[#dfcbba] space-y-4 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <h3 className="font-serif font-bold text-base text-[#01422e]">Log Return-to-Origin (RTO) Case</h3>
              <button type="button" onClick={() => setRtoModalOpen(false)} className="p-1 text-gray-400 hover:text-gray-700"><X className="w-4 h-4" /></button>
            </div>
            <div>
              <label className="block font-bold text-gray-700 mb-1">Order Number / ID *</label>
              <input type="text" required value={rtoOrderRef} onChange={(e) => setRtoOrderRef(e.target.value)} placeholder="e.g. AGV-1001" className="w-full px-3 py-2 rounded-xl border border-gray-300 font-mono" />
            </div>
            <div>
              <label className="block font-bold text-gray-700 mb-1">RTO Courier Reason</label>
              <input type="text" value={rtoReason} onChange={(e) => setRtoReason(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-gray-300" />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setRtoModalOpen(false)} className="px-4 py-2 rounded-xl border border-gray-300 font-bold">Cancel</button>
              <button type="submit" disabled={creatingRto} className="px-4 py-2 rounded-xl bg-[#01422e] text-agri-gold font-bold">
                {creatingRto ? 'Logging...' : 'Create RTO Case'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(deleteReturnTarget)}
        title="Delete Return / RTO Case"
        message={`Are you sure you want to delete return case "${deleteReturnTarget?.returnNumber || ''}"?`}
        confirmText="Delete Case"
        cancelText="Cancel"
        loading={deletingReturn}
        onConfirm={confirmDeleteReturn}
        onCancel={() => setDeleteReturnTarget(null)}
      />
    </div>
  );
}

export default function AdminReturnsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#fcfbf9] p-8 text-center text-xs text-gray-500">Loading Returns &amp; Refunds...</div>}>
      <AdminReturnsContent />
    </Suspense>
  );
}
