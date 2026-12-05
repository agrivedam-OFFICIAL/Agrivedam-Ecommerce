'use client';

import React, { useState, useEffect } from 'react';
import PolicyPageShell from '../../components/PolicyPageShell';
import { api } from '../../lib/api';
import { Shield, Lock } from 'lucide-react';

export default function PrivacyPolicyPage() {
  const [content, setContent] = useState('');
  const [updatedAt, setUpdatedAt] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadPolicy() {
      try {
        const res = await api.getPolicies();
        const p = res?.policies || res;
        if (p?.privacyPolicy) {
          setContent(p.privacyPolicy);
          setUpdatedAt(p.updatedAt);
        }
      } catch (err) {
        console.error('Error loading privacy policy:', err);
      } finally {
        setLoading(false);
      }
    }
    loadPolicy();
  }, []);

  return (
    <PolicyPageShell
      icon={Shield}
      badge="Legal & Compliance"
      title="Privacy Policy"
      subtitle="Your trust and digital privacy are as vital to us as the chemical-free purity of our organic staples."
      updatedAt={updatedAt}
      footerNoteIcon={Lock}
      footerNoteText="256-Bit SSL Encrypted & Certified Secure"
    >
      <div className="bg-white rounded-2xl border border-[#dfcbba] p-6 sm:p-8 shadow-2xs">
        {loading ? (
          <div className="py-12 text-center text-stone-400 text-sm">
            Loading Privacy Policy...
          </div>
        ) : (
          <div className="prose prose-stone max-w-none text-stone-700 text-sm sm:text-base leading-relaxed whitespace-pre-wrap font-sans">
            {content || (
              <p className="text-stone-500 italic">No privacy policy content available at this time.</p>
            )}
          </div>
        )}
      </div>
    </PolicyPageShell>
  );
}
