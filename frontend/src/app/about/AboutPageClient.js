"use client";

import React, { useState, useEffect } from 'react';
import AboutPageSections from '../../components/AboutPageSections';
import { api } from '../../lib/api';
import { mergeAboutPageLayout } from '../../lib/aboutLayout';

export default function AboutPageClient({ initialLayout }) {
  const [layout, setLayout] = useState(() => mergeAboutPageLayout(initialLayout));

  useEffect(() => {
    let active = true;
    async function refresh() {
      try {
        const res = await api.getAboutContent();
        if (active && res?.success && res?.content?.aboutPageLayout) {
          setLayout(mergeAboutPageLayout(res.content.aboutPageLayout));
        }
      } catch (err) {
        console.error('Error loading about page layout:', err);
      }
    }
    refresh();
    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="about-page-root min-h-screen -mb-16 transition-colors duration-200">
      <AboutPageSections layout={layout} />
    </main>
  );
}
