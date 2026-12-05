"use client";

import React, { useState, useEffect } from 'react';
import AdminHeader from '../../../components/AdminHeader';
import FeedbackBanner from '../../../components/FeedbackBanner';
import ConfirmModal from '../../../components/ConfirmModal';
import { api } from '../../../lib/api';
import { useAuth } from '../../../context/AuthContext';
import {
  Users,
  Search,
  Mail,
  Phone,
  Trash2,
  ShieldCheck,
  Ban,
  Download,
  Printer,
  RefreshCw,
  UserCheck,
  UserX
} from 'lucide-react';

export default function AdminUsersPage() {
  const { isHead, canAccessModule, canPerformAction } = useAuth();
  const canViewCustomers = isHead || canAccessModule('customers');
  const canExportCustomers = isHead || canPerformAction('customers', 'export');

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [actionLoading, setActionLoading] = useState(null);
  const [feedback, setFeedback] = useState({ text: '', type: '' });

  useEffect(() => {
    if (!feedback?.text) return;
    const t = setTimeout(() => setFeedback({ text: '', type: '' }), 5000);
    return () => clearTimeout(t);
  }, [feedback]);

  // Custom Agrivedam Confirmation Modal (No native JS alert/confirm)
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    confirmText: '',
    cancelText: 'Cancel',
    type: 'danger',
    onConfirm: null,
    loading: false
  });

  const loadUsers = async () => {
    try {
      setLoading(true);
      const res = await api.getUsers();
      if (res && res.success) {
        // STRICT FILTER: Only show users whose role is strictly 'user'
        const realCustomers = (res.users || []).filter((u) => u.role === 'user');
        setUsers(realCustomers);
      }
    } catch (err) {
      console.error('Error loading users:', err);
      setFeedback({ text: 'Failed to load customer list from database', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!canViewCustomers) {
      setLoading(false);
      return;
    }
    loadUsers();
  }, [canViewCustomers]);

  if (!canViewCustomers) {
    return (
      <>
        <AdminHeader title="Registered Users" subtitle="Restricted Module" />
        <main className="p-6 max-w-2xl mx-auto">
          <div className="bg-white rounded-3xl border border-red-200 p-8 text-center shadow-xs">
            <ShieldCheck className="w-10 h-10 text-red-500 mx-auto mb-3" />
            <h2 className="font-serif text-lg font-bold text-[#01422e] mb-1">Access Denied</h2>
            <p className="text-xs text-stone-600">You do not have permission to view Customer Accounts.</p>
          </div>
        </main>
      </>
    );
  }

  // Filter only real users with role 'user'
  const customerUsers = users.filter((u) => u.role === 'user');

  // Summary Metrics Cards
  const totalCustomers = customerUsers.length;
  const activeCustomers = customerUsers.filter((u) => !u.isBlocked).length;
  const blockedCustomers = customerUsers.filter((u) => u.isBlocked).length;

  // Search Filter
  const filtered = customerUsers.filter((u) => {
    const q = search.toLowerCase().trim();
    if (!q) return true;
    return (
      u.name?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q) ||
      u.phone?.toLowerCase().includes(q) ||
      (typeof u.deliveryAddress === 'string' && u.deliveryAddress.toLowerCase().includes(q))
    );
  });

  // Action: Toggle Block / Activate with Custom Confirm Modal
  const handleToggleBlock = (u) => {
    const isCurrentlyBlocked = Boolean(u.isBlocked);
    const actionText = isCurrentlyBlocked ? 'activate' : 'temporarily block';
    
    setConfirmModal({
      isOpen: true,
      title: isCurrentlyBlocked ? 'Activate Customer Account?' : 'Temporarily Block Customer?',
      message: isCurrentlyBlocked
        ? `Are you sure you want to activate customer "${u.name || u.email}"? They will be able to log in and place orders again.`
        : `Are you sure you want to temporarily block customer "${u.name || u.email}"? They will be logged out immediately and restricted from login until reactivated.`,
      confirmText: isCurrentlyBlocked ? 'Activate Customer' : 'Block Customer',
      cancelText: 'Cancel',
      type: isCurrentlyBlocked ? 'success' : 'warning',
      loading: false,
      onConfirm: async () => {
        try {
          setConfirmModal((prev) => ({ ...prev, loading: true }));
          setActionLoading(u._id || u.id);
          const res = await api.toggleBlockUser(u._id || u.id);
          if (res && res.success) {
            setFeedback({
              text: isCurrentlyBlocked
                ? `Customer "${u.name || u.email}" activated successfully.`
                : `Customer "${u.name || u.email}" is now temporarily blocked.`,
              type: 'success'
            });
            setUsers((prev) =>
              prev.map((item) =>
                (item._id === u._id || item.id === u.id) ? { ...item, isBlocked: !isCurrentlyBlocked } : item
              )
            );
          } else {
            setFeedback({ text: res?.message || 'Failed to update user status', type: 'error' });
          }
        } catch (err) {
          setFeedback({ text: 'Error connecting to server', type: 'error' });
        } finally {
          setActionLoading(null);
          setConfirmModal((prev) => ({ ...prev, isOpen: false, loading: false }));
        }
      }
    });
  };

  // Action: Permanent Delete Customer with Custom Confirm Modal
  const handleDeleteUser = (u) => {
    setConfirmModal({
      isOpen: true,
      title: 'Delete Customer Permanently?',
      message: `Are you sure you want to permanently delete customer "${u.name || u.email}" from the database? This action cannot be undone and will permanently erase their customer profile.`,
      confirmText: 'Delete Permanently',
      cancelText: 'Cancel',
      type: 'danger',
      loading: false,
      onConfirm: async () => {
        try {
          setConfirmModal((prev) => ({ ...prev, loading: true }));
          setActionLoading(u._id || u.id);
          const res = await api.deleteUser(u._id || u.id);
          if (res && res.success) {
            setFeedback({
              text: `Customer "${u.name || u.email}" permanently deleted.`,
              type: 'success'
            });
            setUsers((prev) => prev.filter((item) => item._id !== u._id && item.id !== u.id));
          } else {
            setFeedback({ text: res?.message || 'Failed to delete customer', type: 'error' });
          }
        } catch (err) {
          setFeedback({ text: 'Error connecting to server', type: 'error' });
        } finally {
          setActionLoading(null);
          setConfirmModal((prev) => ({ ...prev, isOpen: false, loading: false }));
        }
      }
    });
  };

  // Download CSV with clear heading
  const handleDownloadCSV = () => {
    if (!filtered.length) {
      alert('No user data to export.');
      return;
    }

    const titleRow = `"AGRIVEDAM - REGISTERED CUSTOMERS DATABASE (Exported on ${new Date().toLocaleDateString('en-IN')})"`;
    const headers = ['Name', 'Mobile No.', 'Email', 'Address', 'Registration Date', 'Status'];
    const rows = filtered.map((u) => [
      `"${(u.name || 'N/A').replace(/"/g, '""')}"`,
      `"${(u.phone || 'N/A').replace(/"/g, '""')}"`,
      `"${(u.email || 'N/A').replace(/"/g, '""')}"`,
      `"${(u.deliveryAddress && u.deliveryAddress !== 'Not Provided Yet' && u.deliveryAddress !== 'N/A' ? u.deliveryAddress : (u.address?.street ? `${u.address.street}, ${u.address.city || ''}` : 'N/A')).replace(/"/g, '""')}"`,
      `"${u.createdAt ? new Date(u.createdAt).toLocaleDateString('en-IN') : 'N/A'}"`,
      `"${u.isBlocked ? 'Blocked' : 'Active'}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [titleRow, '', headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `agrivedam_registered_users_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Print Table
  const handlePrint = () => {
    window.print();
  };

  return (
    <>
      <AdminHeader
        title="Registered Users & Customer Database"
        subtitle="View registered customer accounts stored upon login, contact details, addresses, and account status"
      />

      <main className="p-4 sm:p-6 lg:p-8 space-y-6">
        
        {/* Feedback Alert */}
        {feedback.text && (
          <FeedbackBanner
            feedback={feedback}
            onClose={() => setFeedback({ text: '', type: '' })}
          />
        )}

        {/* METRIC CARDS ABOVE TABLE */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 print:hidden">
          
          {/* Card 1: Total Registered Customers */}
          <div className="bg-white rounded-3xl border border-agri-cream-dark p-5 shadow-xs flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-agri-cream/60 border border-agri-cream-dark flex items-center justify-center text-[#01422e] flex-shrink-0">
              <Users className="w-6 h-6 text-agri-gold-dark" />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
                Total Registered Customers
              </span>
              <h3 className="font-sans text-2xl font-bold tabular-nums text-[#01422e]">
                {totalCustomers}
              </h3>
              <p className="text-[10px] text-gray-400">Database user accounts</p>
            </div>
          </div>

          {/* Card 2: Active Customers */}
          <div className="bg-white rounded-3xl border border-agri-cream-dark p-5 shadow-xs flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 flex-shrink-0">
              <UserCheck className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                Active Customers
              </span>
              <h3 className="font-sans text-2xl font-bold tabular-nums text-emerald-800">
                {activeCustomers}
              </h3>
              <p className="text-[10px] text-gray-400">Can login & place orders</p>
            </div>
          </div>

          {/* Card 3: Blocked Customers */}
          <div className="bg-white rounded-3xl border border-agri-cream-dark p-5 shadow-xs flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-red-50 border border-red-200 flex items-center justify-center text-red-600 flex-shrink-0">
              <UserX className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-red-600">
                Blocked Customers
              </span>
              <h3 className="font-sans text-2xl font-bold tabular-nums text-red-700">
                {blockedCustomers}
              </h3>
              <p className="text-[10px] text-gray-400">Temporarily restricted from login</p>
            </div>
          </div>

        </div>

        {/* Search bar & Action Buttons */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-agri-cream-dark shadow-xs print:hidden">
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

          <div className="flex items-center gap-2 sm:gap-3 flex-wrap sm:flex-nowrap justify-between sm:justify-end">
            <button
              onClick={loadUsers}
              className="p-2 sm:px-3 sm:py-2 bg-white border border-[#dfcbba] hover:bg-[#f5efe6] text-[#01422e] rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-2xs"
              title="Refresh"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            {canExportCustomers && (
              <button
                onClick={handleDownloadCSV}
                className="p-2 sm:px-3 sm:py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-300 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-2xs"
                title="Download CSV"
              >
                <Download className="w-3.5 h-3.5 text-emerald-700" />
                <span className="hidden sm:inline">Download CSV</span>
              </button>
            )}

            <button
              onClick={handlePrint}
              className="p-2 sm:px-3 sm:py-2 bg-[#f5efe6] hover:bg-[#ebdcc8] text-[#01422e] border border-[#dfcbba] rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-2xs"
              title="Print Table"
            >
              <Printer className="w-3.5 h-3.5 text-agri-gold-dark" />
              <span className="hidden sm:inline">Print</span>
            </button>
          </div>
        </div>

        {/* Print-Only Report Header */}
        <div className="hidden print:block mb-4 pb-3 border-b-2 border-gray-900">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold font-serif text-gray-900">AGRIVEDAM - Registered Customers Database</h1>
              <p className="text-xs text-gray-600">Official Customer Records • Export Date: {new Date().toLocaleDateString('en-IN')}</p>
            </div>
            <div className="text-right text-xs text-gray-600 font-mono">
              Total Customers: {filtered.length}
            </div>
          </div>
        </div>

        {/* Users Table */}
        <div className="bg-white rounded-2xl border border-[#dfcbba] overflow-hidden shadow-xs">
          
          {/* Mobile Swipe Hint */}
          <div className="sm:hidden flex items-center justify-between px-4 py-2 bg-[#fbf8f5] text-[10px] text-stone-500 border-b border-[#dfcbba]/40 print:hidden">
            <span>Swipe sideways to view full customers table</span>
            <span className="font-mono text-xs text-agri-gold">⟷</span>
          </div>

          {/* Table Container: Auto vertical scroll after ~10 rows (580px) with sticky header */}
          <div className="overflow-x-auto max-h-[580px] overflow-y-auto scrollbar-thin print:max-h-none print:overflow-visible">
            <table className="w-full text-left text-xs min-w-[840px] whitespace-nowrap border-collapse">
              <thead className="sticky top-0 z-10 bg-[#f5efe6] text-gray-700 border-b border-agri-cream-dark shadow-2xs">
                <tr>
                  <th className="py-3 px-4 font-bold">Name</th>
                  <th className="py-3 px-4 font-bold">Mobile No.</th>
                  <th className="py-3 px-4 font-bold">Email</th>
                  <th className="py-3 px-4 font-bold print:w-[45%]">Address</th>
                  <th className="py-3 px-4 font-bold print:hidden">Registration Date</th>
                  <th className="py-3 px-4 font-bold text-center">Status</th>
                  <th className="py-3 px-4 font-bold text-center print:hidden">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {loading ? (
                  <tr>
                    <td colSpan="7" className="py-12 text-center text-gray-500">
                      Loading user database from MongoDB...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="py-12 text-center text-gray-500">
                      {search ? 'No users found matching your search.' : 'No registered customer users in database yet.'}
                    </td>
                  </tr>
                ) : (
                  filtered.map((u) => {
                    const isBusy = actionLoading === (u._id || u.id);

                    return (
                      <tr key={u._id || u.id || u.email} className="hover:bg-agri-cream/10 transition">
                        
                        {/* Name */}
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-agri-green text-agri-gold font-bold flex items-center justify-center flex-shrink-0 text-xs">
                              {u.name?.[0]?.toUpperCase() || 'U'}
                            </div>
                            <span className="font-bold text-gray-900">{u.name || 'N/A'}</span>
                          </div>
                        </td>

                        {/* Mobile No. */}
                        <td className="py-3 px-4 font-medium text-gray-700 font-mono">
                          {u.phone ? (
                            <span>{u.phone}</span>
                          ) : (
                            <span className="text-gray-400 font-semibold font-sans">N/A</span>
                          )}
                        </td>

                        {/* Email */}
                        <td className="py-3 px-4 text-gray-700">
                          {u.email ? (
                            <span className="font-medium">{u.email}</span>
                          ) : (
                            <span className="text-gray-400 font-semibold">N/A</span>
                          )}
                        </td>

                        {/* Address: Expanded width in print */}
                        <td className="py-3 px-4 max-w-xs text-gray-600 print:max-w-none print:w-[45%] print:whitespace-normal">
                          {u.deliveryAddress && u.deliveryAddress !== 'Not Provided Yet' && u.deliveryAddress !== 'N/A' ? (
                            <span className="text-[11px] truncate block print:whitespace-normal" title={u.deliveryAddress}>
                              {u.deliveryAddress}
                            </span>
                          ) : u.address?.street || u.address?.city ? (
                            <span className="text-[11px] truncate block print:whitespace-normal">
                              {u.address.street ? `${u.address.street}, ` : ''}
                              {u.address.city || ''} {u.address.pincode ? `(${u.address.pincode})` : ''}
                            </span>
                          ) : (
                            <span className="text-gray-400 font-semibold">N/A</span>
                          )}
                        </td>

                        {/* Registration Date: Hidden in print as requested */}
                        <td className="py-3 px-4 text-gray-600 font-medium font-mono text-[11px] print:hidden">
                          {u.createdAt ? (
                            new Date(u.createdAt).toLocaleDateString('en-IN', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric'
                            })
                          ) : (
                            <span className="text-gray-400 font-semibold">N/A</span>
                          )}
                        </td>

                        {/* Status Badge */}
                        <td className="py-3 px-4 text-center">
                          {u.isBlocked ? (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-800 border border-red-200">
                              Blocked
                            </span>
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                              Active
                            </span>
                          )}
                        </td>

                        {/* Actions (Block/Activate & Delete - STRICTLY Head Administrator Only) */}
                        <td className="py-3 px-4 text-center print:hidden">
                          {isHead ? (
                            <div className="flex items-center justify-center gap-2">
                              {/* Block / Activate Button with Icon */}
                              <button
                                type="button"
                                onClick={() => handleToggleBlock(u)}
                                disabled={isBusy}
                                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer disabled:opacity-50 flex items-center gap-1.5 ${
                                  u.isBlocked
                                    ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300'
                                    : 'bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300'
                                }`}
                                title={u.isBlocked ? 'Activate customer' : 'Temporarily block customer'}
                              >
                                {u.isBlocked ? (
                                  <>
                                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                                    <span>Activate</span>
                                  </>
                                ) : (
                                  <>
                                    <Ban className="w-3.5 h-3.5 text-amber-700" />
                                    <span>Block</span>
                                  </>
                                )}
                              </button>

                              {/* Delete Button with Icon */}
                              <button
                                type="button"
                                onClick={() => handleDeleteUser(u)}
                                disabled={isBusy}
                                className="px-2.5 py-1 rounded-lg text-xs font-bold bg-red-50 hover:bg-red-100 text-red-700 border border-red-300 transition cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                                title="Delete customer permanently"
                              >
                                <Trash2 className="w-3.5 h-3.5 text-red-600" />
                                <span>Delete</span>
                              </button>
                            </div>
                          ) : (
                            <span className="text-[10px] font-semibold text-stone-400">Head Only</span>
                          )}
                        </td>

                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Global Confirmation Modal */}
        <ConfirmModal
          isOpen={confirmModal.isOpen}
          title={confirmModal.title}
          message={confirmModal.message}
          confirmText={confirmModal.confirmText}
          cancelText={confirmModal.cancelText}
          type={confirmModal.type}
          loading={confirmModal.loading}
          onConfirm={confirmModal.onConfirm}
          onCancel={() => setConfirmModal((prev) => ({ ...prev, isOpen: false }))}
        />

      </main>
    </>
  );
}
