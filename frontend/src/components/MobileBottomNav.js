"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import {
  Home,
  LayoutGrid,
  Search,
  ShoppingCart,
  User,
  PackageCheck,
  LogOut,
  X,
  ChevronRight
} from 'lucide-react';

export default function MobileBottomNav() {
  const pathname = usePathname();
  const { user, logout, setAuthModalOpen, setAuthModalMessage } = useAuth();
  const { cartCount, wishlist } = useCart();
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  // Close account menu on route change
  useEffect(() => {
    setAccountMenuOpen(false);
  }, [pathname]);

  // Do not show on Admin dashboard or dedicated Chat for Refund page
  if (pathname.startsWith('/admin') || pathname.startsWith('/refund-chat')) {
    return null;
  }

  const isCustomer = user && user.role !== 'admin';

  const handleSearchFocus = () => {
    if (typeof window !== 'undefined') {
      const input = document.getElementById('mobile-header-search-input');
      if (input) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        setTimeout(() => input.focus(), 200);
        return;
      }
      window.location.href = '/products';
    }
  };

  const navTabs = [
    {
      title: 'Home',
      url: '/',
      icon: Home,
      exact: true
    },
    {
      title: 'Categories',
      url: '/categories',
      icon: LayoutGrid,
      exact: false
    },
    {
      title: 'Search',
      ariaLabel: 'Search products',
      action: handleSearchFocus,
      icon: Search,
      exact: false
    },
    {
      title: 'Cart',
      url: '/cart',
      icon: ShoppingCart,
      badge: cartCount,
      exact: true
    },
    {
      title: 'Account',
      ariaLabel: isCustomer ? 'Account' : 'Login / Sign Up',
      url: isCustomer ? '/profile' : null,
      action: isCustomer ? null : () => {
        if (setAuthModalMessage) setAuthModalMessage('');
        setAuthModalOpen(true);
      },
      icon: User,
      exact: false,
      isAccount: true
    }
  ];

  return (
    <>
      {/* Mobile Account Options Popup Sheet (Desktop dropdown equivalent) */}
      {accountMenuOpen && isCustomer && (
        <div className="fixed inset-0 z-50 md:hidden flex flex-col justify-end">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity"
            onClick={() => setAccountMenuOpen(false)}
          />

          {/* Action Sheet */}
          <div className="relative bg-white rounded-t-3xl border-t border-[#dfcbba] shadow-2xl p-5 pb-8 space-y-4 animate-fade-in z-10 max-w-md mx-auto w-full">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-10 h-10 rounded-full bg-[#01422e] text-agri-gold font-bold flex items-center justify-center font-serif text-base flex-shrink-0">
                  {(String(user?.name || '').trim()[0] || 'U').toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-gray-900 truncate">
                    {user?.phone ? `+91 ${String(user.phone).slice(-10)}` : (user?.name || 'Customer Account')}
                  </p>
                  {user?.name && (
                    <p className="text-[11px] text-gray-500 truncate">
                      {user.name}
                    </p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAccountMenuOpen(false)}
                className="p-1.5 text-gray-400 hover:text-gray-600 rounded-full bg-gray-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="user-profile-mobile space-y-2">
              <Link
                href="/profile"
                onClick={() => setAccountMenuOpen(false)}
                className="flex items-center justify-between p-3 rounded-2xl bg-[#fcfbf9] hover:bg-[#f5efe6] dark:hover:!text-black border border-[#dfcbba]/50 transition group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-[#01422e]/10 text-[#01422e] flex items-center justify-center">
                    <User className="w-4 h-4 text-[#01422e]" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-gray-900 group-hover:text-black dark:group-hover:!text-black block">My Profile</span>
                    <span className="text-[10px] text-gray-500 group-hover:text-black dark:group-hover:!text-black block">View & edit personal info and addresses</span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-gray-400" />
              </Link>

              <Link
                href="/orders"
                onClick={() => setAccountMenuOpen(false)}
                className="flex items-center justify-between p-3 rounded-2xl bg-[#fcfbf9] hover:bg-[#f5efe6] dark:hover:!text-black border border-[#dfcbba]/50 transition group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-700 flex items-center justify-center">
                    <PackageCheck className="w-4 h-4 text-agri-gold-dark" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-gray-900 group-hover:text-black dark:group-hover:!text-black block">My Orders</span>
                    <span className="text-[10px] text-gray-500 group-hover:text-black dark:group-hover:!text-black block">Track shipments, invoices & order history</span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-gray-400" />
              </Link>

              <button
                type="button"
                onClick={() => {
                  logout();
                  setAccountMenuOpen(false);
                }}
                className="w-full flex items-center justify-between p-3 rounded-2xl bg-red-50 hover:bg-red-100 dark:hover:!text-black text-red-600 border border-red-100 transition cursor-pointer text-left group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-red-100 flex items-center justify-center">
                    <LogOut className="w-4 h-4 text-red-600" />
                  </div>
                  <span className="text-xs font-bold group-hover:text-black dark:group-hover:!text-black">Sign Out</span>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      <nav className="fixed bottom-0 left-0 right-0 z-50 md:hidden bg-white/95 dark:bg-[#0C1410]/95 backdrop-blur-xl border-t border-[#dfcbba] dark:border-[#EEDCCD]/15 shadow-[0_-4px_25px_rgba(0,0,0,0.08)] px-1 pt-1 pb-[calc(0.25rem+env(safe-area-inset-bottom,0px))] min-h-[64px] transition-all">
        <div className="flex items-center justify-around max-w-md mx-auto">
          {navTabs.map((tab) => {
            const isActive = tab.isAccount
              ? (accountMenuOpen || pathname === '/profile' || pathname === '/orders')
              : tab.url
              ? (tab.exact ? pathname === tab.url : pathname.startsWith(tab.url) && tab.url !== '/')
              : false;
            const Icon = tab.icon;

            const content = (
              <div className={`relative flex flex-col items-center justify-center min-w-[52px] min-h-[48px] py-1 px-2 rounded-2xl transition-all active:scale-90 select-none ${
                isActive
                  ? 'text-[#01422e] font-bold'
                  : 'text-gray-500 hover:text-[#01422e]'
              }`}>
                {/* Active Pill Glow */}
                {isActive && (
                  <span className="absolute top-0 w-8 h-1 bg-agri-gold rounded-full" />
                )}

                <div className="relative">
                  {tab.isAccount && isCustomer ? (
                    <span
                      className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-extrabold font-serif leading-none border transition-transform ${
                        isActive
                          ? 'scale-110 bg-[#01422e] text-agri-gold border-agri-gold'
                          : 'bg-[#f5efe6] text-[#01422e] border-[#dfcbba]'
                      }`}
                    >
                      {(String(user?.name || user?.email || 'U').trim().charAt(0) || 'U').toUpperCase()}
                    </span>
                  ) : (
                    <Icon className={`w-5 h-5 transition-transform ${isActive ? 'scale-110 text-agri-gold-dark stroke-[2.2]' : 'stroke-[1.8]'}`} />
                  )}
                  {tab.badge > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 bg-agri-gold text-[#01422e] dark:text-black font-bold text-[9px] px-1 flex items-center justify-center rounded-full shadow-xs border border-white dark:border-[#121c17]">
                      {tab.badge}
                    </span>
                  )}
                </div>

                {tab.title && (
                  <span className={`text-[10px] mt-0.5 tracking-tight ${isActive ? 'font-bold text-[#01422e]' : 'font-medium'}`}>
                    {tab.title}
                  </span>
                )}
              </div>
            );

            if (tab.action) {
              return (
                <button
                  key={tab.ariaLabel || tab.title}
                  onClick={tab.action}
                  className="focus:outline-none cursor-pointer"
                  aria-label={tab.ariaLabel || tab.title}
                >
                  {content}
                </button>
              );
            }

            return (
              <Link
                key={tab.ariaLabel || tab.title}
                href={tab.url}
                className="focus:outline-none cursor-pointer"
                aria-label={tab.ariaLabel || tab.title}
              >
                {content}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
