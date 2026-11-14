"use client";

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import AdminHeader from '../../../components/AdminHeader';
import FeedbackBanner from '../../../components/FeedbackBanner';
import { api } from '../../../lib/api';
import {
  Truck,
  CheckCircle2,
  Clock,
  MapPin,
  Calendar,
  X,
  Search,
  ChevronRight,
  Eye,
  AlertCircle,
  Sparkles,
  Phone,
  Mail
} from 'lucide-react';

const TRACKING_STATUS_OPTIONS = [
  'Order Placed',
  'Confirmed',
  'Packed',
  'Shipped',
  'In Transit',
  'Out for Delivery',
  'Delivered',
  'Cancelled'
];

function OrdersAdminContent() {
  const searchParams = useSearchParams();
  const preselectNumber = searchParams.get('select') || '';

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(preselectNumber);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [feedback, setFeedback] = useState({ text: '', type: '' });

  // Tracking form states
  const [status, setStatus] = useState('Confirmed');
  const [location, setLocation] = useState('Agrivedam Quality Assurance Hub, Jaipur');
  const [note, setNote] = useState('');
  const [courierPartner, setCourierPartner] = useState('');
  const [estimatedDelivery, setEstimatedDelivery] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('Pending');

  const loadOrders = async () => {
    try {
      setLoading(true);
      const res = await api.getOrders();
      if (res.success) {
        setOrders(res.orders || []);
        if (preselectNumber) {
          const matched = (res.orders || []).find(o => o.orderNumber === preselectNumber);
          if (matched) {
            openTrackingModal(matched);
          }
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, [preselectNumber]);

  const openTrackingModal = (order) => {
    setSelectedOrder(order);
    setStatus(order.currentStatus || 'Confirmed');
    setLocation(order.trackingHistory?.[order.trackingHistory.length - 1]?.location || 'Agrivedam Logistics Terminal');
    setNote(`Inspection passed and order marked as ${order.currentStatus}.`);
    setCourierPartner(order.courierPartner || 'Agrivedam Express (BlueDart)');
    setEstimatedDelivery(order.estimatedDelivery || 'Within 2 - 4 Days');
    setPaymentStatus(order.paymentStatus || 'Pending');
    setModalOpen(true);
  };

  const handleUpdateTracking = async (e) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setUpdating(true);
    setFeedback({ text: '', type: '' });

    const payload = {
      status,
      location,
      note,
      courierPartner,
      estimatedDelivery,
      paymentStatus,
    };

    try {
      const res = await api.updateOrderTracking(selectedOrder._id || selectedOrder.id || selectedOrder.orderNumber, payload);
      if (res.success) {
        setFeedback({
          text: `Order #${selectedOrder.orderNumber} tracking successfully updated to "${status}"!`,
          type: 'success'
        });
        setModalOpen(false);
        loadOrders();
      } else {
        setFeedback({ text: res.message || 'Tracking update failed', type: 'error' });
      }
    } catch (err) {
      setFeedback({ text: 'Server communication error', type: 'error' });
    } finally {
      setUpdating(false);
    }
  };

  const filteredOrders = orders.filter((o) => {
    const q = search.toLowerCase();
    return (
      o.orderNumber?.toLowerCase().includes(q) ||
      o.trackingNumber?.toLowerCase().includes(q) ||
      o.customerDetails?.name?.toLowerCase().includes(q) ||
      o.customerDetails?.phone?.toLowerCase().includes(q)
    );
  });

  return (
    <>
      <AdminHeader
        title="Live Orders & Manual Tracking Control"
        subtitle="Manage customer orders and manually update real-time tracking timeline milestones"
      />

      <main className="p-4 sm:p-6 lg:p-8 space-y-6">
        <FeedbackBanner
          feedback={feedback}
          onClose={() => setFeedback({ text: '', type: '' })}
        />

        {/* Filter bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-agri-cream-dark shadow-xs">
          <div className="relative flex-1 max-w-md">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by Order #, Tracking #, or Customer Name..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-agri-cream/20 border border-agri-cream-dark rounded-xl focus:outline-none focus:ring-1 focus:ring-agri-green"
            />
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
          </div>

          <div className="flex items-center gap-2 text-xs font-bold text-gray-500">
            <span>Total Orders:</span>
            <span className="text-agri-green font-mono">{orders.length}</span>
          </div>
        </div>

        {/* Orders Table */}
        <div className="bg-white rounded-3xl border border-agri-cream-dark overflow-hidden shadow-xs">
          {/* Mobile Swipe Hint */}
          <div className="sm:hidden flex items-center justify-between px-4 py-2 bg-[#fbf8f5] text-[10px] text-stone-500 border-b border-[#dfcbba]/40">
            <span>Swipe sideways to view full orders table</span>
            <span className="font-mono text-xs text-agri-gold">⟷</span>
          </div>

          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full text-left text-xs min-w-[850px] whitespace-nowrap">
              <thead>
                <tr className="bg-agri-cream/30 text-gray-600 border-b border-agri-cream-dark">
                  <th className="py-3 px-4 font-bold">Order Details</th>
                  <th className="py-3 px-4 font-bold">Customer Info</th>
                  <th className="py-3 px-4 font-bold">Consignment Items</th>
                  <th className="py-3 px-4 font-bold">Amount & Pay Mode</th>
                  <th className="py-3 px-4 font-bold">Live Status</th>
                  <th className="py-3 px-4 font-bold text-right">Manual Tracking Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {loading ? (
                  <tr>
                    <td colSpan="6" className="py-12 text-center text-gray-500">Loading orders...</td>
                  </tr>
                ) : filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="py-12 text-center text-gray-500">No orders found.</td>
                  </tr>
                ) : (
                  filteredOrders.map((ord) => (
                    <tr key={ord._id || ord.orderNumber} className="hover:bg-agri-cream/10 transition">
                      <td className="py-3 px-4">
                        <span className="font-mono font-bold text-agri-green text-sm block">
                          #{ord.orderNumber}
                        </span>
                        <span className="text-[10px] text-gray-400 font-mono">
                          Trk: {ord.trackingNumber || 'Pending'}
                        </span>
                        <p className="text-[10px] text-gray-400 mt-0.5">
                          {new Date(ord.createdAt).toLocaleDateString('en-IN', { dateStyle: 'medium' })}
                        </p>
                      </td>

                      <td className="py-3 px-4 max-w-[200px]">
                        <p className="font-bold text-gray-900 truncate">{ord.customerDetails?.name || 'Customer'}</p>
                        <p className="text-[11px] text-gray-500 truncate">{ord.customerDetails?.phone || ''}</p>
                        <p className="text-[10px] text-gray-400 truncate">
                          {ord.customerDetails?.address?.city}, {ord.customerDetails?.address?.state}
                        </p>
                      </td>

                      <td className="py-3 px-4">
                        <div className="space-y-1 max-w-[220px]">
                          {(ord.items || []).map((it, i) => (
                            <p key={i} className="text-[11px] text-gray-800 truncate">
                              • <span className="font-semibold">{it.name}</span> ({it.quantity}x)
                            </p>
                          ))}
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <span className="font-serif font-bold text-sm text-gray-900 block">
                          ₹{ord.totalAmount}
                        </span>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="text-[10px] font-semibold text-gray-500 uppercase">
                            {ord.paymentMethod}
                          </span>
                          <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded ${
                            ord.paymentStatus === 'Completed' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                          }`}>
                            {ord.paymentStatus}
                          </span>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <span className="inline-block px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-50 text-amber-900 border border-amber-200">
                          {ord.currentStatus}
                        </span>
                        <p className="text-[10px] text-gray-400 mt-1">
                          Carrier: {ord.courierPartner?.split('/')[0] || 'Agrivedam'}
                        </p>
                      </td>

                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => openTrackingModal(ord)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-agri-green hover:bg-agri-green-light text-white font-bold text-xs rounded-xl shadow-xs transition cursor-pointer"
                        >
                          <Truck className="w-3.5 h-3.5 text-agri-gold" />
                          <span>Update Status</span>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Manual Tracking Updater Modal */}
        {modalOpen && selectedOrder && (
          <div className="fixed inset-0 !mt-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
            <div className="bg-white rounded-3xl max-w-xl w-full max-h-[92vh] overflow-y-auto border border-agri-cream-dark shadow-2xl">
              
              {/* Modal Header */}
              <div className="bg-agri-green p-5 text-white flex items-center justify-between sticky top-0 z-10">
                <div className="flex items-center gap-2">
                  <Truck className="w-5 h-5 text-agri-gold" />
                  <div>
                    <h3 className="font-serif font-bold text-base">
                      Manual Tracking Control: #{selectedOrder.orderNumber}
                    </h3>
                    <p className="text-[10px] text-agri-cream/80">
                      Customer: {selectedOrder.customerDetails?.name} ({selectedOrder.customerDetails?.phone})
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setModalOpen(false)}
                  className="p-1 text-white/80 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleUpdateTracking} className="p-6 space-y-4 text-xs">
                
                {/* Status Selection */}
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Update Current Status</label>
                  <select
                    value={status}
                    onChange={(e) => {
                      setStatus(e.target.value);
                      setNote(`Consignment milestone updated to ${e.target.value}.`);
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 font-bold text-agri-green text-xs"
                    required
                  >
                    {TRACKING_STATUS_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Location Input */}
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Current Facility / Location</label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
                    <input
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="e.g. Agrivedam Quality Assurance Center, Jaipur"
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-gray-300"
                      required
                    />
                  </div>
                </div>

                {/* Tracking Note / Inspection Remark */}
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Milestone Note / Remark (Visible to Customer)</label>
                  <textarea
                    rows={2}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="e.g. Stock allocated and purity seal inspected by Master Vaidya."
                    className="w-full px-3 py-2 rounded-xl border border-gray-300"
                    required
                  />
                </div>

                {/* Courier & Delivery Date */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Courier Partner</label>
                    <input
                      type="text"
                      value={courierPartner}
                      onChange={(e) => setCourierPartner(e.target.value)}
                      placeholder="e.g. Agrivedam Express (BlueDart)"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Estimated Delivery Window</label>
                    <input
                      type="text"
                      value={estimatedDelivery}
                      onChange={(e) => setEstimatedDelivery(e.target.value)}
                      placeholder="e.g. Tomorrow by 5:00 PM"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300"
                    />
                  </div>
                </div>

                {/* Payment Status */}
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Payment Status</label>
                  <select
                    value={paymentStatus}
                    onChange={(e) => setPaymentStatus(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Completed">Completed / Received</option>
                    <option value="Refunded">Refunded</option>
                  </select>
                </div>

                {/* Previous Tracking History View */}
                <div className="pt-3 border-t border-gray-100">
                  <h4 className="font-bold text-gray-700 mb-2 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-agri-gold-dark" />
                    <span>Existing Milestone Log ({selectedOrder.trackingHistory?.length || 0})</span>
                  </h4>
                  <div className="max-h-40 overflow-y-auto space-y-2 pr-1">
                    {(selectedOrder.trackingHistory || []).map((h, i) => (
                      <div key={i} className="p-2.5 rounded-xl bg-gray-50 border border-gray-200 text-[11px]">
                        <div className="flex justify-between font-bold text-gray-900">
                          <span>{h.status}</span>
                          <span className="text-gray-400 font-normal">
                            {new Date(h.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="text-gray-600 mt-0.5">{h.note}</p>
                        <p className="text-gray-400 text-[10px] mt-0.5">📍 {h.location} • By: {h.updatedBy}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Submit Actions */}
                <div className="pt-4 border-t border-gray-100 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="px-4 py-2 rounded-xl text-gray-600 font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={updating}
                    className="px-5 py-2.5 bg-agri-green hover:bg-agri-green-light text-white font-bold rounded-xl shadow cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                  >
                    {updating ? 'Updating...' : 'Save & Publish Tracking Milestone'}
                  </button>
                </div>

              </form>
            </div>
          </div>
        )}
      </main>
    </>
  );
}

export default function AdminOrdersPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center">Loading orders...</div>}>
      <OrdersAdminContent />
    </Suspense>
  );
}
