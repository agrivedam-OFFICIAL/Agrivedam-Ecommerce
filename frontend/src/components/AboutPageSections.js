"use client";

import React from 'react';
import Link from 'next/link';
import { ArrowRight, Image as ImageIcon } from 'lucide-react';
import {
  aspectClassForCrop,
  cropImageStyle,
  mergeAboutPageLayout,
  sanitizeHref,
} from '../lib/aboutLayout';

function SmartLink({ href, className, children }) {
  const safe = sanitizeHref(href);
  if (!safe) return null;
  if (safe.startsWith('/') || safe.startsWith('#')) {
    return (
      <Link href={safe} className={className}>
        {children}
      </Link>
    );
  }
  return (
    <a href={safe} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
    </a>
  );
}

function EmptyImageFrame({ className = '', iconClassName = 'w-7 h-7', compact = false }) {
  return (
    <div
      aria-hidden="true"
      className={`about-empty-slot flex items-center justify-center border border-dashed border-[#01422E]/25 bg-[#EEDCCD]/45 text-[#01422E]/35 ${className}`}
    >
      <ImageIcon className={compact ? 'w-4 h-4' : iconClassName} strokeWidth={1.5} />
    </div>
  );
}

function SectionHeading({ id, eyebrow, heading, Tag = 'h2', size = 'section' }) {
  if (!eyebrow && !heading) return null;
  return (
    <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-12 space-y-2.5">
      {eyebrow && (
        <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.22em] text-[#B8862D]">
          {eyebrow}
        </p>
      )}
      {heading && (
        <Tag
          id={id}
          className={
            size === 'hero'
              ? 'font-heading font-bold text-3xl sm:text-4xl lg:text-[2.95rem] leading-[1.2] tracking-tight text-[#01422E]'
              : 'font-heading font-bold text-2xl sm:text-3xl lg:text-[2.1rem] leading-[1.28] tracking-tight text-[#01422E]'
          }
        >
          {heading}
        </Tag>
      )}
    </div>
  );
}

