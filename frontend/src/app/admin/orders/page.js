"use client";

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import AdminHeader from '../../../components/AdminHeader';
import FeedbackBanner from '../../../components/FeedbackBanner';
import InvoiceModal from '../../../components/InvoiceModal';
import ConfirmModal from '../../../components/ConfirmModal';
import { api } from '../../../lib/api';
import * as XLSX from 'xlsx';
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
  Mail,
  Download,
  Printer,
  FileText,
  Trash2,
  Filter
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
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [feedback, setFeedback] = useState({ text: '', type: '' });

  // Invoice & Delete Order States
  const [invoiceOrder, setInvoiceOrder] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const handleDeleteOrder = async () => {
    if (!deleteTarget) return;
    const id = deleteTarget._id || deleteTarget.orderNumber;
    setDeleting(true);
    try {
      // Instant UI removal
      setOrders(prev => prev.filter(o => o._id !== id && o.orderNumber !== deleteTarget.orderNumber));
      const res = await api.deleteOrder(id);
      if (res.success) {
        setFeedback({ text: `Order #${deleteTarget.orderNumber} permanently removed from database!`, type: 'success' });
      } else {
        loadOrders();
        setFeedback({ text: res.message || 'Failed to delete order', type: 'error' });
      }
    } catch (err) {
      loadOrders();
      setFeedback({ text: 'Error connecting to database to delete order', type: 'error' });
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  };

  // Tracking form states
  const [status, setStatus] = useState('Confirmed');
  const [location, setLocation] = useState('Agrivedam Quality Assurance Hub, Jaipur');
  const [note, setNote] = useState('');
  const [courierPartner, setCourierPartner] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [estimatedDelivery, setEstimatedDelivery] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('Pending');
  const [cancellationReason, setCancellationReason] = useState('');
  const [initiatorType, setInitiatorType] = useState('Head');
  const [refundStatus, setRefundStatus] = useState('None');
  const [returnStatus, setReturnStatus] = useState('None');

  const loadOrders = async () => {
    try {
      setLoading(true);
      const res = await api.getOrders();
      if (res.success) {
        setOrders((res.orders || []).sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)));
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
    setTrackingNumber(order.trackingNumber || '');
    setEstimatedDelivery(order.estimatedDelivery || 'Within 2 - 4 Days');
    setPaymentStatus(order.paymentStatus || 'Pending');
    setCancellationReason(order.cancellationReason || '');
    setInitiatorType(
      order.cancellationDetails?.initiatorType && order.cancellationDetails.initiatorType !== 'None'
        ? order.cancellationDetails.initiatorType
        : 'Head'
    );
    setRefundStatus(order.refundStatus || 'None');
    setReturnStatus(order.returnStatus || 'None');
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
      trackingNumber,
      estimatedDelivery,
      paymentStatus,
      refundStatus,
      returnStatus,
      ...(status === 'Cancelled' ? { cancellationReason, initiatorType } : {}),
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
    const matchesSearch = !q || (
      o.orderNumber?.toLowerCase().includes(q) ||
      o.trackingNumber?.toLowerCase().includes(q) ||
      o.customerDetails?.name?.toLowerCase().includes(q) ||
      o.customerDetails?.phone?.toLowerCase().includes(q)
    );
    const matchesStatus = statusFilter === 'all' || (o.currentStatus || o.status || 'Order Placed') === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleDownloadExcel = () => {
    if (!filteredOrders.length) {
      alert('No orders data found for the selected delivery status filter.');
      return;
    }

    const orderRows = filteredOrders.map((o, index) => {
      const addrObj = o.customerDetails?.address || o.shippingAddress?.address;
      const street = addrObj?.street || (typeof o.customerDetails?.address === 'string' ? o.customerDetails.address : '');
      const city = addrObj?.city || '';
      const state = addrObj?.state || '';
      const pincode = addrObj?.pincode || '';
      const fullAddr = [street, city, state, pincode].filter(Boolean).join(', ');

      const itemsDesc = (o.items || []).map((it) => {
        const itemSku = it.sku || `AGRI-${(it.name || 'ITEM').replace(/[^a-zA-Z0-9]/g, '').substring(0, 6).toUpperCase()}-${(it.unit || '1U').replace(/[^a-zA-Z0-9]/g, '').substring(0, 4).toUpperCase()}`;
        return `${it.name || 'Item'} (${it.quantity || 1}x ${it.unit || ''}) [SKU: ${itemSku}]${it.discountPercent ? ` [${it.discountPercent}% Off]` : ''}`;
      }).join('; ');
      const skusDesc = (o.items || []).map((it) => it.sku || `AGRI-${(it.name || 'ITEM').replace(/[^a-zA-Z0-9]/g, '').substring(0, 6).toUpperCase()}-${(it.unit || '1U').replace(/[^a-zA-Z0-9]/g, '').substring(0, 4).toUpperCase()}`).join(', ');
      const totalQty = (o.items || []).reduce((sum, it) => sum + (Number(it.quantity) || 1), 0);

      return {
        "S.No.": index + 1,
        "Order Number": String(o.orderNumber || '').replace(/^#/, ''),
        "Tracking Number (AWB)": o.trackingNumber || 'Pending Allocation',
        "Order Date": new Date(o.createdAt).toLocaleDateString('en-IN'),
        "Order Date & Time": new Date(o.createdAt).toLocaleString('en-IN'),
        "Customer Name": o.customerDetails?.name || o.shippingAddress?.fullName || 'Customer',
        "Customer Phone": o.customerDetails?.phone || o.shippingAddress?.phone || '-',
        "Customer Email": o.customerDetails?.email || '-',
        "Delivery Address": fullAddr || 'N/A',
        "Consignment Items": itemsDesc,
        "Product SKU(s)": skusDesc,
        "Total Quantity": totalQty,
        "Subtotal (₹)": Number(o.subtotal || o.totalAmount || 0),
        "Discount Amount (₹)": Number(o.discountAmount || 0),
        "Delivery Fee (₹)": Number(o.deliveryCharge || 0),
        "Grand Total Bill (₹)": Number(o.totalAmount || 0),
        "Payment Method": o.paymentMethod || 'COD',
        "Payment Status": o.paymentStatus || 'Pending',
        "Live Delivery Status": o.currentStatus || o.status || 'Order Placed',
        "Carrier": o.courierPartner || 'Agrivedam Express'
      };
    });

    const wb = XLSX.utils.book_new();
    const sheetTitle = statusFilter !== 'all' ? `Orders (${statusFilter})` : 'Orders Ledger';
    const ws = XLSX.utils.json_to_sheet(orderRows);
    XLSX.utils.book_append_sheet(wb, ws, sheetTitle);
    const statusSlug = statusFilter !== 'all' ? `_${statusFilter.toLowerCase().replace(/\s+/g, '_')}` : '';
    XLSX.writeFile(wb, `agrivedam_orders${statusSlug}_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const handleDownloadCSV = () => {
    if (!filteredOrders.length) {
      alert('No orders data found for the selected delivery status filter.');
      return;
    }

    const headers = [
      'S.No.',
      'Order Number',
      'Tracking Number (AWB)',
      'Order Date',
      'Customer Name',
      'Customer Phone',
      'Customer Email',
      'Delivery Address',
      'Consignment Items Description',
      'Total Quantity',
      'Total Amount (₹)',
      'Payment Method',
      'Payment Status',
      'Live Status',
      'Carrier'
    ];

    const rows = filteredOrders.map((o, index) => {
      const itemsDesc = (o.items || []).map((it) => `${it.name || 'Item'} (${it.quantity || 1}x ${it.unit || ''})`).join('; ');
      const totalQty = (o.items || []).reduce((sum, it) => sum + (Number(it.quantity) || 1), 0);
      const addrObj = o.customerDetails?.address || o.shippingAddress?.address;
      const street = addrObj?.street || (typeof o.customerDetails?.address === 'string' ? o.customerDetails.address : '');
      const city = addrObj?.city || '';
      const state = addrObj?.state || '';
      const pincode = addrObj?.pincode || '';
      const fullAddr = [street, city, state, pincode].filter(Boolean).join(', ');

      return [
        index + 1,
        `"${String(o.orderNumber || '').replace(/^#/, '')}"`,
        `"${o.trackingNumber || 'Pending'}"`,
        `"${new Date(o.createdAt).toLocaleDateString('en-IN')}"`,
        `"${(o.customerDetails?.name || o.shippingAddress?.fullName || '').replace(/"/g, '""')}"`,
        `"${(o.customerDetails?.phone || o.shippingAddress?.phone || '').replace(/"/g, '""')}"`,
        `"${(o.customerDetails?.email || '').replace(/"/g, '""')}"`,
        `"${String(fullAddr || 'N/A').replace(/"/g, '""')}"`,
        `"${itemsDesc.replace(/"/g, '""')}"`,
        totalQty,
        Number(o.totalAmount || 0),
        `"${o.paymentMethod || 'COD'}"`,
        `"${o.paymentStatus || 'Pending'}"`,
        `"${o.currentStatus || o.status || 'Order Placed'}"`,
        `"${(o.courierPartner || 'Agrivedam Express').replace(/"/g, '""')}"`
      ];
    });

    const statusTitle = statusFilter !== 'all' ? ` - ${statusFilter.toUpperCase()}` : '';
    const titleRow = `"AGRIVEDAM - CUSTOMER ORDERS REPORT${statusTitle} (Exported on ${new Date().toLocaleDateString('en-IN')})"`;
    const csvContent = '\uFEFF' + [titleRow, '', headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    const statusSlug = statusFilter !== 'all' ? `_${statusFilter.toLowerCase().replace(/\s+/g, '_')}` : '';
    link.setAttribute('download', `agrivedam_orders${statusSlug}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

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
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-agri-cream-dark shadow-xs print:hidden">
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

          <div className="flex items-center gap-2 sm:gap-3 flex-wrap justify-between lg:justify-end">
            {/* Delivery Status Filter Dropdown */}
            <div className="flex items-center gap-1.5 bg-[#fcfbf9] px-3 py-1.5 rounded-xl border border-[#dfcbba]">
              <Filter className="w-3.5 h-3.5 text-gray-500" />
              <span className="text-[11px] font-semibold text-gray-600">Delivery Status:</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="text-xs font-bold text-[#01422e] bg-transparent focus:outline-none cursor-pointer"
              >
                <option value="all">All Delivery Statuses ({orders.length})</option>
                {TRACKING_STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2 text-xs font-bold text-gray-500 mr-1">
              <span>Showing:</span>
              <span className="text-agri-green font-mono">{filteredOrders.length}</span>
            </div>

            {/* Download Excel (XLSX) */}
            <button
              onClick={handleDownloadExcel}
              className="p-2 sm:px-3 sm:py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-300 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-2xs"
              title={`Download ${statusFilter === 'all' ? 'All' : statusFilter} Orders in Excel (.xlsx)`}
            >
              <Download className="w-3.5 h-3.5 text-emerald-700" />
              <span className="hidden sm:inline">Download Excel</span>
            </button>

            {/* Download CSV */}
            <button
              onClick={handleDownloadCSV}
              className="p-2 sm:px-3 sm:py-2 bg-[#f5efe6] hover:bg-[#ece3d4] text-[#01422e] border border-[#dfcbba] rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-2xs"
              title={`Download ${statusFilter === 'all' ? 'All' : statusFilter} Orders in CSV`}
            >
              <Download className="w-3.5 h-3.5 text-agri-gold-dark" />
              <span className="hidden sm:inline">CSV</span>
            </button>
          </div>
        </div>

        {/* Orders Table */}
        <div className="bg-white rounded-2xl border border-[#dfcbba] overflow-hidden shadow-xs">
          {/* Mobile Swipe Hint */}
          <div className="sm:hidden flex items-center justify-between px-4 py-2 bg-[#fbf8f5] text-[10px] text-stone-500 border-b border-[#dfcbba]/40 print:hidden">
            <span>Swipe sideways to view full orders table</span>
            <span className="font-mono text-xs text-agri-gold">⟷</span>
          </div>

          {/* Table Container: Auto vertical scroll after ~10 rows (580px) with sticky header */}
          <div className="overflow-x-auto max-h-[580px] overflow-y-auto scrollbar-thin">
            <table className="w-full text-left text-xs min-w-[1250px] border-collapse">
              <thead className="sticky top-0 z-10 bg-[#f5efe6] text-gray-700 border-b border-agri-cream-dark shadow-2xs">
                <tr>
                  <th className="py-3 px-3 font-bold w-12 text-center">S.No.</th>
                  <th className="py-3 px-4 font-bold">Order Details</th>
                  <th className="py-3 px-4 font-bold">Customer Info</th>
                  <th className="py-3 px-4 font-bold">Delivery Address</th>
                  <th className="py-3 px-4 font-bold">Consignment Items</th>
                  <th className="py-3 px-4 font-bold">Amount & Pay Mode</th>
                  <th className="py-3 px-4 font-bold">Live Status</th>
                  <th className="py-3 px-4 font-bold text-right">Manual Tracking Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {loading ? (
                  <tr>
                    <td colSpan="8" className="py-12 text-center text-gray-500">Loading orders...</td>
                  </tr>
                ) : filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="py-12 text-center text-gray-500">No orders found.</td>
                  </tr>
                ) : (
                  filteredOrders.map((ord, index) => {
                    const addrObj = ord.customerDetails?.address || ord.shippingAddress?.address;
                    const street = addrObj?.street || (typeof ord.customerDetails?.address === 'string' ? ord.customerDetails.address : '');
                    const city = addrObj?.city || '';
                    const state = addrObj?.state || '';
                    const pincode = addrObj?.pincode || '';
                    const fullAddrTooltip = [street, city, state, pincode].filter(Boolean).join(', ');
                    const cleanOrderNumber = String(ord.orderNumber || '').replace(/^#/, '');

                    return (
                      <tr key={ord._id || ord.orderNumber} className="hover:bg-agri-cream/10 transition">
                        <td className="py-3 px-3 text-center font-bold text-gray-600 font-mono text-xs">
                          {index + 1}
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-mono font-bold text-agri-green text-sm block">
                            {cleanOrderNumber}
                          </span>
                          <span className="text-[10px] text-gray-400 font-mono">
                            Trk: {ord.trackingNumber || 'Pending'}
                          </span>
                          <p className="text-[10px] text-gray-400 mt-0.5">
                            {new Date(ord.createdAt).toLocaleDateString('en-IN', { dateStyle: 'medium' })}
                          </p>
                        </td>

                        <td className="py-3 px-4 max-w-[180px]">
                          <p className="font-bold text-gray-900 truncate">{ord.customerDetails?.name || 'Customer'}</p>
                          <p className="text-[11px] text-gray-500 truncate">{ord.customerDetails?.phone || ''}</p>
                          <p className="text-[10px] text-gray-400 truncate">{ord.customerDetails?.email || ''}</p>
                        </td>

                        {/* Dedicated Delivery Address Column */}
                        <td className="py-3 px-4 max-w-[240px]">
                          <div className="space-y-0.5">
                            <p className="font-semibold text-gray-900 text-xs leading-snug line-clamp-2" title={fullAddrTooltip}>
                              {street || 'Address on record'}
                            </p>
                            <p className="text-[11px] text-gray-600 font-medium">
                              {[city, state].filter(Boolean).join(', ')} {pincode ? `- ${pincode}` : ''}
                            </p>
                            {ord.customerDetails?.phone && (
                              <p className="text-[10px] text-gray-400 font-mono">
                                Contact: {ord.customerDetails.phone}
                              </p>
                            )}
                          </div>
                        </td>

                        <td className="py-3 px-4 min-w-[240px]">
                          <div className="space-y-1.5 max-w-[260px]">
                            {(ord.items || []).map((it, i) => (
                              <div key={i} className="text-[11px] text-gray-800 leading-snug">
                                <div className="font-semibold text-gray-900 flex items-center gap-1.5 flex-wrap">
                                  <span>• {it.name}</span>
                                  <span className="font-bold text-[#01422e]">({it.quantity || 1}x {it.unit || ''})</span>
                                </div>
                                <div className="text-[10px] text-gray-500 flex items-center gap-2 pl-2 mt-0.5">
                                  <span className="font-mono bg-gray-100 px-1.5 py-0.5 rounded text-gray-800 font-bold">
                                    SKU: {it.sku || `AGRI-${(it.name || 'ITEM').replace(/[^a-zA-Z0-9]/g, '').substring(0, 6).toUpperCase()}-${(it.unit || '1U').replace(/[^a-zA-Z0-9]/g, '').substring(0, 4).toUpperCase()}`}
                                  </span>
                                  {it.discountPercent > 0 && (
                                    <span className="text-emerald-700 font-bold bg-emerald-50 px-1 rounded border border-emerald-200">
                                      {it.discountPercent}% Off
                                    </span>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </td>

                        <td className="py-3 px-4 min-w-[160px]">
                          <span className="font-serif font-black text-sm text-[#01422e] block">
                            ₹{ord.totalAmount}
                          </span>
                          <div className="text-[10px] text-gray-500 space-y-0.5 mt-0.5">
                            <div>Subtotal: ₹{ord.subtotal || ord.totalAmount}</div>
                            {ord.discountAmount > 0 && (
                              <div className="text-emerald-700 font-bold">
                                Save: ₹{ord.discountAmount}
                              </div>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 mt-1">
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

                        {/* Action Icons: View Invoice, Update Status (ONLY TRUCK ICON), Delete Order */}
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {/* View & Print Invoice */}
                            <button
                              onClick={() => setInvoiceOrder(ord)}
                              className="p-2 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-xl transition shadow-2xs cursor-pointer flex items-center justify-center group"
                              title="View & Print Official Tax Invoice"
                            >
                              <FileText className="w-4 h-4 text-blue-700 group-hover:scale-110 transition-transform" />
                            </button>

                            {/* Update Tracking Status: ONLY TRUCK ICON */}
                            <button
                              onClick={() => openTrackingModal(ord)}
                              className="p-2 bg-[#01422e] hover:bg-[#025a3f] text-agri-gold rounded-xl shadow-2xs transition flex items-center justify-center cursor-pointer group"
                              title="Update Live Tracking Status"
                            >
                              <Truck className="w-4 h-4 text-agri-gold group-hover:scale-110 transition-transform" />
                            </button>

                            {/* Permanently Delete Order */}
                            <button
                              onClick={() => setDeleteTarget(ord)}
                              className="p-2 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-xl transition shadow-2xs cursor-pointer flex items-center justify-center group"
                              title="Delete Order Permanently"
                            >
                              <Trash2 className="w-4 h-4 text-red-600 group-hover:scale-110 transition-transform" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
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
                      Manual Tracking Control: {String(selectedOrder.orderNumber || '').replace(/^#/, '')}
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

                {/* Courier, AWB & Delivery Date */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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
                    <label className="block font-bold text-gray-700 mb-1">AWB / Tracking No.</label>
                    <input
                      type="text"
                      value={trackingNumber}
                      onChange={(e) => setTrackingNumber(e.target.value)}
                      placeholder="e.g. AWB9928371"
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

                {/* Cancellation Accountability Fields (visible when Cancelled) */}
                {status === 'Cancelled' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-rose-50 border border-rose-200">
                    <div>
                      <label className="block font-bold text-rose-800 mb-1">Cancelled By (Initiator)</label>
                      <select
                        value={initiatorType}
                        onChange={(e) => setInitiatorType(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-rose-200 bg-white font-semibold"
                      >
                        <option value="Manager">Manager</option>
                        <option value="Head">Head / Owner</option>
                        <option value="Customer">Customer</option>
                        <option value="System">System</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold text-rose-800 mb-1">Cancellation Reason</label>
                      <input
                        type="text"
                        value={cancellationReason}
                        onChange={(e) => setCancellationReason(e.target.value)}
                        placeholder="Mandatory accountability reason"
                        className="w-full px-3 py-2 rounded-xl border border-rose-200 bg-white"
                      />
                    </div>
                  </div>
                )}

                {/* Payment, Refund & Return Status */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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
                      <option value="Failed">Failed</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Refund Status</label>
                    <select
                      value={refundStatus}
                      onChange={(e) => setRefundStatus(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-gray-300"
                    >
                      <option value="None">None</option>
                      <option value="Requested">Requested</option>
                      <option value="Approved">Approved</option>
                      <option value="Refunded">Refunded</option>
                      <option value="Rejected">Rejected</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Return Status</label>
                    <select
                      value={returnStatus}
                      onChange={(e) => setReturnStatus(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-gray-300"
                    >
                      <option value="None">None</option>
                      <option value="Requested">Requested</option>
                      <option value="Approved">Approved</option>
                      <option value="Completed">Completed</option>
                      <option value="Rejected">Rejected</option>
                    </select>
                  </div>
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
        {/* Official Tax Invoice Modal */}
        <InvoiceModal
          isOpen={!!invoiceOrder}
          onClose={() => setInvoiceOrder(null)}
          order={invoiceOrder}
        />

        {/* Delete Order Confirmation Modal */}
        <ConfirmModal
          isOpen={!!deleteTarget}
          title="Delete Order Consignment"
          message={`Are you sure you want to permanently delete Order #${deleteTarget?.orderNumber}? This will remove all items, delivery records, and tracking history from the database.`}
          confirmText={deleting ? "Deleting..." : "Delete Permanently"}
          cancelText="Cancel"
          type="danger"
          loading={deleting}
          onConfirm={handleDeleteOrder}
          onCancel={() => setDeleteTarget(null)}
        />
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
