"use client";

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { api } from '../lib/api';
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';

export default function HeroSlider({ desktopOverrideUrl = '' }) {
  const [slides, setSlides] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const timerRef = useRef(null);

  useEffect(() => {
    async function loadSlides() {
      try {
        const res = await api.getHeroSlides();
        if (res.success && res.slides && res.slides.length > 0) {
          const activeOnes = res.slides.filter(s => s.isActive !== false);
          setSlides(activeOnes);
        } else {
          setSlides([]);
        }
      } catch (err) {
        console.error('Error fetching hero slides:', err);
        setSlides([]);
      } finally {
        setLoading(false);
      }
    }
    loadSlides();
  }, []);

  // Automatic slide rotation every 5 seconds (5000ms)
  useEffect(() => {
    if (slides.length <= 1) return;

    timerRef.current = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % slides.length);
    }, 5000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [slides.length, currentIndex]);

  const handlePrev = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setCurrentIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const handleNext = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setCurrentIndex((prev) => (prev + 1) % slides.length);
  };

  const currentSlide = slides[currentIndex] || null;

  if (!currentSlide) {
    return (
      <section className="relative w-full h-[240px] sm:h-[280px] md:h-[320px] lg:h-[350px] xl:h-[385px] 2xl:h-[440px] overflow-hidden bg-gradient-to-br from-[#012d20] via-[#01422e] to-[#025a3f] flex items-center justify-center text-center px-4 select-none">
        <div className="max-w-2xl text-white space-y-1.5 sm:space-y-4 animate-fade-in">
          <div>
            <span className="inline-block px-2.5 sm:px-3 py-0.5 rounded-full text-[9px] sm:text-[11px] font-bold tracking-widest uppercase bg-agri-gold text-[#01422e] shadow-md">
              Agrivedam • Pure Organic Living
            </span>
          </div>
          <h1 className="font-serif text-lg sm:text-3xl md:text-4xl lg:text-5xl font-bold leading-tight tracking-tight text-white drop-shadow-md">
            Traditional Indian Purity, Direct From Sacred Farms
          </h1>
          <p className="text-[11px] sm:text-sm text-white/90 leading-snug sm:leading-relaxed max-w-xl mx-auto drop-shadow-sm font-light line-clamp-2 sm:line-clamp-none">
            Welcome to Agrivedam. Single-origin Traditional Bilona Ghee, freshly stone-milled Chakki flours, and lab-certified natural spices.
          </p>
          <div className="pt-1">
            <Link
              href="/products"
              className="inline-flex items-center gap-2 px-4 sm:px-7 py-1.5 sm:py-3 bg-agri-gold hover:bg-agri-gold-dark text-[#01422e] font-bold text-[11px] sm:text-sm rounded-xl sm:rounded-none shadow-xl hover:shadow-2xl transition-all cursor-pointer group"
            >
              <span>Explore All Products</span>
              <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="relative w-full h-[240px] sm:h-[280px] md:h-[320px] lg:h-[350px] xl:h-[385px] 2xl:h-[440px] overflow-hidden bg-black select-none">
      {/* Background Media Slides with Smooth Fade */}
      {slides.map((slide, idx) => {
        const isActive = idx === currentIndex;
        const hasMobileOverride = Boolean(slide.mobileMediaUrl && slide.mobileMediaUrl.trim());
        const resolvedMobileType = slide.mobileMediaType || (/\.(mp4|webm)(\?|$)/i.test(slide.mobileMediaUrl || '') ? 'video' : 'image');

        return (
          <div
            key={slide._id || slide.slideNumber || idx}
            className={`absolute inset-0 w-full h-full transition-opacity duration-1000 ease-in-out ${
              isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
            }`}
          >
            {/* Mobile Optional Separate Banner (< 640px) */}
            {hasMobileOverride && (
              resolvedMobileType === 'video' ? (
                <video
                  src={slide.mobileMediaUrl}
                  autoPlay
                  loop
                  muted
                  playsInline
                  className="sm:hidden w-full h-full object-cover object-center block"
                />
              ) : (
                <img
                  src={slide.mobileMediaUrl}
                  alt={slide.heading || 'Hero Slide'}
                  className="sm:hidden w-full h-full object-cover object-center block"
                />
              )
            )}

            {/* Primary Desktop / Laptop Banner (and Mobile fallback when no override is set) */}
            {desktopOverrideUrl ? (
              <img
                src={desktopOverrideUrl}
                alt={slide.heading || 'Hero Slide'}
                className={`${hasMobileOverride ? 'hidden sm:block' : 'block'} w-full h-full object-cover object-center`}
              />
            ) : slide.mediaType === 'video' ? (
              <video
                src={slide.mediaUrl}
                autoPlay
                loop
                muted
                playsInline
                className={`${hasMobileOverride ? 'hidden sm:block' : 'block'} w-full h-full object-cover object-center`}
              />
            ) : (
              <img
                src={slide.mediaUrl}
                alt={slide.heading || 'Hero Slide'}
                className={`${hasMobileOverride ? 'hidden sm:block' : 'block'} w-full h-full object-cover object-center`}
              />
            )}
          </div>
        );
      })}

      {/* Slide Text Content Container (Expanded max-w-[1600px]) */}
      {(String(currentSlide.heading || '').trim() || String(currentSlide.subheading || '').trim() || String(currentSlide.description || '').trim() || String(currentSlide.buttonText || '').trim()) && (
        <div className="relative z-20 h-full max-w-[1600px] mx-auto px-10 sm:px-16 lg:px-20 flex items-center">
          <div className="max-w-xl lg:max-w-2xl text-white space-y-1 sm:space-y-4 pb-5 sm:pb-0 animate-fade-in">
            {/* Subheading Tag */}
            {String(currentSlide.subheading || '').trim() && (
              <div>
                <span className="inline-block px-2.5 sm:px-3.5 py-0.5 sm:py-1 rounded-full text-[9px] sm:text-xs font-bold tracking-widest uppercase bg-agri-gold text-[#01422e] shadow-md">
                  {String(currentSlide.subheading).trim()}
                </span>
              </div>
            )}

            {/* Clean Main Heading */}
            {String(currentSlide.heading || '').trim() && (
              <h1 className="font-serif text-lg sm:text-4xl lg:text-5xl font-bold leading-tight tracking-tight text-white drop-shadow-md line-clamp-2 sm:line-clamp-none">
                {String(currentSlide.heading).trim()}
              </h1>
            )}

            {/* Clean Description */}
            {String(currentSlide.description || '').trim() && (
              <p className="text-[11px] sm:text-sm lg:text-base text-white/90 leading-snug sm:leading-relaxed max-w-xl drop-shadow-sm font-light line-clamp-2 sm:line-clamp-none">
                {String(currentSlide.description).trim()}
              </p>
            )}

            {/* Call to Action Button */}
            {String(currentSlide.buttonText || '').trim() && (
              <div className="pt-0.5 sm:pt-1.5">
                <Link
                  href={currentSlide.buttonLink || '/products'}
                  className="relative overflow-hidden inline-flex items-center gap-1.5 sm:gap-2 px-3.5 sm:px-7 py-1.5 sm:py-3 bg-agri-gold hover:bg-[#fffdf7] active:bg-[#fffdf7] border-2 border-agri-gold text-[#01422e] font-bold text-[11px] sm:text-sm rounded-xl md:rounded-none shadow-xl transition-colors duration-300 cursor-pointer group"
                >
                  <span className="hidden md:block absolute inset-0 w-0 bg-[#fffdf7] transition-all duration-300 ease-out group-hover:w-full" />
                  <span className="relative z-10 font-bold text-[#01422e] transition-colors">{String(currentSlide.buttonText).trim()}</span>
                  <ArrowRight className="relative z-10 w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#01422e] group-hover:translate-x-1 transition-transform" />
                </Link>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Left / Right Slide Navigation Buttons */}
      {slides.length > 1 && (
        <>
          <button
            onClick={handlePrev}
            className="absolute left-1.5 sm:left-5 top-1/2 -translate-y-1/2 z-30 w-7 h-7 sm:w-11 sm:h-11 rounded-full bg-black/40 hover:bg-agri-gold text-white hover:text-[#01422e] border border-white/20 hover:border-agri-gold backdrop-blur-xs flex items-center justify-center transition-all cursor-pointer shadow-lg"
            aria-label="Previous slide"
          >
            <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>

          <button
            onClick={handleNext}
            className="absolute right-1.5 sm:right-5 top-1/2 -translate-y-1/2 z-30 w-7 h-7 sm:w-11 sm:h-11 rounded-full bg-black/40 hover:bg-agri-gold text-white hover:text-[#01422e] border border-white/20 hover:border-agri-gold backdrop-blur-xs flex items-center justify-center transition-all cursor-pointer shadow-lg"
            aria-label="Next slide"
          >
            <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </>
      )}

      {/* Bottom Dots Indicator */}
      {slides.length > 1 && (
        <div className="absolute bottom-2 sm:bottom-6 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 sm:gap-2.5 bg-black/40 px-3 sm:px-3.5 py-1 sm:py-1.5 rounded-full border border-white/10 backdrop-blur-xs">
          {slides.map((_, idx) => (
            <button
              key={idx}
              onClick={() => {
                if (timerRef.current) clearInterval(timerRef.current);
                setCurrentIndex(idx);
              }}
              className={`transition-all duration-300 rounded-full ${
                idx === currentIndex
                  ? 'w-7 h-2 bg-agri-gold'
                  : 'w-2 h-2 bg-white/50 hover:bg-white'
              }`}
              aria-label={`Go to slide ${idx + 1}`}
            />
          ))}
        </div>
      )}
    </section>
  );
}
