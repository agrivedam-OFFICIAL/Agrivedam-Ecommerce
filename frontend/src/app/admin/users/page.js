"use client";

import React, { useState, useEffect } from 'react';
import AdminHeader from '../../../components/AdminHeader';
import { api } from '../../../lib/api';
import {
  Users,
  Search,
  Mail,
  Phone,
  MapPin,
  Calendar,
  ShoppingBag,
  ShieldCheck,
  UserCheck
} from 'lucide-react';

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const loadUsers = async () => {
    try {
      setLoading(true);
      const res = await api.getUsers();
      if (res.success) {
        setUsers(res.users || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const customerUsers = users.filter((u) => u.role !== 'admin');

  const filtered = customerUsers.filter((u) => {
    const q = search.toLowerCase();
    return (
      u.name?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q) ||
      u.phone?.toLowerCase().includes(q)
    );
  });

  return (
    <>
      <AdminHeader
        title="Registered Users & Customer Database"
        subtitle="View registered customer accounts stored upon login, contact details, addresses, and order volume"
      />

      <main className="p-4 sm:p-6 lg:p-8 space-y-6">
        
        {/* Search bar & Metrics */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-agri-cream-dark shadow-xs">
          <div className="relative flex-1 max-w-md">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search users by name, email, or mobile..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-agri-cream/20 border border-agri-cream-dark rounded-xl focus:outline-none focus:ring-1 focus:ring-agri-green"
            />
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
          </div>

          <div className="flex items-center gap-2 text-xs font-bold text-gray-600">
            <span>Total Customers:</span>
            <span className="text-agri-green font-mono">{customerUsers.length}</span>
          </div>
        </div>

        {/* Users Table */}
        <div className="bg-white rounded-3xl border border-agri-cream-dark overflow-hidden shadow-xs">
          {/* Mobile Swipe Hint */}
          <div className="sm:hidden flex items-center justify-between px-4 py-2 bg-[#fbf8f5] text-[10px] text-stone-500 border-b border-[#dfcbba]/40">
            <span>Swipe sideways to view full customers table</span>
            <span className="font-mono text-xs text-agri-gold">⟷</span>
          </div>

          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full text-left text-xs min-w-[780px] whitespace-nowrap">
              <thead>
                <tr className="bg-agri-cream/30 text-gray-600 border-b border-agri-cream-dark">
                  <th className="py-3 px-4 font-bold">User Information</th>
                  <th className="py-3 px-4 font-bold">Contact Phone</th>
                  <th className="py-3 px-4 font-bold">Saved Delivery Address</th>
                  <th className="py-3 px-4 font-bold">Account Role</th>
                  <th className="py-3 px-4 font-bold">Orders Volume</th>
                  <th className="py-3 px-4 font-bold">Registration Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {loading ? (
                  <tr>
                    <td colSpan="6" className="py-12 text-center text-gray-500">Loading user database...</td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="py-12 text-center text-gray-500">No users found matching your search.</td>
                  </tr>
                ) : (
                  filtered.map((u) => (
                    <tr key={u._id || u.id || u.email} className="hover:bg-agri-cream/10 transition">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-agri-green text-agri-gold font-bold flex items-center justify-center flex-shrink-0">
                            {u.name?.[0]?.toUpperCase() || 'U'}
                          </div>
                          <div>
                            <p className="font-bold text-gray-900">{u.name}</p>
                            <p className="text-[11px] text-gray-400 flex items-center gap-1">
                              <Mail className="w-3 h-3" />
                              <span>{u.email}</span>
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4 font-medium text-gray-700">
                        {u.phone ? (
                          <span className="flex items-center gap-1">
                            <Phone className="w-3 h-3 text-agri-gold-dark" />
                            <span>{u.phone}</span>
                          </span>
                        ) : (
                          <span className="text-gray-300">Not provided</span>
                        )}
                      </td>

                      <td className="py-3 px-4 max-w-xs text-gray-600">
                        {u.address?.street || u.address?.city ? (
                          <div className="text-[11px] truncate">
                            <span>{u.address.street}, </span>
                            <span className="font-semibold">{u.address.city || ''} ({u.address.pincode || ''})</span>
                          </div>
                        ) : (
                          <span className="text-gray-300">No address saved</span>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            u.role === 'admin'
                              ? 'bg-amber-100 text-amber-900 border border-amber-300'
                              : 'bg-emerald-50 text-emerald-800'
                          }`}
                        >
                          {u.role === 'admin' ? '👑 Admin' : '👤 Customer'}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        <span className="font-bold text-agri-green text-xs block">
                          {u.totalOrders || 0} Orders
                        </span>
                        <span className="text-[10px] text-gray-400 font-mono">
                          Spent: ₹{u.totalSpent || 0}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-gray-500 font-medium">
                        {new Date(u.createdAt).toLocaleDateString('en-IN', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric'
                        })}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

      </main>
    </>
  );
}
