"use client";

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ShieldCheck, Truck, Sparkles, RefreshCw, Phone, Mail, MapPin, Facebook, Instagram } from 'lucide-react';

const WhatsAppIcon = ({ className = "w-4 h-4" }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
  </svg>
);

export default function Footer() {
  return (
    <footer className="bg-[#f5efe6] text-[#01422e] border-t border-[#dfcbba] mt-16 transition-colors">

      {/* Main Footer Links (Expanded max-w-[1600px]) */}
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-10 sm:py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8">
          
          {/* Brand Info */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 flex items-center justify-center flex-shrink-0">
                <Image
                  src="/logo.png"
                  alt="Agrivedam Logo"
                  width={48}
                  height={48}
                  className="object-contain"
                />
              </div>
              <div className="flex flex-col">
                <h3
                  style={{ fontFamily: '"The Seasons", "Playfair Display", "Cinzel", Georgia, serif' }}
                  className="font-agrivedam-logo text-xl sm:text-2xl font-bold text-[#01422e] tracking-widest leading-none"
                >
                  AGRIVEDAM
                </h3>
                <p
                  style={{ fontFamily: '"Times New Roman", Times, Georgia, serif' }}
                  className="font-agrivedam-tagline text-[9px] sm:text-[10px] text-agri-gold-dark uppercase tracking-widest font-bold mt-1 leading-none"
                >
                  FOR BETTER TOMORROW
                </p>
              </div>
            </div>

            <div className="flex flex-col space-y-2 text-xs text-gray-700 pt-1">
              <div className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-agri-gold-dark flex-shrink-0" />
                <span>Agrivedam Natural Organic Farmhouse, Jaipur, Rajasthan - 302001</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-agri-gold-dark flex-shrink-0" />
                <span>+91 9610058300 / WhatsApp Support</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-agri-gold-dark flex-shrink-0" />
                <span>care@agrivedam.com</span>
              </div>
            </div>

            {/* Social Media Links */}
            <div className="pt-2">
              <h5 className="text-[11px] font-bold text-[#01422e] uppercase tracking-wider mb-2.5">
                Connect With Us
              </h5>
              <div className="flex items-center gap-2.5">
                <a
                  href="https://www.facebook.com/share/1FGGtqfbeE/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-8 h-8 rounded-full bg-[#ece3d4] hover:bg-agri-gold text-[#01422e] flex items-center justify-center transition-all duration-200 shadow-2xs hover:scale-110"
                  aria-label="Facebook"
                >
                  <Facebook className="w-4 h-4" />
                </a>
                <a
                  href="https://www.instagram.com/agrivedam_organic?rpxt=MWVqcXVxZzFjbzI1cw=="
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-8 h-8 rounded-full bg-[#ece3d4] hover:bg-agri-gold text-[#01422e] flex items-center justify-center transition-all duration-200 shadow-2xs hover:scale-110"
                  aria-label="Instagram"
                >
                  <Instagram className="w-4 h-4" />
                </a>
                <a
                  href="https://wa.me/919610058300"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-8 h-8 rounded-full bg-[#ece3d4] hover:bg-agri-gold text-[#01422e] flex items-center justify-center transition-all duration-200 shadow-2xs hover:scale-110"
                  aria-label="WhatsApp"
                >
                  <WhatsAppIcon className="w-4 h-4" />
                </a>
              </div>
            </div>
          </div>

          {/* Quick Categories */}
          <div>
            <h4 className="text-sm font-bold text-[#01422e] uppercase tracking-wider mb-3 font-serif">
              Categories
            </h4>
            <ul className="space-y-2.5 text-xs text-gray-700 font-medium">
              <li>
                <Link href="/products?category=Pure%20Desi%20Ghee" className="hover:text-agri-gold-dark transition">
                  Pure Desi Ghee
                </Link>
              </li>
              <li>
                <Link href="/products?category=Chakki%20Fresh%20Aata" className="hover:text-agri-gold-dark transition">
                  Chakki Fresh Aata
                </Link>
              </li>
              <li>
                <Link href="/products?category=Organic%20Masale" className="hover:text-agri-gold-dark transition">
                  Organic Masale
                </Link>
              </li>
              <li>
                <Link href="/products" className="hover:text-agri-gold-dark transition">
                  All Natural Products
                </Link>
              </li>
            </ul>
          </div>

          {/* Quick Navigation */}
          <div>
            <h4 className="text-sm font-bold text-[#01422e] uppercase tracking-wider mb-3 font-serif">
              Customer Care
            </h4>
            <ul className="space-y-2.5 text-xs text-gray-700 font-medium">
              <li>
                <Link href="/orders" className="hover:text-agri-gold-dark transition">
                  Track My Consignment
                </Link>
              </li>
              <li>
                <Link href="/profile" className="hover:text-agri-gold-dark transition">
                  My Account & Orders
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-agri-gold-dark transition">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/farm-life" className="hover:text-agri-gold-dark transition">
                  Farm Life
                </Link>
              </li>
              <li>
                <Link href="/cart" className="hover:text-agri-gold-dark transition">
                  Shopping Cart
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-agri-gold-dark transition">
                  Member Sign In
                </Link>
              </li>
            </ul>
          </div>

          {/* Newsletter / Purity Guarantee */}
          <div>
            <h4 className="text-sm font-bold text-[#01422e] uppercase tracking-wider mb-3 font-serif">
              Stay Connected
            </h4>
            <p className="text-xs text-gray-600 mb-3 leading-relaxed">
              Subscribe to receive seasonal harvest updates, Ayurvedic health tips, and exclusive purity discount coupons.
            </p>
            <div className="space-y-2">
              <input
                type="email"
                placeholder="Enter your email address"
                className="w-full px-3.5 py-2 text-xs bg-white text-gray-800 placeholder-gray-400 rounded-xl border border-[#dfcbba] focus:outline-none focus:ring-1 focus:ring-agri-gold"
              />
              <button
                type="button"
                className="w-full py-2.5 bg-agri-gold hover:bg-agri-gold-dark text-[#01422e] font-bold text-xs rounded-none transition shadow-xs cursor-pointer"
              >
                Join Agrivedam Family
              </button>
            </div>
          </div>

        </div>

        {/* Bottom copyright */}
        <div className="border-t border-[#dfcbba] mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between text-[11px] text-gray-600 gap-3 font-medium">
          <p>© {new Date().getFullYear()} AGRIVEDAM Foods Pvt. Ltd. All Rights Reserved. Purity Guaranteed.</p>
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
            <Link href="/terms" className="hover:text-[#01422e] transition cursor-pointer">Terms of Service</Link>
            <Link href="/shipping" className="hover:text-[#01422e] transition cursor-pointer">Shipping & Delivery</Link>
          </div>
        </div>

      </div>
    </footer>
  );
}
