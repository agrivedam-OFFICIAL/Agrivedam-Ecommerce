'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import PolicyPageShell from '../../components/PolicyPageShell';
import { api } from '../../lib/api';
import { Truck, Clock, ShieldCheck } from 'lucide-react';

export default function ShippingPolicyPage() {
  const [content, setContent] = useState('');
  const [updatedAt, setUpdatedAt] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadShipping() {
      try {
        const res = await api.getPolicies();
        const p = res?.policies || res;
        if (p?.shippingPolicy) {
          setContent(p.shippingPolicy);
          setUpdatedAt(p.updatedAt);
        }
      } catch (err) {
        console.error('Error loading shipping policy:', err);
      } finally {
        setLoading(false);
      }
    }
    loadShipping();
  }, []);

  return (
    <PolicyPageShell
      icon={Truck}
      badge="Delivery & Dispatch"
      title="Shipping & Delivery Policy"
      subtitle="Safe tamper-proof packaging, quick dispatch timelines, and reliable nationwide farm delivery."
      updatedAt={updatedAt}
      footerNoteIcon={Truck}
      footerNoteText={
        <span>
          Track live orders anytime at{' '}
          <Link href="/track" className="underline font-semibold text-[#01422e]">
            /track
          </Link>
        </span>
      }
    >
      {/* Compact Highlights Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-[#dfcbba] flex items-center gap-3">
          <Clock className="w-5 h-5 text-[#01422e] flex-shrink-0" />
          <div>
            <div className="font-bold text-xs text-[#01422e]">24-Hour Dispatch</div>
            <div className="text-[11px] text-stone-500">Fresh batches packaged daily</div>
          </div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-[#dfcbba] flex items-center gap-3">
          <ShieldCheck className="w-5 h-5 text-[#01422e] flex-shrink-0" />
          <div>
            <div className="font-bold text-xs text-[#01422e]">Tamper-Proof Box</div>
            <div className="text-[11px] text-stone-500">Eco-cushioned glass &amp; cloth bags</div>
          </div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-[#dfcbba] flex items-center gap-3">
          <Truck className="w-5 h-5 text-[#01422e] flex-shrink-0" />
          <div>
            <div className="font-bold text-xs text-[#01422e]">Pan-India Express</div>
            <div className="text-[11px] text-stone-500">Trackable via BlueDart &amp; DTDC</div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#dfcbba] p-6 sm:p-8 shadow-2xs">
        {loading ? (
          <div className="py-12 text-center text-stone-400 text-sm">
            Loading Shipping Policy...
          </div>
        ) : (
          <div className="prose prose-stone max-w-none text-stone-700 text-sm sm:text-base leading-relaxed whitespace-pre-wrap font-sans">
            {content || (
              <p className="text-stone-500 italic">No shipping policy content available at this time.</p>
            )}
          </div>
        )}
      </div>
    </PolicyPageShell>
  );
}
