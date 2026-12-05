'use client';

import React, { useState, useEffect } from 'react';
import PolicyPageShell from '../../components/PolicyPageShell';
import { api } from '../../lib/api';
import { PackageCheck, ShieldCheck } from 'lucide-react';

export default function ReturnsPolicyPage() {
  const [livePolicy, setLivePolicy] = useState(null);
  const [adminReturnText, setAdminReturnText] = useState('');
  const [updatedAt, setUpdatedAt] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.getReturnPolicy().then((res) => {
        if (res?.success && res.policy) setLivePolicy(res.policy);
      }).catch(() => {}),
      api.getPolicies().then((res) => {
        const p = res?.policies || res;
        if (p?.returnPolicy) setAdminReturnText(p.returnPolicy);
        if (p?.updatedAt) setUpdatedAt(p.updatedAt);
      }).catch(() => {}),
    ]).finally(() => setLoading(false));
  }, []);

  const foodHours = livePolicy?.foodReportingWindowHours || 48;
  const nonFoodDays = livePolicy?.nonFoodReportingWindowDays || 7;

  return (
    <PolicyPageShell
      icon={PackageCheck}
      badge="Purity Assurance"
      title="Return Policy"
      subtitle="Clear and transparent guidelines for returns and replacements of Agrivedam farm products."
      updatedAt={updatedAt}
      footerNoteIcon={ShieldCheck}
      footerNoteText={`${foodHours}-Hour Food Safety Reporting Window • ${nonFoodDays}-Day Non-Consumable Return`}
    >
      {loading ? (
        <div className="bg-white rounded-2xl border border-[#dfcbba] p-12 text-center text-stone-400 text-sm">
          Loading Return Policy...
        </div>
      ) : adminReturnText ? (
        <div className="bg-white rounded-2xl border border-[#dfcbba] p-6 sm:p-8 shadow-2xs text-stone-700 text-sm sm:text-base leading-relaxed whitespace-pre-wrap font-sans">
          {adminReturnText}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-[#dfcbba] p-6 sm:p-8 shadow-2xs space-y-5 text-gray-700 text-xs sm:text-sm leading-relaxed">
          <section className="space-y-2">
            <h2 className="font-serif text-lg font-bold text-[#01422e]">1. Perishable Food Items Notice</h2>
            <p>
              Due to the natural, preservative-free nature of our Vedic pantry staples (A2 Bilona Ghee, fresh stone-ground flours, cold-pressed oils, organic spices), opened food packages are not eligible for routine physical return to maintain food safety integrity.
            </p>
          </section>
          <section className="space-y-2 pt-4 border-t border-gray-100">
            <h2 className="font-serif text-lg font-bold text-[#01422e]">2. {foodHours}-Hour Replacement / Refund Guarantee</h2>
            <p>
              {livePolicy?.policySummaryForCustomers || `If your parcel is received damaged, expired, wrong variant, or missing items, please report it from My Orders within ${foodHours} hours of delivery (${nonFoodDays} days for non-consumables). We provide free replacement, original-payment refund, or customer-chosen wallet credit.`}
            </p>
          </section>
          <section className="space-y-2 pt-4 border-t border-gray-100">
            <h2 className="font-serif text-lg font-bold text-[#01422e]">3. Return Process for Non-Consumable Goods</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>Return window is {nonFoodDays} days from delivery in unused condition with original packaging.</li>
              <li>Reverse pickup is arranged by our courier partners at zero cost to you.</li>
            </ul>
          </section>
        </div>
      )}
    </PolicyPageShell>
  );
}
