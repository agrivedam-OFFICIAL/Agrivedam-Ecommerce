'use client';

import React, { useState, useEffect } from 'react';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import { api, API_BASE } from '../../lib/api';
import { Building2, Award, Users, ArrowRight, FileText, Eye, Download, Calendar, ShieldCheck, MapPin, BadgeCheck } from 'lucide-react';
import Link from 'next/link';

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
  const [corporateInfo, setCorporateInfo] = useState(DEFAULT_CORPORATE_INFO);
  const [downloadNotice, setDownloadNotice] = useState('');
  const [catFilter, setCatFilter] = useState('all');

  useEffect(() => {
    async function loadCorporatePageData() {
      try {
        setDocsLoading(true);
        setCorporatePdfLoading(true);
        const [docsRes, aboutRes, offerRes] = await Promise.all([
          api.getPublicCompanyDocuments().catch(() => null),
          api.getAboutContent().catch(() => null),
          api.getOfferSettings().catch(() => null),
        ]);
        if (docsRes && docsRes.success && Array.isArray(docsRes.documents)) {
          setDocuments(docsRes.documents);
        }
        if (aboutRes && aboutRes.success && aboutRes.content?.corporateInfoPdf?.url) {
          setCorporateInfoPdf(aboutRes.content.corporateInfoPdf);
        } else {
          setCorporateInfoPdf(null);
        }
        if (offerRes && offerRes.success && offerRes.settings) {
          const s = offerRes.settings;
          setCorporateInfo((prev) => ({
            corporateBadge: s.corporateBadge !== undefined && s.corporateBadge !== null ? s.corporateBadge : prev.corporateBadge,
            corporateTitle: s.corporateTitle !== undefined && s.corporateTitle !== null ? s.corporateTitle : prev.corporateTitle,
            corporateSubtitle: s.corporateSubtitle !== undefined && s.corporateSubtitle !== null ? s.corporateSubtitle : prev.corporateSubtitle,
            corporateMetric1Title: s.corporateMetric1Title !== undefined && s.corporateMetric1Title !== null ? s.corporateMetric1Title : prev.corporateMetric1Title,
            corporateMetric1Desc: s.corporateMetric1Desc !== undefined && s.corporateMetric1Desc !== null ? s.corporateMetric1Desc : prev.corporateMetric1Desc,
            corporateMetric2Title: s.corporateMetric2Title !== undefined && s.corporateMetric2Title !== null ? s.corporateMetric2Title : prev.corporateMetric2Title,
            corporateMetric2Desc: s.corporateMetric2Desc !== undefined && s.corporateMetric2Desc !== null ? s.corporateMetric2Desc : prev.corporateMetric2Desc,
            corporateMetric3Title: s.corporateMetric3Title !== undefined && s.corporateMetric3Title !== null ? s.corporateMetric3Title : prev.corporateMetric3Title,
            corporateMetric3Desc: s.corporateMetric3Desc !== undefined && s.corporateMetric3Desc !== null ? s.corporateMetric3Desc : prev.corporateMetric3Desc,
            corporateName: s.corporateName !== undefined && s.corporateName !== null ? s.corporateName : prev.corporateName,
            corporateAddress: s.corporateAddress !== undefined && s.corporateAddress !== null ? s.corporateAddress : prev.corporateAddress,
            corporateCin: s.corporateCin !== undefined && s.corporateCin !== null ? s.corporateCin : prev.corporateCin,
            corporateFssai: s.corporateFssai !== undefined && s.corporateFssai !== null ? s.corporateFssai : prev.corporateFssai,
            corporateGstin: s.corporateGstin !== undefined && s.corporateGstin !== null ? s.corporateGstin : prev.corporateGstin,
            corporateCategory: s.corporateCategory !== undefined && s.corporateCategory !== null ? s.corporateCategory : prev.corporateCategory,
            corporateB2bTag: s.corporateB2bTag !== undefined && s.corporateB2bTag !== null ? s.corporateB2bTag : prev.corporateB2bTag,
            corporateB2bTitle: s.corporateB2bTitle !== undefined && s.corporateB2bTitle !== null ? s.corporateB2bTitle : prev.corporateB2bTitle,
            corporateB2bDesc: s.corporateB2bDesc !== undefined && s.corporateB2bDesc !== null ? s.corporateB2bDesc : prev.corporateB2bDesc,
            corporateB2bBtnText: s.corporateB2bBtnText !== undefined && s.corporateB2bBtnText !== null ? s.corporateB2bBtnText : prev.corporateB2bBtnText,
          }));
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

  const entityFields = [
    { label: 'Corporate Name', value: corporateInfo.corporateName },
    { label: 'Registered Office', value: corporateInfo.corporateAddress },
    { label: 'Corporate Identification Number (CIN)', value: corporateInfo.corporateCin },
    { label: 'FSSAI License Number', value: corporateInfo.corporateFssai },
    { label: 'GSTIN Registration', value: corporateInfo.corporateGstin },
    { label: 'Enterprise Category', value: corporateInfo.corporateCategory },
  ];

  return (
    <>
      <Navbar />

      <main className="bg-[#fdfbf9] dark:bg-[#0c1410] min-h-screen pb-14">
        {/* Elevated Hero Section */}
        <section className="bg-gradient-to-br from-[#01422e] via-[#013928] to-[#01281c] text-white py-10 sm:py-14 border-b border-[#dfcbba]/30 relative overflow-hidden">
          <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#ecac10]/10 blur-3xl pointer-events-none" />
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-4 relative z-10">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-agri-gold uppercase tracking-widest bg-white/10 px-4 py-1.5 rounded-full border border-white/15">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{corporateInfo.corporateBadge}</span>
            </span>
            <h1 className="font-serif text-3xl sm:text-5xl font-bold text-white tracking-tight">
              {corporateInfo.corporateTitle}
            </h1>
            <p className="text-xs sm:text-sm text-emerald-50/90 max-w-2xl mx-auto leading-relaxed">
              {corporateInfo.corporateSubtitle}
            </p>
            <div className="pt-2 flex flex-col items-center gap-2">
              {corporateInfoPdf?.url ? (
                <a
                  href={`${API_BASE}/about/corporate-pdf/download`}
                  className="inline-flex items-center gap-2.5 px-6 py-3 rounded-xl bg-agri-gold hover:bg-agri-gold-dark text-[#01422e] text-xs sm:text-sm font-bold shadow-md hover:shadow-lg transition cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Corporate Profile</span>
                </a>
              ) : (
                <button
                  type="button"
                  disabled={corporatePdfLoading}
                  onClick={() => setDownloadNotice('Corporate information PDF has not been uploaded yet by Admin.')}
                  className="inline-flex items-center gap-2.5 px-6 py-3 rounded-xl bg-agri-gold hover:bg-agri-gold-dark text-[#01422e] text-xs sm:text-sm font-bold shadow-sm transition cursor-pointer disabled:opacity-60"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Corporate Profile</span>
                </button>
              )}
              {corporateInfoPdf?.url ? (
                <p className="text-[11px] text-emerald-100/80">
                  {corporateInfoPdf.fileName || 'Corporate Information PDF'}
                  {corporateInfoPdf.sizeBytes ? ` (${formatDocSize(corporateInfoPdf.sizeBytes)})` : ''}
                </p>
              ) : downloadNotice ? (
                <p className="text-xs font-medium text-amber-200 bg-black/30 px-3 py-1.5 rounded-lg border border-amber-400/40">
                  {downloadNotice}
                </p>
              ) : null}
            </div>
          </div>
        </section>

        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 sm:space-y-10 -mt-5 sm:-mt-6 relative z-20">

          {/* Key Corporate Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
            {[
              { icon: Building2, title: corporateInfo.corporateMetric1Title, desc: corporateInfo.corporateMetric1Desc },
              { icon: Award, title: corporateInfo.corporateMetric2Title, desc: corporateInfo.corporateMetric2Desc },
              { icon: Users, title: corporateInfo.corporateMetric3Title, desc: corporateInfo.corporateMetric3Desc },
            ].map((m, idx) => {
              const Icon = m.icon;
              return (
                <div key={idx} className="bg-white dark:bg-[#121c17] rounded-2xl border border-[#dfcbba] dark:border-emerald-950 p-5 sm:p-6 text-center space-y-2 shadow-sm hover:shadow-md transition-shadow">
                  <div className="w-11 h-11 mx-auto rounded-2xl bg-[#f5efe6] dark:bg-[#18261f] text-agri-gold-dark flex items-center justify-center border border-[#dfcbba] dark:border-emerald-900">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#01422e] dark:text-emerald-300">{m.title}</h3>
                  <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">{m.desc}</p>
                </div>
              );
            })}
          </div>

          {/* Company Details & Compliance */}
          <div className="bg-white dark:bg-[#121c17] rounded-3xl border border-[#dfcbba] dark:border-emerald-950 p-6 sm:p-9 shadow-xs space-y-6">
            <div className="flex items-center justify-between gap-3 border-b border-gray-100 dark:border-emerald-950 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#f5efe6] dark:bg-[#18261f] flex items-center justify-center text-[#01422e] dark:text-agri-gold">
                  <BadgeCheck className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#01422e] dark:text-emerald-300">
                    Registered Entity Details
                  </h2>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400">Official statutory registration and compliance records</p>
                </div>
              </div>
              <span className="hidden sm:inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[10px] font-bold uppercase tracking-wider">
                Verified Entity
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
              {entityFields.map((field) => (
                <div
                  key={field.label}
                  className="p-4 rounded-2xl bg-[#fcfbf9] dark:bg-[#18261f] border border-[#dfcbba]/70 dark:border-emerald-900/60 space-y-1"
                >
                  <span className="text-[11px] font-bold uppercase tracking-wider text-agri-gold-dark block">
                    {field.label}
                  </span>
                  <p className="text-gray-800 dark:text-gray-200 font-medium leading-relaxed break-words">
                    {field.value}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Public Company Documents & Statutory Disclosures (ONLY Explicitly Published PDFs) */}
          <div className="bg-white dark:bg-[#121c17] rounded-3xl border border-[#dfcbba] dark:border-emerald-950 p-6 sm:p-9 shadow-xs space-y-6">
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
                    className="p-4 rounded-2xl bg-[#fcfbf9] dark:bg-[#18261f] border border-[#dfcbba] dark:border-emerald-900 flex flex-col justify-between gap-3 hover:shadow-sm transition-shadow"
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
          <div className="bg-gradient-to-br from-[#01422e] to-[#022c1f] rounded-3xl p-7 sm:p-10 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-md border border-[#dfcbba]/20">
            <div className="space-y-2 text-center md:text-left">
              <span className="text-xs font-bold text-agri-gold uppercase tracking-widest">
                {corporateInfo.corporateB2bTag}
              </span>
              <h3 className="font-serif text-2xl sm:text-3xl font-bold">
                {corporateInfo.corporateB2bTitle}
              </h3>
              <p className="text-xs sm:text-sm text-gray-200 max-w-xl leading-relaxed">
                {corporateInfo.corporateB2bDesc}
              </p>
            </div>

            <Link
              href="/contact"
              className="px-7 py-3.5 bg-agri-gold hover:bg-agri-gold-dark text-[#01422e] text-xs sm:text-sm font-bold rounded-xl transition flex items-center gap-2 flex-shrink-0 cursor-pointer shadow-sm"
            >
              <span>{corporateInfo.corporateB2bBtnText}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

        </div>
      </main>

      <Footer />
    </>
  );
}
