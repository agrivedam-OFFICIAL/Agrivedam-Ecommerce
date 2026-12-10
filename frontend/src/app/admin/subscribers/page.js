"use client";

import React, { useState, useEffect } from 'react';
import AdminHeader from '../../../components/AdminHeader';
import FeedbackBanner from '../../../components/FeedbackBanner';
import ConfirmModal from '../../../components/ConfirmModal';
import { api } from '../../../lib/api';
import { useAuth } from '../../../context/AuthContext';
import {
  Mail,
  Search,
  Trash2,
  ShieldCheck,
  Download,
  Printer,
  RefreshCw,
  Calendar,
  Users
} from 'lucide-react';

export default function AdminSubscribersPage() {
  const { isHead, canAccessModule, canPerformAction } = useAuth();
  const canViewSubscribers = isHead || canAccessModule('customers');
  const canDeleteSubscriber = isHead || canPerformAction('customers', 'delete');
  const canExportSubscribers = isHead || canPerformAction('customers', 'export');

  const [subscribers, setSubscribers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [actionLoading, setActionLoading] = useState(null);
  const [feedback, setFeedback] = useState({ text: '', type: '' });

  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    confirmText: 'Remove Subscriber',
    cancelText: 'Cancel',
    type: 'danger',
    loading: false,
    onConfirm: null,
  });

  useEffect(() => {
    if (!feedback?.text) return;
    const t = setTimeout(() => setFeedback({ text: '', type: '' }), 5000);
    return () => clearTimeout(t);
  }, [feedback]);

  const loadSubscribers = async () => {
    try {
      setLoading(true);
      const res = await api.getSubscribers();
      if (res && res.success) {
        setSubscribers(Array.isArray(res.subscribers) ? res.subscribers : []);
      } else {
        setFeedback({ text: res?.message || 'Failed to fetch subscribed users', type: 'error' });
      }
    } catch (err) {
      console.error('Error loading subscribers:', err);
      setFeedback({ text: 'Failed to load subscribed users from database', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!canViewSubscribers) {
      setLoading(false);
      return;
    }
    loadSubscribers();
  }, [canViewSubscribers]);

  if (!canViewSubscribers) {
    return (
      <>
        <AdminHeader title="Subscribed Users" subtitle="Restricted Module" />
        <main className="p-6 max-w-2xl mx-auto">
          <div className="bg-white rounded-3xl border border-red-200 p-8 text-center shadow-xs">
            <ShieldCheck className="w-10 h-10 text-red-500 mx-auto mb-3" />
            <h2 className="font-serif text-lg font-bold text-[#01422e] mb-1">Access Denied</h2>
            <p className="text-xs text-stone-600">You do not have permission to view Subscribed Users.</p>
          </div>
        </main>
      </>
    );
  }

  const filtered = subscribers.filter((s) => {
    const q = search.toLowerCase().trim();
    if (!q) return true;
    return (
      s.email?.toLowerCase().includes(q) ||
      s.source?.toLowerCase().includes(q) ||
      s.status?.toLowerCase().includes(q)
    );
  });

  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const thisMonthPrefix = now.toISOString().slice(0, 7);
  const todayCount = subscribers.filter((s) => (s.createdAt ? new Date(s.createdAt).toISOString().slice(0, 10) === todayStr : false)).length;
  const monthCount = subscribers.filter((s) => (s.createdAt ? new Date(s.createdAt).toISOString().slice(0, 7) === thisMonthPrefix : false)).length;

  const handleDelete = (sub) => {
    setConfirmModal({
      isOpen: true,
      title: 'Remove Subscribed User?',
      message: `Are you sure you want to permanently remove "${sub.email}" from the Agrivedam Family subscribers database?`,
      confirmText: 'Remove Subscriber',
      cancelText: 'Cancel',
      type: 'danger',
      loading: false,
      onConfirm: async () => {
        try {
          setConfirmModal((prev) => ({ ...prev, loading: true }));
          setActionLoading(sub._id || sub.id);
          const res = await api.deleteSubscriber(sub._id || sub.id);
          if (res && res.success) {
            setFeedback({ text: `Subscriber "${sub.email}" removed successfully.`, type: 'success' });
            setSubscribers((prev) => prev.filter((item) => (item._id || item.id) !== (sub._id || sub.id)));
          } else {
            setFeedback({ text: res?.message || 'Failed to remove subscriber', type: 'error' });
          }
        } catch (err) {
          setFeedback({ text: 'Error connecting to server', type: 'error' });
        } finally {
          setActionLoading(null);
          setConfirmModal((prev) => ({ ...prev, isOpen: false, loading: false }));
        }
      },
    });
  };

  const handleDownloadCSV = () => {
    if (!filtered.length) {
      alert('No subscriber data to export.');
      return;
    }

    const titleRow = `"AGRIVEDAM - SUBSCRIBED USERS (JOIN AGRIVEDAM FAMILY) (Exported on ${new Date().toLocaleDateString('en-IN')})"`;
    const headers = ['S.No.', 'Email Address', 'Source', 'Status', 'Subscribed Date & Time'];
    const rows = filtered.map((s, idx) => [
      idx + 1,
      `"${(s.email || 'N/A').replace(/"/g, '""')}"`,
      `"${(s.source === 'footer_newsletter' ? 'Footer Newsletter' : s.source || 'Website').replace(/"/g, '""')}"`,
      `"${(s.status || 'active').toUpperCase()}"`,
      `"${s.createdAt ? new Date(s.createdAt).toLocaleString('en-IN') : 'N/A'}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [titleRow, '', headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `agrivedam_subscribed_users_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <>
      <AdminHeader
        title="Subscribed Users"
        subtitle="Newsletter subscribers who joined the Agrivedam Family (guest & customer emails)"
      />

      <main className="p-4 sm:p-6 lg:p-8 space-y-6">
        <FeedbackBanner feedback={feedback} onClose={() => setFeedback({ text: '', type: '' })} />

        {/* Summary Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 print:hidden">
          <div className="bg-white p-5 rounded-3xl border border-[#dfcbba] shadow-xs flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">Total Subscribed Users</p>
              <h4 className="text-2xl font-bold font-mono text-[#01422e] mt-1">{subscribers.length}</h4>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-[#01422e]/10 flex items-center justify-center text-[#01422e]">
              <Mail className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-3xl border border-[#dfcbba] shadow-xs flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">Joined Today</p>
              <h4 className="text-2xl font-bold font-mono text-emerald-700 mt-1">{todayCount}</h4>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-700">
              <Calendar className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-3xl border border-[#dfcbba] shadow-xs flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">Joined This Month</p>
              <h4 className="text-2xl font-bold font-mono text-amber-700 mt-1">{monthCount}</h4>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-amber-50 flex items-center justify-center text-amber-700">
              <Users className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Search & Actions Bar */}
        <div className="bg-white p-4 rounded-2xl border border-[#dfcbba] shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 print:hidden">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search subscribed email address..."
              className="w-full pl-10 pr-3.5 py-2 text-xs bg-[#fcfbf9] border border-[#dfcbba] rounded-xl focus:outline-none focus:ring-1 focus:ring-[#01422e]"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={loadSubscribers}
              disabled={loading}
              className="px-3.5 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>

            {canExportSubscribers && (
              <>
                <button
                  type="button"
                  onClick={handleDownloadCSV}
                  className="px-3.5 py-2 bg-[#f5efe6] hover:bg-[#ece3d4] text-[#01422e] border border-[#dfcbba] text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-agri-gold-dark" />
                  <span>Export CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3.5 py-2 bg-white hover:bg-gray-50 text-gray-700 border border-gray-200 text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Subscribers Table */}
        <div className="bg-white rounded-3xl border border-[#dfcbba] shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-[#f5efe6] text-[#01422e] border-b border-[#dfcbba]">
                <tr>
                  <th className="py-3.5 px-4 font-bold w-16 text-center">S.No.</th>
                  <th className="py-3.5 px-4 font-bold">Email Address</th>
                  <th className="py-3.5 px-4 font-bold">Source</th>
                  <th className="py-3.5 px-4 font-bold">Status</th>
                  <th className="py-3.5 px-4 font-bold">Subscribed Date &amp; Time</th>
                  <th className="py-3.5 px-4 font-bold text-right print:hidden">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {loading ? (
                  <tr>
                    <td colSpan="6" className="py-12 text-center text-gray-500">Loading subscribed users...</td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="py-12 text-center text-gray-500">
                      {search ? 'No subscribed email matches your search.' : 'No users have subscribed via "Join Agrivedam Family" yet.'}
                    </td>
                  </tr>
                ) : (
                  filtered.map((sub, idx) => (
                    <tr key={sub._id || sub.id || sub.email} className="hover:bg-[#fdfbf9] transition">
                      <td className="py-3.5 px-4 text-center font-mono font-bold text-gray-600">{idx + 1}</td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2 font-bold text-gray-900">
                          <Mail className="w-3.5 h-3.5 text-agri-gold-dark flex-shrink-0" />
                          <span>{sub.email}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-gray-600">
                        {sub.source === 'footer_newsletter' ? 'Footer Newsletter (Join Agrivedam Family)' : (sub.source || 'Website')}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 uppercase">
                          {sub.status || 'Active'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-gray-600 font-mono text-[11px]">
                        {sub.createdAt
                          ? new Date(sub.createdAt).toLocaleString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : 'N/A'}
                      </td>
                      <td className="py-3.5 px-4 text-right print:hidden">
                        {canDeleteSubscriber ? (
                          <button
                            type="button"
                            onClick={() => handleDelete(sub)}
                            disabled={actionLoading === (sub._id || sub.id)}
                            title="Remove Subscriber"
                            className="p-2 bg-red-50 hover:bg-red-100 text-red-700 rounded-xl transition cursor-pointer disabled:opacity-50 inline-flex items-center justify-center"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <span className="text-[10px] text-gray-400">Read Only</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>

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
    </>
  );
}
