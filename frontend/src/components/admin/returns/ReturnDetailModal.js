"use client";

import React, { useState, useEffect } from 'react';
import { api } from '../../../lib/api';
import {
  X,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Truck,
  Package,
  ClipboardCheck,
  IndianRupee,
  RefreshCw,
  Upload,
  ShieldAlert,
  History,
  FileText,
  ArrowUpRight,
  Ban,
  RotateCcw,
} from 'lucide-react';

export default function ReturnDetailModal({
  isOpen,
  onClose,
  returnRequest,
  managers = [],
  permissions = {},
  onUpdated,
}) {
  const [activeTab, setActiveTab] = useState('decision'); // 'decision' | 'pickup' | 'inspection' | 'settlement' | 'timeline'
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (!errorMsg) return;
    const t = setTimeout(() => setErrorMsg(''), 5000);
    return () => clearTimeout(t);
  }, [errorMsg]);

  useEffect(() => {
    if (!successMsg) return;
    const t = setTimeout(() => setSuccessMsg(''), 5000);
    return () => clearTimeout(t);
  }, [successMsg]);

  // Decision controls
  const [assignedManagerId, setAssignedManagerId] = useState('');
  const [decisionReason, setDecisionReason] = useState('');
  const [approvedAmount, setApprovedAmount] = useState('');

  // Pickup controls
  const [courier, setCourier] = useState('Agrivedam Reverse Express');
  const [awb, setAwb] = useState('');
  const [pickupReason, setPickupReason] = useState('');

  // Inspection controls
  const [skuVerified, setSkuVerified] = useState(false);
  const [batchVerified, setBatchVerified] = useState(false);
  const [quantityVerified, setQuantityVerified] = useState(false);
  const [batchNumber, setBatchNumber] = useState('');
  const [sealStatus, setSealStatus] = useState('opened');
  const [disposition, setDisposition] = useState('quarantined');
  const [findings, setFindings] = useState('');
  const [inspectionPhotos, setInspectionPhotos] = useState([]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // Settlement controls
  const [refundMethod, setRefundMethod] = useState('original_payment');
  const [refundAmount, setRefundAmount] = useState('');
  const [gatewayRefundId, setGatewayRefundId] = useState('');
  const [payoutMethod, setPayoutMethod] = useState('upi');
  const [payoutDetails, setPayoutDetails] = useState('');
  const [failureReason, setFailureReason] = useState('');

  useEffect(() => {
    if (!isOpen || !returnRequest) return;
    setErrorMsg('');
    setSuccessMsg('');
    setAssignedManagerId(returnRequest.assignedManager?.id || '');
    setDecisionReason('');
    setApprovedAmount(String(returnRequest.refund?.approvedAmount ?? returnRequest.refund?.calculatedAmount ?? 0));
    setCourier(returnRequest.pickup?.courier || 'Agrivedam Reverse Express');
    setAwb(returnRequest.pickup?.awb || '');
    setPickupReason('');
    setSkuVerified(Boolean(returnRequest.inspection?.skuVerified));
    setBatchVerified(Boolean(returnRequest.inspection?.batchVerified));
    setQuantityVerified(Boolean(returnRequest.inspection?.quantityVerified));
    setBatchNumber(returnRequest.items?.[0]?.batchNumber || '');
    setSealStatus(returnRequest.inspection?.sealStatus || 'opened');
    setDisposition(returnRequest.items?.[0]?.disposition || 'quarantined');
    setFindings(returnRequest.inspection?.findings || '');
    setInspectionPhotos(Array.isArray(returnRequest.inspection?.photos) ? returnRequest.inspection.photos : []);

    const m = returnRequest.refund?.method && returnRequest.refund.method !== 'none'
      ? returnRequest.refund.method
      : (returnRequest.paymentMethod === 'Online' ? 'original_payment' : 'cod_payout');
    setRefundMethod(m === 'replacement' ? (returnRequest.paymentMethod === 'Online' ? 'original_payment' : 'cod_payout') : m);
    setRefundAmount(String(returnRequest.refund?.approvedAmount ?? returnRequest.refund?.calculatedAmount ?? 0));
    setGatewayRefundId(returnRequest.refund?.gatewayRefundId || '');
    setPayoutMethod(returnRequest.refund?.payoutMethod || 'upi');
    setPayoutDetails('');
    setFailureReason('');
    setActiveTab('decision');
  }, [isOpen, returnRequest]);

  if (!isOpen || !returnRequest) return null;

  const isHead = Boolean(permissions?.isHead);
  const duties = Array.isArray(permissions?.duties) ? permissions.duties : [];
  const canReview = isHead || duties.includes('review');
  const canPickup = isHead || duties.includes('pickup');
  const canInspect = isHead || duties.includes('inspection');
  const canRefund = isHead || duties.includes('refund');

  const runAction = async (fn, okText) => {
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await fn();
      if (res?.success) {
        setSuccessMsg(res.message || okText);
        if (onUpdated) onUpdated(res.returnRequest);
      } else {
        setErrorMsg(res?.message || 'Action failed.');
      }
    } catch (err) {
      setErrorMsg('Server error processing request.');
    } finally {
      setLoading(false);
    }
  };

  const handleUploadInspectionPhoto = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingPhoto(true);
    setErrorMsg('');
    try {
      const res = await api.uploadFile(file, { purpose: 'return_inspection' });
      if (res.success && res.url) {
        setInspectionPhotos((prev) => [...prev, res.url]);
      } else {
        setErrorMsg(res.message || 'Inspection photo upload failed.');
      }
    } catch {
      setErrorMsg('Failed to upload inspection photo.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const refundProcessed = returnRequest.refund?.status === 'processed';
  const walletAllowedForCase = returnRequest.preferredResolution === 'wallet_credit';

  return (
    <div className="fixed inset-0 !mt-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-5xl w-full max-h-[93vh] flex flex-col overflow-hidden shadow-2xl border border-[#dfcbba] my-auto">
        {/* Header */}
        <div className="p-4 sm:p-5 bg-[#01422e] text-white flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-serif font-bold text-lg text-agri-gold">{returnRequest.returnNumber}</h2>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/15 uppercase">
                {returnRequest.caseType === 'rto' ? 'RTO Case' : returnRequest.caseType === 'cancellation' ? 'Cancellation' : 'Customer Return'}
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-300 text-amber-950 uppercase">
                Return: {returnRequest.status}
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-300 text-emerald-950 uppercase">
                Refund: {returnRequest.refund?.status || 'not_applicable'}
              </span>
              {returnRequest.foodSafetyFlag && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-500 text-white flex items-center gap-1">
                  <ShieldAlert className="w-3 h-3" /> Food Safety Flagged
                </span>
              )}
            </div>
            <p className="text-xs text-white/80 mt-1">
              Order #{returnRequest.orderNumber} • {returnRequest.paymentMethod} • Customer: {returnRequest.customerName}
              {returnRequest.customerPhone ? ` (${returnRequest.customerPhone})` : ''}
            </p>
          </div>
          <button type="button" onClick={onClose} className="p-2 text-white/70 hover:text-white rounded-full hover:bg-white/10 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Summary Strip & Item Table */}
        <div className="p-4 sm:p-5 bg-[#f5efe6]/60 border-b border-[#dfcbba] space-y-3 overflow-y-auto max-h-[34vh]">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <div className="bg-white p-2.5 rounded-xl border border-[#dfcbba]">
              <span className="text-[10px] font-bold text-gray-500 uppercase block">Reason & Requested</span>
              <span className="font-bold text-[#01422e] capitalize">{String(returnRequest.reasonCategory || '').replace('_', ' ')}</span>
              <span className="text-[10px] text-gray-500 block">Resolution: {String(returnRequest.preferredResolution || '').replace('_', ' ')}</span>
            </div>
            <div className="bg-white p-2.5 rounded-xl border border-[#dfcbba]">
              <span className="text-[10px] font-bold text-gray-500 uppercase block">Eligible Refund Cap</span>
              <span className="font-bold text-emerald-700 text-sm">₹{returnRequest.refund?.approvedAmount ?? returnRequest.refund?.calculatedAmount ?? 0}</span>
              <span className="text-[10px] text-gray-500 block">Pickup Charge: ₹{returnRequest.pickupCharge || 0}</span>
            </div>
            <div className="bg-white p-2.5 rounded-xl border border-[#dfcbba]">
              <span className="text-[10px] font-bold text-gray-500 uppercase block">AWB / Linked Order</span>
              <span className="font-bold text-gray-900 font-mono text-[11px]">{returnRequest.noPickupRequired ? 'NO-PICKUP WAIVED' : (returnRequest.pickup?.awb || 'Not scheduled')}</span>
              {returnRequest.replacement?.orderNumber && (
                <span className="text-[10px] text-emerald-700 font-bold block">Repl: #{returnRequest.replacement.orderNumber}</span>
              )}
            </div>
            <div className="bg-white p-2.5 rounded-xl border border-[#dfcbba]">
              <span className="text-[10px] font-bold text-gray-500 uppercase block">Credit Note / Settlement</span>
              <span className="font-bold text-gray-900 font-mono text-[11px]">{returnRequest.creditNote?.number || 'Pending settlement'}</span>
              {returnRequest.refund?.gatewayRefundId && (
                <span className="text-[10px] text-gray-500 block truncate">Ref: {returnRequest.refund.gatewayRefundId}</span>
              )}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#dfcbba] overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#f5efe6] text-[#01422e] font-bold text-[10px] uppercase">
                <tr>
                  <th className="py-2 px-3">Product & Variant</th>
                  <th className="py-2 px-3">SKU / Batch</th>
                  <th className="py-2 px-3">Qty</th>
                  <th className="py-2 px-3">Eligible (₹)</th>
                  <th className="py-2 px-3">Food Safety Disposition</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(returnRequest.items || []).map((it, idx) => (
                  <tr key={idx}>
                    <td className="py-2 px-3 font-semibold text-gray-900">
                      {it.name} {it.variant ? <span className="text-gray-500 font-normal">({it.variant})</span> : null}
                    </td>
                    <td className="py-2 px-3 font-mono text-[11px] text-gray-600">
                      {it.sku || '-'} {it.batchNumber ? `• B:${it.batchNumber}` : ''}
                    </td>
                    <td className="py-2 px-3">{it.returnQuantity} / {it.orderedQuantity}</td>
                    <td className="py-2 px-3 font-bold text-emerald-700">₹{it.eligibleRefundAmount}</td>
                    <td className="py-2 px-3">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 uppercase">
                        {it.disposition || 'quarantined'}
                      </span>
                      {it.inventoryAdjusted && (
                        <span className="ml-1 text-[10px] text-emerald-700 font-bold">Stock Restocked ✓</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {(returnRequest.reasonNotes || (returnRequest.evidence || []).length > 0) && (
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-[#dfcbba] text-xs">
              <div>
                <span className="font-bold text-gray-700">Customer Notes: </span>
                <span className="text-gray-600 italic">{returnRequest.reasonNotes || 'No extra notes provided.'}</span>
              </div>
              {Array.isArray(returnRequest.evidence) && returnRequest.evidence.length > 0 && (
                <div className="flex items-center gap-2 flex-wrap">
                  {returnRequest.evidence.map((ev, i) => (
                    <a key={i} href={ev.url} target="_blank" rel="noreferrer" className="w-12 h-12 rounded-lg overflow-hidden border border-gray-300 block">
                      {ev.type === 'video' ? (
                        <video src={ev.url} className="w-full h-full object-cover" />
                      ) : (
                        <img src={ev.url} alt="Evidence" className="w-full h-full object-cover" />
                      )}
                    </a>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Stage Tabs */}
        <div className="flex items-center gap-1.5 px-4 py-2 bg-gray-50 border-b border-gray-200 overflow-x-auto">
          {[
            { id: 'decision', label: '1. Review & Decision', icon: CheckCircle2 },
            { id: 'pickup', label: '2. Pickup / Waiver', icon: Truck },
            { id: 'inspection', label: '3. Inspection & Quarantine', icon: ClipboardCheck },
            { id: 'settlement', label: '4. Refund / Wallet / Replacement', icon: IndianRupee },
            { id: 'timeline', label: '5. Audit Trail & Notifications', icon: History },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition ${
                  activeTab === tab.id ? 'bg-[#01422e] text-agri-gold' : 'text-gray-700 hover:bg-gray-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto flex-1 space-y-4 text-xs">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 font-semibold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
          {successMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* TAB 1: DECISION CONTROLS */}
          {activeTab === 'decision' && (
            <div className="space-y-4">
              {returnRequest.caseType === 'cancellation' && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 font-semibold">
                  Order Cancellation &amp; Refund Request: Click <strong>Approve</strong> to authorize refund (no reverse pickup required) or <strong>Reject</strong> with a clear reason, then complete payout in <strong>4. Refund / Wallet / Replacement</strong>.
                </div>
              )}
              {!canReview && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 font-semibold">
                  View-only access: You do not have the &quot;review&quot; duty permission for this step.
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Assign Manager</label>
                  <select
                    value={assignedManagerId}
                    onChange={(e) => setAssignedManagerId(e.target.value)}
                    disabled={!canReview}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white"
                  >
                    <option value="">Unassigned</option>
                    {managers.map((m) => (
                      <option key={m.id} value={m.id}>{m.name} ({m.role})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">
                    Approved Refund Cap (₹) {!isHead && `(Manager limit: ₹${permissions?.refundLimit ?? 2500})`}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={approvedAmount}
                    onChange={(e) => setApprovedAmount(e.target.value)}
                    disabled={!canReview}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">
                  Decision Reason / Reviewer Note <span className="text-gray-400">(mandatory for Reject / Evidence / Escalate / Reopen)</span>
                </label>
                <textarea
                  rows={2}
                  value={decisionReason}
                  onChange={(e) => setDecisionReason(e.target.value)}
                  disabled={!canReview}
                  placeholder="Record clear inspection/eligibility rationale..."
                  className="w-full p-3 rounded-xl border border-gray-300"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={loading || !canReview}
                  onClick={() => runAction(() => api.decideReturn(returnRequest._id, { action: 'approve', reason: decisionReason, approvedAmount: Number(approvedAmount), assignedManagerId }), 'Return approved.')}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <CheckCircle2 className="w-4 h-4" /> Approve
                </button>
                <button
                  type="button"
                  disabled={loading || !canReview}
                  onClick={() => runAction(() => api.decideReturn(returnRequest._id, { action: 'request_evidence', reason: decisionReason, assignedManagerId }), 'Additional evidence requested.')}
                  className="px-4 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold border border-amber-300 cursor-pointer disabled:opacity-50"
                >
                  Request More Evidence
                </button>
                <button
                  type="button"
                  disabled={loading || !canReview}
                  onClick={() => runAction(() => api.decideReturn(returnRequest._id, { action: 'escalate', reason: decisionReason, assignedManagerId }), 'Escalated to Head.')}
                  className="px-4 py-2 rounded-xl bg-purple-100 hover:bg-purple-200 text-purple-900 font-bold border border-purple-300 cursor-pointer disabled:opacity-50"
                >
                  <ArrowUpRight className="w-3.5 h-3.5 inline mr-1" /> Escalate to Head
                </button>
                <button
                  type="button"
                  disabled={loading || !canReview}
                  onClick={() => runAction(() => api.decideReturn(returnRequest._id, { action: 'reject', reason: decisionReason, assignedManagerId }), 'Return rejected.')}
                  className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <XCircle className="w-4 h-4" /> Reject
                </button>
                {isHead && (
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => runAction(() => api.decideReturn(returnRequest._id, { action: 'reopen', reason: decisionReason }), 'Case reopened by Head.')}
                    className="px-4 py-2 rounded-xl bg-gray-800 hover:bg-black text-white font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Reopen (Head Override)
                  </button>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: PICKUP / WAIVER */}
          {activeTab === 'pickup' && (
            <div className="space-y-4">
              {!canPickup && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 font-semibold">
                  Missing &quot;pickup&quot; duty permission.
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Reverse Courier Partner</label>
                  <input
                    type="text"
                    value={courier}
                    onChange={(e) => setCourier(e.target.value)}
                    disabled={!canPickup}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Reverse AWB (leave blank to auto-generate)</label>
                  <input
                    type="text"
                    value={awb}
                    onChange={(e) => setAwb(e.target.value)}
                    disabled={!canPickup}
                    placeholder="Auto-generate RAWB-..."
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-1">Pickup / Waiver / Failure Reason</label>
                <input
                  type="text"
                  value={pickupReason}
                  onChange={(e) => setPickupReason(e.target.value)}
                  disabled={!canPickup}
                  placeholder="e.g. Missing item approved without pickup, or customer unavailable..."
                  className="w-full px-3 py-2 rounded-xl border border-gray-300"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={loading || !canPickup}
                  onClick={() => runAction(() => api.updateReturnPickup(returnRequest._id, { action: 'schedule', courier, awb, reason: pickupReason }), 'Reverse pickup scheduled.')}
                  className="px-4 py-2 rounded-xl bg-[#01422e] text-agri-gold font-bold cursor-pointer disabled:opacity-50"
                >
                  Schedule Reverse Pickup &amp; AWB
                </button>
                <button
                  type="button"
                  disabled={loading || !canPickup}
                  onClick={() => runAction(() => api.updateReturnPickup(returnRequest._id, { action: 'picked_up', reason: pickupReason }), 'Marked in transit.')}
                  className="px-4 py-2 rounded-xl bg-blue-600 text-white font-bold cursor-pointer disabled:opacity-50"
                >
                  Mark Picked Up / In Transit
                </button>
                <button
                  type="button"
                  disabled={loading || !canPickup}
                  onClick={() => runAction(() => api.updateReturnPickup(returnRequest._id, { action: 'received', reason: pickupReason }), 'Marked received for inspection.')}
                  className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold cursor-pointer disabled:opacity-50"
                >
                  Mark Parcel Received
                </button>
                <button
                  type="button"
                  disabled={loading || !canPickup}
                  onClick={() => runAction(() => api.updateReturnPickup(returnRequest._id, { action: 'waive', reason: pickupReason || 'Approved no-pickup resolution' }), 'No-pickup waiver recorded.')}
                  className="px-4 py-2 rounded-xl bg-amber-100 text-amber-900 border border-amber-300 font-bold cursor-pointer disabled:opacity-50"
                >
                  Waive Pickup (Missing / Perishable)
                </button>
                <button
                  type="button"
                  disabled={loading || !canPickup}
                  onClick={() => runAction(() => api.updateReturnPickup(returnRequest._id, { action: 'fail', reason: pickupReason }), 'Pickup failed logged.')}
                  className="px-4 py-2 rounded-xl bg-red-50 text-red-700 border border-red-200 font-bold cursor-pointer disabled:opacity-50"
                >
                  Mark Pickup Failed
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: INSPECTION & FOOD SAFETY DISPOSITION */}
          {activeTab === 'inspection' && (
            <div className="space-y-4">
              {!canInspect && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 font-semibold">
                  Missing &quot;inspection&quot; duty permission.
                </div>
              )}
              <div className="p-3 rounded-2xl bg-amber-50/80 border border-amber-200 text-amber-950 flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-700 flex-shrink-0 mt-0.5" />
                <span>
                  <strong>Food Safety Default:</strong> Returned food is <strong>quarantined by default</strong> and never auto-resold. Restocking requires an unopened intact seal, passed inspection, Head approval, and prevents duplicate stock additions.
                </span>
              </div>

              <div className="flex flex-wrap gap-4">
                <label className="flex items-center gap-1.5 font-semibold cursor-pointer">
                  <input type="checkbox" checked={skuVerified} onChange={(e) => setSkuVerified(e.target.checked)} disabled={!canInspect} />
                  <span>SKU Verified</span>
                </label>
                <label className="flex items-center gap-1.5 font-semibold cursor-pointer">
                  <input type="checkbox" checked={batchVerified} onChange={(e) => setBatchVerified(e.target.checked)} disabled={!canInspect} />
                  <span>Batch Verified</span>
                </label>
                <label className="flex items-center gap-1.5 font-semibold cursor-pointer">
                  <input type="checkbox" checked={quantityVerified} onChange={(e) => setQuantityVerified(e.target.checked)} disabled={!canInspect} />
                  <span>Quantity Verified</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Batch Number</label>
                  <input type="text" value={batchNumber} onChange={(e) => setBatchNumber(e.target.value)} disabled={!canInspect} className="w-full px-3 py-2 rounded-xl border border-gray-300 font-mono" />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Seal &amp; Packaging Status</label>
                  <select value={sealStatus} onChange={(e) => setSealStatus(e.target.value)} disabled={!canInspect} className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white">
                    <option value="unopened_intact">Unopened / Intact</option>
                    <option value="opened">Opened by Customer</option>
                    <option value="tampered">Tampered / Broken Seal</option>
                    <option value="damaged">Damaged / Leaking</option>
                    <option value="not_applicable">Not Applicable</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Inventory Disposition</label>
                  <select value={disposition} onChange={(e) => setDisposition(e.target.value)} disabled={!canInspect} className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white">
                    <option value="quarantined">Quarantined (Default / Hold)</option>
                    <option value="damaged">Damaged (Write-off)</option>
                    <option value="expired">Expired (Scrap)</option>
                    <option value="disposal">Disposal Required</option>
                    <option value="approved_restock">Approved Restock (Head + Unopened Seal)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">Inspection Findings</label>
                <textarea rows={2} value={findings} onChange={(e) => setFindings(e.target.value)} disabled={!canInspect} placeholder="Document seal check, weight/batch match, condition..." className="w-full p-3 rounded-xl border border-gray-300" />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center gap-3 flex-wrap">
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#f5efe6] border border-[#dfcbba] font-bold text-[#01422e] cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingPhoto ? 'Uploading...' : 'Add Inspection Photo'}</span>
                    <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleUploadInspectionPhoto} disabled={uploadingPhoto || !canInspect} className="hidden" />
                  </label>
                  {inspectionPhotos.map((u, i) => (
                    <img key={i} src={u} alt="Inspection" className="w-12 h-12 rounded-lg object-cover border border-gray-300" />
                  ))}
                </div>
                <p className="text-[10.5px] text-amber-800 font-medium">
                  <strong>Note:</strong> Recommended Inspection Photo Size: <strong>1000 × 1000 px</strong> or <strong>1200 × 900 px</strong>, JPG / PNG / WebP, max 5 MB.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={loading || !canInspect}
                  onClick={() => runAction(() => api.inspectReturn(returnRequest._id, { outcome: 'passed', skuVerified, batchVerified, quantityVerified, batchNumber, sealStatus, disposition, findings, photos: inspectionPhotos }), 'Inspection passed & recorded.')}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer disabled:opacity-50"
                >
                  Save Passed Inspection
                </button>
                <button
                  type="button"
                  disabled={loading || !canInspect}
                  onClick={() => runAction(() => api.inspectReturn(returnRequest._id, { outcome: 'failed', skuVerified, batchVerified, quantityVerified, batchNumber, sealStatus, disposition, findings, photos: inspectionPhotos }), 'Inspection failed logged.')}
                  className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold cursor-pointer disabled:opacity-50"
                >
                  Mark Inspection Failed
                </button>
              </div>
            </div>
          )}

          {/* TAB 4: REFUND / WALLET / REPLACEMENT */}
          {activeTab === 'settlement' && (
            <div className="space-y-4">
              {!canRefund && !canReview && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 font-semibold">
                  Missing &quot;refund&quot; duty permission. Payout details are masked.
                </div>
              )}

              {refundProcessed ? (
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-1">
                  <p className="font-bold">Refund Settled (Idempotency Protected)</p>
                  <p>Method: <strong>{returnRequest.refund.method}</strong> • Amount: <strong>₹{returnRequest.refund.approvedAmount}</strong> • Ref: <span className="font-mono">{returnRequest.refund.gatewayRefundId}</span></p>
                  {returnRequest.creditNote?.number && (
                    <p>Linked Credit Note: <strong className="font-mono">{returnRequest.creditNote.number}</strong></p>
                  )}
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-bold text-gray-700 mb-1">Refund Method</label>
                      <select value={refundMethod} onChange={(e) => setRefundMethod(e.target.value)} disabled={!canRefund} className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white">
                        <option value="original_payment">Original Payment (Gateway)</option>
                        <option value="cod_payout">COD Verified Payout (UPI / Bank)</option>
                        <option value="wallet_credit" disabled={!walletAllowedForCase}>
                          Wallet Credit {walletAllowedForCase ? '(Customer Selected)' : '(Blocked: Not Chosen)'}
                        </option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold text-gray-700 mb-1">Settlement Amount (₹)</label>
                      <input type="number" min="0" step="0.01" value={refundAmount} onChange={(e) => setRefundAmount(e.target.value)} disabled={!canRefund} className="w-full px-3 py-2 rounded-xl border border-gray-300" />
                    </div>
                    <div>
                      <label className="block font-bold text-gray-700 mb-1">Gateway Refund Ref (optional)</label>
                      <input type="text" value={gatewayRefundId} onChange={(e) => setGatewayRefundId(e.target.value)} disabled={!canRefund} placeholder="Auto from Razorpay or ref..." className="w-full px-3 py-2 rounded-xl border border-gray-300 font-mono" />
                    </div>
                  </div>

                  {refundMethod === 'cod_payout' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-2xl bg-gray-50 border border-gray-200">
                      <div>
                        <label className="block font-bold text-gray-700 mb-1">Verified Payout Channel</label>
                        <select value={payoutMethod} onChange={(e) => setPayoutMethod(e.target.value)} disabled={!canRefund} className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white">
                          <option value="upi">UPI ID (Verified)</option>
                          <option value="bank_transfer">Bank Account / NEFT (Masked)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-bold text-gray-700 mb-1">Payout Destination (stored masked)</label>
                        <input type="text" value={payoutDetails} onChange={(e) => setPayoutDetails(e.target.value)} disabled={!canRefund} placeholder="e.g. customer@upi or A/C ending 1234" className="w-full px-3 py-2 rounded-xl border border-gray-300" />
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={loading || !canRefund}
                      onClick={() => runAction(() => api.processReturnRefund(returnRequest._id, {
                        method: refundMethod,
                        amount: Number(refundAmount),
                        gatewayRefundId,
                        payoutMethod,
                        payoutDetails,
                      }), 'Refund settled & credit note issued.')}
                      className="px-4 py-2 rounded-xl bg-[#01422e] text-agri-gold font-bold cursor-pointer disabled:opacity-50"
                    >
                      {returnRequest.refund?.status === 'failed' ? 'Retry Refund & Issue Credit Note' : 'Settle Refund & Issue Credit Note'}
                    </button>

                    <button
                      type="button"
                      disabled={loading || !canReview || Boolean(returnRequest.replacement?.orderId)}
                      onClick={() => runAction(() => api.createReturnReplacement(returnRequest._id), 'Replacement order created.')}
                      className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold cursor-pointer disabled:opacity-50"
                    >
                      {returnRequest.replacement?.orderId ? `Replacement #${returnRequest.replacement.orderNumber}` : 'Create Zero-Bill Replacement Order'}
                    </button>

                    <button
                      type="button"
                      disabled={loading || !canRefund}
                      onClick={() => runAction(() => api.processReturnRefund(returnRequest._id, {
                        method: refundMethod,
                        amount: Number(refundAmount),
                        simulateFailure: true,
                        failureReason: failureReason || 'Gateway payout rejected / retry needed',
                      }), 'Marked refund failed.')}
                      className="px-4 py-2 rounded-xl bg-red-50 text-red-700 border border-red-200 font-bold cursor-pointer disabled:opacity-50"
                    >
                      Mark Refund Failed
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {/* TAB 5: AUDIT TRAIL & NOTIFICATIONS */}
          {activeTab === 'timeline' && (
            <div className="space-y-4">
              <div className="space-y-2">
                <h4 className="font-bold text-[#01422e]">Immutable Action History ({(returnRequest.history || []).length})</h4>
                {(returnRequest.history || []).map((h, i) => (
                  <div key={i} className="p-3 rounded-xl bg-gray-50 border border-gray-200 flex items-start justify-between gap-3">
                    <div>
                      <span className="font-bold text-gray-900">{h.action}</span>
                      {h.previousStatus || h.newStatus ? (
                        <span className="ml-2 text-gray-600 font-mono text-[11px]">{h.previousStatus || 'start'} → {h.newStatus}</span>
                      ) : null}
                      {h.reason && <p className="text-gray-600 mt-0.5">{h.reason}</p>}
                      <p className="text-[10px] text-gray-400 mt-0.5">Actor: {h.actorName} ({h.actorRole})</p>
                    </div>
                    <span className="text-[10px] text-gray-400 whitespace-nowrap">{new Date(h.timestamp).toLocaleString('en-IN')}</span>
                  </div>
                ))}
              </div>

              {(returnRequest.notificationsSent || []).length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-bold text-[#01422e]">Customer Notifications Sent ({returnRequest.notificationsSent.length})</h4>
                  {returnRequest.notificationsSent.map((n, i) => (
                    <div key={i} className="p-2.5 rounded-xl bg-emerald-50/50 border border-emerald-200">
                      <div className="flex justify-between font-bold text-emerald-900">
                        <span>{n.event}</span>
                        <span className="text-[10px] font-normal text-gray-500">{new Date(n.sentAt).toLocaleString('en-IN')}</span>
                      </div>
                      <p className="text-gray-700 mt-0.5">{n.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
