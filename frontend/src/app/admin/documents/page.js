"use client";

import React, { useState, useEffect, useCallback } from 'react';
import AdminHeader from '../../../components/AdminHeader';
import FeedbackBanner from '../../../components/FeedbackBanner';
import ConfirmModal from '../../../components/ConfirmModal';
import ModuleAccessDenied from '../../../components/admin/ModuleAccessDenied';
import { api, API_BASE } from '../../../lib/api';
import { useAuth } from '../../../context/AuthContext';
import {
  FileText,
  Upload,
  Plus,
  Search,
  Eye,
  Download,
  RefreshCw,
  Edit3,
  Trash2,
  ArrowUp,
  ArrowDown,
  Archive,
  History,
  CheckCircle2,
  AlertCircle,
  Lock,
  Globe,
  FileClock,
  X,
  RotateCcw,
  Building2,
  Save,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

const DEFAULT_CORPORATE_INFO = {
  corporateBadge: 'Corporate Governance & Enterprise',
  corporateTitle: 'Corporate Information',
  corporateSubtitle: 'Agrivedam Foods Private Limited is committed to restoring pure, unadulterated Vedic nourishment across Indian households and institutions through direct farmer partnerships and pristine traditional processing.',
  corporateMetric1Title: '100% Native',
  corporateMetric1Desc: 'Pure Indian Gir Cow Breeds & Traditional Churning Units',
  corporateMetric2Title: 'NABL Tested',
  corporateMetric2Desc: 'Zero Pesticides, Preservatives or Synthetic Adulterants',
  corporateMetric3Title: '25,000+',
  corporateMetric3Desc: 'Families Nourished Across Pan-India Tier 1 & 2 Cities',
  corporateName: 'AGRIVEDAM FOODS PRIVATE LIMITED',
  corporateAddress: 'Agrivedam Natural Organic Farmhouse, Near Vedic Gram, Jaipur, Rajasthan - 302001, India',
  corporateCin: 'U01111RJ2024PTC091244',
  corporateFssai: '12224026000318 (Central & State Certified)',
  corporateGstin: '08AABCA1234F1Z8',
  corporateCategory: 'Agri-tech & Traditional Ayurvedic Nutrition',
  corporateB2bTag: 'Bulk & Corporate Gifting',
  corporateB2bTitle: 'Partner With Agrivedam for Enterprise Wellness',
  corporateB2bDesc: 'We supply authentic Bilona Ghee, cold-pressed oils, and festive gift hampers for corporate gifting, Ayurvedic clinics, and organic retail partners.',
  corporateB2bBtnText: 'Contact B2B Team',
};

const DOC_CATEGORIES = ['Statutory', 'Corporate', 'Compliance', 'Financial', 'Policy', 'Quality & Lab', 'Other'];
const DOC_STATUSES = [
  { value: 'published', label: 'Published (Visible on /corporate)' },
  { value: 'draft', label: 'Draft (Hidden from public)' },
  { value: 'private', label: 'Private / Internal Only' },
  { value: 'archived', label: 'Archived' },
];

function formatBytes(bytes) {
  const n = Number(bytes || 0);
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

function getCookie(name) {
  if (typeof document === 'undefined') return null;
  const v = `; ${document.cookie}`;
  const parts = v.split(`; ${name}=`);
  if (parts.length === 2) return parts.pop().split(';').shift();
  return null;
}

export default function AdminDocumentsPage() {
  const { isHead, canAccessModule, canPerformAction } = useAuth();
  const canViewDocs = isHead || canAccessModule('content');
  const canAddDocs = isHead || canPerformAction('content', 'add');
  const canEditDocs = isHead || canPerformAction('content', 'edit');

  const [documents, setDocuments] = useState([]);
  const [quota, setQuota] = useState({ maxFileSizeMB: 50, maxFileSizeBytes: 50 * 1024 * 1024, storageQuotaMB: 1024, storageQuotaBytes: 1024 * 1024 * 1024, usedBytes: 0, remainingBytes: 1024 * 1024 * 1024 });
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ text: '', type: '' });

  useEffect(() => {
    if (!feedback?.text) return;
    const t = setTimeout(() => setFeedback({ text: '', type: '' }), 5000);
    return () => clearTimeout(t);
  }, [feedback]);

  // Filters
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Multi-file Upload Queue
  const [uploadCategory, setUploadCategory] = useState('Statutory');
  const [uploadFY, setUploadFY] = useState('2025-26');
  const [uploadDocDate, setUploadDocDate] = useState(new Date().toISOString().split('T')[0]);
  const [uploadStatus, setUploadStatus] = useState('draft');
  const [uploadDescription, setUploadDescription] = useState('');
  const [queue, setQueue] = useState([]); // { id, file, title, progress, state: 'pending'|'uploading'|'done'|'error', error }

  // Edit / Replace / History / Preview Modals
  const [editingDoc, setEditingDoc] = useState(null);
  const [editForm, setEditForm] = useState({ title: '', description: '', category: 'Corporate', financialYear: '', documentDate: '', status: 'draft' });
  const [savingEdit, setSavingEdit] = useState(false);
  const [replaceTarget, setReplaceTarget] = useState(null);
  const [replaceProgress, setReplaceProgress] = useState(0);
  const [replaceNote, setReplaceNote] = useState('');
  const [replacing, setReplacing] = useState(false);
  const [historyDoc, setHistoryDoc] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [previewBlobUrl, setPreviewBlobUrl] = useState('');
  const [previewLoading, setPreviewLoading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Corporate Info (/corporate) Page Content Editor State
  const [corporateInfo, setCorporateInfo] = useState(DEFAULT_CORPORATE_INFO);
  const [savingCorporateInfo, setSavingCorporateInfo] = useState(false);
  const [corporateEditorOpen, setCorporateEditorOpen] = useState(true);

  const loadCorporateSettings = useCallback(async () => {
    try {
      const offerRes = await api.getOfferSettings();
      if (offerRes && offerRes.success && offerRes.settings) {
        const s = offerRes.settings;
        setCorporateInfo((prev) => ({
          corporateBadge: s.corporateBadge || prev.corporateBadge,
          corporateTitle: s.corporateTitle || prev.corporateTitle,
          corporateSubtitle: s.corporateSubtitle || prev.corporateSubtitle,
          corporateMetric1Title: s.corporateMetric1Title || prev.corporateMetric1Title,
          corporateMetric1Desc: s.corporateMetric1Desc || prev.corporateMetric1Desc,
          corporateMetric2Title: s.corporateMetric2Title || prev.corporateMetric2Title,
          corporateMetric2Desc: s.corporateMetric2Desc || prev.corporateMetric2Desc,
          corporateMetric3Title: s.corporateMetric3Title || prev.corporateMetric3Title,
          corporateMetric3Desc: s.corporateMetric3Desc || prev.corporateMetric3Desc,
          corporateName: s.corporateName || prev.corporateName,
          corporateAddress: s.corporateAddress || prev.corporateAddress,
          corporateCin: s.corporateCin || prev.corporateCin,
          corporateFssai: s.corporateFssai || prev.corporateFssai,
          corporateGstin: s.corporateGstin || prev.corporateGstin,
          corporateCategory: s.corporateCategory || prev.corporateCategory,
          corporateB2bTag: s.corporateB2bTag || prev.corporateB2bTag,
          corporateB2bTitle: s.corporateB2bTitle || prev.corporateB2bTitle,
          corporateB2bDesc: s.corporateB2bDesc || prev.corporateB2bDesc,
          corporateB2bBtnText: s.corporateB2bBtnText || prev.corporateB2bBtnText,
        }));
      }
    } catch (err) {
      console.error('Failed to load corporate info settings:', err);
    }
  }, []);

  const handleSaveCorporateInfo = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    try {
      setSavingCorporateInfo(true);
      const res = await api.updateOfferSettings(corporateInfo);
      if (res && res.success) {
        setFeedback({ text: 'Corporate Info page details updated live!', type: 'success' });
      } else {
        setFeedback({ text: res?.message || 'Failed to save Corporate Info settings.', type: 'error' });
      }
    } catch (err) {
      setFeedback({ text: 'Error saving Corporate Info settings.', type: 'error' });
    } finally {
      setSavingCorporateInfo(false);
    }
  };

  const loadDocuments = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.getAdminCompanyDocuments({
        search,
        category: categoryFilter,
        status: statusFilter,
      });
      if (res && res.success) {
        setDocuments(res.documents || []);
        if (res.quota) setQuota(res.quota);
      } else {
        setFeedback({ text: res?.message || 'Failed to load company documents.', type: 'error' });
      }
    } catch (err) {
      setFeedback({ text: 'Error fetching company documents.', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [search, categoryFilter, statusFilter]);

  useEffect(() => {
    if (!canViewDocs) {
      setLoading(false);
      return;
    }
    loadDocuments();
    loadCorporateSettings();
  }, [loadDocuments, loadCorporateSettings, canViewDocs]);

  const handleSelectFiles = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const newItems = files.map((file, idx) => {
      const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
      const tooLarge = file.size > quota.maxFileSizeBytes;
      const exceedsQuota = file.size > quota.remainingBytes;
      let errMsg = '';
      if (!isPdf) errMsg = 'Only PDF (.pdf) documents are allowed.';
      else if (tooLarge) errMsg = `Exceeds max size limit of ${quota.maxFileSizeMB} MB (${formatBytes(file.size)}).`;
      else if (exceedsQuota) errMsg = 'Insufficient storage quota remaining.';

      return {
        id: `${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
        file,
        title: file.name.replace(/\.pdf$/i, ''),
        progress: 0,
        state: errMsg ? 'error' : 'pending',
        error: errMsg,
      };
    });
    setQueue((prev) => [...prev, ...newItems]);
    e.target.value = '';
  };

  const uploadSingleQueueItem = async (item) => {
    setQueue((prev) => prev.map((q) => (q.id === item.id ? { ...q, state: 'uploading', error: '', progress: 2 } : q)));
    try {
      const res = await api.uploadCompanyDocumentChunked(
        item.file,
        {
          title: item.title.trim() || item.file.name,
          description: uploadDescription.trim(),
          category: uploadCategory,
          financialYear: uploadFY.trim(),
          documentDate: uploadDocDate,
          status: uploadStatus,
        },
        (pct) => {
          setQueue((prev) => prev.map((q) => (q.id === item.id ? { ...q, progress: pct } : q)));
        }
      );
      if (res && res.success) {
        setQueue((prev) => prev.map((q) => (q.id === item.id ? { ...q, state: 'done', progress: 100 } : q)));
        return true;
      }
      setQueue((prev) => prev.map((q) => (q.id === item.id ? { ...q, state: 'error', error: res?.message || 'Upload failed' } : q)));
      return false;
    } catch (err) {
      setQueue((prev) => prev.map((q) => (q.id === item.id ? { ...q, state: 'error', error: err.message || 'Network failure' } : q)));
      return false;
    }
  };

  const handleUploadAllPending = async () => {
    const pending = queue.filter((q) => q.state === 'pending');
    if (!pending.length) return;
    let successCount = 0;
    for (const item of pending) {
      const ok = await uploadSingleQueueItem(item);
      if (ok) successCount++;
    }
    if (successCount > 0) {
      setFeedback({ text: `Uploaded ${successCount} PDF document${successCount > 1 ? 's' : ''} cleanly!`, type: 'success' });
      loadDocuments();
    }
  };

  const handleOpenPreview = async (doc, download = false) => {
    try {
      setPreviewLoading(true);
      if (!download) setPreviewDoc(doc);
      const token = getCookie('agrivedam_admin_token') || getCookie('agrivedam_token');
      const res = await fetch(`${API_BASE}/documents/${encodeURIComponent(doc._id)}/file${download ? '?download=1' : ''}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) {
        throw new Error('Unable to stream protected PDF.');
      }
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      if (download) {
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = doc.fileName || `${doc.title}.pdf`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(blobUrl), 2000);
      } else {
        setPreviewBlobUrl(blobUrl);
      }
    } catch (err) {
      setFeedback({ text: err.message || 'Preview failed.', type: 'error' });
      setPreviewDoc(null);
    } finally {
      setPreviewLoading(false);
    }
  };

  const closePreview = () => {
    if (previewBlobUrl) URL.revokeObjectURL(previewBlobUrl);
    setPreviewBlobUrl('');
    setPreviewDoc(null);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingDoc) return;
    setSavingEdit(true);
    try {
      const res = await api.updateCompanyDocument(editingDoc._id, editForm);
      if (res && res.success) {
        setEditingDoc(null);
        setFeedback({ text: 'Document metadata & publication status updated!', type: 'success' });
        loadDocuments();
      } else {
        setFeedback({ text: res?.message || 'Update failed.', type: 'error' });
      }
    } finally {
      setSavingEdit(false);
    }
  };

  const handleReplaceFile = async (file) => {
    if (!replaceTarget || !file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setFeedback({ text: 'Only PDF files are accepted.', type: 'error' });
      return;
    }
    if (file.size > quota.maxFileSizeBytes) {
      setFeedback({ text: `File exceeds ${quota.maxFileSizeMB} MB max limit.`, type: 'error' });
      return;
    }
    setReplacing(true);
    setReplaceProgress(2);
    try {
      const res = await api.uploadCompanyDocumentChunked(
        file,
        { replaceDocId: replaceTarget._id, versionNote: replaceNote.trim() || `Replaced PDF (${file.name})` },
        (pct) => setReplaceProgress(pct)
      );
      if (res && res.success) {
        setReplaceTarget(null);
        setReplaceNote('');
        setFeedback({ text: res.message || 'Document replaced and previous version preserved!', type: 'success' });
        loadDocuments();
      } else {
        setFeedback({ text: res?.message || 'Replace failed.', type: 'error' });
      }
    } finally {
      setReplacing(false);
    }
  };

  const handleMove = async (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= documents.length) return;
    const copy = [...documents];
    const tmp = copy[idx];
    copy[idx] = copy[target];
    copy[target] = tmp;
    setDocuments(copy);
    await api.reorderCompanyDocuments(copy.map((d) => d._id));
  };

  const handleQuickArchiveToggle = async (doc) => {
    const nextStatus = doc.status === 'archived' ? 'draft' : 'archived';
    const res = await api.updateCompanyDocument(doc._id, { status: nextStatus });
    if (res && res.success) {
      setFeedback({ text: `Document marked as ${nextStatus}.`, type: 'success' });
      loadDocuments();
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await api.deleteCompanyDocument(deleteTarget._id);
      if (res && res.success) {
        setFeedback({ text: 'Document permanently deleted.', type: 'success' });
        loadDocuments();
      } else {
        setFeedback({ text: res?.message || 'Delete failed (Head role required).', type: 'error' });
      }
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  };

  const usagePct = quota.storageQuotaBytes > 0 ? Math.min(100, Math.round((quota.usedBytes / quota.storageQuotaBytes) * 100)) : 0;

  if (!canViewDocs) {
    return <ModuleAccessDenied moduleTitle="Company Documents Library" />;
  }

  return (
    <>
      <AdminHeader
        title="Company Documents Library"
        subtitle="Manage statutory, corporate, compliance, and audit PDFs with chunked uploads, versioning & Corporate Info visibility control"
      />

      <main className="p-3.5 sm:p-6 lg:p-8 space-y-6 max-w-[1550px] w-full mx-auto">
        <FeedbackBanner feedback={feedback} onClose={() => setFeedback({ text: '', type: '' })} />

        {/* Upload Limits & Quota Info Bar */}
        <div className="bg-white rounded-2xl border border-[#dfcbba] p-4 sm:p-5 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full bg-[#01422e] text-agri-gold text-[10px] font-bold uppercase tracking-wider">
                Protected PDF Vault
              </span>
              <span className="text-xs font-bold text-[#01422e]">
                Max File Size: {quota.maxFileSizeMB} MB per PDF • Allowed: .PDF only (Magic-byte &amp; security scanned)
              </span>
            </div>
            <p className="text-[11px] text-gray-500">
              Only explicitly <strong>Published</strong> documents appear on the public Corporate Info page (/corporate). Draft and Private files stay restricted.
            </p>
          </div>
          <div className="w-full lg:w-72 space-y-1.5">
            <div className="flex justify-between text-[11px] font-bold text-gray-700">
              <span>Storage Used: {formatBytes(quota.usedBytes)}</span>
              <span>Quota: {quota.storageQuotaMB} MB ({usagePct}%)</span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-gray-100 overflow-hidden border border-gray-200">
              <div
                className={`h-full transition-all ${usagePct > 85 ? 'bg-rose-600' : 'bg-[#01422e]'}`}
                style={{ width: `${usagePct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Corporate Info Page Content & Entity Details Controller */}
        <section className="bg-white rounded-3xl border border-[#dfcbba] p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-gray-100">
            <div>
              <h2 className="font-serif font-bold text-base sm:text-lg text-[#01422e] flex items-center gap-2">
                <Building2 className="w-5 h-5 text-agri-gold-dark" />
                <span>Corporate Info Page Controls (/corporate)</span>
              </h2>
              <p className="text-xs text-gray-500">
                Edit hero copy, entity compliance registration details, highlight metrics, and B2B banner displayed on the public Corporate Info page.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <a
                href="/corporate"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-2 rounded-xl border border-[#dfcbba] text-[#01422e] text-xs font-bold hover:bg-[#fcfbf9] flex items-center gap-1"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>View /corporate</span>
              </a>
              <button
                type="button"
                onClick={() => setCorporateEditorOpen((prev) => !prev)}
                className="px-3 py-2 rounded-xl bg-[#f5efe6] text-[#01422e] text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                {corporateEditorOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                <span>{corporateEditorOpen ? 'Collapse' : 'Expand Editor'}</span>
              </button>
            </div>
          </div>

          {corporateEditorOpen && (
            <form onSubmit={handleSaveCorporateInfo} className="space-y-5 text-xs">
              {/* Hero Section Fields */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Header Badge</label>
                  <input
                    type="text"
                    value={corporateInfo.corporateBadge}
                    onChange={(e) => setCorporateInfo((p) => ({ ...p, corporateBadge: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Main Page Heading</label>
                  <input
                    type="text"
                    value={corporateInfo.corporateTitle}
                    onChange={(e) => setCorporateInfo((p) => ({ ...p, corporateTitle: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 font-semibold"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block font-bold text-gray-700 mb-1">Hero Intro Description</label>
                  <textarea
                    rows={2}
                    value={corporateInfo.corporateSubtitle}
                    onChange={(e) => setCorporateInfo((p) => ({ ...p, corporateSubtitle: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300"
                  />
                </div>
              </div>

              {/* 3 Key Metrics */}
              <div className="pt-3 border-t border-gray-100 space-y-2.5">
                <p className="font-bold text-[#01422e] uppercase tracking-wider text-[11px]">Key Corporate Highlights (3 Cards)</p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {[1, 2, 3].map((num) => (
                    <div key={num} className="p-3 rounded-2xl bg-[#fcfbf9] border border-[#dfcbba]/70 space-y-2">
                      <input
                        type="text"
                        placeholder={`Card ${num} Title`}
                        value={corporateInfo[`corporateMetric${num}Title`]}
                        onChange={(e) => setCorporateInfo((p) => ({ ...p, [`corporateMetric${num}Title`]: e.target.value }))}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 font-bold bg-white"
                      />
                      <textarea
                        rows={2}
                        placeholder={`Card ${num} Subtitle`}
                        value={corporateInfo[`corporateMetric${num}Desc`]}
                        onChange={(e) => setCorporateInfo((p) => ({ ...p, [`corporateMetric${num}Desc`]: e.target.value }))}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Registered Entity Compliance Details */}
              <div className="pt-3 border-t border-gray-100 space-y-2.5">
                <p className="font-bold text-[#01422e] uppercase tracking-wider text-[11px]">Registered Entity &amp; Compliance Details</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Corporate Name</label>
                    <input
                      type="text"
                      value={corporateInfo.corporateName}
                      onChange={(e) => setCorporateInfo((p) => ({ ...p, corporateName: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-gray-300"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Enterprise Category</label>
                    <input
                      type="text"
                      value={corporateInfo.corporateCategory}
                      onChange={(e) => setCorporateInfo((p) => ({ ...p, corporateCategory: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-gray-300"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block font-bold text-gray-700 mb-1">Registered Office Address</label>
                    <input
                      type="text"
                      value={corporateInfo.corporateAddress}
                      onChange={(e) => setCorporateInfo((p) => ({ ...p, corporateAddress: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-gray-300"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Corporate Identification Number (CIN)</label>
                    <input
                      type="text"
                      value={corporateInfo.corporateCin}
                      onChange={(e) => setCorporateInfo((p) => ({ ...p, corporateCin: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">FSSAI License Number</label>
                    <input
                      type="text"
                      value={corporateInfo.corporateFssai}
                      onChange={(e) => setCorporateInfo((p) => ({ ...p, corporateFssai: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-gray-300"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">GSTIN Registration</label>
                    <input
                      type="text"
                      value={corporateInfo.corporateGstin}
                      onChange={(e) => setCorporateInfo((p) => ({ ...p, corporateGstin: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 font-mono uppercase"
                    />
                  </div>
                </div>
              </div>

              {/* B2B Banner */}
              <div className="pt-3 border-t border-gray-100 space-y-2.5">
                <p className="font-bold text-[#01422e] uppercase tracking-wider text-[11px]">B2B &amp; Institutional Partnership Banner</p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">B2B Tag</label>
                    <input
                      type="text"
                      value={corporateInfo.corporateB2bTag}
                      onChange={(e) => setCorporateInfo((p) => ({ ...p, corporateB2bTag: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-gray-300"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Banner Heading</label>
                    <input
                      type="text"
                      value={corporateInfo.corporateB2bTitle}
                      onChange={(e) => setCorporateInfo((p) => ({ ...p, corporateB2bTitle: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-gray-300"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Button Label</label>
                    <input
                      type="text"
                      value={corporateInfo.corporateB2bBtnText}
                      onChange={(e) => setCorporateInfo((p) => ({ ...p, corporateB2bBtnText: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-gray-300"
                    />
                  </div>
                  <div className="md:col-span-3">
                    <label className="block font-bold text-gray-700 mb-1">Banner Description</label>
                    <textarea
                      rows={2}
                      value={corporateInfo.corporateB2bDesc}
                      onChange={(e) => setCorporateInfo((p) => ({ ...p, corporateB2bDesc: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-gray-300"
                    />
                  </div>
                </div>
              </div>

              {canEditDocs && (
                <div className="flex justify-end pt-2 border-t border-gray-100">
                  <button
                    type="submit"
                    disabled={savingCorporateInfo}
                    className="px-5 py-2.5 rounded-xl bg-[#01422e] hover:bg-[#025a3f] text-agri-gold font-bold flex items-center gap-2 cursor-pointer disabled:opacity-50 shadow-xs"
                  >
                    <Save className="w-4 h-4" />
                    <span>{savingCorporateInfo ? 'Saving...' : 'Save Corporate Info'}</span>
                  </button>
                </div>
              )}
            </form>
          )}
        </section>

        {/* Multi-File Upload Panel */}
        <section className="bg-white rounded-3xl border border-[#dfcbba] p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-gray-100">
            <div>
              <h2 className="font-serif font-bold text-base sm:text-lg text-[#01422e] flex items-center gap-2">
                <Upload className="w-5 h-5 text-agri-gold-dark" />
                <span>Upload Documents + (Large Resumable Multi-PDF Queue)</span>
              </h2>
              <p className="text-xs text-gray-500">Chunked transfer automatically splits large PDFs up to {quota.maxFileSizeMB} MB with retry protection.</p>
            </div>
            {canAddDocs && (
              <div className="flex flex-col items-end gap-1">
                <label className="px-4 py-2.5 rounded-xl bg-[#01422e] hover:bg-[#025a3f] text-agri-gold text-xs font-bold cursor-pointer flex items-center gap-1.5 shadow-xs">
                  <Plus className="w-4 h-4" />
                  <span>Select PDF Files</span>
                  <input type="file" accept=".pdf,application/pdf" multiple onChange={handleSelectFiles} className="hidden" />
                </label>
                <span className="text-[10px] text-amber-800 font-medium">
                  <strong>Note:</strong> PDF (.pdf) format only, max {quota.maxFileSizeMB} MB per file.
                </span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
            <div>
              <label className="block font-bold text-gray-700 mb-1">Category</label>
              <select value={uploadCategory} onChange={(e) => setUploadCategory(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-[#fcfbf9]">
                {DOC_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block font-bold text-gray-700 mb-1">Financial Year</label>
              <input type="text" value={uploadFY} onChange={(e) => setUploadFY(e.target.value)} placeholder="e.g. 2025-26" className="w-full px-3 py-2 rounded-xl border border-gray-300" />
            </div>
            <div>
              <label className="block font-bold text-gray-700 mb-1">Document Date</label>
              <input type="date" value={uploadDocDate} onChange={(e) => setUploadDocDate(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-gray-300" />
            </div>
            <div>
              <label className="block font-bold text-gray-700 mb-1">Visibility / Status</label>
              <select value={uploadStatus} onChange={(e) => setUploadStatus(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-[#fcfbf9]">
                {DOC_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block font-bold text-gray-700 mb-1">Description (Optional)</label>
              <input type="text" value={uploadDescription} onChange={(e) => setUploadDescription(e.target.value)} placeholder="Short note about document" className="w-full px-3 py-2 rounded-xl border border-gray-300" />
            </div>
          </div>

          {queue.length > 0 && (
            <div className="space-y-2.5 pt-2 border-t border-gray-100">
              {queue.map((item) => (
                <div key={item.id} className="p-3 rounded-xl bg-[#fcfbf9] border border-[#dfcbba] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <input
                        type="text"
                        value={item.title}
                        onChange={(e) => setQueue((prev) => prev.map((q) => (q.id === item.id ? { ...q, title: e.target.value } : q)))}
                        disabled={item.state === 'uploading' || item.state === 'done'}
                        className="px-2.5 py-1 rounded-lg border border-gray-300 font-bold text-gray-900 bg-white w-full sm:w-64"
                      />
                      <span className="text-[11px] font-mono text-gray-500">{formatBytes(item.file.size)}</span>
                      {item.state === 'done' && (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-bold text-[11px]">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Uploaded
                        </span>
                      )}
                      {item.state === 'error' && (
                        <span className="inline-flex items-center gap-1 text-rose-700 font-bold text-[11px]">
                          <AlertCircle className="w-3.5 h-3.5" /> {item.error}
                        </span>
                      )}
                    </div>
                    {(item.state === 'uploading' || item.progress > 0) && (
                      <div className="w-full h-2 rounded-full bg-gray-200 overflow-hidden">
                        <div className="h-full bg-[#01422e] transition-all" style={{ width: `${item.progress}%` }} />
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {item.state === 'error' && item.file.size <= quota.maxFileSizeBytes && (
                      <button type="button" onClick={() => uploadSingleQueueItem(item)} className="px-3 py-1.5 rounded-lg bg-amber-100 text-amber-900 font-bold text-[11px] cursor-pointer flex items-center gap-1">
                        <RotateCcw className="w-3 h-3" /> Retry
                      </button>
                    )}
                    <button type="button" onClick={() => setQueue((prev) => prev.filter((q) => q.id !== item.id))} className="px-2.5 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-600 text-[11px] font-bold cursor-pointer">
                      Remove
                    </button>
                  </div>
                </div>
              ))}
              <div className="flex items-center justify-end gap-2">
                <button type="button" onClick={() => setQueue([])} className="px-3 py-2 rounded-xl border border-gray-300 text-xs font-bold text-gray-600 cursor-pointer">
                  Clear Queue
                </button>
                <button type="button" onClick={handleUploadAllPending} className="px-5 py-2 rounded-xl bg-agri-gold hover:bg-agri-gold-dark text-[#01422e] text-xs font-bold cursor-pointer shadow-xs">
                  Start Upload ({queue.filter((q) => q.state === 'pending').length})
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Admin Document Library */}
        <section className="bg-white rounded-3xl border border-[#dfcbba] overflow-hidden shadow-xs">
          <div className="p-4 sm:p-5 border-b border-gray-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <h3 className="font-serif font-bold text-base text-[#01422e]">Admin Document Library ({documents.length})</h3>
              <p className="text-xs text-gray-500">Preview, download, replace versions, reorder, archive, or inspect edit history.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <div className="relative">
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search title, FY, file..."
                  className="pl-8 pr-3 py-2 rounded-xl border border-gray-300 bg-[#fcfbf9]"
                />
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-gray-400" />
              </div>
              <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="px-3 py-2 rounded-xl border border-gray-300 bg-[#fcfbf9] font-semibold">
                <option value="all">All Categories</option>
                {DOC_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-2 rounded-xl border border-gray-300 bg-[#fcfbf9] font-semibold">
                <option value="all">All Statuses</option>
                {DOC_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.value.toUpperCase()}</option>)}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[920px] border-collapse">
              <thead className="bg-[#f5efe6] text-[#01422e] border-b border-[#dfcbba]">
                <tr>
                  <th className="py-3 px-4 font-bold">Order</th>
                  <th className="py-3 px-4 font-bold">Document Title</th>
                  <th className="py-3 px-4 font-bold">Category / FY</th>
                  <th className="py-3 px-4 font-bold">Size</th>
                  <th className="py-3 px-4 font-bold">Version</th>
                  <th className="py-3 px-4 font-bold">Status</th>
                  <th className="py-3 px-4 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {loading ? (
                  <tr><td colSpan={7} className="py-12 text-center text-gray-500">Loading document vault...</td></tr>
                ) : documents.length === 0 ? (
                  <tr><td colSpan={7} className="py-12 text-center text-gray-400">No company documents uploaded yet.</td></tr>
                ) : (
                  documents.map((doc, idx) => (
                    <tr key={doc._id} className="hover:bg-[#fcfbf9]">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1">
                          <button type="button" onClick={() => handleMove(idx, -1)} disabled={idx === 0} className="p-1 rounded border border-gray-200 disabled:opacity-30 cursor-pointer"><ArrowUp className="w-3 h-3" /></button>
                          <button type="button" onClick={() => handleMove(idx, 1)} disabled={idx === documents.length - 1} className="p-1 rounded border border-gray-200 disabled:opacity-30 cursor-pointer"><ArrowDown className="w-3 h-3" /></button>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-gray-900">{doc.title}</div>
                        <div className="text-[10px] text-gray-500 font-mono truncate max-w-xs">{doc.fileName}</div>
                        {doc.description && <div className="text-[11px] text-gray-500 mt-0.5 line-clamp-1">{doc.description}</div>}
                      </td>
                      <td className="py-3 px-4 font-semibold text-gray-700">
                        {doc.category} {doc.financialYear ? `/ ${doc.financialYear}` : ''}
                        <div className="text-[10px] text-gray-400 font-normal">
                          {doc.documentDate ? new Date(doc.documentDate).toLocaleDateString('en-IN') : '-'}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-gray-700">{formatBytes(doc.fileSizeBytes)}</td>
                      <td className="py-3 px-4 font-bold text-[#01422e]">v{doc.currentVersion || 1}</td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border uppercase ${
                          doc.status === 'published'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : doc.status === 'private'
                            ? 'bg-rose-50 text-rose-800 border-rose-200'
                            : doc.status === 'archived'
                            ? 'bg-gray-100 text-gray-600 border-gray-300'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}>
                          {doc.status === 'published' ? <Globe className="w-3 h-3" /> : doc.status === 'private' ? <Lock className="w-3 h-3" /> : <FileClock className="w-3 h-3" />}
                          <span>{doc.status}</span>
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button type="button" onClick={() => handleOpenPreview(doc, false)} className="p-1.5 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 cursor-pointer" title="Preview PDF"><Eye className="w-3.5 h-3.5" /></button>
                          <button type="button" onClick={() => handleOpenPreview(doc, true)} className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-pointer" title="Download PDF"><Download className="w-3.5 h-3.5" /></button>
                          {canEditDocs && (
                            <>
                              <button type="button" onClick={() => { setEditingDoc(doc); setEditForm({ title: doc.title || '', description: doc.description || '', category: doc.category || 'Corporate', financialYear: doc.financialYear || '', documentDate: doc.documentDate ? new Date(doc.documentDate).toISOString().split('T')[0] : '', status: doc.status || 'draft' }); }} className="p-1.5 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 cursor-pointer" title="Edit Metadata & Visibility"><Edit3 className="w-3.5 h-3.5" /></button>
                              <button type="button" onClick={() => { setReplaceTarget(doc); setReplaceProgress(0); setReplaceNote(''); }} className="p-1.5 rounded-lg bg-[#f5efe6] text-[#01422e] border border-[#dfcbba] cursor-pointer" title="Replace PDF (New Version)"><RefreshCw className="w-3.5 h-3.5" /></button>
                            </>
                          )}
                          <button type="button" onClick={() => setHistoryDoc(doc)} className="p-1.5 rounded-lg bg-gray-100 text-gray-700 border border-gray-200 cursor-pointer" title="Versions & Edit History"><History className="w-3.5 h-3.5" /></button>
                          {canEditDocs && (
                            <button type="button" onClick={() => handleQuickArchiveToggle(doc)} className="p-1.5 rounded-lg bg-gray-100 text-gray-700 border border-gray-200 cursor-pointer" title={doc.status === 'archived' ? 'Unarchive' : 'Archive'}><Archive className="w-3.5 h-3.5" /></button>
                          )}
                          {isHead && (
                            <button type="button" onClick={() => setDeleteTarget(doc)} className="p-1.5 rounded-lg bg-red-50 text-red-600 border border-red-200 cursor-pointer" title="Delete Permanently"><Trash2 className="w-3.5 h-3.5" /></button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Edit Metadata Modal */}
        {editingDoc && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <form onSubmit={handleSaveEdit} className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 border border-[#dfcbba] shadow-2xl text-xs">
              <div className="flex justify-between items-center pb-2 border-b border-gray-100">
                <h3 className="font-serif font-bold text-base text-[#01422e]">Edit Document Details</h3>
                <button type="button" onClick={() => setEditingDoc(null)} className="p-1 text-gray-500 cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <div>
                <label className="block font-bold mb-1">Title</label>
                <input type="text" value={editForm.title} onChange={(e) => setEditForm((p) => ({ ...p, title: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-gray-300" required />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">Category</label>
                  <select value={editForm.category} onChange={(e) => setEditForm((p) => ({ ...p, category: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-gray-300">
                    {DOC_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">Financial Year</label>
                  <input type="text" value={editForm.financialYear} onChange={(e) => setEditForm((p) => ({ ...p, financialYear: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-gray-300" />
                </div>
                <div>
                  <label className="block font-bold mb-1">Document Date</label>
                  <input type="date" value={editForm.documentDate} onChange={(e) => setEditForm((p) => ({ ...p, documentDate: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-gray-300" />
                </div>
                <div>
                  <label className="block font-bold mb-1">Status</label>
                  <select value={editForm.status} onChange={(e) => setEditForm((p) => ({ ...p, status: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-gray-300 font-bold">
                    {DOC_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-bold mb-1">Description</label>
                <textarea rows={2} value={editForm.description} onChange={(e) => setEditForm((p) => ({ ...p, description: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-gray-300" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setEditingDoc(null)} className="px-4 py-2 rounded-xl border border-gray-300 font-bold cursor-pointer">Cancel</button>
                <button type="submit" disabled={savingEdit} className="px-5 py-2 rounded-xl bg-[#01422e] text-agri-gold font-bold cursor-pointer">{savingEdit ? 'Saving...' : 'Save Changes'}</button>
              </div>
            </form>
          </div>
        )}

        {/* Replace File (New Version) Modal */}
        {replaceTarget && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 border border-[#dfcbba] shadow-2xl text-xs">
              <div className="flex justify-between items-center pb-2 border-b border-gray-100">
                <h3 className="font-serif font-bold text-base text-[#01422e]">Replace PDF (Creates v{(replaceTarget.currentVersion || 1) + 1})</h3>
                <button type="button" onClick={() => setReplaceTarget(null)} className="p-1 text-gray-500 cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <p className="text-gray-600">Document: <strong>{replaceTarget.title}</strong>. Previous versions remain preserved in Version History.</p>
              <div>
                <label className="block font-bold mb-1">Version Note</label>
                <input type="text" value={replaceNote} onChange={(e) => setReplaceNote(e.target.value)} placeholder="e.g. Updated signed annual return scan" className="w-full px-3 py-2 rounded-xl border border-gray-300" />
              </div>
              {replacing && (
                <div className="w-full h-2.5 rounded-full bg-gray-200 overflow-hidden">
                  <div className="h-full bg-[#01422e] transition-all" style={{ width: `${replaceProgress}%` }} />
                </div>
              )}
              <label className="block w-full py-3 px-4 rounded-xl border-2 border-dashed border-[#01422e] bg-[#fcfbf9] text-center font-bold text-[#01422e] cursor-pointer">
                <span>{replacing ? `Uploading ${replaceProgress}%...` : 'Choose Replacement PDF File'}</span>
                <input type="file" accept=".pdf,application/pdf" disabled={replacing} onChange={(e) => handleReplaceFile(e.target.files?.[0])} className="hidden" />
              </label>
              <p className="text-[10.5px] text-amber-800 font-medium">
                <strong>Note:</strong> PDF (.pdf) format only, max {quota.maxFileSizeMB} MB.
              </p>
            </div>
          </div>
        )}

        {/* Version & Edit History Modal */}
        {historyDoc && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden border border-[#dfcbba] shadow-2xl text-xs">
              <div className="bg-[#01422e] text-white px-5 py-3.5 flex justify-between items-center">
                <h3 className="font-serif font-bold text-base">Version &amp; Audit History: {historyDoc.title}</h3>
                <button type="button" onClick={() => setHistoryDoc(null)} className="p-1 text-white/80 cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <div className="p-5 overflow-y-auto space-y-5">
                <div>
                  <h4 className="font-bold text-[#01422e] mb-2">Document Versions ({(historyDoc.versions || []).length})</h4>
                  <div className="space-y-2">
                    {(historyDoc.versions || []).slice().reverse().map((v, i) => (
                      <div key={i} className="p-3 rounded-xl bg-[#fcfbf9] border border-[#dfcbba] flex items-center justify-between gap-2">
                        <div>
                          <div className="font-bold">v{v.version} — {v.fileName} ({formatBytes(v.fileSizeBytes)})</div>
                          <div className="text-[11px] text-gray-500">{v.note} • By {v.uploadedBy} on {new Date(v.uploadedAt).toLocaleString('en-IN')}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <h4 className="font-bold text-[#01422e] mb-2">Edit History ({(historyDoc.editHistory || []).length})</h4>
                  <div className="space-y-2">
                    {(historyDoc.editHistory || []).slice().reverse().map((h, i) => (
                      <div key={i} className="p-2.5 rounded-xl bg-gray-50 border border-gray-200 flex justify-between gap-2">
                        <span><strong>{h.action}</strong> — {h.details}</span>
                        <span className="text-[10px] text-gray-500 shrink-0">{h.actorName} • {new Date(h.timestamp).toLocaleString('en-IN')}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Inline PDF Preview Modal */}
        {previewDoc && (
          <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 sm:p-6">
            <div className="bg-white rounded-3xl max-w-5xl w-full h-[88vh] flex flex-col overflow-hidden border border-[#dfcbba] shadow-2xl">
              <div className="bg-[#01422e] text-white px-5 py-3 flex items-center justify-between">
                <span className="font-serif font-bold text-sm truncate">{previewDoc.title} ({previewDoc.status})</span>
                <button type="button" onClick={closePreview} className="px-3 py-1 rounded-lg bg-white/15 text-xs font-bold cursor-pointer">Close</button>
              </div>
              <div className="flex-1 bg-stone-100 flex items-center justify-center">
                {previewLoading ? (
                  <p className="text-xs font-bold text-gray-600">Decrypting &amp; loading PDF preview...</p>
                ) : previewBlobUrl ? (
                  <iframe src={previewBlobUrl} className="w-full h-full border-0" title={previewDoc.title} />
                ) : null}
              </div>
            </div>
          </div>
        )}

        <ConfirmModal
          isOpen={Boolean(deleteTarget)}
          title="Delete Company Document?"
          message={`Permanently delete "${deleteTarget?.title || ''}" and all stored PDF versions?`}
          confirmText="Delete Permanently"
          type="danger"
          loading={deleting}
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      </main>
    </>
  );
}
