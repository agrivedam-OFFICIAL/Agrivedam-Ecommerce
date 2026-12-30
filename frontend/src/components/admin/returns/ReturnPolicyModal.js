"use client";

import React, { useState, useEffect } from 'react';
import { api } from '../../../lib/api';
import { X, ShieldCheck, Save, CheckCircle2, AlertCircle } from 'lucide-react';

const ALL_DUTIES = ['view', 'review', 'pickup', 'inspection', 'refund'];

export default function ReturnPolicyModal({ isOpen, onClose, managers = [], onSaved }) {
  const [policy, setPolicy] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState({ text: '', type: '' });

  useEffect(() => {
    if (!msg?.text) return;
    const t = setTimeout(() => setMsg({ text: '', type: '' }), 5000);
    return () => clearTimeout(t);
  }, [msg]);

  useEffect(() => {
    if (!isOpen) return;
    async function load() {
      setLoading(true);
      setMsg({ text: '', type: '' });
      try {
        const res = await api.getReturnPolicy();
        if (res?.success && res.policy) setPolicy(res.policy);
      } catch {
        setMsg({ text: 'Failed to load policy.', type: 'error' });
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [isOpen]);

  if (!isOpen) return null;

  const onlyManagers = (managers || []).filter((m) => String(m.role || '').toLowerCase() === 'manager');

  const toggleManagerDuty = (mgrId, duty) => {
    setPolicy((prev) => {
      const map = { ...(prev.managerReturnDuties || {}) };
      const cur = map[mgrId] || { duties: ['view', 'review', 'pickup', 'inspection'], refundLimit: prev.defaultManagerRefundLimit || 2500 };
      const has = (cur.duties || []).includes(duty);
      const nextDuties = has ? cur.duties.filter((d) => d !== duty) : [...(cur.duties || []), duty];
      map[mgrId] = { ...cur, duties: nextDuties };
      return { ...prev, managerReturnDuties: map };
    });
  };

  const setManagerLimit = (mgrId, limit) => {
    setPolicy((prev) => {
      const map = { ...(prev.managerReturnDuties || {}) };
      const cur = map[mgrId] || { duties: ['view', 'review', 'pickup', 'inspection'], refundLimit: prev.defaultManagerRefundLimit || 2500 };
      map[mgrId] = { ...cur, refundLimit: Number(limit) || 0 };
      return { ...prev, managerReturnDuties: map };
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg({ text: '', type: '' });
    try {
      const res = await api.updateReturnPolicy(policy);
      if (res?.success) {
        setMsg({ text: 'Head-approved Return Policy & Duty Permissions updated!', type: 'success' });
        if (onSaved) onSaved(res.policy);
      } else {
        setMsg({ text: res?.message || 'Failed to save policy (Head access required).', type: 'error' });
      }
    } catch {
      setMsg({ text: 'Server error saving policy.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 !mt-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-[#dfcbba] my-auto">
        <div className="p-5 bg-[#01422e] text-white flex items-center justify-between">
          <div>
            <h2 className="font-serif font-bold text-lg text-agri-gold flex items-center gap-2">
              <ShieldCheck className="w-5 h-5" />
              Head-Approved Return Policy &amp; Duty Permissions
            </h2>
            <p className="text-xs text-white/80">Configure food safety rules, reporting windows, resolution options &amp; manager limits.</p>
          </div>
          <button type="button" onClick={onClose} className="p-2 text-white/70 hover:text-white rounded-full cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1 text-xs space-y-5">
          {loading || !policy ? (
            <div className="py-12 text-center text-gray-500">Loading policy configuration...</div>
          ) : (
            <form onSubmit={handleSave} className="space-y-5">
              {msg.text && (
                <div className={`p-3 rounded-xl font-semibold flex items-center gap-2 ${msg.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
                  {msg.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                  <span>{msg.text}</span>
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Food Window (Hours)</label>
                  <input type="number" min="1" value={policy.foodReportingWindowHours} onChange={(e) => setPolicy({ ...policy, foodReportingWindowHours: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl border border-gray-300" />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Non-Food Window (Days)</label>
                  <input type="number" min="1" value={policy.nonFoodReportingWindowDays} onChange={(e) => setPolicy({ ...policy, nonFoodReportingWindowDays: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl border border-gray-300" />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Default Pickup Charge (₹)</label>
                  <input type="number" min="0" value={policy.defaultPickupCharge} onChange={(e) => setPolicy({ ...policy, defaultPickupCharge: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl border border-gray-300" />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Default Mgr Refund Limit (₹)</label>
                  <input type="number" min="0" value={policy.defaultManagerRefundLimit} onChange={(e) => setPolicy({ ...policy, defaultManagerRefundLimit: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl border border-gray-300" />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Min Images</label>
                  <input type="number" min="0" max="5" value={policy.minEvidenceImages ?? 1} onChange={(e) => setPolicy({ ...policy, minEvidenceImages: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl border border-gray-300" />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Max Images</label>
                  <input type="number" min="1" max="10" value={policy.maxEvidenceImages ?? 5} onChange={(e) => setPolicy({ ...policy, maxEvidenceImages: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl border border-gray-300" />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Max Image Size (MB)</label>
                  <input type="number" min="1" max="20" value={policy.maxImageSizeMB ?? 5} onChange={(e) => setPolicy({ ...policy, maxImageSizeMB: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl border border-gray-300" />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Restock Mode</label>
                  <select value={policy.autoSellableRestocking || 'after_inspection'} onChange={(e) => setPolicy({ ...policy, autoSellableRestocking: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white">
                    <option value="after_inspection">After Inspection</option>
                    <option value="on_approval">On Approval (Opt-in)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 bg-[#f5efe6]/60 p-4 rounded-2xl border border-[#dfcbba]">
                <label className="flex items-center gap-2 font-semibold cursor-pointer">
                  <input type="checkbox" checked={policy.returnsEnabled !== false} onChange={(e) => setPolicy({ ...policy, returnsEnabled: e.target.checked })} />
                  <span>Enable Returns (customer requests ON)</span>
                </label>
                <label className="flex items-center gap-2 font-semibold cursor-pointer">
                  <input type="checkbox" checked={policy.productWiseEligibilityEnabled !== false} onChange={(e) => setPolicy({ ...policy, productWiseEligibilityEnabled: e.target.checked })} />
                  <span>Product-wise Return Eligibility enabled</span>
                </label>
                <label className="flex items-center gap-2 font-semibold cursor-pointer">
                  <input type="checkbox" checked={policy.autoQuarantineReturnedFood} onChange={(e) => setPolicy({ ...policy, autoQuarantineReturnedFood: e.target.checked })} />
                  <span>Auto-quarantine all returned food items (never auto-resell)</span>
                </label>
                <label className="flex items-center gap-2 font-semibold cursor-pointer">
                  <input type="checkbox" checked={policy.preserveDefectComplaints} onChange={(e) => setPolicy({ ...policy, preserveDefectComplaints: e.target.checked })} />
                  <span>Preserve legitimate defect/expired food complaints</span>
                </label>
                <label className="flex items-center gap-2 font-semibold cursor-pointer">
                  <input type="checkbox" checked={policy.allowWalletCreditOption} onChange={(e) => setPolicy({ ...policy, allowWalletCreditOption: e.target.checked })} />
                  <span>Allow customer-chosen Wallet Credit option (no forced wallet)</span>
                </label>
                <label className="flex items-center gap-2 font-semibold cursor-pointer">
                  <input type="checkbox" checked={policy.freePickupForDefectOrWrongItem} onChange={(e) => setPolicy({ ...policy, freePickupForDefectOrWrongItem: e.target.checked })} />
                  <span>Free pickup for damaged, expired, missing, or wrong item</span>
                </label>
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">Editable Return Reasons (one per line)</label>
                <textarea
                  rows={4}
                  value={(policy.customReturnReasons || []).join('\n')}
                  onChange={(e) => setPolicy({ ...policy, customReturnReasons: e.target.value.split('\n').map((s) => s.trim()).filter(Boolean) })}
                  className="w-full p-3 rounded-xl border border-gray-300"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">Customer-Facing Policy Summary</label>
                <textarea rows={2} value={policy.policySummaryForCustomers || ''} onChange={(e) => setPolicy({ ...policy, policySummaryForCustomers: e.target.value })} className="w-full p-3 rounded-xl border border-gray-300" />
              </div>

              {/* Manager Duty Matrix */}
              <div className="space-y-2">
                <h4 className="font-bold text-[#01422e]">Manager Duty &amp; Refund Approval Limits</h4>
                {onlyManagers.length === 0 ? (
                  <p className="text-gray-500 italic">No Store Manager sub-accounts configured yet (Heads have full access).</p>
                ) : (
                  <div className="space-y-2">
                    {onlyManagers.map((m) => {
                      const entry = (policy.managerReturnDuties || {})[m.id] || {
                        duties: ['view', 'review', 'pickup', 'inspection'],
                        refundLimit: policy.defaultManagerRefundLimit || 2500,
                      };
                      return (
                        <div key={m.id} className="p-3 rounded-xl border border-gray-200 flex flex-wrap items-center justify-between gap-2 bg-gray-50">
                          <span className="font-bold text-gray-900">{m.name}</span>
                          <div className="flex flex-wrap items-center gap-2">
                            {ALL_DUTIES.map((duty) => (
                              <label key={duty} className="flex items-center gap-1 capitalize cursor-pointer bg-white px-2 py-1 rounded border border-gray-200">
                                <input type="checkbox" checked={(entry.duties || []).includes(duty)} onChange={() => toggleManagerDuty(m.id, duty)} />
                                <span>{duty}</span>
                              </label>
                            ))}
                            <input
                              type="number"
                              value={entry.refundLimit ?? 2500}
                              onChange={(e) => setManagerLimit(m.id, e.target.value)}
                              className="w-24 px-2 py-1 rounded border border-gray-300 text-right font-mono"
                              title="Refund approval limit (₹)"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
                <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-gray-300 font-bold cursor-pointer">Close</button>
                <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl bg-[#01422e] text-agri-gold font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50">
                  <Save className="w-4 h-4" />
                  <span>{saving ? 'Saving...' : 'Save Head Policy'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
