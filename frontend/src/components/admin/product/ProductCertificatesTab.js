"use client";

import React, { useState } from 'react';
import {
  FileText,
  FlaskConical,
  Leaf,
  Loader2,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Upload,
  ExternalLink,
} from 'lucide-react';
import { api } from '../../../lib/api';

const ACCEPTED_TYPES = '.pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png';
const MAX_SIZE_BYTES = 15 * 1024 * 1024;

function formatBytes(bytes) {
  const n = Number(bytes) || 0;
  if (n <= 0) return '';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

function validateFileClient(file) {
  if (!file) return 'Please select a file.';
  const ext = String(file.name || '').split('.').pop()?.toLowerCase() || '';
  const mime = String(file.type || '').toLowerCase();
  const allowedExt = ['pdf', 'jpg', 'jpeg', 'png'];
  const allowedMime = ['application/pdf', 'image/jpeg', 'image/png'];
  if (!allowedExt.includes(ext) && !allowedMime.includes(mime)) {
    return 'Only PDF, JPG, and PNG files are allowed.';
  }
  if (file.size > MAX_SIZE_BYTES) {
    return `File exceeds 15 MB limit (${(file.size / (1024 * 1024)).toFixed(2)} MB).`;
  }
  return '';
}

function emptyLabReport() {
  return {
    documentUrl: '',
    fileName: '',
    fileType: '',
    sizeBytes: 0,
    uploadedAt: '',
  };
}

export default function ProductCertificatesTab({
  ingredientCertificates = [],
  setIngredientCertificates,
  labTestReport,
  setLabTestReport,
  onError,
}) {
  const [uploadingKey, setUploadingKey] = useState('');
  const [localMsg, setLocalMsg] = useState({ text: '', type: '' });

  const report = labTestReport || emptyLabReport();

  const flash = (text, type = 'success') => {
    setLocalMsg({ text, type });
    if (type === 'error' && typeof onError === 'function') {
      onError(text);
    }
  };

  const handleAddIngredient = () => {
    setIngredientCertificates((prev) => [
      ...(Array.isArray(prev) ? prev : []),
      {
        id: `ingcert_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        ingredientName: '',
        documentUrl: '',
        fileName: '',
        fileType: '',
        sizeBytes: 0,
        uploadedAt: '',
      },
    ]);
  };

  const handleRenameIngredient = (idx, ingredientName) => {
    setIngredientCertificates((prev) =>
      (Array.isArray(prev) ? prev : []).map((row, i) =>
        i === idx ? { ...row, ingredientName } : row
      )
    );
  };

  const handleUploadIngredientDoc = async (idx, file) => {
    const validationError = validateFileClient(file);
    if (validationError) {
      flash(validationError, 'error');
      return;
    }
    const key = `ing_${idx}`;
    setUploadingKey(key);
    setLocalMsg({ text: '', type: '' });
    try {
      const res = await api.uploadFile(file, { purpose: 'product_certificate' });
      if (!res?.success || !res?.url) {
        flash(res?.message || 'Failed to upload certificate.', 'error');
        return;
      }
      const docType = String(res.format || '').toLowerCase() === 'jpeg'
        ? 'jpg'
        : String(res.format || file.name.split('.').pop() || '').toLowerCase();
      setIngredientCertificates((prev) =>
        (Array.isArray(prev) ? prev : []).map((row, i) =>
          i === idx
            ? {
                ...row,
                documentUrl: res.url,
                fileName: file.name,
                fileType: docType === 'jpeg' ? 'jpg' : docType,
                sizeBytes: res.sizeBytes || file.size || 0,
                uploadedAt: new Date().toISOString(),
              }
            : row
        )
      );
      flash(`Uploaded "${file.name}". Remember to click Save / Publish Product to persist.`, 'success');
    } catch (err) {
      flash(err?.message || 'Upload error.', 'error');
    } finally {
      setUploadingKey('');
    }
  };

  const handleClearIngredientDoc = (idx) => {
    setIngredientCertificates((prev) =>
      (Array.isArray(prev) ? prev : []).map((row, i) =>
        i === idx
          ? { ...row, documentUrl: '', fileName: '', fileType: '', sizeBytes: 0, uploadedAt: '' }
          : row
      )
    );
  };

  const handleRemoveIngredientRow = (idx) => {
    setIngredientCertificates((prev) =>
      (Array.isArray(prev) ? prev : []).filter((_, i) => i !== idx)
    );
  };

  const handleUploadLabReport = async (file) => {
    const validationError = validateFileClient(file);
    if (validationError) {
      flash(validationError, 'error');
      return;
    }
    setUploadingKey('lab_report');
    setLocalMsg({ text: '', type: '' });
    try {
      const res = await api.uploadFile(file, { purpose: 'lab_report' });
      if (!res?.success || !res?.url) {
        flash(res?.message || 'Failed to upload Lab Test Report.', 'error');
        return;
      }
      const docType = String(res.format || '').toLowerCase() === 'jpeg'
        ? 'jpg'
        : String(res.format || file.name.split('.').pop() || '').toLowerCase();
      setLabTestReport({
        documentUrl: res.url,
        fileName: file.name,
        fileType: docType === 'jpeg' ? 'jpg' : docType,
        sizeBytes: res.sizeBytes || file.size || 0,
        uploadedAt: new Date().toISOString(),
      });
      flash(`Uploaded lab report "${file.name}". Remember to click Save / Publish Product to persist.`, 'success');
    } catch (err) {
      flash(err?.message || 'Upload error.', 'error');
    } finally {
      setUploadingKey('');
    }
  };

  const handleRemoveLabReport = () => {
    setLabTestReport(emptyLabReport());
  };

  const rows = Array.isArray(ingredientCertificates) ? ingredientCertificates : [];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="p-4 rounded-2xl bg-[#fbf8f4] border border-[#dfcbba] flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-[#01422e] flex-shrink-0 mt-0.5" />
        <div className="text-xs text-gray-700 space-y-1">
          <p className="font-bold text-[#01422e]">Certificates &amp; Lab Reports</p>
          <p>
            Upload separate <strong>PDF, JPG, or PNG</strong> files (max 15 MB each) for this product&apos;s
            ingredients and overall lab test report. Rows without an uploaded document are automatically hidden
            from customers.
          </p>
        </div>
      </div>

      {localMsg.text && (
        <div
          className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold border ${
            localMsg.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-700'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          {localMsg.text}
        </div>
      )}

      {/* Ingredient Certificates */}
      <div className="rounded-2xl border border-gray-200 bg-white overflow-hidden">
        <div className="p-4 bg-[#f5efe6]/60 border-b border-gray-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Leaf className="w-4 h-4 text-[#01422e]" />
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-[#01422e]">Ingredient Certificates</h3>
              <p className="text-[11px] text-gray-500">Add one row per ingredient with its own certificate file.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleAddIngredient}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#01422e] text-[#F5B91E] text-xs font-bold hover:bg-[#025a3f] transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Ingredient</span>
          </button>
        </div>

        <div className="p-4 space-y-3">
          {rows.length === 0 ? (
            <div className="py-6 text-center rounded-xl border border-dashed border-gray-300 bg-gray-50/70 text-xs text-gray-500">
              No ingredient certificates added yet. Click <strong>+ Add Ingredient</strong> to create a row.
            </div>
          ) : (
            rows.map((row, idx) => {
              const hasDoc = Boolean(row?.documentUrl);
              const isBusy = uploadingKey === `ing_${idx}`;
              return (
                <div
                  key={row.id || idx}
                  className="p-3.5 rounded-xl border border-[#dfcbba] bg-[#fcfbf9] space-y-2.5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                    <div className="flex-1 min-w-0">
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1">
                        Ingredient Name #{idx + 1}
                      </label>
                      <input
                        type="text"
                        value={row.ingredientName || ''}
                        onChange={(e) => handleRenameIngredient(idx, e.target.value)}
                        placeholder="e.g. Organic Whole Wheat, A2 Gir Cow Milk, Ragi..."
                        className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white text-xs font-semibold text-gray-900 focus:border-[#01422e] outline-none"
                      />
                    </div>

                    <div className="flex items-center gap-2 sm:pt-4 flex-shrink-0 flex-wrap">
                      <label
                        className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold border transition cursor-pointer ${
                          isBusy
                            ? 'bg-gray-100 border-gray-300 text-gray-500 cursor-wait'
                            : 'bg-[#01422e] border-[#01422e] text-[#F5B91E] hover:bg-[#025a3f]'
                        }`}
                      >
                        {isBusy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : hasDoc ? (
                          <RefreshCw className="w-3.5 h-3.5" />
                        ) : (
                          <Upload className="w-3.5 h-3.5" />
                        )}
                        <span>{isBusy ? 'Uploading...' : hasDoc ? 'Replace' : 'Upload Doc'}</span>
                        <input
                          type="file"
                          accept={ACCEPTED_TYPES}
                          disabled={isBusy}
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleUploadIngredientDoc(idx, f);
                            e.target.value = '';
                          }}
                        />
                      </label>

                      {hasDoc && (
                        <>
                          <a
                            href={row.documentUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg border border-[#01422e]/25 bg-white text-[#01422e] text-xs font-bold hover:bg-[#EEDCCD]/40"
                            title="Preview document"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>View</span>
                          </a>
                          <button
                            type="button"
                            onClick={() => handleClearIngredientDoc(idx)}
                            className="px-2.5 py-2 rounded-lg border border-amber-300 bg-amber-50 text-amber-800 text-xs font-bold hover:bg-amber-100 cursor-pointer"
                            title="Clear uploaded file"
                          >
                            Remove File
                          </button>
                        </>
                      )}

                      <button
                        type="button"
                        onClick={() => handleRemoveIngredientRow(idx)}
                        className="p-2 rounded-lg border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 cursor-pointer"
                        title="Delete ingredient row"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {hasDoc ? (
                    <div className="flex items-center gap-2 text-[11px] text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 rounded-lg">
                      <FileText className="w-3.5 h-3.5 flex-shrink-0" />
                      <span className="font-bold uppercase">{row.fileType || 'DOC'}</span>
                      <span className="truncate font-medium">{row.fileName || row.documentUrl}</span>
                      {row.sizeBytes > 0 && (
                        <span className="text-emerald-700/80 ml-auto flex-shrink-0">{formatBytes(row.sizeBytes)}</span>
                      )}
                    </div>
                  ) : (
                    <p className="text-[11px] text-amber-700">
                      No file uploaded yet — this row will stay hidden on the storefront until a certificate is uploaded.
                    </p>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Lab Test Report */}
      <div className="rounded-2xl border border-gray-200 bg-white overflow-hidden">
        <div className="p-4 bg-[#f5efe6]/60 border-b border-gray-200 flex items-center gap-2">
          <FlaskConical className="w-4 h-4 text-[#01422e]" />
          <div>
            <h3 className="text-xs sm:text-sm font-bold text-[#01422e]">Lab Test Report</h3>
            <p className="text-[11px] text-gray-500">Overall product lab test report (PDF, JPG, or PNG).</p>
          </div>
        </div>

        <div className="p-4 space-y-3">
          {report.documentUrl ? (
            <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-emerald-50 border border-emerald-200">
              <div className="flex items-center gap-2 min-w-0 text-xs text-emerald-900">
                <FileText className="w-4 h-4 flex-shrink-0 text-emerald-700" />
                <span className="font-bold uppercase px-1.5 py-0.5 rounded bg-emerald-200/70 text-[10px]">
                  {report.fileType || 'DOC'}
                </span>
                <span className="font-semibold truncate">{report.fileName || report.documentUrl}</span>
                {report.sizeBytes > 0 && (
                  <span className="text-emerald-700/80 flex-shrink-0">{formatBytes(report.sizeBytes)}</span>
                )}
              </div>

              <div className="flex items-center gap-2 flex-shrink-0">
                <a
                  href={report.documentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#01422e]/25 bg-white text-[#01422e] text-xs font-bold hover:bg-[#EEDCCD]/40"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>View</span>
                </a>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#01422e] text-[#F5B91E] text-xs font-bold hover:bg-[#025a3f] cursor-pointer">
                  {uploadingKey === 'lab_report' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="w-3.5 h-3.5" />
                  )}
                  <span>{uploadingKey === 'lab_report' ? 'Uploading...' : 'Replace'}</span>
                  <input
                    type="file"
                    accept={ACCEPTED_TYPES}
                    disabled={uploadingKey === 'lab_report'}
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUploadLabReport(f);
                      e.target.value = '';
                    }}
                  />
                </label>
                <button
                  type="button"
                  onClick={handleRemoveLabReport}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 text-red-600 text-xs font-bold hover:bg-red-100 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-dashed border-[#01422e]/30 bg-[#fbf8f4]">
              <div className="text-xs text-gray-600">
                <p className="font-bold text-[#01422e]">No lab test report uploaded</p>
                <p className="text-[11px] text-gray-500">Upload a PDF, JPG, or PNG report (max 15 MB).</p>
              </div>
              <label className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#01422e] text-[#F5B91E] text-xs font-bold hover:bg-[#025a3f] transition cursor-pointer whitespace-nowrap">
                {uploadingKey === 'lab_report' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Upload className="w-3.5 h-3.5" />
                )}
                <span>{uploadingKey === 'lab_report' ? 'Uploading...' : 'Upload Lab Report'}</span>
                <input
                  type="file"
                  accept={ACCEPTED_TYPES}
                  disabled={uploadingKey === 'lab_report'}
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleUploadLabReport(f);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
