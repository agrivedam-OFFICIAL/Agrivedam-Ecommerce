'use client';

import React, { useState, useEffect } from 'react';
import PolicyPageShell from '../../components/PolicyPageShell';
import { api } from '../../lib/api';
import { RefreshCw, ShieldCheck } from 'lucide-react';

export default function RefundPolicyPage() {
  const [content, setContent] = useState('');
  const [updatedAt, setUpdatedAt] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getPolicies().then((res) => {
      const p = res?.policies || res;
      if (p?.refundPolicy) setContent(p.refundPolicy);
      if (p?.updatedAt) setUpdatedAt(p.updatedAt);
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  return (
    <PolicyPageShell
      icon={RefreshCw}
      badge="Customer Assurance"
      title="Refund Policy"
      subtitle="Our 100% Purity & Fair Refund Guarantee ensures peace of mind on every Agrivedam order."
      updatedAt={updatedAt}
      footerNoteIcon={ShieldCheck}
      footerNoteText="100% Transparent Original-Mode & Wallet Refund Assurance"
    >
      {loading ? (
        <div className="bg-white rounded-2xl border border-[#dfcbba] p-12 text-center text-stone-400 text-sm">
          Loading Refund Policy...
        </div>
      ) : content ? (
        <div className="bg-white rounded-2xl border border-[#dfcbba] p-6 sm:p-8 shadow-2xs text-stone-700 text-sm sm:text-base leading-relaxed whitespace-pre-wrap font-sans">
          {content}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-[#dfcbba] p-6 sm:p-8 shadow-2xs space-y-5 text-gray-700 text-xs sm:text-sm leading-relaxed">
          <section className="space-y-2">
            <h2 className="font-serif text-lg font-bold text-[#01422e]">1. Eligibility for Refunds</h2>
            <p>
              Every batch of A2 Gir Cow Bilona Ghee, stone-ground flours, and organic spices is prepared under hygienic conditions. You are eligible for a full refund or free replacement for transit damage, expired batch, wrong item delivered, or verified quality issues reported within 48 hours of delivery.
            </p>
          </section>
          <section className="space-y-2 pt-4 border-t border-gray-100">
            <h2 className="font-serif text-lg font-bold text-[#01422e]">2. Refund Processing Timelines</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li><strong>Prepaid Orders (UPI, Netbanking, Cards):</strong> Credited to original payment source within 5–7 business days after approval.</li>
              <li><strong>Cash on Delivery (COD):</strong> Transferred securely via NEFT/UPI or Agrivedam Wallet within 3 business days.</li>
            </ul>
          </section>
        </div>
      )}
    </PolicyPageShell>
  );
}
