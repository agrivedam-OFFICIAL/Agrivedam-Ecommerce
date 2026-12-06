"use client";

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import AdminHeader from '../../components/AdminHeader';
import FeedbackBanner from '../../components/FeedbackBanner';
import {
  SalesPerformanceChart,
  CategorySalesChart,
  PaymentModeChart,
} from '../../components/admin/DashboardCharts';
import { exportDashboardWorkbook } from '../../components/admin/dashboardExcelExport';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import {
  TrendingUp,
  TrendingDown,
  ShoppingBag,
  Package,
  Users,
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Clock,
  CheckCircle2,
  Truck,
  XCircle,
  RefreshCw,
  Download,
  Calendar,
  Info,
  RotateCcw,
  ShieldCheck,
  Bell,
  Filter,
  Eye,
  X,
} from 'lucide-react';

function getTodayIST() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
}

function getCurrentISTMonthAndYear() {
  const iso = getTodayIST(); // YYYY-MM-DD
  const [y, m] = iso.split('-');
  return { year: Number(y), month: Number(m) };
}

function formatINR(val) {
  return `₹${Number(val || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

function DeltaBadge({ percent }) {
  const num = Number(percent || 0);
  const isUp = num >= 0;
  return (
    <span
      className={`inline-flex items-center gap-0.5 text-[10px] font-bold px-2 py-0.5 rounded-full ${
        isUp ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
      }`}
    >
      {isUp ? <TrendingUp className="w-2.5 h-2.5" /> : <TrendingDown className="w-2.5 h-2.5" />}
      {isUp ? `+${num}%` : `${num}%`}
    </span>
  );
}

function MetricTooltip({ text }) {
  if (!text) return null;
  return (
    <span className="relative group inline-flex items-center ml-1 cursor-help" title={text}>
      <Info className="w-3.5 h-3.5 text-gray-400 group-hover:text-agri-green transition shrink-0" />
      <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute bottom-full left-0 sm:left-1/2 sm:-translate-x-1/2 mb-2 w-52 sm:w-60 max-w-[calc(100vw-2rem)] p-2.5 rounded-xl bg-gray-900 text-white text-[11px] leading-relaxed font-normal shadow-xl z-40">
        {text}
      </span>
    </span>
  );
}

const ALERT_CATEGORIES = [
  'All',
  'New Order',
  'Pending Order',
  'Shipping Pending',
  'Dispatch Pending',
  'Low Stock',
  'Out of Stock',
];

const PRIORITY_BADGE = {
  Critical: 'bg-red-100 text-red-700 border-red-200',
  'Action Required': 'bg-amber-100 text-amber-800 border-amber-200',
  Informational: 'bg-blue-50 text-blue-700 border-blue-200',
};

const INITIATOR_COLORS = {
  Manager: 'bg-rose-100 text-rose-800 border-rose-200',
  Head: 'bg-amber-100 text-amber-800 border-amber-200',
  Customer: 'bg-slate-100 text-slate-700 border-slate-200',
  System: 'bg-purple-100 text-purple-800 border-purple-200',
  Other: 'bg-gray-100 text-gray-700 border-gray-200',
};

export default function AdminDashboardOverview() {
  const { adminUser, user, isHead, canAccessModule, canPerformAction } = useAuth();
  const activeAdmin = adminUser || user;
  const canViewDashboard = isHead || canAccessModule('dashboard');
  const canExportDashboard = isHead || canPerformAction('dashboard', 'export') || canPerformAction('sales', 'export');
  const { year: curYear, month: curMonth } = getCurrentISTMonthAndYear();
  const todayIST = getTodayIST();

  // Reporting Controls State (Monthly Default per PDF Sec 02)
  const [range, setRange] = useState('monthly');
  const [selectedMonth, setSelectedMonth] = useState(curMonth);
  const [selectedYear, setSelectedYear] = useState(curYear);
  const [isFY, setIsFY] = useState(false);
  const [weekStart, setWeekStart] = useState(todayIST);
  const [customStart, setCustomStart] = useState(todayIST);
  const [customEnd, setCustomEnd] = useState(todayIST);

  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [feedback, setFeedback] = useState({ text: '', type: '' });

  useEffect(() => {
    if (!feedback?.text) return;
    const t = setTimeout(() => setFeedback({ text: '', type: '' }), 5000);
    return () => clearTimeout(t);
  }, [feedback]);

  // Alert Center & Cancellation Filters
  const [alertTab, setAlertTab] = useState('All');
  const [alertBusyKey, setAlertBusyKey] = useState('');
  const [cancelInitiatorFilter, setCancelInitiatorFilter] = useState('All');

  // Drill-down Modals
  const [pendingModalOpen, setPendingModalOpen] = useState(false);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);

  const fetchOverview = useCallback(async (overrideParams = null) => {
    const activeRange = overrideParams?.range || range;
    if (activeRange === 'custom') {
      const s = overrideParams?.startDate || customStart;
      const e = overrideParams?.endDate || customEnd;
      if (!s || !e) {
        setFeedback({ text: 'Please select both From Date and To Date.', type: 'error' });
        return;
      }
      if (s > e) {
        setFeedback({ text: 'Invalid custom range: From Date cannot be after To Date.', type: 'error' });
        return;
      }
    }

    try {
      setRefreshing(true);
      const query = overrideParams || {
        range: activeRange,
        ...(activeRange === 'monthly' ? { month: selectedMonth, year: selectedYear } : {}),
        ...(activeRange === 'yearly' ? { year: selectedYear, fy: isFY } : {}),
        ...(activeRange === 'weekly' ? { weekStart } : {}),
        ...(activeRange === 'custom' ? { startDate: customStart, endDate: customEnd } : {}),
      };

      const res = await api.getDashboardOverview(query);
      if (res && res.success) {
        setOverview(res);
        setFeedback((prev) => (prev.type === 'error' ? { text: '', type: '' } : prev));
      } else {
        setFeedback({ text: res?.message || 'Unable to load dashboard analytics.', type: 'error' });
      }
    } catch (err) {
      console.error('Dashboard overview load error:', err);
      setFeedback({ text: 'Server error loading dashboard overview.', type: 'error' });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [range, selectedMonth, selectedYear, isFY, weekStart, customStart, customEnd]);

  useEffect(() => {
    fetchOverview();
  }, [range, selectedMonth, selectedYear, isFY, weekStart]);

  const handleRangeChange = (nextRange) => {
    setRange(nextRange);
    if (nextRange === 'custom') {
      // Wait for explicit Apply click or apply if already valid
      return;
    }
  };

  const handleExportExcel = async () => {
    if (!overview) return;
    try {
      setExporting(true);
      const { fileName, totalOrders } = exportDashboardWorkbook(overview);
      await api.logDashboardExport({
        range: overview.period?.range,
        startDate: overview.period?.startDate,
        endDate: overview.period?.endDate,
        fileName,
        totalOrders,
      });
      setFeedback({
        text: `Exported 6-sheet Excel report (${fileName}) and logged audit entry!`,
        type: 'success',
      });
    } catch (err) {
      setFeedback({ text: err.message || 'Excel export failed.', type: 'error' });
    } finally {
      setExporting(false);
    }
  };

  const handleMarkAlertRead = async (alertItem) => {
    try {
      setAlertBusyKey(alertItem.alertKey);
      const res = await api.markAlertRead(alertItem.alertKey, alertItem.category);
      if (res?.success) {
        setOverview((prev) => {
          if (!prev) return prev;
          const updatedItems = prev.alertCenter.items.map((a) =>
            a.alertKey === alertItem.alertKey ? { ...a, isRead: true } : a
          );
          return {
            ...prev,
            alertCenter: {
              ...prev.alertCenter,
              items: updatedItems,
              unreadCount: updatedItems.filter((a) => !a.isRead).length,
            },
          };
        });
      }
    } finally {
      setAlertBusyKey('');
    }
  };

  const handleResolveAlert = async (alertItem) => {
    try {
      setAlertBusyKey(alertItem.alertKey);
      const res = await api.resolveAlert(alertItem.alertKey, alertItem.category);
      if (res?.success) {
        setFeedback({ text: `Alert verified & resolved: ${alertItem.title}`, type: 'success' });
        await fetchOverview();
      } else {
        setFeedback({
          text: res?.message || 'Underlying condition is still active. Please resolve the order or stock first.',
          type: 'error',
        });
      }
    } finally {
      setAlertBusyKey('');
    }
  };

  const kpis = overview?.kpis || {};
  const charts = overview?.charts || {};
  const alertCenter = overview?.alertCenter || { items: [], totalCount: 0, unreadCount: 0, categoryCounts: {} };
  const cancelAcc = overview?.cancellationAccountability || { breakdown: {}, managerWiseSummary: [], logs: [] };

  const filteredAlerts = (alertCenter.items || []).filter(
    (a) => alertTab === 'All' || a.category === alertTab
  );

  const filteredCancelLogs = (cancelAcc.logs || []).filter(
    (c) => cancelInitiatorFilter === 'All' || c.initiatorType === cancelInitiatorFilter
  );

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  const yearOptions = Array.isArray(overview?.period?.availableYears) && overview.period.availableYears.length
    ? overview.period.availableYears
    : [curYear];

  const availableDutyCards = [
    { key: 'sales', title: 'Sales & Accounts', href: '/admin/sales', desc: 'Revenue, GST ledger & statements' },
    { key: 'orders', title: 'Orders & Tracking', href: '/admin/orders', desc: 'Shipment fulfillment & AWB tracking' },
    { key: 'returns', title: 'Returns & Refunds', href: '/admin/returns', desc: 'RTO, inspection & refund workflow' },
    { key: 'products', title: 'Product Catalog', href: '/admin/products', desc: 'Inventory, pricing & categories' },
    { key: 'customers', title: 'Registered Users', href: '/admin/users', desc: 'View authorized customer directory' },
    { key: 'media_farms', title: 'Hero, Only For You & Farms', href: '/admin/about', desc: 'Media showcase & Know Your Farms' },
    { key: 'content', title: 'Blogs, Coupons & Docs', href: '/admin/blogs', desc: 'Articles, coupons, offers & filings' },
    { key: 'settings', title: 'My Activity Logs', href: '/admin/activity-logs', desc: 'Read-only personal activity log' },
  ].filter((c) => isHead || canAccessModule(c.key));

  if (!canViewDashboard) {
    return (
      <>
        <AdminHeader
          title="Manager Duty Workspace"
          subtitle="Restricted view — only modules explicitly granted to your role are displayed"
        />
        <main className="w-full p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto space-y-6">
          <div className="bg-white rounded-3xl border border-[#dfcbba] p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-stone-100">
              <div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold uppercase">
                  <ShieldCheck className="w-3.5 h-3.5" /> Duty-Restricted Manager Session
                </span>
                <h2 className="font-serif text-xl font-bold text-[#01422e] mt-1">
                  Welcome, {activeAdmin?.name || 'Manager'}
                </h2>
                <p className="text-xs text-stone-500">
                  Your dashboard automatically adapts to your assigned duties. Access to unassigned modules or financial/admin settings is blocked.
                </p>
              </div>
              <Link
                href="/admin/profile"
                className="px-3.5 py-2 rounded-xl bg-[#01422e] text-white text-xs font-bold hover:bg-agri-green-light"
              >
                View My Profile &amp; Duties
              </Link>
            </div>

            {availableDutyCards.length === 0 ? (
              <div className="py-10 text-center text-xs text-red-700 bg-red-50/50 rounded-2xl border border-red-200 mt-4 px-4">
                No modules are currently assigned to your account. Please ask a Head Administrator to grant category or module permissions.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-5">
                {availableDutyCards.map((card) => (
                  <Link
                    key={card.key}
                    href={card.href}
                    className="p-4 rounded-2xl border border-[#dfcbba] bg-[#fcfbf9] hover:bg-agri-cream/50 transition flex flex-col justify-between gap-3"
                  >
                    <div>
                      <h3 className="font-serif font-bold text-sm text-[#01422e]">{card.title}</h3>
                      <p className="text-[11px] text-stone-500 mt-1">{card.desc}</p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#01422e]">
                      Open Module <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      <AdminHeader
        title="Dashboard Overview"
        subtitle="Live financials, operational alerts, cancellation accountability & multi-sheet reporting"
      />

      <main className="w-full p-3.5 sm:p-6 lg:p-8 xl:px-10 space-y-5 sm:space-y-6">
        {feedback.text && (
          <FeedbackBanner
            message={feedback.text}
            type={feedback.type}
            onClose={() => setFeedback({ text: '', type: '' })}
          />
        )}

        {/* Section 02: Reporting Controls & Export Header */}
        <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-agri-green/10 text-agri-green text-xs font-bold">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>{overview?.period?.label || 'Loading period...'}</span>
                </span>
                <span className="text-[11px] text-gray-500 font-medium">
                  IST (Asia/Kolkata) • Role: <strong className="uppercase text-gray-700">{activeAdmin?.role || '-'}</strong>
                </span>
              </div>
              {overview?.generatedAt && (
                <p className="text-[11px] text-gray-400 mt-1">
                  Last refreshed: {new Date(overview.generatedAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => fetchOverview()}
                disabled={refreshing}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50 transition cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>

              {(isHead || canAccessModule('settings')) && (
                <Link
                  href="/admin/activity-logs"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50 transition"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-agri-green" />
                  <span>Activity Logs</span>
                </Link>
              )}

              {canExportDashboard && (
                <button
                  type="button"
                  onClick={handleExportExcel}
                  disabled={exporting || !overview}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-agri-green hover:bg-agri-green-light text-white text-xs font-bold shadow-sm transition cursor-pointer disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5 text-agri-gold" />
                  <span>{exporting ? 'Exporting...' : 'Export Excel (.xlsx)'}</span>
                </button>
              )}
            </div>
          </div>

          {/* Primary Period Switchers + Quick Shortcuts + Contextual Pickers */}
          <div className="pt-3 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {/* Quick Shortcuts */}
              {[
                { id: 'today', label: 'Today' },
                { id: 'yesterday', label: 'Yesterday' },
              ].map((btn) => (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => handleRangeChange(btn.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                    range === btn.id
                      ? 'bg-agri-gold text-[#01422e] shadow-sm'
                      : 'bg-amber-50/70 text-amber-900 hover:bg-amber-100/70'
                  }`}
                >
                  {btn.label}
                </button>
              ))}

              <span className="h-4 w-px bg-gray-200 mx-1 hidden sm:inline-block" />

              {/* Main Cadences */}
              {[
                { id: 'weekly', label: 'Weekly (Mon-Sun)' },
                { id: 'monthly', label: 'Monthly' },
                { id: 'yearly', label: 'Yearly' },
                { id: 'custom', label: 'Custom Date Range' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleRangeChange(tab.id)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                    range === tab.id
                      ? 'bg-agri-green text-white shadow-sm'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200/70'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Contextual Period Inputs */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {range === 'weekly' && (
                <label className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-3 py-1.5">
                  <span className="font-semibold text-gray-600">Week containing:</span>
                  <input
                    type="date"
                    value={weekStart}
                    onChange={(e) => setWeekStart(e.target.value)}
                    className="bg-transparent font-bold text-gray-900 outline-none"
                  />
                </label>
              )}

              {range === 'monthly' && (
                <>
                  <select
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(Number(e.target.value))}
                    className="px-3 py-1.5 rounded-xl border border-gray-200 bg-gray-50 font-bold text-gray-800"
                  >
                    {monthNames.map((m, idx) => (
                      <option key={m} value={idx + 1}>{m}</option>
                    ))}
                  </select>
                  <select
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(Number(e.target.value))}
                    className="px-3 py-1.5 rounded-xl border border-gray-200 bg-gray-50 font-bold text-gray-800"
                  >
                    {yearOptions.map((y) => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </>
              )}

              {range === 'yearly' && (
                <>
                  <select
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(Number(e.target.value))}
                    className="px-3 py-1.5 rounded-xl border border-gray-200 bg-gray-50 font-bold text-gray-800"
                  >
                    {yearOptions.map((y) => (
                      <option key={y} value={y}>{isFY ? `FY ${y}-${String(y + 1).slice(-2)}` : y}</option>
                    ))}
                  </select>
                  <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-gray-200 bg-gray-50 font-semibold text-gray-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isFY}
                      onChange={(e) => setIsFY(e.target.checked)}
                      className="accent-agri-green"
                    />
                    <span>Financial Year (Apr-Mar)</span>
                  </label>
                </>
              )}

              {range === 'custom' && (
                <div className="flex flex-wrap items-center gap-2">
                  <label className="flex items-center gap-1.5 bg-gray-50 border border-gray-200 rounded-xl px-2.5 py-1.5">
                    <span className="text-gray-500 font-semibold">From:</span>
                    <input
                      type="date"
                      value={customStart}
                      onChange={(e) => setCustomStart(e.target.value)}
                      className="bg-transparent font-bold text-gray-900 outline-none"
                    />
                  </label>
                  <label className="flex items-center gap-1.5 bg-gray-50 border border-gray-200 rounded-xl px-2.5 py-1.5">
                    <span className="text-gray-500 font-semibold">To:</span>
                    <input
                      type="date"
                      value={customEnd}
                      onChange={(e) => setCustomEnd(e.target.value)}
                      className="bg-transparent font-bold text-gray-900 outline-none"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => fetchOverview({ range: 'custom', startDate: customStart, endDate: customEnd })}
                    className="px-3.5 py-1.5 rounded-xl bg-agri-gold text-[#01422e] font-bold hover:brightness-95 transition cursor-pointer"
                  >
                    Apply Range
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Section 01: Core Financial & Operations KPI Grid (12 Clickable Redirect Cards) */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6 gap-3.5 sm:gap-4">
          {/* 1. Total Sales */}
          <Link
            href="/admin/sales"
            className="bg-white p-4 rounded-2xl border border-gray-100 hover:border-agri-green shadow-sm hover:shadow transition flex flex-col justify-between"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center text-xs font-bold text-gray-500">
                <span>Total Sales (Excl. GST)</span>
                <MetricTooltip text={kpis.totalSales?.definition} />
              </div>
              <div className="w-8 h-8 rounded-xl bg-emerald-50 flex items-center justify-center text-agri-green">
                <TrendingUp className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-sans font-bold tabular-nums text-gray-900">
                {loading ? '...' : formatINR(kpis.totalSales?.value)}
              </div>
              <div className="mt-1.5 flex items-center justify-between gap-2">
                <DeltaBadge percent={kpis.totalSales?.deltaPercent} />
                <span className="text-[10px] text-gray-400">Prev: {formatINR(kpis.totalSales?.previous)}</span>
              </div>
            </div>
          </Link>

          {/* 2. Net Revenue */}
          <Link
            href="/admin/sales"
            className="bg-white p-4 rounded-2xl border border-gray-100 hover:border-teal-400 shadow-sm hover:shadow transition flex flex-col justify-between"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center text-xs font-bold text-gray-500">
                <span>Net Revenue</span>
                <MetricTooltip text={kpis.netRevenue?.definition} />
              </div>
              <div className="w-8 h-8 rounded-xl bg-teal-50 flex items-center justify-center text-teal-700">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-sans font-bold tabular-nums text-agri-green">
                {loading ? '...' : formatINR(kpis.netRevenue?.value)}
              </div>
              <div className="mt-1.5 flex items-center justify-between gap-2">
                <DeltaBadge percent={kpis.netRevenue?.deltaPercent} />
                <span className="text-[10px] text-gray-400 truncate">
                  Disc: {formatINR(kpis.netRevenue?.totalDiscounts)}
                </span>
              </div>
            </div>
          </Link>

          {/* 3. Total Orders */}
          <Link
            href="/admin/orders"
            className="bg-white p-4 rounded-2xl border border-gray-100 hover:border-amber-400 shadow-sm hover:shadow transition flex flex-col justify-between"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center text-xs font-bold text-gray-500">
                <span>Total Orders</span>
                <MetricTooltip text={kpis.totalOrders?.definition} />
              </div>
              <div className="w-8 h-8 rounded-xl bg-amber-50 flex items-center justify-center text-agri-gold-dark">
                <ShoppingBag className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-sans font-bold tabular-nums text-gray-900">
                {loading ? '...' : (kpis.totalOrders?.value ?? 0)}
              </div>
              <div className="mt-1.5 flex items-center justify-between gap-2">
                <DeltaBadge percent={kpis.totalOrders?.deltaPercent} />
                <span className="text-[10px] text-gray-400">Prev: {kpis.totalOrders?.previous ?? 0}</span>
              </div>
            </div>
          </Link>

          {/* 4. Total Customers */}
          <Link
            href="/admin/users"
            className="bg-white p-4 rounded-2xl border border-gray-100 hover:border-purple-400 shadow-sm hover:shadow transition flex flex-col justify-between"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center text-xs font-bold text-gray-500">
                <span>Total Customers</span>
                <MetricTooltip text={kpis.totalCustomers?.definition} />
              </div>
              <div className="w-8 h-8 rounded-xl bg-purple-50 flex items-center justify-center text-purple-600">
                <Users className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-sans font-bold tabular-nums text-gray-900">
                {loading ? '...' : (kpis.totalCustomers?.value ?? 0)}
              </div>
              <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px]">
                <span className="font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full">
                  +{kpis.totalCustomers?.newRegistrations ?? 0} new in period
                </span>
              </div>
            </div>
          </Link>

          {/* 5. Delivered Orders */}
          <Link
            href="/admin/orders?status=Delivered"
            className="bg-white p-4 rounded-2xl border border-gray-100 hover:border-emerald-400 shadow-sm hover:shadow transition flex flex-col justify-between"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center text-xs font-bold text-gray-500">
                <span>Delivered Orders</span>
                <MetricTooltip text={kpis.deliveredOrders?.definition} />
              </div>
              <div className="w-8 h-8 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-700">
                <Truck className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-sans font-bold tabular-nums text-gray-900">
                {loading ? '...' : (kpis.deliveredOrders?.value ?? 0)}
              </div>
              <div className="mt-1.5 flex items-center justify-between gap-2">
                <DeltaBadge percent={kpis.deliveredOrders?.deltaPercent} />
                <span className="text-[10px] text-gray-400">Confirmed Fulfilled</span>
              </div>
            </div>
          </Link>

          {/* 6. Pending Orders */}
          <Link
            href="/admin/orders"
            className="text-left bg-white p-4 rounded-2xl border border-gray-100 hover:border-amber-300 shadow-sm hover:shadow transition flex flex-col justify-between"
          >
            <div className="flex items-center justify-between w-full">
              <div className="flex items-center text-xs font-bold text-gray-500">
                <span>Pending Orders</span>
                <MetricTooltip text={kpis.pendingOrders?.definition} />
              </div>
              <div className="w-8 h-8 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 w-full">
              <div className="text-2xl font-sans font-bold tabular-nums text-amber-700">
                {loading ? '...' : (kpis.pendingOrders?.value ?? 0)}
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[11px] font-semibold">
                <span className="text-gray-500">Live Open: {kpis.pendingOrders?.liveOpenCount ?? 0}</span>
                <span className="text-agri-green inline-flex items-center gap-0.5">
                  Manage <ArrowRight className="w-3 h-3" />
                </span>
              </div>
            </div>
          </Link>

          {/* 7. Cancelled Orders */}
          <Link
            href="/admin/orders?status=Cancelled"
            className="text-left bg-white p-4 rounded-2xl border border-gray-100 hover:border-rose-300 shadow-sm hover:shadow transition flex flex-col justify-between"
          >
            <div className="flex items-center justify-between w-full">
              <div className="flex items-center text-xs font-bold text-gray-500">
                <span>Cancelled Orders</span>
                <MetricTooltip text={kpis.cancelledOrders?.definition} />
              </div>
              <div className="w-8 h-8 rounded-xl bg-rose-50 flex items-center justify-center text-rose-600">
                <XCircle className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 w-full">
              <div className="text-2xl font-sans font-bold tabular-nums text-rose-700">
                {loading ? '...' : (kpis.cancelledOrders?.value ?? 0)}
              </div>
              <div className="mt-1.5 flex items-center justify-between gap-1 text-[10px] font-bold">
                <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700">
                  Manager: {kpis.cancelledOrders?.cancelledByManager ?? 0}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-gray-100 text-gray-700">
                  Other: {kpis.cancelledOrders?.otherCancellations ?? 0}
                </span>
              </div>
            </div>
          </Link>

          {/* 8. Total Refunds */}
          <Link
            href="/admin/returns"
            className="bg-white p-4 rounded-2xl border border-gray-100 hover:border-rose-300 shadow-sm hover:shadow transition flex flex-col justify-between"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center text-xs font-bold text-gray-500">
                <span>Total Refunds</span>
                <MetricTooltip text={kpis.totalRefunds?.definition} />
              </div>
              <div className="w-8 h-8 rounded-xl bg-rose-50 flex items-center justify-center text-rose-600">
                <RotateCcw className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-sans font-bold tabular-nums text-gray-900">
                {loading ? '...' : formatINR(kpis.totalRefunds?.value)}
              </div>
              <div className="mt-1.5 flex items-center justify-between gap-1 text-[10px] text-gray-500 font-semibold">
                <span>{kpis.totalRefunds?.processedCount ?? 0} processed</span>
                <span className="text-amber-700">
                  Pending: {formatINR(kpis.totalRefunds?.pendingAmount)}
                </span>
              </div>
            </div>
          </Link>

          {/* 9. Total Returns */}
          <Link
            href="/admin/returns"
            className="bg-white p-4 rounded-2xl border border-gray-100 hover:border-orange-300 shadow-sm hover:shadow transition flex flex-col justify-between"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center text-xs font-bold text-gray-500">
                <span>Total Returns</span>
                <MetricTooltip text={kpis.totalReturns?.definition} />
              </div>
              <div className="w-8 h-8 rounded-xl bg-orange-50 flex items-center justify-center text-orange-600">
                <AlertTriangle className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-sans font-bold tabular-nums text-gray-900">
                {loading ? '...' : (kpis.totalReturns?.value ?? 0)}
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[10px] font-semibold">
                <span className="text-amber-700">Req: {kpis.totalReturns?.returnRequestsCount ?? 0}</span>
                <span className="text-emerald-700">Done: {kpis.totalReturns?.completedReturnsCount ?? 0}</span>
              </div>
            </div>
          </Link>

          {/* 10. View Stock Products */}
          <Link
            href="/admin/products"
            className="bg-white p-4 rounded-2xl border border-gray-100 hover:border-agri-green shadow-sm hover:shadow transition flex flex-col justify-between"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center text-xs font-bold text-gray-500">
                <span>View Stock Products</span>
                <MetricTooltip text={kpis.stockProducts?.definition} />
              </div>
              <div className="w-8 h-8 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
                <Package className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-sans font-bold tabular-nums text-gray-900">
                {loading ? '...' : (kpis.stockProducts?.totalProducts ?? 0)}
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[10px] font-bold">
                <span className="text-amber-700">Low: {kpis.stockProducts?.lowStockCount ?? 0}</span>
                <span className="text-red-600">Out: {kpis.stockProducts?.outOfStockCount ?? 0}</span>
                <span className="text-agri-green inline-flex items-center gap-0.5">
                  Manage <ArrowRight className="w-2.5 h-2.5" />
                </span>
              </div>
            </div>
          </Link>

          {/* 11. Cancelled by Manager */}
          <Link
            href="/admin/orders?status=Cancelled"
            className="text-left bg-white p-4 rounded-2xl border border-gray-100 hover:border-rose-300 shadow-sm hover:shadow transition flex flex-col justify-between"
          >
            <div className="flex items-center justify-between w-full">
              <div className="flex items-center text-xs font-bold text-gray-500">
                <span>Cancelled by Manager</span>
                <MetricTooltip text="Orders cancelled specifically by Store Managers in the selected period." />
              </div>
              <div className="w-8 h-8 rounded-xl bg-rose-50 flex items-center justify-center text-rose-600">
                <XCircle className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 w-full">
              <div className="text-2xl font-sans font-bold tabular-nums text-rose-700">
                {loading ? '...' : (kpis.cancelledOrders?.cancelledByManager ?? 0)}
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[10px] font-semibold">
                <span className="text-gray-500">Manager initiated</span>
                <span className="text-rose-700">View Orders →</span>
              </div>
            </div>
          </Link>

          {/* 12. Other Cancellations */}
          <Link
            href="/admin/orders?status=Cancelled"
            className="text-left bg-white p-4 rounded-2xl border border-gray-100 hover:border-gray-300 shadow-sm hover:shadow transition flex flex-col justify-between"
          >
            <div className="flex items-center justify-between w-full">
              <div className="flex items-center text-xs font-bold text-gray-500">
                <span>Other Cancellations</span>
                <MetricTooltip text="Orders cancelled by Customer, Head, System, or Other initiators." />
              </div>
              <div className="w-8 h-8 rounded-xl bg-gray-100 flex items-center justify-center text-gray-600">
                <AlertCircle className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 w-full">
              <div className="text-2xl font-sans font-bold tabular-nums text-gray-900">
                {loading ? '...' : (kpis.cancelledOrders?.otherCancellations ?? 0)}
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[10px] font-semibold text-gray-500">
                <span>Cust: {kpis.cancelledOrders?.breakdown?.Customer ?? 0}</span>
                <span>Head/Sys: {(kpis.cancelledOrders?.breakdown?.Head ?? 0) + (kpis.cancelledOrders?.breakdown?.System ?? 0) + (kpis.cancelledOrders?.breakdown?.Other ?? 0)}</span>
              </div>
            </div>
          </Link>
        </section>

        {/* Section 03: Interactive Charts (Full-width Sales Performance + 2-Column Category & Payment Breakdown) */}
        <section className="space-y-6">
          <SalesPerformanceChart data={charts.salesPerformance || []} />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
            <CategorySalesChart categories={charts.categorySales || []} />
            <PaymentModeChart paymentBreakdown={charts.paymentBreakdown} />
          </div>
        </section>

        {/* Section 04 & 06: Dashboard Alert Center + Section 05: Cancellation Accountability */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Alert Center */}
          <div className="lg:col-span-6 bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col">
            <div className="p-5 border-b border-gray-100 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-serif font-bold text-lg text-gray-900 flex items-center gap-2">
                  <Bell className="w-5 h-5 text-red-500" />
                  <span>Action Alerts Center</span>
                  <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-xs font-bold">
                    {alertCenter.unreadCount} unread / {alertCenter.totalCount} active
                  </span>
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Live order fulfillment, shipping/AWB, dispatch & inventory alerts
                </p>
              </div>
            </div>

            {/* Category Filter Pills */}
            <div className="px-4 py-3 bg-gray-50 border-b border-gray-100 flex flex-wrap items-center gap-1.5">
              {ALERT_CATEGORIES.map((cat) => {
                const count =
                  cat === 'All'
                    ? alertCenter.totalCount || 0
                    : alertCenter.categoryCounts?.[cat] || 0;
                const active = alertTab === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setAlertTab(cat)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition cursor-pointer ${
                      active
                        ? 'bg-agri-green text-white shadow-sm'
                        : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    {cat} ({count})
                  </button>
                );
              })}
            </div>

            <div className="divide-y divide-gray-100 max-h-[400px] overflow-y-auto">
              {filteredAlerts.length === 0 ? (
                <div className="p-10 text-center">
                  <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
                  <p className="text-sm font-bold text-gray-800">All clear in {alertTab}!</p>
                  <p className="text-xs text-gray-500 mt-1">
                    No unresolved operational or inventory alerts in this queue.
                  </p>
                </div>
              ) : (
                filteredAlerts.map((al) => (
                  <div
                    key={al.alertKey}
                    className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition ${
                      al.isRead ? 'bg-white' : 'bg-amber-50/35'
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                            PRIORITY_BADGE[al.priority] || 'bg-gray-100 text-gray-700'
                          }`}
                        >
                          {al.priority}
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-gray-100 text-gray-700">
                          {al.category}
                        </span>
                        <span className="text-[10px] font-semibold text-gray-400">Age: {al.age}</span>
                        {!al.isRead && (
                          <span className="w-2 h-2 rounded-full bg-red-500" title="Unread" />
                        )}
                      </div>
                      <h4 className="text-xs font-bold text-gray-900 truncate">{al.title}</h4>
                      <p className="text-[11px] text-gray-600">{al.message}</p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {!al.isRead && (
                        <button
                          type="button"
                          disabled={alertBusyKey === al.alertKey}
                          onClick={() => handleMarkAlertRead(al)}
                          className="px-2.5 py-1.5 rounded-lg border border-gray-200 text-[11px] font-bold text-gray-700 hover:bg-gray-100 transition cursor-pointer"
                        >
                          Mark Read
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={alertBusyKey === al.alertKey}
                        onClick={() => handleResolveAlert(al)}
                        className="px-2.5 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100 transition cursor-pointer"
                        title="Verifies whether underlying order/stock issue is fixed before marking resolved"
                      >
                        Resolve
                      </button>
                      <Link
                        href={al.actionUrl}
                        className="px-2.5 py-1.5 rounded-lg bg-agri-green text-white text-[11px] font-bold hover:bg-agri-green-light transition"
                      >
                        Fix →
                      </Link>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Cancellation Accountability & Audit Panel */}
          <div className="lg:col-span-6 bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col">
            <div className="p-5 border-b border-gray-100 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-serif font-bold text-lg text-gray-900 flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-rose-600" />
                  <span>Cancellation Accountability</span>
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Who cancelled orders, reasons, state transitions & manager-wise counts
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <Filter className="w-3.5 h-3.5 text-gray-400" />
                <select
                  value={cancelInitiatorFilter}
                  onChange={(e) => setCancelInitiatorFilter(e.target.value)}
                  className="text-xs font-bold border border-gray-200 rounded-lg px-2.5 py-1.5 bg-gray-50 text-gray-800"
                >
                  <option value="All">All Initiators</option>
                  <option value="Manager">Manager ({cancelAcc.breakdown?.Manager ?? 0})</option>
                  <option value="Head">Head ({cancelAcc.breakdown?.Head ?? 0})</option>
                  <option value="Customer">Customer ({cancelAcc.breakdown?.Customer ?? 0})</option>
                  <option value="System">System ({cancelAcc.breakdown?.System ?? 0})</option>
                  <option value="Other">Other ({cancelAcc.breakdown?.Other ?? 0})</option>
                </select>
              </div>
            </div>

            {/* Initiator Summary Badges */}
            <div className="px-4 py-2.5 bg-gray-50 border-b border-gray-100 flex flex-wrap items-center gap-2 text-[11px]">
              {['Manager', 'Head', 'Customer', 'System', 'Other'].map((roleKey) => (
                <span
                  key={roleKey}
                  className={`px-2.5 py-1 rounded-lg border font-bold ${INITIATOR_COLORS[roleKey]}`}
                >
                  {roleKey}: {cancelAcc.breakdown?.[roleKey] ?? 0}
                </span>
              ))}
            </div>

            {/* Manager-wise Leaderboard if Manager cancellations exist */}
            {Array.isArray(cancelAcc.managerWiseSummary) && cancelAcc.managerWiseSummary.length > 0 && (
              <div className="px-4 py-2.5 bg-rose-50/50 border-b border-rose-100 text-xs">
                <div className="font-bold text-rose-800 mb-1">Manager-wise Cancellation Breakdown:</div>
                <div className="flex flex-wrap gap-2">
                  {cancelAcc.managerWiseSummary.map((m) => (
                    <span key={m.actorId} className="px-2.5 py-1 rounded-lg bg-white border border-rose-200 text-rose-900 font-semibold text-[11px]">
                      {m.actorName}: <strong>{m.count}</strong> orders ({formatINR(m.totalValue)})
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="divide-y divide-gray-100 max-h-[360px] overflow-y-auto">
              {filteredCancelLogs.length === 0 ? (
                <div className="p-10 text-center">
                  <ShieldCheck className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
                  <p className="text-sm font-bold text-gray-800">No cancellations recorded for this filter</p>
                  <p className="text-xs text-gray-500 mt-1">
                    Cancellations performed by customers, managers, or head appear here with full audit reasons.
                  </p>
                </div>
              ) : (
                filteredCancelLogs.map((log) => (
                  <div key={log.orderId} className="p-4 flex flex-col gap-1.5 text-xs hover:bg-gray-50/70 transition">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/admin/orders?select=${encodeURIComponent(log.orderNumber)}`}
                          className="font-mono font-bold text-agri-green hover:underline"
                        >
                          {log.orderNumber}
                        </Link>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                            INITIATOR_COLORS[log.initiatorType] || INITIATOR_COLORS.Other
                          }`}
                        >
                          {log.initiatorType}
                        </span>
                        <span className="text-[11px] font-semibold text-gray-700">by {log.actorName}</span>
                      </div>
                      <span className="font-bold text-gray-900">{formatINR(log.totalAmount)}</span>
                    </div>
                    <p className="text-[11px] text-gray-600">
                      <strong>Reason:</strong> {log.reason}
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-gray-400">
                      <span>
                        Transition: <strong className="text-gray-600">{log.previousStatus}</strong> →{' '}
                        <strong className="text-rose-700">{log.newStatus}</strong> • Refund: {log.refundStatus}
                      </span>
                      <span>{new Date(log.cancelledAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        {/* Quick Operations Shortcut Bar + Recent Period Orders */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <h2 className="font-serif font-bold text-lg text-gray-900 mb-3">Quick Store Operations</h2>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              {[
                { label: 'Orders & Tracking', href: '/admin/orders', key: 'orders' },
                { label: 'Product Catalog', href: '/admin/products', key: 'products' },
                { label: 'Sales & Accounts', href: '/admin/sales', key: 'sales' },
                { label: 'Registered Users', href: '/admin/users', key: 'customers' },
                { label: 'Coupons & Offers', href: '/admin/coupons', key: 'content' },
                { label: 'Activity Logs', href: '/admin/activity-logs', key: 'settings' },
              ]
                .filter((q) => isHead || canAccessModule(q.key))
                .map((q) => (
                <Link
                  key={q.href}
                  href={q.href}
                  className="p-3 rounded-xl border border-gray-100 bg-gray-50/70 hover:bg-agri-green hover:text-white font-bold text-gray-800 flex items-center justify-between transition"
                >
                  <span>{q.label}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              ))}
            </div>
          </div>

          <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h2 className="font-serif font-bold text-lg text-gray-900">Recent Orders in Selected Period</h2>
                <p className="text-xs text-gray-500">Live customer orders synchronized with storefront checkout</p>
              </div>
              <Link href="/admin/orders" className="text-xs font-bold text-agri-green hover:underline">
                View All Orders →
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100 text-[10px] font-bold uppercase tracking-wider text-gray-500">
                    <th className="py-3 px-4">Order #</th>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Payment</th>
                    <th className="py-3 px-4">Total</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-xs">
                  {(overview?.exportDatasets?.orderAndCancellationRows || []).slice(0, 6).map((order) => (
                    <tr key={order.orderNumber} className="hover:bg-gray-50/70">
                      <td className="py-3 px-4 font-mono font-bold text-agri-green">{order.orderNumber}</td>
                      <td className="py-3 px-4 font-semibold text-gray-800">{order.customerName}</td>
                      <td className="py-3 px-4 text-gray-600">
                        {order.paymentMethod} ({order.paymentStatus})
                      </td>
                      <td className="py-3 px-4 font-bold text-gray-900">{formatINR(order.totalAmount)}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                            order.currentStatus === 'Delivered'
                              ? 'bg-emerald-50 text-emerald-700'
                              : order.currentStatus === 'Cancelled'
                              ? 'bg-rose-50 text-rose-700'
                              : 'bg-amber-50 text-amber-800'
                          }`}
                        >
                          {order.currentStatus}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Link
                          href={`/admin/orders?select=${encodeURIComponent(order.orderNumber)}`}
                          className="text-agri-green font-bold hover:underline"
                        >
                          Manage
                        </Link>
                      </td>
                    </tr>
                  ))}
                  {!(overview?.exportDatasets?.orderAndCancellationRows || []).length && (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-gray-400">
                        No customer orders placed during this reporting window.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </main>

      {/* Pending Orders Drill-down Modal */}
      {pendingModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[85vh] overflow-hidden shadow-2xl flex flex-col">
            <div className="bg-agri-green p-4 text-white flex items-center justify-between">
              <div>
                <h3 className="font-serif font-bold text-base">
                  Pending Orders Queue ({overview?.pendingOrdersPreview?.length || 0})
                </h3>
                <p className="text-[11px] text-emerald-100">Orders placed in selected period awaiting confirmation or delivery</p>
              </div>
              <button onClick={() => setPendingModalOpen(false)} className="p-1 text-white/80 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="overflow-y-auto divide-y divide-gray-100 p-4">
              {(overview?.pendingOrdersPreview || []).map((ord) => (
                <div key={ord.orderNumber} className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div>
                    <div className="font-mono font-bold text-agri-green">{ord.orderNumber}</div>
                    <div className="text-gray-700 font-semibold">{ord.customerName} • {ord.customerPhone}</div>
                    <div className="text-[11px] text-gray-400">
                      Age: {ord.age} • Status: {ord.currentStatus} • AWB: {ord.trackingNumber || 'Missing'}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-gray-900">{formatINR(ord.totalAmount)}</span>
                    <Link
                      href={`/admin/orders?select=${encodeURIComponent(ord.orderNumber)}`}
                      className="px-3 py-1.5 rounded-lg bg-agri-green text-white font-bold hover:bg-agri-green-light transition"
                    >
                      Update Status
                    </Link>
                  </div>
                </div>
              ))}
              {!(overview?.pendingOrdersPreview || []).length && (
                <p className="py-8 text-center text-gray-400 text-sm">No pending orders in this reporting period.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Cancellation Breakdown Modal */}
      {cancelModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[85vh] overflow-hidden shadow-2xl flex flex-col">
            <div className="bg-rose-700 p-4 text-white flex items-center justify-between">
              <div>
                <h3 className="font-serif font-bold text-base">
                  Cancelled Orders & Accountability ({cancelAcc.logs?.length || 0})
                </h3>
                <p className="text-[11px] text-rose-100">
                  Manager: {kpis.cancelledOrders?.cancelledByManager ?? 0} | Other: {kpis.cancelledOrders?.otherCancellations ?? 0}
                </p>
              </div>
              <button onClick={() => setCancelModalOpen(false)} className="p-1 text-white/80 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="overflow-y-auto divide-y divide-gray-100 p-4">
              {(cancelAcc.logs || []).map((log) => (
                <div key={log.orderId} className="py-3 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-agri-green">{log.orderNumber}</span>
                    <span className={`px-2 py-0.5 rounded-full border font-bold text-[10px] ${INITIATOR_COLORS[log.initiatorType] || INITIATOR_COLORS.Other}`}>
                      {log.initiatorType} • {log.actorName}
                    </span>
                  </div>
                  <p className="text-gray-600">Reason: {log.reason}</p>
                  <p className="text-[11px] text-gray-400">
                    {log.previousStatus} → {log.newStatus} • Amount: {formatINR(log.totalAmount)} • Refund: {log.refundStatus}
                  </p>
                </div>
              ))}
              {!(cancelAcc.logs || []).length && (
                <p className="py-8 text-center text-gray-400 text-sm">No cancelled orders in this period.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
