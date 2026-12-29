"use client";

import React, { useEffect, useState } from 'react';
import {
  ChevronRight,
  Download,
  ExternalLink,
  FileText,
  FlaskConical,
  Leaf,
  Sparkles,
  Sprout,
  Wheat,
  X,
} from 'lucide-react';

const INGREDIENT_ICONS = [Wheat, Leaf, Sprout, Wheat];

function isSafeDocUrl(rawUrl) {
  const s = String(rawUrl || '').trim();
  if (!s) return false;
  if (s.startsWith('/uploads/') || s.startsWith('/')) return true;
  try {
    const parsed = new URL(s);
    return ['https:', 'http:'].includes(parsed.protocol);
  } catch {
    return false;
  }
}

function getUploadedIngredients(product) {
  const list = Array.isArray(product?.ingredientCertificates)
    ? product.ingredientCertificates
    : [];
  return list.filter((row) => isSafeDocUrl(row?.documentUrl));
}

function getLabReport(product) {
  const rep = product?.labTestReport;
  if (!rep || !isSafeDocUrl(rep.documentUrl)) return null;
  return rep;
}

export function hasProductCertificates(product) {
  return getUploadedIngredients(product).length > 0 || Boolean(getLabReport(product));
}

function isPdfDoc(doc) {
  const t = String(doc?.fileType || '').toLowerCase();
  if (t === 'pdf') return true;
  return String(doc?.documentUrl || '').split('?')[0].toLowerCase().endsWith('.pdf');
}

export function ViewCertificatesButton({ className = '' }) {
  const handleScroll = () => {
    const el = document.getElementById('certificates-lab-reports');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <button
      type="button"
      onClick={handleScroll}
      className={`w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#01422E] hover:bg-[#025a3f] text-[#F5B91E] font-bold text-sm shadow-sm transition active:scale-[0.99] cursor-pointer ${className}`}
    >
      <FileText className="w-4 h-4 text-[#F5B91E] flex-shrink-0" />
      <span>View Certificates</span>
      <ChevronRight className="w-4 h-4 text-[#F5B91E] flex-shrink-0" />
    </button>
  );
}

