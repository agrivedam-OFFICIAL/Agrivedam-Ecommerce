"use client";

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import {
  Home,
  ShoppingBag,
  Heart,
  ShoppingCart,
  User,
  ShieldCheck
} from 'lucide-react';

export default function MobileBottomNav() {
  const pathname = usePathname();
  const { user, setAuthModalOpen, setAuthModalMessage } = useAuth();
  const { cartCount, wishlist } = useCart();

  // Do not show on Admin dashboard
  if (pathname.startsWith('/admin')) {
    return null;
  }

  const isCustomer = user && user.role !== 'admin';

  const navTabs = [
    {
      title: 'Home',
      url: '/',
      icon: Home,
      exact: true
    },
    {
      title: 'Store',
      url: '/products',
      icon: ShoppingBag,
      exact: false
    },
    {
      title: 'Wishlist',
      url: '/wishlist',
      icon: Heart,
      badge: wishlist.length,
      exact: true
    },
    {
      title: 'Cart',
      url: '/cart',
      icon: ShoppingCart,
      badge: cartCount,
      exact: true
    },
    {
      title: isCustomer ? 'Account' : 'Sign In',
      url: isCustomer ? '/profile' : null,
      action: isCustomer ? null : () => {
        if (setAuthModalMessage) setAuthModalMessage('');
        setAuthModalOpen(true);
      },
      icon: User,
      exact: false
    }
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 md:hidden bg-white/95 backdrop-blur-xl border-t border-[#dfcbba] shadow-[0_-4px_25px_rgba(0,0,0,0.08)] px-2 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom,0px))] transition-all">
      <div className="flex items-center justify-around max-w-md mx-auto">
        {navTabs.map((tab) => {
          const isActive = tab.exact ? pathname === tab.url : pathname.startsWith(tab.url) && tab.url !== '/';
          const Icon = tab.icon;

          const content = (
            <div className={`relative flex flex-col items-center justify-center py-1 px-3 rounded-2xl transition-all active:scale-90 select-none ${
              isActive
                ? 'text-[#01422e] font-bold'
                : 'text-gray-500 hover:text-[#01422e]'
            }`}>
              {/* Active Pill Glow */}
              {isActive && (
                <span className="absolute top-0 w-8 h-1 bg-agri-gold rounded-full" />
              )}

              <div className="relative">
                <Icon className={`w-5 h-5 transition-transform ${isActive ? 'scale-110 text-agri-gold-dark stroke-[2.2]' : 'stroke-[1.8]'}`} />
                {tab.badge > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 bg-agri-gold text-[#01422e] font-bold text-[9px] px-1 flex items-center justify-center rounded-full shadow-xs border border-white">
                    {tab.badge}
                  </span>
                )}
              </div>

              <span className={`text-[10px] mt-0.5 tracking-tight ${isActive ? 'font-bold text-[#01422e]' : 'font-medium'}`}>
                {tab.title}
              </span>
            </div>
          );

          if (tab.action) {
            return (
              <button
                key={tab.title}
                onClick={tab.action}
                className="focus:outline-none cursor-pointer"
                aria-label={tab.title}
              >
                {content}
              </button>
            );
          }

          return (
            <Link
              key={tab.title}
              href={tab.url}
              className="focus:outline-none cursor-pointer"
              aria-label={tab.title}
            >
              {content}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