export default function AboutPageSections({ layout: rawLayout, isPreview = false }) {
  const layout = mergeAboutPageLayout(rawLayout);
  const { hero, story, showcase, features, process: processSec, cta } = layout;

  const isCompactPreview = isPreview;
  const containerPad = isCompactPreview
    ? 'px-4 sm:px-6'
    : 'max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8';

  const heroPrimaryHref = sanitizeHref(hero.primaryBtnLink);
  const heroSecondaryHref = sanitizeHref(hero.secondaryBtnLink);
  const ctaHref = sanitizeHref(cta.buttonLink);

  const storyParagraphs = String(story.body || '')
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div className="w-full font-body">
      {/* =========================================================
          SECTION 1: HERO (H1 + Centered Intro + Full-Width Banner)
          ========================================================= */}
      {hero.visible !== false && (
        <section
          id="about-hero"
          aria-labelledby={hero.heading ? 'about-hero-heading' : undefined}
          className="w-full bg-[var(--about-bg)] pt-12 sm:pt-16 lg:pt-20"
        >
          <div className={`${containerPad} text-center pb-10 sm:pb-14`}>
            <div className="max-w-3xl mx-auto space-y-5">
              {hero.eyebrow && (
                <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.22em] text-[#B8862D]">
                  {hero.eyebrow}
                </p>
              )}

              {hero.heading && (
                <h1
                  id="about-hero-heading"
                  className="font-heading font-bold text-3xl sm:text-4xl lg:text-[3rem] leading-[1.2] tracking-tight text-[#01422E]"
                >
                  {hero.heading}
                </h1>
              )}

              {hero.subtitle && (
                <p className="text-base sm:text-lg leading-relaxed text-[#01422E]/80 max-w-2xl mx-auto font-normal">
                  {hero.subtitle}
                </p>
              )}

              {((hero.primaryBtnLabel && heroPrimaryHref) ||
                (hero.secondaryBtnLabel && heroSecondaryHref)) && (
                <div className="pt-2 flex flex-wrap items-center justify-center gap-3 sm:gap-4">
                  {hero.primaryBtnLabel && heroPrimaryHref && (
                    <SmartLink
                      href={heroPrimaryHref}
                      className="about-btn-primary inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#01422E] hover:bg-[#025a3f] text-[#EEDCCD] text-sm font-semibold transition shadow-xs"
                    >
                      <span>{hero.primaryBtnLabel}</span>
                    </SmartLink>
                  )}
                  {hero.secondaryBtnLabel && heroSecondaryHref && (
                    <SmartLink
                      href={heroSecondaryHref}
                      className="about-btn-secondary inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-[#01422E]/35 hover:border-[#01422E] text-[#01422E] text-sm font-semibold transition"
                    >
                      <span>{hero.secondaryBtnLabel}</span>
                    </SmartLink>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Full-width panoramic image frame (uploaded via dashboard only) */}
          <div className="w-full overflow-hidden">
            {hero.imageUrl ? (
              <figure className={`relative w-full ${aspectClassForCrop(hero.cropConfig?.aspect, 'aspect-[16/7] sm:aspect-[16/6] lg:aspect-[16/5]')} max-h-[520px] overflow-hidden bg-[#0C1410]/10`}>
                <img
                  src={hero.imageUrl}
                  alt={hero.imageAlt || hero.heading || ''}
                  style={cropImageStyle(hero.cropConfig)}
                  fetchPriority="high"
                  decoding="async"
                  className="w-full h-full object-cover"
                />
              </figure>
            ) : (
              <EmptyImageFrame
                className={`w-full ${aspectClassForCrop(hero.cropConfig?.aspect, 'aspect-[16/7] sm:aspect-[16/6] lg:aspect-[16/5]')} max-h-[420px] rounded-none border-x-0`}
                iconClassName="w-10 h-10"
              />
            )}
          </div>
        </section>
      )}

      {/* =========================================================
          SECTION 2: OUR STORY (H2 + 2 Photo Slots + H3 Story Card)
          ========================================================= */}
      {story.visible !== false && (
        <section
          id="about-story"
          aria-labelledby={story.heading ? 'about-story-heading' : undefined}
          className="about-alt-band w-full bg-[var(--about-bg-alt)] py-14 sm:py-20"
        >
          <div className={containerPad}>
            <SectionHeading
              id="about-story-heading"
              eyebrow={story.eyebrow}
              heading={story.heading}
              Tag="h2"
            />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
              {/* Left side: 2 square/portrait image slots side by side */}
              <div className="lg:col-span-6 grid grid-cols-2 gap-4 sm:gap-5">
                {story.image1Url ? (
                  <figure className={`w-full ${aspectClassForCrop(story.image1Crop?.aspect, 'aspect-square')} rounded-2xl overflow-hidden border border-[#01422E]/10 bg-[#EEDCCD]/30`}>
                    <img
                      src={story.image1Url}
                      alt={story.image1Alt || story.cardHeading || ''}
                      style={cropImageStyle(story.image1Crop)}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover"
                    />
                  </figure>
                ) : (
                  <EmptyImageFrame
                    className={`w-full ${aspectClassForCrop(story.image1Crop?.aspect, 'aspect-square')} rounded-2xl`}
                  />
                )}

                {story.image2Url ? (
                  <figure className={`w-full ${aspectClassForCrop(story.image2Crop?.aspect, 'aspect-square')} rounded-2xl overflow-hidden border border-[#01422E]/10 bg-[#EEDCCD]/30`}>
                    <img
                      src={story.image2Url}
                      alt={story.image2Alt || story.cardHeading || ''}
                      style={cropImageStyle(story.image2Crop)}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover"
                    />
                  </figure>
                ) : (
                  <EmptyImageFrame
                    className={`w-full ${aspectClassForCrop(story.image2Crop?.aspect, 'aspect-square')} rounded-2xl`}
                  />
                )}
              </div>

              {/* Right side: Story card with H3 & multi-paragraph copy */}
              <article className="about-surface-card lg:col-span-6 rounded-2xl border border-[#01422E]/15 bg-[var(--about-surface)] p-6 sm:p-8 lg:p-10 flex flex-col justify-center space-y-4">
                {story.cardHeading && (
                  <h3 className="font-heading font-bold text-xl sm:text-2xl leading-snug text-[#01422E]">
                    {story.cardHeading}
                  </h3>
                )}
                {storyParagraphs.length > 0 && (
                  <div className="space-y-3.5 text-sm sm:text-[15.5px] leading-relaxed text-[#01422E]/82">
                    {storyParagraphs.map((para, idx) => (
                      <p key={idx} className="whitespace-pre-line">
                        {para}
                      </p>
                    ))}
                  </div>
                )}
                {!story.cardHeading && storyParagraphs.length === 0 && (
                  <div aria-hidden="true" className="space-y-3 py-4 opacity-30">
                    <div className="h-5 w-1/2 rounded bg-current" />
                    <div className="h-3.5 w-full rounded bg-current" />
                    <div className="h-3.5 w-5/6 rounded bg-current" />
                    <div className="h-3.5 w-2/3 rounded bg-current" />
                  </div>
                )}
              </article>
            </div>
          </div>
        </section>
      )}

      {/* =========================================================
          SECTION 3: NEW SHOWCASE (H2 + 2 Side-by-Side H3 Cards)
          ========================================================= */}
      {showcase.visible !== false && (
        <section
          id="about-showcase"
          aria-labelledby={showcase.heading ? 'about-showcase-heading' : undefined}
          className="w-full bg-[var(--about-bg)] py-14 sm:py-20"
        >
          <div className={containerPad}>
            <SectionHeading
              id="about-showcase-heading"
              eyebrow={showcase.eyebrow}
              heading={showcase.heading}
              Tag="h2"
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
              {(showcase.cards || []).map((card, idx) => {
                const cardHref = sanitizeHref(card.buttonLink);
                return (
                  <article
                    key={card.id || idx}
                    className="about-surface-card rounded-2xl overflow-hidden border border-[#01422E]/15 bg-[var(--about-surface)] flex flex-col transition-shadow hover:shadow-md"
                  >
                    <div className="w-full overflow-hidden">
                      {card.imageUrl ? (
                        <figure className={`w-full ${aspectClassForCrop(card.cropConfig?.aspect, 'aspect-[4/3]')} overflow-hidden bg-[#0C1410]/10`}>
                          <img
                            src={card.imageUrl}
                            alt={card.imageAlt || card.title || ''}
                            style={cropImageStyle(card.cropConfig)}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover"
                          />
                        </figure>
                      ) : (
                        <EmptyImageFrame
                          className={`w-full ${aspectClassForCrop(card.cropConfig?.aspect, 'aspect-[4/3]')} rounded-none border-x-0 border-t-0`}
                        />
                      )}
                    </div>

                    <div className="p-6 sm:p-8 flex-1 flex flex-col justify-between space-y-4">
                      <div className="space-y-2.5">
                        {card.title ? (
                          <h3 className="font-heading font-bold text-xl sm:text-2xl leading-snug text-[#01422E]">
                            {card.title}
                          </h3>
                        ) : (
                          <div aria-hidden="true" className="h-5 w-3/5 rounded bg-current opacity-20" />
                        )}

                        {card.description ? (
                          <p className="text-sm sm:text-[15px] leading-relaxed text-[#01422E]/80 whitespace-pre-line">
                            {card.description}
                          </p>
                        ) : (
                          <div aria-hidden="true" className="space-y-2 pt-1 opacity-15">
                            <div className="h-3.5 w-full rounded bg-current" />
                            <div className="h-3.5 w-4/5 rounded bg-current" />
                          </div>
                        )}
                      </div>

                      {card.buttonLabel && cardHref && (
                        <div className="pt-1">
                          <SmartLink
                            href={cardHref}
                            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#01422E] dark:text-[#EEDCCD] hover:underline underline-offset-4"
                          >
                            <span>{card.buttonLabel}</span>
                            <ArrowRight className="w-4 h-4" />
                          </SmartLink>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* =========================================================
          SECTION 4: FEATURES (H2 + 3-Column H3 Feature Cards)
          ========================================================= */}
      {features.visible !== false && (
        <section
          id="about-features"
          aria-labelledby={features.heading ? 'about-features-heading' : undefined}
          className="about-alt-band w-full bg-[var(--about-bg-alt)] py-14 sm:py-20"
        >
          <div className={containerPad}>
            <SectionHeading
              id="about-features-heading"
              eyebrow={features.eyebrow}
              heading={features.heading}
              Tag="h2"
            />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 lg:gap-6">
              {(features.items || []).map((item, idx) => (
                <article
                  key={item.id || idx}
                  className="about-surface-card rounded-2xl border border-[#01422E]/15 bg-[var(--about-surface)] p-6 sm:p-8 flex flex-col space-y-4"
                >
                  <div className="w-14 h-14 flex-shrink-0">
                    {item.iconImageUrl ? (
                      <img
                        src={item.iconImageUrl}
                        alt={item.iconImageAlt || item.title || ''}
                        loading="lazy"
                        decoding="async"
                        className="w-14 h-14 rounded-xl object-contain"
                      />
                    ) : (
                      <EmptyImageFrame className="w-14 h-14 rounded-xl" compact />
                    )}
                  </div>

                  {item.title ? (
                    <h3 className="font-heading font-bold text-lg sm:text-[1.2rem] leading-snug text-[#01422E]">
                      {item.title}
                    </h3>
                  ) : (
                    <div aria-hidden="true" className="h-4 w-3/4 rounded bg-current opacity-20" />
                  )}

                  {item.description ? (
                    <p className="text-sm sm:text-[15px] leading-relaxed text-[#01422E]/80 whitespace-pre-line">
                      {item.description}
                    </p>
                  ) : (
                    <div aria-hidden="true" className="space-y-2 opacity-15">
                      <div className="h-3 w-full rounded bg-current" />
                      <div className="h-3 w-5/6 rounded bg-current" />
                    </div>
                  )}
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* =========================================================
          SECTION 5: PROCESS TIMELINE (H2 + 4-Step Connected <ol>)
          ========================================================= */}
      {processSec.visible !== false && (
        <section
          id="about-process"
          aria-labelledby={processSec.heading ? 'about-process-heading' : undefined}
          className="w-full bg-[var(--about-bg)] py-14 sm:py-20"
        >
          <div className={containerPad}>
            <SectionHeading
              id="about-process-heading"
              eyebrow={processSec.eyebrow}
              heading={processSec.heading}
              Tag="h2"
            />

            <ol className="relative grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-5">
              {(processSec.steps || []).map((step, idx, arr) => (
                <li
                  key={step.id || idx}
                  className="relative flex items-start gap-3.5"
                >
                  {/* Desktop connector line to next step */}
                  {idx < arr.length - 1 && (
                    <span
                      aria-hidden="true"
                      className="hidden lg:block absolute top-6 left-[3.6rem] right-[-1.1rem] h-px bg-[#01422E]/20 dark:bg-[#EEDCCD]/20"
                    />
                  )}

                  <div className="relative z-10 flex-shrink-0">
                    {step.iconImageUrl ? (
                      <div className="w-12 h-12 rounded-full overflow-hidden border border-[#01422E]/20 bg-[var(--about-surface)] flex items-center justify-center">
                        <img
                          src={step.iconImageUrl}
                          alt={step.iconImageAlt || step.title || ''}
                          loading="lazy"
                          decoding="async"
                          className="w-8 h-8 object-contain"
                        />
                      </div>
                    ) : (
                      <EmptyImageFrame className="w-12 h-12 rounded-full" compact />
                    )}
                  </div>

                  <div className="space-y-1 pt-0.5 min-w-0">
                    <div className="flex items-baseline gap-1.5 flex-wrap">
                      {step.step && (
                        <span className="font-heading font-bold text-xs text-[#B8862D]">
                          {step.step}.
                        </span>
                      )}
                      {step.title ? (
                        <h3 className="font-heading font-bold text-sm sm:text-[15px] leading-snug text-[#01422E]">
                          {step.title}
                        </h3>
                      ) : (
                        <span aria-hidden="true" className="inline-block h-3.5 w-24 rounded bg-current opacity-20" />
                      )}
                    </div>
                    {step.description ? (
                      <p className="text-xs sm:text-[13.5px] leading-relaxed text-[#01422E]/78">
                        {step.description}
                      </p>
                    ) : (
                      <span aria-hidden="true" className="block h-3 w-32 rounded bg-current opacity-15 mt-1" />
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      {/* =========================================================
          SECTION 6: FOOTER CTA BANNER (Brand Green Band + H2)
          ========================================================= */}
      {cta.visible !== false && (
        <section
          id="about-cta"
          aria-labelledby={cta.heading ? 'about-cta-heading' : undefined}
          className="about-cta-band relative w-full bg-[#01422E] text-[#EEDCCD] overflow-hidden py-16 sm:py-20 lg:py-24"
        >
          {cta.backgroundImageUrl && (
            <>
              <img
                src={cta.backgroundImageUrl}
                alt={cta.backgroundImageAlt || ''}
                loading="lazy"
                decoding="async"
                className="absolute inset-0 w-full h-full object-cover opacity-20"
              />
              <div aria-hidden="true" className="absolute inset-0 bg-[#01422E]/70" />
            </>
          )}

          <div className={`${containerPad} relative z-10 text-center`}>
            <div className="max-w-2xl mx-auto space-y-5">
              {cta.heading ? (
                <h2
                  id="about-cta-heading"
                  className="font-heading font-bold text-2xl sm:text-3xl lg:text-[2.25rem] leading-[1.25] !text-[#EEDCCD]"
                >
                  {cta.heading}
                </h2>
              ) : (
                <div aria-hidden="true" className="h-7 w-2/3 mx-auto rounded bg-[#EEDCCD]/20" />
              )}

              {cta.subtitle && (
                <p className="text-sm sm:text-base leading-relaxed !text-[#EEDCCD]/85 max-w-xl mx-auto">
                  {cta.subtitle}
                </p>
              )}

              {cta.buttonLabel && ctaHref && (
                <div className="pt-2">
                  <SmartLink
                    href={ctaHref}
                    className="about-btn-cta inline-flex items-center gap-2 px-7 py-3 rounded-lg bg-[#EEDCCD] hover:bg-[#f7efe7] text-[#01422E] text-sm font-semibold transition shadow-sm"
                  >
                    <span>{cta.buttonLabel}</span>
                    <ArrowRight className="w-4 h-4" />
                  </SmartLink>
                </div>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
