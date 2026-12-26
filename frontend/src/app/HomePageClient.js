"use client";

import React, { useState, useEffect } from 'react';
import HomePageSections from '../components/HomePageSections';
import { api } from '../lib/api';
import { mergeHomeLayout } from '../lib/homeLayout';

export default function HomePageClient({
  initialLayout,
  initialCategories = [],
  initialProducts = [],
  initialReviews = [],
  initialVideoReviews = [],
  initialHeroSlides = [],
}) {
  const [layout, setLayout] = useState(() => mergeHomeLayout(initialLayout));
  const [categories, setCategories] = useState(initialCategories);
  const [products, setProducts] = useState(initialProducts);
  const [reviews, setReviews] = useState(initialReviews);
  const [videoReviews, setVideoReviews] = useState(initialVideoReviews);
  const [heroSlides, setHeroSlides] = useState(initialHeroSlides);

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
        if (offerRes?.success && offerRes?.settings?.homeLayout) {
          setLayout(mergeHomeLayout(offerRes.settings.homeLayout));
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
    <main className="home-seo-root flex-1 -mb-16 transition-colors duration-200">
      <HomePageSections
        layout={layout}
        categories={categories}
        products={products}
        reviews={reviews}
        videoReviews={videoReviews}
        fallbackHeroSlides={heroSlides}
      />
    </main>
  );
}
