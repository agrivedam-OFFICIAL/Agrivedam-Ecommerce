'use client';

import React, { useState, useEffect } from 'react';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import { api, API_BASE } from '../../lib/api';
import { Building2, Award, Users, ArrowRight, FileText, Eye, Download, Calendar } from 'lucide-react';
import Link from 'next/link';

function formatDocSize(bytes) {
  const n = Number(bytes || 0);
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

export default function CorporatePage() {
  const [documents, setDocuments] = useState([]);
  const [docsLoading, setDocsLoading] = useState(true);
  const [corporateInfoPdf, setCorporateInfoPdf] = useState(null);
  const [corporatePdfLoading, setCorporatePdfLoading] = useState(true);
  const [downloadNotice, setDownloadNotice] = useState('');
  const [catFilter, setCatFilter] = useState('all');

  useEffect(() => {
    async function loadCorporatePageData() {
      try {
        setDocsLoading(true);
        setCorporatePdfLoading(true);
        const [docsRes, aboutRes] = await Promise.all([
          api.getPublicCompanyDocuments().catch(() => null),
          api.getAboutContent().catch(() => null),
        ]);
        if (docsRes && docsRes.success && Array.isArray(docsRes.documents)) {
          setDocuments(docsRes.documents);
        }
        if (aboutRes && aboutRes.success && aboutRes.content?.corporateInfoPdf?.url) {
          setCorporateInfoPdf(aboutRes.content.corporateInfoPdf);
        } else {
          setCorporateInfoPdf(null);
        }
      } catch (err) {
        console.error('Error loading corporate page data:', err);
      } finally {
        setDocsLoading(false);
        setCorporatePdfLoading(false);
      }
    }
    loadCorporatePageData();
  }, []);

  const categories = Array.from(new Set(documents.map((d) => d.category).filter(Boolean)));
  const visibleDocs = catFilter === 'all' ? documents : documents.filter((d) => d.category === catFilter);

  return (
    <>
      <Navbar />

      <main className="bg-[#fdfbf9] dark:bg-[#0c1410] min-h-screen py-10 sm:py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          
          {/* Header */}
          <div className="text-center max-w-3xl mx-auto space-y-4">
            <span className="inline-block text-xs font-bold text-[#01422e] uppercase tracking-widest bg-agri-gold/25 px-4 py-1.5 rounded-full border border-agri-gold/30">
              Corporate Governance & Enterprise
            </span>
            <h1 className="font-serif text-3xl sm:text-5xl font-bold text-[#01422e] dark:text-emerald-300">
              Corporate Information
            </h1>
            <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
              Agrivedam Foods Private Limited is committed to restoring pure, unadulterated Vedic nourishment across Indian households and institutions through direct farmer partnerships and pristine traditional processing.
            </p>
            <div className="pt-2 flex flex-col items-center gap-2">
              {corporateInfoPdf?.url ? (
                <a
                  href={`${API_BASE}/about/corporate-pdf/download`}
                  className="inline-flex items-center gap-2.5 px-6 py-3 rounded-xl bg-[#01422e] hover:bg-[#025a3f] text-agri-gold text-xs sm:text-sm font-bold shadow-md hover:shadow-lg transition cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Info</span>
                </a>
              ) : (
                <button
                  type="button"
                  disabled={corporatePdfLoading}
                  onClick={() => setDownloadNotice('Corporate information PDF has not been uploaded yet by Admin.')}
                  className="inline-flex items-center gap-2.5 px-6 py-3 rounded-xl bg-[#01422e]/90 hover:bg-[#01422e] text-agri-gold text-xs sm:text-sm font-bold shadow-sm transition cursor-pointer disabled:opacity-60"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Info</span>
                </button>
              )}
              {corporateInfoPdf?.url ? (
                <p className="text-[11px] text-gray-500 dark:text-gray-400">
                  {corporateInfoPdf.fileName || 'Corporate Information PDF'}
                  {corporateInfoPdf.sizeBytes ? ` (${formatDocSize(corporateInfoPdf.sizeBytes)})` : ''}
                </p>
              ) : downloadNotice ? (
                <p className="text-xs font-medium text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 px-3 py-1.5 rounded-lg border border-amber-200 dark:border-amber-800">
                  {downloadNotice}
                </p>
              ) : null}
            </div>
          </div>

          {/* Key Corporate Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="bg-white dark:bg-[#121c17] rounded-3xl border border-[#dfcbba] dark:border-emerald-950 p-6 text-center space-y-2 shadow-xs">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-50 text-agri-gold-dark flex items-center justify-center border border-amber-200">
                <Building2 className="w-6 h-6" />
              </div>
              <h3 className="font-serif text-2xl font-bold text-[#01422e] dark:text-emerald-300">100% Native</h3>
              <p className="text-xs text-gray-600 dark:text-gray-300">Pure Indian Gir Cow Breeds & Traditional Churning Units</p>
            </div>

            <div className="bg-white dark:bg-[#121c17] rounded-3xl border border-[#dfcbba] dark:border-emerald-950 p-6 text-center space-y-2 shadow-xs">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-50 text-agri-gold-dark flex items-center justify-center border border-amber-200">
                <Award className="w-6 h-6" />
              </div>
              <h3 className="font-serif text-2xl font-bold text-[#01422e] dark:text-emerald-300">NABL Tested</h3>
              <p className="text-xs text-gray-600 dark:text-gray-300">Zero Pesticides, Preservatives or Synthetic Adulterants</p>
            </div>

            <div className="bg-white dark:bg-[#121c17] rounded-3xl border border-[#dfcbba] dark:border-emerald-950 p-6 text-center space-y-2 shadow-xs">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-50 text-agri-gold-dark flex items-center justify-center border border-amber-200">
                <Users className="w-6 h-6" />
              </div>
              <h3 className="font-serif text-2xl font-bold text-[#01422e] dark:text-emerald-300">25,000+</h3>
              <p className="text-xs text-gray-600 dark:text-gray-300">Families Nourished Across Pan-India Tier 1 & 2 Cities</p>
            </div>
          </div>

          {/* Company Details & Compliance */}
          <div className="bg-white dark:bg-[#121c17] rounded-3xl border border-[#dfcbba] dark:border-emerald-950 p-8 sm:p-12 shadow-xs space-y-6">
            <h2 className="font-serif text-2xl font-bold text-[#01422e] dark:text-emerald-300 border-b border-gray-100 dark:border-emerald-950 pb-4">
              Registered Entity Details
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs sm:text-sm">
              <div className="space-y-1">
                <span className="font-bold text-gray-900 dark:text-white block">Corporate Name:</span>
                <p className="text-gray-600 dark:text-gray-300">AGRIVEDAM FOODS PRIVATE LIMITED</p>
              </div>

              <div className="space-y-1">
                <span className="font-bold text-gray-900 dark:text-white block">Registered Office:</span>
                <p className="text-gray-600 dark:text-gray-300">Agrivedam Natural Organic Farmhouse, Near Vedic Gram, Jaipur, Rajasthan - 302001, India</p>
              </div>

              <div className="space-y-1">
                <span className="font-bold text-gray-900 dark:text-white block">Corporate Identification Number (CIN):</span>
                <p className="text-gray-600 dark:text-gray-300">U01111RJ2024PTC091244</p>
              </div>

              <div className="space-y-1">
                <span className="font-bold text-gray-900 dark:text-white block">FSSAI License Number:</span>
                <p className="text-gray-600 dark:text-gray-300">12224026000318 (Central & State Certified)</p>
              </div>

              <div className="space-y-1">
                <span className="font-bold text-gray-900 dark:text-white block">GSTIN Registration:</span>
                <p className="text-gray-600 dark:text-gray-300">08AABCA1234F1Z8</p>
              </div>

              <div className="space-y-1">
                <span className="font-bold text-gray-900 dark:text-white block">Enterprise Category:</span>
                <p className="text-gray-600 dark:text-gray-300">Agri-tech & Traditional Ayurvedic Nutrition</p>
              </div>
            </div>
          </div>

          {/* Public Company Documents & Statutory Disclosures (ONLY Explicitly Published PDFs) */}
          <div className="bg-white dark:bg-[#121c17] rounded-3xl border border-[#dfcbba] dark:border-emerald-950 p-6 sm:p-10 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 dark:border-emerald-950 pb-4">
              <div>
                <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#01422e] dark:text-emerald-300 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-agri-gold-dark" />
                  <span>Published Company Documents &amp; Disclosures</span>
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  Official statutory filings, certificates, and corporate disclosures published for stakeholder transparency.
                </p>
              </div>
              {categories.length > 0 && (
                <select
                  value={catFilter}
                  onChange={(e) => setCatFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-[#dfcbba] bg-[#fcfbf9] dark:bg-[#18261f] text-xs font-bold text-[#01422e] dark:text-emerald-300"
                >
                  <option value="all">All Categories ({documents.length})</option>
                  {categories.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              )}
            </div>

            {docsLoading ? (
              <p className="text-xs text-gray-500 py-4">Loading official disclosures...</p>
            ) : visibleDocs.length === 0 ? (
              <p className="text-xs text-gray-500 py-4">
                No public corporate documents are currently published for download.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {visibleDocs.map((doc) => (
                  <div
                    key={doc._id}
                    className="p-4 rounded-2xl bg-[#fcfbf9] dark:bg-[#18261f] border border-[#dfcbba] dark:border-emerald-900 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-agri-gold/25 text-[#01422e] dark:text-agri-gold text-[10px] font-bold uppercase">
                          {doc.category}{doc.financialYear ? ` • FY ${doc.financialYear}` : ''}
                        </span>
                        <span className="text-[10px] font-mono text-gray-500">{formatDocSize(doc.fileSizeBytes)}</span>
                      </div>
                      <h3 className="font-serif font-bold text-base text-[#01422e] dark:text-emerald-200">{doc.title}</h3>
                      {doc.description && (
                        <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">{doc.description}</p>
                      )}
                      {doc.documentDate && (
                        <p className="text-[10px] text-gray-500 flex items-center gap-1 pt-0.5">
                          <Calendar className="w-3 h-3" />
                          <span>Dated {new Date(doc.documentDate).toLocaleDateString('en-IN', { dateStyle: 'medium' })} • v{doc.currentVersion || 1}</span>
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-gray-200/70 dark:border-emerald-900">
                      <a
                        href={`${API_BASE}/documents/public/${encodeURIComponent(doc._id)}/file`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 py-2 px-3 rounded-xl bg-white dark:bg-[#0c1410] border border-[#dfcbba] dark:border-emerald-900 text-[#01422e] dark:text-emerald-300 text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-gray-50 transition"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Preview PDF</span>
                      </a>
                      <a
                        href={`${API_BASE}/documents/public/${encodeURIComponent(doc._id)}/file?download=1`}
                        className="flex-1 py-2 px-3 rounded-xl bg-[#01422e] hover:bg-[#025a3f] text-agri-gold text-xs font-bold flex items-center justify-center gap-1.5 transition"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download</span>
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* B2B & Institutional Enquiries Banner */}
          <div className="bg-gradient-to-br from-[#01422e] to-[#022c1f] rounded-3xl p-8 sm:p-12 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-md">
            <div className="space-y-2 text-center md:text-left">
              <span className="text-xs font-bold text-agri-gold uppercase tracking-widest">
                Bulk & Corporate Gifting
              </span>
              <h3 className="font-serif text-2xl sm:text-3xl font-bold">
                Partner With Agrivedam for Enterprise Wellness
              </h3>
              <p className="text-xs sm:text-sm text-gray-200 max-w-xl">
                We supply authentic Bilona Ghee, cold-pressed oils, and festive gift hampers for corporate gifting, Ayurvedic clinics, and organic retail partners.
              </p>
            </div>

            <Link
              href="/contact"
              className="px-8 py-3.5 bg-agri-gold hover:bg-agri-gold-dark text-[#01422e] text-xs sm:text-sm font-bold rounded-xl transition flex items-center gap-2 flex-shrink-0 cursor-pointer shadow-sm"
            >
              <span>Contact B2B Team</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

        </div>
      </main>

      <Footer />
    </>
  );
}