export default function ProductCertificatesSection({ product }) {
  const [activeDoc, setActiveDoc] = useState(null);

  const ingredientDocs = getUploadedIngredients(product);
  const labReport = getLabReport(product);

  useEffect(() => {
    if (!activeDoc) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setActiveDoc(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeDoc]);

  // Automatically hide entire section when no documents are uploaded for this product
  if (ingredientDocs.length === 0 && !labReport) return null;

  const productImg =
    product?.primaryImage?.url ||
    (Array.isArray(product?.images) && product.images[0]) ||
    product?.image ||
    '';

  const openViewer = (title, doc) => {
    setActiveDoc({
      title,
      documentUrl: doc.documentUrl,
      fileName: doc.fileName || title,
      isPdf: isPdfDoc(doc),
    });
  };

  return (
    <section
      id="certificates-lab-reports"
      aria-labelledby="certificates-section-heading"
      className="max-w-[1600px] mx-auto px-3 sm:px-6 lg:px-8 xl:px-12 py-6 sm:py-10 scroll-mt-24"
    >
      <div className="max-w-2xl mx-auto rounded-3xl overflow-hidden bg-white dark:bg-[#121c17] border border-[#dfcbba] dark:border-emerald-950 shadow-sm">
        {/* Top Product Banner Image */}
        {productImg && (
          <div className="relative w-full aspect-[16/9] sm:aspect-[2/1] bg-[#f5efe6] dark:bg-[#0c1410] overflow-hidden">
            <img
              src={productImg}
              alt={product?.name || 'Product'}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover"
            />
            {product?.name && (
              <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#01422E]/95 text-[#F5B91E] text-[10px] sm:text-xs font-bold uppercase tracking-wider shadow">
                <Sparkles className="w-3 h-3 text-[#F5B91E]" />
                <span className="line-clamp-1">{product.name}</span>
              </span>
            )}
          </div>
        )}

        <div className="p-4 sm:p-6">
          <h2
            id="certificates-section-heading"
            className="font-heading font-bold text-xl sm:text-2xl text-[#01422E] dark:text-[#EEDCCD] mb-3 sm:mb-4"
          >
            {product?.name || 'Certificates & Lab Reports'}
          </h2>

          {/* Ingredient Certificate Rows */}
          {ingredientDocs.length > 0 && (
            <ul className="divide-y divide-[#01422E]/10 dark:divide-emerald-950">
              {ingredientDocs.map((row, idx) => {
                const IconComp = INGREDIENT_ICONS[idx % INGREDIENT_ICONS.length];
                const label = row.ingredientName || row.fileName || `Ingredient ${idx + 1}`;
                return (
                  <li
                    key={row.id || idx}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-8 h-8 rounded-lg bg-[#f5efe6] dark:bg-[#0c1410] text-[#01422E] dark:text-emerald-400 flex items-center justify-center flex-shrink-0">
                        <IconComp className="w-4 h-4" strokeWidth={1.8} />
                      </span>
                      <span className="text-sm sm:text-[15px] font-semibold text-gray-900 dark:text-gray-100 truncate">
                        {label}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => openViewer(`${label} — Certificate`, row)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#01422E] hover:bg-[#025a3f] text-[#F5B91E] text-xs font-bold whitespace-nowrap flex-shrink-0 shadow-xs transition active:scale-95 cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5 text-[#F5B91E]" />
                      <span>View Certificate</span>
                      <ChevronRight className="w-3.5 h-3.5 text-[#F5B91E]" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {/* Lab Test Report Row */}
          {labReport && (
            <div
              className={`${
                ingredientDocs.length > 0
                  ? 'mt-2 pt-3 border-t-2 border-[#01422E]/20 dark:border-emerald-800'
                  : ''
              } flex items-center justify-between gap-3 py-2`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-lg border border-[#01422E]/25 bg-[#f5efe6]/70 dark:bg-[#0c1410] text-[#01422E] dark:text-emerald-400 flex items-center justify-center flex-shrink-0">
                  <FlaskConical className="w-4.5 h-4.5" strokeWidth={1.8} />
                </span>
                <span className="text-sm sm:text-[15px] font-bold text-[#01422E] dark:text-[#EEDCCD] truncate">
                  Lab Test Report
                </span>
              </div>

              <button
                type="button"
                onClick={() => openViewer(`${product?.name || 'Product'} — Lab Test Report`, labReport)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#01422E] hover:bg-[#025a3f] text-[#F5B91E] text-xs font-bold whitespace-nowrap flex-shrink-0 shadow-xs transition active:scale-95 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-[#F5B91E]" />
                <span>View Report</span>
                <ChevronRight className="w-3.5 h-3.5 text-[#F5B91E]" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Document Preview Modal (PDF, JPG, PNG) */}
      {activeDoc && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeDoc.title}
          className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-6"
          onClick={() => setActiveDoc(null)}
        >
          <div
            className="bg-white dark:bg-[#121c17] rounded-2xl border border-[#dfcbba] dark:border-emerald-950 shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 bg-[#01422E] text-white flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-heading font-bold text-sm sm:text-base text-[#F5B91E] truncate">
                  {activeDoc.title}
                </h3>
                <p className="text-[11px] text-white/75 truncate">{activeDoc.fileName}</p>
              </div>

              <div className="flex items-center gap-2 flex-shrink-0">
                <a
                  href={activeDoc.documentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-bold"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Open</span>
                </a>
                <a
                  href={activeDoc.documentUrl}
                  download={activeDoc.fileName}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#F5B91E] text-[#01422E] text-xs font-bold hover:brightness-105"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Download</span>
                </a>
                <button
                  type="button"
                  onClick={() => setActiveDoc(null)}
                  aria-label="Close document viewer"
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 bg-stone-100 dark:bg-[#0c1410] overflow-auto flex items-center justify-center p-2 sm:p-4 min-h-[60vh]">
              {activeDoc.isPdf ? (
                <iframe
                  src={activeDoc.documentUrl}
                  title={activeDoc.title}
                  className="w-full h-[72vh] rounded-lg border border-gray-200 bg-white"
                />
              ) : (
                <img
                  src={activeDoc.documentUrl}
                  alt={activeDoc.title}
                  className="max-w-full max-h-[74vh] object-contain rounded-lg shadow bg-white"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
