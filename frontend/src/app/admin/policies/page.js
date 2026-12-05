'use client';
import { useState, useEffect } from 'react';
import { api } from '../../../lib/api';
import { useAuth } from '../../../context/AuthContext';
import AdminHeader from '../../../components/AdminHeader';
import ModuleAccessDenied from '../../../components/admin/ModuleAccessDenied';
import FeedbackBanner from '../../../components/FeedbackBanner';
import { Shield, FileText, Truck, RefreshCw as RefundIcon, RotateCcw, XCircle, Save, RefreshCw } from 'lucide-react';

export default function AdminPoliciesPage() {
  const { isHead, canAccessModule, canPerformAction } = useAuth();
  const canViewPolicies = isHead || canAccessModule('content');
  const canEditPolicies = isHead || canPerformAction('content', 'edit');

  const [activeTab, setActiveTab] = useState('privacy');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!successMsg) return;
    const t = setTimeout(() => setSuccessMsg(''), 5000);
    return () => clearTimeout(t);
  }, [successMsg]);

  useEffect(() => {
    if (!errorMsg) return;
    const t = setTimeout(() => setErrorMsg(''), 5000);
    return () => clearTimeout(t);
  }, [errorMsg]);

  const [policies, setPolicies] = useState({
    privacyPolicy: '',
    termsOfService: '',
    shippingPolicy: '',
    refundPolicy: '',
    returnPolicy: '',
    cancellationPolicy: '',
    updatedAt: null,
  });

  useEffect(() => {
    if (!canViewPolicies) {
      setLoading(false);
      return;
    }
    loadPolicies();
  }, [canViewPolicies]);

  const loadPolicies = async () => {
    setLoading(true);
    try {
      const res = await api.getPolicies();
      const data = res?.policies || res || {};
      setPolicies({
        privacyPolicy: data.privacyPolicy || '',
        termsOfService: data.termsOfService || '',
        shippingPolicy: data.shippingPolicy || '',
        refundPolicy: data.refundPolicy || '',
        returnPolicy: data.returnPolicy || '',
        cancellationPolicy: data.cancellationPolicy || '',
        updatedAt: data.updatedAt || null,
      });
    } catch (err) {
      console.error('Failed to load policies:', err);
      setErrorMsg('Failed to load policies from server.');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setSuccessMsg('');
    setErrorMsg('');
    try {
      const res = await api.updatePolicies({
        privacyPolicy: policies.privacyPolicy,
        termsOfService: policies.termsOfService,
        shippingPolicy: policies.shippingPolicy,
        refundPolicy: policies.refundPolicy,
        returnPolicy: policies.returnPolicy,
        cancellationPolicy: policies.cancellationPolicy,
      });
      const updated = res?.policies || res || {};
      setPolicies((prev) => ({
        ...prev,
        privacyPolicy: updated.privacyPolicy ?? prev.privacyPolicy,
        termsOfService: updated.termsOfService ?? prev.termsOfService,
        shippingPolicy: updated.shippingPolicy ?? prev.shippingPolicy,
        refundPolicy: updated.refundPolicy ?? prev.refundPolicy,
        returnPolicy: updated.returnPolicy ?? prev.returnPolicy,
        cancellationPolicy: updated.cancellationPolicy ?? prev.cancellationPolicy,
        updatedAt: updated.updatedAt || new Date().toISOString(),
      }));
      setSuccessMsg('All policies updated successfully and live on the website!');
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      console.error('Failed to save policies:', err);
      setErrorMsg(err.message || 'Error saving policy changes.');
    } finally {
      setSaving(false);
    }
  };

  const tabs = [
    { id: 'privacy', label: 'Privacy Policy', field: 'privacyPolicy', icon: Shield, url: '/privacy' },
    { id: 'terms', label: 'Terms & Conditions', field: 'termsOfService', icon: FileText, url: '/terms' },
    { id: 'shipping', label: 'Shipping Policy', field: 'shippingPolicy', icon: Truck, url: '/shipping' },
    { id: 'refund', label: 'Refund Policy', field: 'refundPolicy', icon: RefundIcon, url: '/refund' },
    { id: 'return', label: 'Return Policy', field: 'returnPolicy', icon: RotateCcw, url: '/returns' },
    { id: 'cancel', label: 'Cancellation Policy', field: 'cancellationPolicy', icon: XCircle, url: '/cancel-order' },
  ];

  const currentTab = tabs.find((t) => t.id === activeTab) || tabs[0];

  if (!canViewPolicies) {
    return <ModuleAccessDenied moduleTitle="Policies & Legal Content" />;
  }

  return (
    <>
      <AdminHeader
        title="Policies & Legal Content"
        subtitle="Admin controls for Privacy Policy, Terms & Conditions, Shipping Policy, Refund Policy, Return Policy & Cancellation Policy"
      />

      <main className="p-4 sm:p-6 lg:p-8 space-y-6">
        <div className="flex items-center justify-end gap-3 pb-2 border-b border-[#dfcbba]/70">
          <button
            onClick={loadPolicies}
            disabled={loading}
            className="px-3.5 py-2 text-xs font-semibold text-stone-700 bg-white border border-[#dfcbba] rounded-lg hover:bg-stone-50 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          {canEditPolicies && (
            <button
              onClick={handleSave}
              disabled={saving || loading}
              className="px-4 py-2 text-xs font-semibold text-white bg-agri-green rounded-lg hover:bg-[#02402b] transition-colors inline-flex items-center gap-2 shadow-sm disabled:opacity-50 cursor-pointer"
            >
              {saving ? <RefreshCw className="w-3.5 h-3.5 animate-spin text-agri-gold" /> : <Save className="w-3.5 h-3.5 text-agri-gold" />}
              Save &amp; Publish
            </button>
          )}
        </div>

      <FeedbackBanner
        feedback={
          successMsg
            ? { text: successMsg, type: 'success' }
            : errorMsg
              ? { text: errorMsg, type: 'error' }
              : { text: '', type: '' }
        }
        onClose={() => {
          setSuccessMsg('');
          setErrorMsg('');
        }}
      />

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#dfcbba]">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-t-lg transition-all border-b-2 -mb-[2px] ${
                isActive
                  ? 'border-agri-green text-agri-green bg-[#faf7f2]'
                  : 'border-transparent text-stone-600 hover:text-agri-dark hover:bg-stone-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Editor Box */}
      <div className="bg-white rounded-xl border border-[#dfcbba] shadow-sm p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-stone-500 pb-2 border-b border-stone-100">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-stone-700">Live URL:</span>
            <a
              href={currentTab.url}
              target="_blank"
              rel="noreferrer"
              className="text-agri-green hover:underline font-mono text-[11px]"
            >
              {currentTab.url} ↗
            </a>
          </div>
          {policies.updatedAt && (
            <div>
              Last updated: {new Date(policies.updatedAt).toLocaleString('en-IN')}
            </div>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-stone-700 mb-2">
            {currentTab.label} Text & Structure (Markdown / Plain Text supported)
          </label>
          {loading ? (
            <div className="h-96 flex items-center justify-center text-stone-400 text-sm">
              <RefreshCw className="w-5 h-5 animate-spin mr-2" /> Loading content...
            </div>
          ) : (
            <textarea
              rows={18}
              value={policies[currentTab.field] || ''}
              onChange={(e) =>
                setPolicies({
                  ...policies,
                  [currentTab.field]: e.target.value,
                })
              }
              placeholder={`Write or paste ${currentTab.label} content here...`}
              className="w-full p-4 border border-[#dfcbba] rounded-lg text-sm text-stone-800 leading-relaxed font-sans focus:outline-none focus:ring-2 focus:ring-agri-green/30 focus:border-agri-green resize-y bg-[#fffdfa]"
            />
          )}
        </div>

        <div className="flex items-center justify-between pt-2">
          <p className="text-xs text-stone-500">
            Changes will immediately reflect on the user-facing website once saved.
          </p>
          <button
            onClick={handleSave}
            disabled={saving || loading}
            className="px-5 py-2.5 text-xs font-semibold text-white bg-agri-green rounded-lg hover:bg-[#02402b] transition-colors inline-flex items-center gap-2 shadow-sm disabled:opacity-50"
          >
            {saving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            Save & Publish
          </button>
        </div>
      </div>
    </main>
  </>
);
}
