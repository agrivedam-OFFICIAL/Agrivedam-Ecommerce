'use client';

import React, { useState, useEffect } from 'react';
import PolicyPageShell from '../../components/PolicyPageShell';
import { api } from '../../lib/api';
import { FileText, CheckCircle } from 'lucide-react';

export default function TermsOfServicePage() {
  const [content, setContent] = useState('');
  const [updatedAt, setUpdatedAt] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadTerms() {
      try {
        const res = await api.getPolicies();
        const p = res?.policies || res;
        if (p?.termsOfService) {
          setContent(p.termsOfService);
          setUpdatedAt(p.updatedAt);
        }
      } catch (err) {
        console.error('Error loading terms of service:', err);
      } finally {
        setLoading(false);
      }
    }
    loadTerms();
  }, []);

  return (
    <PolicyPageShell
      icon={FileText}
      badge="Terms & Conditions"
      title="Terms of Service"
      subtitle="Please read these terms and conditions carefully before placing an order or using our services."
      updatedAt={updatedAt}
      footerNoteIcon={CheckCircle}
      footerNoteText="Legally Binding Digital Consumer Agreement"
    >
      <div className="bg-white rounded-2xl border border-[#dfcbba] p-6 sm:p-8 shadow-2xs">
        {loading ? (
          <div className="py-12 text-center text-stone-400 text-sm">
            Loading Terms of Service...
          </div>
        ) : (
          <div className="prose prose-stone max-w-none text-stone-700 text-sm sm:text-base leading-relaxed whitespace-pre-wrap font-sans">
            {content || (
              <p className="text-stone-500 italic">No terms of service content available at this time.</p>
            )}
          </div>
        )}
      </div>
    </PolicyPageShell>
  );
}
