"use client";

import React, { useState, useEffect } from 'react';
import HomePageSections from '../components/HomePageSections';
import MobileHomeSections from '../components/MobileHomeSections';
import { api } from '../lib/api';
import { mergeHomeLayout } from '../lib/homeLayout';
import { mergeMobileLayout } from '../lib/mobileLayout';

export default function HomePageClient({
  initialLayout,
  initialMobileLayout,
  initialCategories = [],
  initialProducts = [],
  initialReviews = [],
  initialVideoReviews = [],
  initialHeroSlides = [],
}) {
  const [layout, setLayout] = useState(() => mergeHomeLayout(initialLayout));
  const [mobileLayout, setMobileLayout] = useState(() => mergeMobileLayout(initialMobileLayout));
  const [categories, setCategories] = useState(initialCategories);
  const [products, setProducts] = useState(initialProducts);
  const [reviews, setReviews] = useState(initialReviews);
  const [videoReviews, setVideoReviews] = useState(initialVideoReviews);
  const [heroSlides, setHeroSlides] = useState(initialHeroSlides);
  const [isMobilePhone, setIsMobilePhone] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => setIsMobilePhone(mq.matches);
    sync();
    if (mq.addEventListener) mq.addEventListener('change', sync);
    else mq.addListener(sync);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener('change', sync);
      else mq.removeListener(sync);
    };
  }, []);

  useEffect(() => {
    let active = true;
    async function refresh() {
      try {
        const [offerRes, catRes, prodRes, revRes, heroRes] = await Promise.all([
          api.getOfferSettings().catch(() => null),
          api.getCategories().catch(() => null),
          api.getProducts().catch(() => null),
          api.getHomeReviews().catch(() => null),
          api.getHeroSlides().catch(() => null),
        ]);
        if (!active) return;
        if (offerRes?.success && offerRes?.settings) {
          if (offerRes.settings.homeLayout) {
            setLayout(mergeHomeLayout(offerRes.settings.homeLayout));
          }
          if (offerRes.settings.mobileLayout) {
            setMobileLayout(mergeMobileLayout(offerRes.settings.mobileLayout));
          }
        }
        if (catRes?.success && Array.isArray(catRes.categories)) {
          setCategories(catRes.categories);
        }
        if (prodRes?.success && Array.isArray(prodRes.products)) {
          setProducts(prodRes.products.filter((p) => p.status !== 'draft'));
        }
        if (revRes?.success) {
          setReviews(Array.isArray(revRes.reviews) ? revRes.reviews : []);
          setVideoReviews(Array.isArray(revRes.videoReviews) ? revRes.videoReviews : []);
        }
        if (heroRes?.success && Array.isArray(heroRes.slides)) {
          setHeroSlides(heroRes.slides.filter((s) => s.isActive !== false));
        }
      } catch (err) {
        console.error('Homepage refresh error:', err);
      }
    }
    refresh();
    return () => {
      active = false;
    };
  }, []);

  return (
    <main className={`${isMobilePhone ? 'mobile-home-root bg-white' : 'home-seo-root -mb-16'} flex-1 transition-colors duration-200`}>
      {isMobilePhone ? (
        <MobileHomeSections
          layout={mobileLayout}
          homeLayout={layout}
          heroSlides={heroSlides}
          categories={categories}
          products={products}
          reviews={reviews}
          videoReviews={videoReviews}
        />
      ) : (
        <HomePageSections
          layout={layout}
          mobileLayout={mobileLayout}
          categories={categories}
          products={products}
          reviews={reviews}
          videoReviews={videoReviews}
          heroSlides={heroSlides}
        />
      )}
    </main>
  );
}
