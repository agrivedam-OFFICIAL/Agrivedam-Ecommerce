"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  Package,
  Layers,
  MenuSquare,
  Truck,
  Users,
  User,
  ExternalLink,
  LogOut,
  ChevronRight,
  ShieldCheck,
  Menu,
  X,
  Sparkles,
  Info,
  Flame,
  FileText,
  ChevronLeft,
  Tag,
  MessageSquare,
  TrendingUp,
  BarChart3,
  BookOpen,
  RotateCcw,
  HelpCircle,
  Mail,
  Copyright,
  Smartphone
} from 'lucide-react';

export default function AdminSidebar() {
  const pathname = usePathname();
  const { logout, adminLogout, adminUser, user, isHead, canAccessModule } = useAuth();
  const currentAdmin = adminUser || user;
  const [isOpenMobile, setIsOpenMobile] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);

  const allNavItems = [
    {
      title: 'Dashboard Overview',
      url: '/admin',
      icon: LayoutDashboard,
      moduleKey: 'dashboard',
      desc: 'Sales, metrics & alerts'
    },
    {
      title: 'Sales & Accounts',
      url: '/admin/sales',
      icon: TrendingUp,
      moduleKey: 'sales',
      desc: 'Daily, monthly, yearly & Excel export'
    },
    {
      title: 'Hero Slider (4 Slides)',
      url: '/admin/hero',
      icon: Sparkles,
      moduleKey: 'media_farms',
      desc: 'Video & photo full-width banner'
    },
    {
      title: 'Homepage Layout & SEO',
      url: '/admin/home-layout',
      icon: LayoutDashboard,
      moduleKey: 'content',
      desc: 'SEO, sections, banners, order & priority'
    },
    {
      title: 'Mobile Layout Builder',
      url: '/admin/mobile-layout',
      icon: Smartphone,
      moduleKey: 'content',
      desc: 'Mobile homepage, banners, menu & theme'
    },
    {
      title: 'Category Division',
      url: '/admin/categories',
      icon: Layers,
      moduleKey: 'products',
      desc: 'Ghee, Aata, Masale categories'
    },
    {
      title: 'Product Management',
      url: '/admin/products',
      icon: Package,
      moduleKey: 'products',
      desc: 'Add, edit, discount, delete'
    },
    {
      title: 'Only For You Section',
      url: '/admin/only-for-you',
      icon: Flame,
      moduleKey: 'media_farms',
      desc: 'Auto-rotating showcase slides'
    },
    {
      title: 'About & Know Your Farms',
      url: '/admin/about',
      icon: Info,
      moduleKey: 'media_farms',
      desc: 'About Us & Know Your Farms (/know-your-farms)'
    },
    {
      title: 'Company Documents',
      url: '/admin/documents',
      icon: FileText,
      moduleKey: 'content',
      desc: 'PDF library, versions & Corporate Info'
    },
    {
      title: 'Blog Management',
      url: '/admin/blogs',
      icon: BookOpen,
      moduleKey: 'content',
      desc: 'Articles, videos, photos & stories'
    },
    {
      title: 'Policies & Legal',
      url: '/admin/policies',
      icon: FileText,
      moduleKey: 'content',
      desc: 'Privacy, Terms, Shipping, Refund & Cancel'
    },
    {
      title: 'Copyright Content',
      url: '/admin/copyright',
      icon: Copyright,
      moduleKey: 'content',
      desc: 'Copyright page, auto year & IP notice'
    },
    {
      title: 'Help, Support & Footer',
      url: '/admin/support',
      icon: HelpCircle,
      moduleKey: 'content',
      desc: 'Support FAQs, footer contact & social links'
    },
    {
      title: 'Delivery & Shipping',
      url: '/admin/delivery',
      icon: Truck,
      moduleKey: 'content',
      desc: 'Free delivery threshold & fee'
    },
    {
      title: 'Orders & Tracking',
      url: '/admin/orders',
      icon: Truck,
      moduleKey: 'orders',
      desc: 'Manual tracking updater'
    },
    {
      title: 'WhatsApp Alerts',
      url: '/admin/whatsapp',
      icon: MessageSquare,
      headOnly: true,
      desc: 'MSG91 admin order notifications & logs'
    },
    {
      title: 'Returns & Refunds',
      url: '/admin/returns',
      icon: RotateCcw,
      moduleKey: 'returns',
      desc: 'Returns, RTO, inspection & refunds'
    },
    {
      title: 'Special Offers & Coupons',
      url: '/admin/coupons',
      icon: Tag,
      moduleKey: 'content',
      desc: 'Top strip banner & discount vouchers'
    },
    {
      title: 'Discounts & Vedic Combo Offers',
      url: '/admin/combo-offers',
      icon: Sparkles,
      moduleKey: 'content',
      desc: 'Multi-product bundles & special deals'
    },
    {
      title: 'Customer Feedback',
      url: '/admin/feedback',
      icon: MessageSquare,
      moduleKey: 'products',
      desc: 'Review ratings, moderation & pin'
    },
    {
      title: 'Registered Users',
      url: '/admin/users',
      icon: Users,
      moduleKey: 'customers',
      desc: 'Users info & orders data'
    },
    {
      title: 'Subscribed Users',
      url: '/admin/subscribers',
      icon: Mail,
      moduleKey: 'customers',
      desc: 'Newsletter emails & subscribers'
    },
    {
      title: 'Access Control & Staff',
      url: '/admin/access-control',
      icon: ShieldCheck,
      headOnly: true,
      desc: 'Heads, Managers, Roles & Alerts'
    },
    {
      title: 'Activity Logs',
      url: '/admin/activity-logs',
      icon: ShieldCheck,
      moduleKey: 'settings',
      desc: 'Audit trail & security alerts'
    },
    {
      title: 'Admin Profile',
      url: '/admin/profile',
      icon: User,
      alwaysShow: true,
      desc: 'Identity, duties & password request'
    },
  ];

  const navItems = allNavItems.filter((item) => {
    if (isHead) return true;
    if (item.headOnly) return false;
    if (item.alwaysShow) return true;
    return canAccessModule ? canAccessModule(item.moduleKey) : false;
  });

  const adminInitials = currentAdmin?.name
    ? currentAdmin.name
        .trim()
        .split(/\s+/)
        .map((n) => n[0])
        .join('')
        .substring(0, 2)
        .toUpperCase()
    : 'A';

  const sidebarInner = (isCompact = false) => (
    <div className="flex flex-col h-full bg-[#01422e] text-white border-r border-[#013525]">
      {/* Brand & Logo Section */}
      <div className={`p-4 border-b border-white/10 flex items-center ${isCompact ? 'justify-center' : 'justify-between'}`}>
        <div className={`flex items-center gap-3 ${isCompact ? 'justify-center' : ''}`}>
          <div className="w-11 h-11 flex items-center justify-center flex-shrink-0 bg-white border border-white/20 rounded-2xl p-1 shadow-md">
            <Image
              src="/logo.png"
              alt="Agrivedam Logo"
              width={38}
              height={38}
              className="object-contain"
            />
          </div>
          {!isCompact && (
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-serif font-bold text-base tracking-wide text-white leading-none">
                  AGRIVEDAM
                </span>
                <span className="text-[9px] bg-agri-gold text-[#01422e] font-bold px-1.5 py-0.5 rounded-full border border-agri-gold/40 uppercase">
                  {isHead ? 'HEAD' : 'MANAGER'}
                </span>
              </div>
              <p className="text-[10px] text-agri-gold uppercase tracking-wider font-semibold mt-1">
                {isHead ? 'Head Governance' : (currentAdmin?.employeeId ? `ID: ${currentAdmin.employeeId}` : 'Duty Restricted')}
              </p>
            </div>
          )}
        </div>

        {/* Desktop Collapse Toggle Button */}
        {!isCompact && (
          <button
            onClick={() => setIsCollapsed(true)}
            className="hidden lg:flex p-1.5 rounded-xl hover:bg-white/10 text-white/70 hover:text-white transition cursor-pointer"
            title="Collapse Sidebar"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}

        {/* Mobile Close Button */}
        <button
          onClick={() => setIsOpenMobile(false)}
          className="lg:hidden p-1.5 rounded-lg text-white/70 hover:bg-white/10"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* When Compact on Desktop: Expand Toggle Button */}
      {isCompact && (
        <div className="py-2 flex justify-center border-b border-white/10">
          <button
            onClick={() => setIsCollapsed(false)}
            className="p-1.5 rounded-xl hover:bg-white/10 text-white/70 hover:text-white transition cursor-pointer"
            title="Expand Sidebar"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Admin Info Pill - Shows Admin Initials Alphabet & Links to /admin/profile */}
      {!isCompact && (
        <Link
          href="/admin/profile"
          onClick={() => setIsOpenMobile(false)}
          title="Edit Admin Profile & Credentials"
          className="px-3.5 py-2.5 bg-white/10 hover:bg-white/15 mx-3 my-2.5 rounded-2xl border border-white/15 flex items-center gap-2.5 transition group cursor-pointer"
        >
          <div className="w-8 h-8 rounded-full bg-agri-gold text-[#01422e] font-bold text-xs flex items-center justify-center flex-shrink-0 shadow-sm font-serif">
            {adminInitials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-white truncate group-hover:text-agri-gold transition">{currentAdmin?.name || 'Admin'}</p>
            <p className="text-[10px] text-emerald-200/80 truncate">{currentAdmin?.email || 'admin@agrivedam.com'}</p>
          </div>
          <ChevronRight className="w-3.5 h-3.5 text-white/40 group-hover:text-agri-gold transition shrink-0" />
        </Link>
      )}

      {/* Navigation Buttons list */}
      <div className="flex-1 px-2.5 py-2 space-y-1 overflow-y-auto">
        {!isCompact && (
          <div className="px-3 py-1.5 text-[10px] uppercase font-bold tracking-wider text-white/50">
            Store Operations
          </div>
        )}
        {navItems.map((item) => {
          const isActive = pathname === item.url;
          const Icon = item.icon;
          return (
            <Link
              key={item.url}
              href={item.url}
              onClick={() => setIsOpenMobile(false)}
              title={isCompact ? item.title : undefined}
              className={`flex items-center ${isCompact ? 'justify-center py-3' : 'justify-between px-3 py-2.5'} rounded-2xl text-xs font-semibold transition group ${
                isActive
                  ? 'bg-agri-gold text-[#01422e] shadow-md font-bold'
                  : 'text-white/85 hover:bg-white/10 hover:text-white'
              }`}
            >
              <div className={`flex items-center ${isCompact ? '' : 'gap-3'}`}>
                <Icon className={`w-4 h-4 flex-shrink-0 ${isActive ? 'text-[#01422e]' : 'text-agri-gold group-hover:text-white'}`} />
                {!isCompact && (
                  <div className="text-left min-w-0">
                    <div className="leading-tight truncate">{item.title}</div>
                    <div className={`text-[10px] ${isActive ? 'text-[#01422e]/80' : 'text-emerald-100/60'}`}>
                      {item.desc}
                    </div>
                  </div>
                )}
              </div>
              {!isCompact && (
                <ChevronRight className={`w-3.5 h-3.5 opacity-40 group-hover:opacity-100 transition ${isActive ? 'text-[#01422e]' : 'text-white/40'}`} />
              )}
            </Link>
          );
        })}
      </div>

      {/* Footer Quick Actions */}
      <div className="p-3 border-t border-white/10 space-y-1">
        <button
          onClick={() => {
            if (adminLogout) adminLogout();
            else logout();
            if (typeof window !== 'undefined') {
              window.location.href = '/admin';
            }
          }}
          title={isCompact ? 'Admin Logout' : undefined}
          className={`w-full flex items-center ${isCompact ? 'justify-center p-2.5' : 'gap-2 px-3 py-2'} rounded-xl text-xs font-semibold text-rose-300 hover:bg-rose-500/20 hover:text-rose-200 transition text-left cursor-pointer`}
        >
          <LogOut className="w-4 h-4 flex-shrink-0" />
          {!isCompact && <span>Admin Logout</span>}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Top Header Toggle button for Admin - Compact Icon Controls */}
      <div className="lg:hidden bg-[#01422e] px-3.5 py-2.5 flex items-center justify-between text-white border-b border-[#013525] sticky top-0 z-30 shadow-sm print:hidden">
        <button
          onClick={() => setIsOpenMobile(true)}
          className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center border border-white/20 transition cursor-pointer"
          title="Open Admin Menu"
          aria-label="Open Admin Menu"
        >
          <Menu className="w-5 h-5 text-agri-gold" />
        </button>

        <div className="flex items-center gap-2">
          <div className="w-7 h-7 bg-white border border-white/20 rounded-md p-0.5 flex items-center justify-center shadow-xs">
            <Image src="/logo.png" alt="Logo" width={22} height={22} className="object-contain" />
          </div>
          <span className="font-serif font-bold text-xs sm:text-sm tracking-wider text-white">ADMIN DASHBOARD</span>
        </div>

        <Link
          href="/"
          target="_blank"
          className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-agri-gold border border-white/20 flex items-center justify-center transition cursor-pointer"
          title="View Live Store"
          aria-label="View Live Store"
        >
          <ExternalLink className="w-4 h-4" />
        </Link>
      </div>

      {/* Mobile Slide-over Drawer */}
      {isOpenMobile && (
        <div className="fixed inset-0 z-50 lg:hidden flex print:hidden">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs" onClick={() => setIsOpenMobile(false)} />
          <div className="relative w-72 max-w-[85vw] h-full shadow-2xl z-10 animate-fade-in bg-[#01422e]">
            {sidebarInner(false)}
          </div>
        </div>
      )}

      {/* Desktop Static Sidebar (with Collapse/Expand toggle) */}
      <aside className={`hidden lg:flex flex-col ${isCollapsed ? 'w-20' : 'w-64 xl:w-72'} transition-all duration-300 flex-shrink-0 h-screen sticky top-0 print:hidden`}>
        {sidebarInner(isCollapsed)}
      </aside>
    </>
  );
}

