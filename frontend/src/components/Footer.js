"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { api } from '../lib/api';
import { Phone, Mail, MapPin, Facebook, Instagram, ChevronDown } from 'lucide-react';

const WhatsAppIcon = ({ className = "w-4 h-4" }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
  </svg>
);

const resolveAutoCopyright = (rawText) => {
  const yr = String(new Date().getFullYear());
  const cleaned = (rawText || '').trim();
  if (!cleaned) return `© ${yr} Agrivedam. All rights reserved. Pure Organic Living.`;
  return cleaned
    .replace(/\{\{\s*year\s*\}\}|\{\s*year\s*\}/gi, yr)
    .replace(/(©\s*)(?:20\d{2}|\d{4})/g, `$1${yr}`)
    .replace(/(Copyright\s*(?:©\s*)?)(?:20\d{2}|\d{4})/gi, `$1${yr}`);
};

export default function Footer() {
  const [footerSettings, setFooterSettings] = useState({
    bgImage: '',
    description: 'Rooted in timeless Vedic traditions, Agrivedam brings pure, unprocessed, and ethically sourced organic staples directly from our gaushalas and natural farms to your family table.',
    copyright: resolveAutoCopyright(''),
    address: 'Agrivedam Natural Organic Farmhouse, Jaipur, Rajasthan - 302001',
    phoneText: '+91 9610058300 / WhatsApp Support',
    email: 'care.agrivedam@gmail.com',
    facebookUrl: 'https://www.facebook.com/share/1FGGtqfbeE/',
    instagramUrl: 'https://www.instagram.com/agrivedam_organic?rpxt=MWVqcXVxZzFjbzI1cw==',
    whatsappUrl: 'https://wa.me/919610058300'
  });
  const [subscribeEmail, setSubscribeEmail] = useState('');
  const [subscribing, setSubscribing] = useState(false);
  const [subscribeFeedback, setSubscribeFeedback] = useState({ text: '', type: '' });

  const handleSubscribe = async (e) => {
    e.preventDefault();
    const clean = subscribeEmail.trim();
    if (!clean || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      setSubscribeFeedback({ text: 'Please enter a valid email address.', type: 'error' });
      return;
    }
    setSubscribing(true);
    setSubscribeFeedback({ text: '', type: '' });
    try {
      const res = await api.subscribeNewsletter(clean);
      if (res && res.success) {
        setSubscribeFeedback({
          text: 'Subscribed Agrivedam',
          type: 'success'
        });
        setSubscribeEmail('');
      } else {
        setSubscribeFeedback({
          text: res?.message || 'Unable to subscribe right now. Please try again.',
          type: 'error'
        });
      }
    } catch (err) {
      setSubscribeFeedback({ text: 'Network error. Please try again.', type: 'error' });
    } finally {
      setSubscribing(false);
    }
  };

  useEffect(() => {
    api.getOfferSettings().then((res) => {
      if (res && res.success && res.settings) {
        const s = res.settings;
        const resolvedCopyright = resolveAutoCopyright(s.footerCopyright);
        setFooterSettings(prev => ({
          ...prev,
          bgImage: s.footerBgImage || prev.bgImage,
          description: s.footerDescription || prev.description,
          copyright: resolvedCopyright,
          address: s.footerAddress || prev.address,
          phoneText: s.footerPhoneText || prev.phoneText,
          email: s.footerEmail || prev.email,
          facebookUrl: s.socialFacebookUrl || prev.facebookUrl,
          instagramUrl: s.socialInstagramUrl || prev.instagramUrl,
          whatsappUrl: s.socialWhatsappUrl || prev.whatsappUrl
        }));
      }
    }).catch(() => {});
  }, []);

  return (
    <footer
      style={footerSettings.bgImage ? { backgroundImage: `url(${footerSettings.bgImage})`, backgroundSize: 'cover', backgroundPosition: 'center' } : {}}
      className="bg-[#f5efe6] text-[#01422e] border-t border-[#dfcbba] mt-16 transition-colors relative"
    >
      {/* Semi-transparent overlay if custom bg image exists */}
      {footerSettings.bgImage && (
        <div className="absolute inset-0 bg-[#f5efe6]/90 pointer-events-none" />
      )}

      {/* Main Footer Content */}
      <div className="relative z-10 max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-10 sm:py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 lg:gap-10">
          
          {/* Brand Info & Approved Description */}
          <div className="lg:col-span-2 space-y-4">
            <div className="inline-flex flex-col items-center text-center">
              <div className="relative w-7 h-7 sm:w-8 sm:h-8 lg:w-11 lg:h-11 xl:w-12 xl:h-12 flex items-center justify-center flex-shrink-0">
                <Image
                  src="/logo.png"
                  alt="Agrivedam Logo"
                  fill
                  sizes="(max-width: 1023px) 32px, 48px"
                  className="object-contain"
                />
              </div>
              <h3 className="font-agrivedam-logo font-extrabold text-xl sm:text-2xl text-[#113c1a] leading-none mt-1">
                AGRIVEDAM
              </h3>
              <p
                style={{ fontFamily: '"Times New Roman", Times, Georgia, serif' }}
                className="font-agrivedam-tagline text-[8.5px] sm:text-[9.5px] text-agri-gold-dark uppercase tracking-widest font-extrabold mt-1 leading-none"
              >
                FOR BETTER TOMORROW
              </p>
            </div>

            {/* Approved Company Description */}
            <p className="text-xs sm:text-sm text-gray-700 leading-relaxed max-w-md pt-1">
              {footerSettings.description}
            </p>

            <div className="flex flex-col space-y-2 text-xs text-gray-700 pt-1">
              <div className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-agri-gold-dark flex-shrink-0" />
                <span>{footerSettings.address}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-agri-gold-dark flex-shrink-0" />
                <span>{footerSettings.phoneText}</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-agri-gold-dark flex-shrink-0" />
                <a href={`mailto:${footerSettings.email}`} className="hover:text-[#01422e] transition-colors">
                  {footerSettings.email}
                </a>
              </div>
            </div>

            {/* Social Media Links */}
            <div className="pt-2">
              <h5 className="text-[11px] font-bold text-[#01422e] uppercase tracking-wider mb-2.5">
                Connect With Us
              </h5>
              <div className="flex items-center gap-2.5">
                {footerSettings.facebookUrl && (
                  <a
                    href={footerSettings.facebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-8 h-8 rounded-full bg-[#ece3d4] dark:bg-yellow-400 hover:bg-agri-gold text-[#01422e] dark:text-black flex items-center justify-center transition-all duration-200 shadow-2xs hover:scale-110"
                    aria-label="Facebook"
                  >
                    <Facebook className="w-4 h-4 text-inherit dark:text-black" />
                  </a>
                )}
                {footerSettings.instagramUrl && (
                  <a
                    href={footerSettings.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-8 h-8 rounded-full bg-[#ece3d4] dark:bg-yellow-400 hover:bg-agri-gold text-[#01422e] dark:text-black flex items-center justify-center transition-all duration-200 shadow-2xs hover:scale-110"
                    aria-label="Instagram"
                  >
                    <Instagram className="w-4 h-4 text-inherit dark:text-black" />
                  </a>
                )}
                {footerSettings.whatsappUrl && (
                  <a
                    href={footerSettings.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-8 h-8 rounded-full bg-[#ece3d4] dark:bg-yellow-400 hover:bg-agri-gold text-[#01422e] dark:text-black flex items-center justify-center transition-all duration-200 shadow-2xs hover:scale-110"
                    aria-label="WhatsApp"
                  >
                    <WhatsAppIcon className="w-4 h-4 text-inherit dark:text-black" />
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* MOBILE COLLAPSIBLE FOOTER ACCORDIONS (md:hidden) */}
          <div className="md:hidden space-y-2">
            <details className="group border-b border-[#dfcbba]/70 pb-2">
              <summary className="list-none flex items-center justify-between py-2 text-sm font-bold text-[#01422e] uppercase tracking-wider font-serif cursor-pointer">
                <span>Service</span>
                <ChevronDown className="w-4 h-4 transition-transform group-open:rotate-180" />
              </summary>
              <ul className="space-y-2 text-xs text-gray-700 font-medium pt-1 pb-2">
                <li><Link href="/" className="hover:text-agri-gold-dark transition">Shop</Link></li>
                <li><Link href="/track" className="hover:text-agri-gold-dark transition">Track Order</Link></li>
                <li><Link href="/about" className="hover:text-agri-gold-dark transition">Our Story</Link></li>
                <li><Link href="/blogs" className="hover:text-agri-gold-dark transition">Blog</Link></li>
                <li><Link href="/corporate" className="hover:text-agri-gold-dark transition">Corporate Info</Link></li>
                <li><Link href="/contact" className="hover:text-agri-gold-dark transition">Contact Us</Link></li>
              </ul>
            </details>

            <details className="group border-b border-[#dfcbba]/70 pb-2">
              <summary className="list-none flex items-center justify-between py-2 text-sm font-bold text-[#01422e] uppercase tracking-wider font-serif cursor-pointer">
                <span>Policy</span>
                <ChevronDown className="w-4 h-4 transition-transform group-open:rotate-180" />
              </summary>
              <ul className="space-y-2 text-xs text-gray-700 font-medium pt-1 pb-2">
                <li><Link href="/privacy" className="hover:text-agri-gold-dark transition">Privacy Policy</Link></li>
                <li><Link href="/cancel-order" className="hover:text-agri-gold-dark transition">Cancel Order</Link></li>
                <li><Link href="/shipping" className="hover:text-agri-gold-dark transition">Shipping</Link></li>
                <li><Link href="/refund" className="hover:text-agri-gold-dark transition">Refund</Link></li>
                <li><Link href="/returns" className="hover:text-agri-gold-dark transition">Return Policy</Link></li>
                <li><Link href="/terms" className="hover:text-agri-gold-dark transition">Terms and Condition</Link></li>
              </ul>
            </details>

            <details className="group border-b border-[#dfcbba]/70 pb-2">
              <summary className="list-none flex items-center justify-between py-2 text-sm font-bold text-[#01422e] uppercase tracking-wider font-serif cursor-pointer">
                <span>Stay Connected</span>
                <ChevronDown className="w-4 h-4 transition-transform group-open:rotate-180" />
              </summary>
              <div className="pt-1 pb-2 space-y-2.5">
                <form onSubmit={handleSubscribe} className="space-y-2">
                  <input
                    type="email"
                    required
                    value={subscribeEmail}
                    onChange={(e) => setSubscribeEmail(e.target.value)}
                    placeholder="Enter your email address"
                    className="w-full px-3.5 py-2.5 text-xs bg-white text-gray-800 placeholder-gray-400 rounded-xl border border-[#dfcbba] focus:outline-none focus:ring-1 focus:ring-agri-gold"
                  />
                  <button
                    type="submit"
                    disabled={subscribing}
                    className="footer-join-btn w-full py-2.5 bg-agri-gold hover:bg-agri-gold-dark text-[#01422e] dark:!text-black font-bold text-xs rounded-xl transition shadow-xs cursor-pointer disabled:opacity-60"
                  >
                    {subscribing ? 'Subscribing...' : 'Join Agrivedam Family'}
                  </button>
                  {subscribeFeedback.text && (
                    <p className={`text-[11px] font-semibold leading-snug ${subscribeFeedback.type === 'error' ? 'text-red-600' : 'text-emerald-700'}`}>
                      {subscribeFeedback.text}
                    </p>
                  )}
                </form>
              </div>
            </details>
          </div>

          {/* EXACT SERVICE COLUMN AS PER DEVELOPMENT BRIEF (Tablet & Desktop untouched) */}
          <div className="hidden md:block">
            <h4 className="text-sm font-bold text-[#01422e] uppercase tracking-wider mb-3.5 font-serif border-b border-[#dfcbba]/70 pb-1.5">
              Service
            </h4>
            <ul className="space-y-2.5 text-xs text-gray-700 font-medium">
              <li>
                <Link href="/" className="hover:text-agri-gold-dark transition">
                  Shop
                </Link>
              </li>
              <li>
                <Link href="/track" className="hover:text-agri-gold-dark transition">
                  Track Order
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-agri-gold-dark transition">
                  Our Story
                </Link>
              </li>
              <li>
                <Link href="/blogs" className="hover:text-agri-gold-dark transition">
                  Blog
                </Link>
              </li>
              <li>
                <Link href="/corporate" className="hover:text-agri-gold-dark transition">
                  Corporate Info
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-agri-gold-dark transition">
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>

          {/* EXACT POLICY COLUMN AS PER DEVELOPMENT BRIEF */}
          <div className="hidden md:block">
            <h4 className="text-sm font-bold text-[#01422e] uppercase tracking-wider mb-3.5 font-serif border-b border-[#dfcbba]/70 pb-1.5">
              Policy
            </h4>
            <ul className="space-y-2.5 text-xs text-gray-700 font-medium">
              <li>
                <Link href="/privacy" className="hover:text-agri-gold-dark transition">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/cancel-order" className="hover:text-agri-gold-dark transition">
                  Cancel Order
                </Link>
              </li>
              <li>
                <Link href="/shipping" className="hover:text-agri-gold-dark transition">
                  Shipping
                </Link>
              </li>
              <li>
                <Link href="/refund" className="hover:text-agri-gold-dark transition">
                  Refund
                </Link>
              </li>
              <li>
                <Link href="/returns" className="hover:text-agri-gold-dark transition">
                  Return Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-agri-gold-dark transition">
                  Terms and Condition
                </Link>
              </li>
            </ul>
          </div>

          {/* Newsletter / Purity Guarantee Column */}
          <div className="hidden md:block">
            <h4 className="text-sm font-bold text-[#01422e] uppercase tracking-wider mb-3.5 font-serif border-b border-[#dfcbba]/70 pb-1.5">
              Stay Connected
            </h4>
            <p className="text-xs text-gray-600 mb-3.5 leading-relaxed">
              Subscribe to receive seasonal harvest updates, traditional recipes, and exclusive purity discount coupons.
            </p>
            <form onSubmit={handleSubscribe} className="space-y-2">
              <input
                type="email"
                required
                value={subscribeEmail}
                onChange={(e) => setSubscribeEmail(e.target.value)}
                placeholder="Enter your email address"
                className="w-full px-3.5 py-2 text-xs bg-white text-gray-800 placeholder-gray-400 rounded-xl border border-[#dfcbba] focus:outline-none focus:ring-1 focus:ring-agri-gold"
              />
              <button
                type="submit"
                disabled={subscribing}
                className="footer-join-btn w-full py-2.5 bg-agri-gold hover:bg-agri-gold-dark text-[#01422e] dark:!text-black font-bold text-xs rounded-none transition shadow-xs cursor-pointer disabled:opacity-60"
              >
                {subscribing ? 'Subscribing...' : 'Join Agrivedam Family'}
              </button>
              {subscribeFeedback.text && (
                <p className={`text-[11px] font-semibold leading-snug ${subscribeFeedback.type === 'error' ? 'text-red-600' : 'text-emerald-700'}`}>
                  {subscribeFeedback.text}
                </p>
              )}
            </form>
          </div>

        </div>

        {/* Bottom copyright (Clickable -> opens Copyright Details page) */}
        <div className="border-t border-[#dfcbba] mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between text-[11px] text-gray-600 gap-3 font-medium">
          <Link
            href="/copyright"
            className="hover:text-[#01422e] hover:underline underline-offset-2 transition cursor-pointer text-center sm:text-left"
          >
            {footerSettings.copyright}
          </Link>
          <p className="text-[11px] text-gray-600">
            Designed &amp; Developed by{' '}
            <a
              href="https://www.devignify.tech/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-[#01422e] hover:text-agri-gold-dark underline underline-offset-2 transition"
            >
              DEVIGNIFY
            </a>
          </p>
          <div className="flex items-center gap-4">
            <Link href="/privacy" className="hover:text-[#01422e] transition cursor-pointer">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-[#01422e] transition cursor-pointer">Terms and Condition</Link>
            <Link href="/contact" className="hover:text-[#01422e] transition cursor-pointer">Support</Link>
          </div>
        </div>

      </div>
    </footer>
  );
}
