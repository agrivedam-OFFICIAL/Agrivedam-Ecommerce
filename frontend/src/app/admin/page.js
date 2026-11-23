"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import AdminHeader from '../../components/AdminHeader';
import { api } from '../../lib/api';
import {
  TrendingUp,
  Package,
  Layers,
  Truck,
  Users,
  AlertTriangle,
  ArrowRight,
  ExternalLink,
  PlusCircle,
  Clock,
  Sparkles,
  Flame
} from 'lucide-react';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState(null);
  const [recentOrders, setRecentOrders] = useState([]);
  const [lowStockItems, setLowStockItems] = useState([]);
  const [outOfStockItems, setOutOfStockItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const res = await api.getAdminStats();
        if (res.success) {
          setStats(res.stats);
          setRecentOrders(res.recentOrders || []);
          setLowStockItems(res.lowStockItems || []);
          setOutOfStockItems(res.outOfStockItems || []);
        }
      } catch (err) {
        console.error('Error loading admin stats:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  return (
    <>
      <AdminHeader
        title="Admin Dashboard"
        subtitle="Full administrative control over Agrivedam store, inventory, tracking, and users"
      />

      <main className="p-3.5 sm:p-6 lg:p-8 space-y-6 sm:space-y-8">
        {/* Out of Stock & Minimum Stock Alert Messages */}
        {(outOfStockItems.length > 0 || lowStockItems.length > 0) && (
          <div className="space-y-3">
            {outOfStockItems.length > 0 && (
              <div className="p-4 rounded-2xl bg-red-50 border border-red-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-red-600 text-white flex items-center justify-center shrink-0 mt-0.5">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-serif font-bold text-sm text-red-900">
                      Out of Stock Alert ({outOfStockItems.length} {outOfStockItems.length === 1 ? 'Product' : 'Products'})
                    </h4>
                    <p className="text-xs text-red-700 mt-0.5 leading-relaxed">
                      Stock 0 ho chuka hai:{' '}
                      <span className="font-bold">
                        {outOfStockItems.map((p) => p.name).join(', ')}
                      </span>
                    </p>
                  </div>
                </div>
                <Link
                  href="/admin/products"
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl transition whitespace-nowrap self-start sm:self-center"
                >
                  Restock Now →
                </Link>
              </div>
            )}

            {lowStockItems.length > 0 && (
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 mt-0.5">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-serif font-bold text-sm text-amber-950">
                      Minimum Stock Alert ({lowStockItems.length} {lowStockItems.length === 1 ? 'Product' : 'Products'})
                    </h4>
                    <p className="text-xs text-amber-900 mt-0.5 leading-relaxed">
                      Stock minimum alert limit tak pahuch gaya hai:{' '}
                      <span className="font-bold">
                        {lowStockItems
                          .map((p) => `${p.name} (${p.stock} left / Alert: ${p.minStockAlert ?? 10})`)
                          .join(', ')}
                      </span>
                    </p>
                  </div>
                </div>
                <Link
                  href="/admin/products"
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl transition whitespace-nowrap self-start sm:self-center"
                >
                  Manage Stock →
                </Link>
              </div>
            )}
          </div>
        )}

        {/* KPI Metrics Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
          
          <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-agri-cream-dark shadow-xs flex items-center justify-between">
            <div className="min-w-0 pr-1">
              <p className="text-[10px] sm:text-[11px] font-bold text-gray-500 uppercase tracking-wider truncate">Total Sales</p>
              <h3 className="font-serif text-base sm:text-xl lg:text-2xl font-bold text-agri-green mt-0.5 sm:mt-1 truncate">
                ₹{(stats?.totalSales ?? 0).toLocaleString('en-IN')}
              </h3>
              <p className="text-[9px] sm:text-[10px] text-emerald-600 font-semibold mt-0.5 truncate">Verified revenue</p>
            </div>
            <div className="w-8 h-8 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <TrendingUp className="w-4 h-4 sm:w-6 sm:h-6" />
            </div>
          </div>

          <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-agri-cream-dark shadow-xs flex items-center justify-between">
            <div className="min-w-0 pr-1">
              <p className="text-[10px] sm:text-[11px] font-bold text-gray-500 uppercase tracking-wider truncate">Total Orders</p>
              <h3 className="font-serif text-base sm:text-xl lg:text-2xl font-bold text-gray-900 mt-0.5 sm:mt-1 truncate">
                {stats?.totalOrders ?? 0}
              </h3>
              <p className="text-[9px] sm:text-[10px] text-agri-gold-dark font-semibold mt-0.5 truncate">
                {(stats?.totalOrders ?? 0) === 0 ? 'No orders placed' : 'Live tracking active'}
              </p>
            </div>
            <div className="w-8 h-8 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-amber-50 text-agri-gold-dark flex items-center justify-center shrink-0">
              <Truck className="w-4 h-4 sm:w-6 sm:h-6" />
            </div>
          </div>

          <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-agri-cream-dark shadow-xs flex items-center justify-between">
            <div className="min-w-0 pr-1">
              <p className="text-[10px] sm:text-[11px] font-bold text-gray-500 uppercase tracking-wider truncate">Active Products</p>
              <h3 className="font-serif text-base sm:text-xl lg:text-2xl font-bold text-gray-900 mt-0.5 sm:mt-1 truncate">
                {stats?.totalProducts ?? 0}
              </h3>
              <p className="text-[9px] sm:text-[10px] text-gray-400 font-semibold mt-0.5 truncate">
                {(stats?.totalProducts ?? 0) === 0 ? 'No products in store' : `${stats.totalProducts} store items`}
              </p>
            </div>
            <div className="w-8 h-8 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <Package className="w-4 h-4 sm:w-6 sm:h-6" />
            </div>
          </div>

          <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-agri-cream-dark shadow-xs flex items-center justify-between">
            <div className="min-w-0 pr-1">
              <p className="text-[10px] sm:text-[11px] font-bold text-gray-500 uppercase tracking-wider truncate">Registered Users</p>
              <h3 className="font-serif text-base sm:text-xl lg:text-2xl font-bold text-gray-900 mt-0.5 sm:mt-1 truncate">
                {stats?.totalUsers ?? 0}
              </h3>
              <p className="text-[9px] sm:text-[10px] text-purple-600 font-semibold mt-0.5 truncate">Customer accounts</p>
            </div>
            <div className="w-8 h-8 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
              <Users className="w-4 h-4 sm:w-6 sm:h-6" />
            </div>
          </div>

        </div>

        {/* Quick Admin Actions Row */}
        <div className="bg-agri-cream/30 p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl border border-agri-cream-dark">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-serif font-bold text-xs sm:text-sm text-agri-green flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-agri-gold" />
              <span>Admin Fast Commands</span>
            </h3>
            <span className="text-[9px] sm:text-[10px] text-gray-500 font-medium">Quick Shortcuts</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-3">
            <Link
              href="/admin/categories"
              className="p-3 bg-white rounded-xl border border-agri-cream-dark hover:border-agri-green shadow-xs transition flex flex-col items-center text-center text-xs font-bold text-gray-800"
            >
              <Layers className="w-5 h-5 text-agri-green mb-1" />
              <span>Category Division</span>
              <span className="text-[9px] text-gray-400 font-normal">Ghee, Atta, Spices</span>
            </Link>

            <Link
              href="/admin/products"
              className="p-2.5 sm:p-3 bg-white rounded-xl border border-agri-cream-dark hover:border-agri-green shadow-xs transition flex flex-col items-center text-center text-[11px] sm:text-xs font-bold text-gray-800"
            >
              <PlusCircle className="w-4 h-4 sm:w-5 sm:h-5 text-agri-green mb-1" />
              <span>Product Manager</span>
              <span className="text-[8px] sm:text-[9px] text-gray-400 font-normal">Add & Edit Stock</span>
            </Link>

            <Link
              href="/admin/only-for-you"
              className="p-3 bg-white rounded-xl border border-agri-cream-dark hover:border-agri-green shadow-xs transition flex flex-col items-center text-center text-xs font-bold text-gray-800"
            >
              <Flame className="w-5 h-5 text-amber-600 mb-1" />
              <span>Only For You</span>
              <span className="text-[9px] text-gray-400 font-normal">Showcase Highlights</span>
            </Link>

            <Link
              href="/admin/delivery"
              className="p-3 bg-white rounded-xl border border-agri-cream-dark hover:border-agri-green shadow-xs transition flex flex-col items-center text-center text-xs font-bold text-gray-800"
            >
              <Truck className="w-5 h-5 text-emerald-700 mb-1" />
              <span>Delivery Rules</span>
              <span className="text-[9px] text-gray-400 font-normal">Free Threshold & Fee</span>
            </Link>

            <Link
              href="/admin/orders"
              className="p-3 bg-white rounded-xl border border-agri-cream-dark hover:border-agri-green shadow-xs transition flex flex-col items-center text-center text-xs font-bold text-gray-800"
            >
              <Truck className="w-5 h-5 text-agri-green mb-1" />
              <span>Update Tracking</span>
              <span className="text-[9px] text-gray-400 font-normal">Manual Timeline</span>
            </Link>

            <Link
              href="/admin/users"
              className="p-3 bg-white rounded-xl border border-agri-cream-dark hover:border-agri-green shadow-xs transition flex flex-col items-center text-center text-xs font-bold text-gray-800"
            >
              <Users className="w-5 h-5 text-agri-green mb-1" />
              <span>Users Info</span>
              <span className="text-[9px] text-gray-400 font-normal">Customer Accounts</span>
            </Link>
          </div>
        </div>

        {/* Recent Orders with Quick Tracking Control */}
        <div className="bg-white rounded-3xl border border-agri-cream-dark p-6 shadow-xs">
          <div className="flex items-center justify-between pb-4 border-b border-gray-100 mb-4">
            <div>
              <h3 className="font-serif font-bold text-base text-agri-green">
                Recent Orders & Live Consignments
              </h3>
              <p className="text-xs text-gray-500">Orders placed by customers waiting for fulfillment</p>
            </div>
            <Link
              href="/admin/orders"
              className="text-xs font-bold text-agri-green hover:underline flex items-center gap-1"
            >
              <span>Manage All Orders</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Mobile Swipe Hint */}
          <div className="sm:hidden flex items-center justify-between px-3.5 py-1.5 bg-[#fbf8f5] text-[10px] text-stone-500 border-b border-[#dfcbba]/40">
            <span>Swipe sideways to view full orders table</span>
            <span className="font-mono text-xs text-agri-gold">⟷</span>
          </div>

          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full text-left text-xs min-w-[680px] whitespace-nowrap">
              <thead>
                <tr className="bg-agri-cream/20 text-gray-600 border-b border-agri-cream-dark">
                  <th className="py-2.5 px-3 font-bold">Order ID</th>
                  <th className="py-2.5 px-3 font-bold">Customer Name</th>
                  <th className="py-2.5 px-3 font-bold">Items Count</th>
                  <th className="py-2.5 px-3 font-bold">Amount</th>
                  <th className="py-2.5 px-3 font-bold">Current Status</th>
                  <th className="py-2.5 px-3 font-bold text-right">Tracking Update</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {recentOrders.map((ord) => (
                  <tr key={ord._id || ord.orderNumber} className="hover:bg-agri-cream/10">
                    <td className="py-3 px-3 font-mono font-bold text-agri-green">
                      {String(ord.orderNumber || '').replace(/^#/, '')}
                    </td>
                    <td className="py-3 px-3">
                      <p className="font-semibold text-gray-900">{ord.customerDetails?.name || 'Customer'}</p>
                      <p className="text-[10px] text-gray-400">{ord.customerDetails?.phone || ''}</p>
                    </td>
                    <td className="py-3 px-3 font-medium">
                      {ord.items?.length || 0} items
                    </td>
                    <td className="py-3 px-3 font-bold text-gray-900">
                      ₹{ord.totalAmount}
                    </td>
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-200">
                        {ord.currentStatus}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <Link
                        href={`/admin/orders?select=${ord.orderNumber}`}
                        className="inline-flex items-center gap-1 px-3 py-1 bg-agri-green text-agri-gold font-bold text-[11px] rounded-lg hover:bg-agri-green-light transition"
                      >
                        <Truck className="w-3 h-3" />
                        <span>Update Tracking</span>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </main>
    </>
  );
}
