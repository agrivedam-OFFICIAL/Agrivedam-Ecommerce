"use client";

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import AdminHeader from '../../../components/AdminHeader';
import FeedbackBanner from '../../../components/FeedbackBanner';
import InvoiceModal from '../../../components/InvoiceModal';
import ConfirmModal from '../../../components/ConfirmModal';
import OrdersReturnRequestsTab from '../../../components/admin/OrdersReturnRequestsTab';
import { api } from '../../../lib/api';
import { useAuth } from '../../../context/AuthContext';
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
  Filter,
  RefreshCw,
  MessageCircle,
  Send,
  CreditCard,
  Package,
  User as UserIcon
} from 'lucide-react';

const TRACKING_STATUS_OPTIONS = [
  'New Order',
  'Order Placed',
  'Order Received',
  'Confirmed',
  'Processing',
  'Packed',
  'Shipped',
  'In Transit',
  'Out for Delivery',
  'Delivered',
  'Failed Delivery',
  'RTO',
  'Cancelled',
  'Refunded'
];

function getWhatsAppBadge(wa) {
  const status = String(wa?.status || 'Not Sent');
  switch (status) {
    case 'Delivered':
      return { label: 'Delivered', cls: 'bg-emerald-50 text-emerald-800 border-emerald-200', dot: 'bg-emerald-500' };
    case 'Read':
      return { label: 'Read', cls: 'bg-emerald-100 text-emerald-900 border-emerald-300', dot: 'bg-emerald-600' };
    case 'Sent':
      return { label: 'Sent', cls: 'bg-teal-50 text-teal-800 border-teal-200', dot: 'bg-teal-500' };
    case 'Pending':
      return { label: 'Pending', cls: 'bg-amber-50 text-amber-800 border-amber-200', dot: 'bg-amber-500' };
    case 'Failed':
      return { label: 'Failed', cls: 'bg-rose-50 text-rose-800 border-rose-200', dot: 'bg-rose-500' };
    case 'Skipped':
      return { label: 'Skipped', cls: 'bg-stone-100 text-stone-600 border-stone-200', dot: 'bg-stone-400' };
    default:
      return { label: 'Not Sent', cls: 'bg-gray-50 text-gray-500 border-gray-200', dot: 'bg-gray-300' };
  }
}

const COURIER_PARTNERS = [
  'Agrivedam Express',
  'BlueDart',
  'Delhivery',
  'DTDC',
  'Ecom Express',
  'India Post',
  'Shiprocket',
  'Other',
];

const TIMELINE_MILESTONES = [
  'Order Received',
  'Confirmed',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
];

function OrdersAdminContent() {
  const { isHead, canPerformAction } = useAuth();
  const canEditOrders = isHead || canPerformAction('orders', 'edit');
  const searchParams = useSearchParams();
  const preselectNumber = searchParams.get('select') || '';
  const initialStatus = searchParams.get('status') || 'all';

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(preselectNumber);
  const [orderIdLookup, setOrderIdLookup] = useState('');
  const [awbLookup, setAwbLookup] = useState('');
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [activeTab, setActiveTab] = useState(searchParams.get('tab') === 'returns' ? 'returns' : 'orders');
  const [pendingReturnsCount, setPendingReturnsCount] = useState(0);
  const [range, setRange] = useState('all'); // 'all' | 'daily' | 'monthly' | 'yearly' | 'custom'
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [appliedStartDate, setAppliedStartDate] = useState('');
  const [appliedEndDate, setAppliedEndDate] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [feedback, setFeedback] = useState({ text: '', type: '' });

  useEffect(() => {
    if (!feedback?.text) return;
    const t = setTimeout(() => setFeedback({ text: '', type: '' }), 5000);
    return () => clearTimeout(t);
  }, [feedback]);

  // Multi-Shipment creation & per-shipment update state
  const [showCreateShipment, setShowCreateShipment] = useState(false);
  const [creatingShipment, setCreatingShipment] = useState(false);
  const [shipmentForm, setShipmentForm] = useState({
    courierPartner: 'BlueDart',
    customCourier: '',
    awbNumber: '',
    dispatchDate: new Date().toISOString().split('T')[0],
    estimatedDelivery: '',
    status: 'Shipped',
    itemsSummary: '',
    reason: '',
  });
  const [editingShipmentId, setEditingShipmentId] = useState(null);
  const [shipmentEditForm, setShipmentEditForm] = useState({
    status: 'Shipped',
    courierPartner: '',
    awbNumber: '',
    dispatchDate: '',
    estimatedDelivery: '',
    location: 'Logistics Facility',
    note: '',
    reason: '',
  });
  const [updatingShipment, setUpdatingShipment] = useState(false);

  // Invoice & Delete Order States
  const [invoiceOrder, setInvoiceOrder] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [resendingWa, setResendingWa] = useState(false);

  const handleResendWhatsApp = async (order) => {
    if (!order) return;
    const id = order._id || order.orderNumber;
    setResendingWa(true);
    setFeedback({ text: '', type: '' });
    try {
      const res = await api.resendOrderWhatsApp(id);
      if (res?.order) {
        setSelectedOrder(res.order);
        setOrders((prev) => prev.map((o) => (
          (o._id === res.order._id || o.orderNumber === res.order.orderNumber) ? res.order : o
        )));
      }
      if (res?.success) {
        setFeedback({ text: res.message || 'WhatsApp notification resent!', type: 'success' });
      } else {
        setFeedback({ text: res?.message || 'WhatsApp resend failed.', type: 'error' });
      }
    } catch (err) {
      setFeedback({ text: err.message || 'Error resending WhatsApp notification.', type: 'error' });
    } finally {
      setResendingWa(false);
    }
  };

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
          const targetClean = String(preselectNumber).replace(/^#/, '').trim().toLowerCase();
          const matched = (res.orders || []).find(
            (o) =>
              String(o.orderNumber || '').replace(/^#/, '').trim().toLowerCase() === targetClean ||
              String(o._id || '').toLowerCase() === targetClean
          );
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
    api.getAdminReturnsDashboard({ caseType: 'customer_return' })
      .then((res) => {
        const list = Array.isArray(res?.returns) ? res.returns.filter((r) => !r.caseType || r.caseType === 'customer_return') : [];
        const pending = list.filter((r) => ['requested', 'under_review', 'evidence_requested', 'escalated', 'reopened'].includes(String(r.status || '').toLowerCase())).length;
        setPendingReturnsCount(pending);
      })
      .catch(() => {});
  }, [preselectNumber]);

  const openTrackingModal = (order) => {
    setSelectedOrder(order);
    setStatus(order.currentStatus || 'Confirmed');
    setLocation(order.trackingHistory?.[order.trackingHistory.length - 1]?.location || 'Agrivedam Logistics Terminal');
    setNote(`Inspection passed and order marked as ${order.currentStatus}.`);
    setCourierPartner(order.courierPartner || 'Agrivedam Express');
    setTrackingNumber(order.trackingNumber || '');
    setEstimatedDelivery(order.estimatedDelivery || '');
    setShowCreateShipment(false);
    setEditingShipmentId(null);
    setShipmentForm({
      courierPartner: 'BlueDart',
      customCourier: '',
      awbNumber: '',
      dispatchDate: new Date().toISOString().split('T')[0],
      estimatedDelivery: '',
      status: 'Shipped',
      itemsSummary: Array.isArray(order.items) ? order.items.map((it) => `${it.name} (${it.quantity}x)`).join(', ') : '',
      reason: '',
    });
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

  const handleCreateShipment = async (e) => {
    e.preventDefault();
    if (!selectedOrder) return;
    const courierVal = shipmentForm.courierPartner === 'Other' ? shipmentForm.customCourier.trim() : shipmentForm.courierPartner;
    const awbVal = shipmentForm.awbNumber.trim();
    if (!courierVal || !awbVal) {
      setFeedback({ text: 'Please select Courier and enter a valid AWB / Shipment ID.', type: 'error' });
      return;
    }
    if (!/^[A-Za-z0-9/_-]{4,50}$/.test(awbVal)) {
      setFeedback({ text: 'Invalid AWB / Shipment ID format (4-50 characters: letters, numbers, "-", "_", "/").', type: 'error' });
      return;
    }
    setCreatingShipment(true);
    try {
      const res = await api.createOrderShipment(selectedOrder._id || selectedOrder.orderNumber, {
        courierPartner: courierVal,
        awbNumber: awbVal,
        dispatchDate: shipmentForm.dispatchDate,
        estimatedDelivery: shipmentForm.estimatedDelivery.trim(),
        status: shipmentForm.status,
        itemsSummary: shipmentForm.itemsSummary.trim(),
        reason: shipmentForm.reason.trim() || 'Initial shipment dispatch created',
      });
      if (res.success && res.order) {
        setSelectedOrder(res.order);
        setShowCreateShipment(false);
        setFeedback({ text: `Shipment (AWB: ${awbVal}) added to Order #${selectedOrder.orderNumber}!`, type: 'success' });
        loadOrders();
      } else {
        setFeedback({ text: res.message || 'Failed to create shipment.', type: 'error' });
      }
    } catch (err) {
      setFeedback({ text: 'Error creating shipment: ' + err.message, type: 'error' });
    } finally {
      setCreatingShipment(false);
    }
  };

  const handleOpenEditShipment = (shp) => {
    setEditingShipmentId(shp.shipmentId || shp._id);
    setShipmentEditForm({
      status: shp.status || 'Shipped',
      courierPartner: shp.courierPartner || '',
      awbNumber: shp.awbNumber || '',
      dispatchDate: shp.dispatchDate ? new Date(shp.dispatchDate).toISOString().split('T')[0] : '',
      estimatedDelivery: shp.estimatedDelivery || '',
      location: 'Logistics Facility',
      note: '',
      reason: '',
    });
  };

  const handleSaveShipmentEdit = async (e) => {
    e.preventDefault();
    if (!selectedOrder || !editingShipmentId) return;
    if (!shipmentEditForm.reason.trim()) {
      setFeedback({ text: 'Please enter a reason for manual shipment update (required for audit log).', type: 'error' });
      return;
    }
    setUpdatingShipment(true);
    try {
      const res = await api.updateOrderShipment(selectedOrder._id || selectedOrder.orderNumber, editingShipmentId, shipmentEditForm);
      if (res.success && res.order) {
        setSelectedOrder(res.order);
        setEditingShipmentId(null);
        setFeedback({ text: 'Shipment updated with audit history recorded.', type: 'success' });
        loadOrders();
      } else {
        setFeedback({ text: res.message || 'Failed to update shipment.', type: 'error' });
      }
    } catch (err) {
      setFeedback({ text: 'Error updating shipment: ' + err.message, type: 'error' });
    } finally {
      setUpdatingShipment(false);
    }
  };

  const handleQuickLookup = (mode) => {
    const q = (mode === 'order' ? orderIdLookup : awbLookup).trim().toLowerCase();
    if (!q) return;
    const match = orders.find((o) =>
      mode === 'order'
        ? o.orderNumber?.toLowerCase().replace(/^#/, '') === q.replace(/^#/, '') || String(o._id) === q
        : o.trackingNumber?.toLowerCase() === q ||
          (Array.isArray(o.shipments) && o.shipments.some((s) => s.awbNumber?.toLowerCase() === q || s.shipmentId?.toLowerCase() === q))
    );
    if (match) {
      openTrackingModal(match);
    } else {
      setSearch(q);
      setFeedback({ text: `No exact match found for "${q}". Showing filtered table results if any.`, type: 'error' });
    }
  };

  const getISTParts = (dateInput = new Date()) => {
    const d = new Date(dateInput);
    const ist = new Date(d.getTime() + 330 * 60 * 1000);
    return { year: ist.getUTCFullYear(), month: ist.getUTCMonth(), day: ist.getUTCDate() };
  };

  const istStartOfDay = (year, month, day) => new Date(Date.UTC(year, month, day, 0, 0, 0, 0) - 330 * 60 * 1000);
  const istEndOfDay = (year, month, day) => new Date(Date.UTC(year, month, day, 23, 59, 59, 999) - 330 * 60 * 1000);

  const resolveOrderRangeWindow = (activeRange, sDate, eDate) => {
    if (!activeRange || activeRange === 'all') return null;
    const nowParts = getISTParts(new Date());
    const end = istEndOfDay(nowParts.year, nowParts.month, nowParts.day);
    let start;
    if (activeRange === 'daily') {
      start = istStartOfDay(nowParts.year, nowParts.month, nowParts.day - 6);
    } else if (activeRange === 'monthly') {
      start = istStartOfDay(nowParts.year, nowParts.month - 5, 1);
    } else if (activeRange === 'yearly') {
      start = istStartOfDay(nowParts.year - 2, 0, 1);
    } else if (activeRange === 'custom') {
      const sMatch = String(sDate || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
      const eMatch = String(eDate || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (!sMatch && !eMatch) return null;
      const customStart = sMatch
        ? istStartOfDay(Number(sMatch[1]), Number(sMatch[2]) - 1, Number(sMatch[3])).getTime()
        : 0;
      const customEnd = eMatch
        ? istEndOfDay(Number(eMatch[1]), Number(eMatch[2]) - 1, Number(eMatch[3])).getTime()
        : Number.MAX_SAFE_INTEGER;
      return { startMs: customStart, endMs: customEnd };
    } else {
      return null;
    }
    return { startMs: start.getTime(), endMs: end.getTime() };
  };

  const handleApplyCustomDates = (e) => {
    e.preventDefault();
    if (range === 'custom') {
      setAppliedStartDate(startDate);
      setAppliedEndDate(endDate);
      loadOrders();
    }
  };

  const handleClearCustomDates = () => {
    setStartDate('');
    setEndDate('');
    setAppliedStartDate('');
    setAppliedEndDate('');
    setRange('all');
    loadOrders();
  };

  const activeRangeWindow = resolveOrderRangeWindow(range, appliedStartDate, appliedEndDate);

  const filteredOrders = orders.filter((o) => {
    const q = search.toLowerCase();
    const matchesSearch = !q || (
      o.orderNumber?.toLowerCase().includes(q) ||
      o.trackingNumber?.toLowerCase().includes(q) ||
      (Array.isArray(o.shipments) && o.shipments.some((s) =>
        s.awbNumber?.toLowerCase().includes(q) ||
        s.shipmentId?.toLowerCase().includes(q) ||
        s.courierPartner?.toLowerCase().includes(q)
      )) ||
      o.customerDetails?.name?.toLowerCase().includes(q) ||
      o.customerDetails?.phone?.toLowerCase().includes(q)
    );
    const matchesOrderBox = !orderIdLookup.trim() || o.orderNumber?.toLowerCase().includes(orderIdLookup.trim().toLowerCase());
    const matchesAwbBox = !awbLookup.trim() || (
      o.trackingNumber?.toLowerCase().includes(awbLookup.trim().toLowerCase()) ||
      (Array.isArray(o.shipments) && o.shipments.some((s) =>
        s.awbNumber?.toLowerCase().includes(awbLookup.trim().toLowerCase()) ||
        s.shipmentId?.toLowerCase().includes(awbLookup.trim().toLowerCase())
      ))
    );
    const matchesStatus = statusFilter === 'all' || (o.currentStatus || o.status || 'Order Placed') === statusFilter;
    let matchesDate = true;
    if (activeRangeWindow) {
      const createdMs = new Date(o.createdAt || 0).getTime();
      matchesDate = !Number.isNaN(createdMs) && createdMs >= activeRangeWindow.startMs && createdMs <= activeRangeWindow.endMs;
    }
    return matchesSearch && matchesOrderBox && matchesAwbBox && matchesStatus && matchesDate;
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
        const itemSku = it.sku || 'N/A';
        return `${it.name || 'Item'} (${it.quantity || 1}x ${it.unit || ''})${itemSku !== 'N/A' ? ` [SKU: ${itemSku}]` : ''}${it.discountPercent ? ` [${it.discountPercent}% Off]` : ''}`;
      }).join('; ');
      const skusDesc = (o.items || []).map((it) => it.sku || 'N/A').join(', ');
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

        {/* Orders & Tracking Module Tabs: All Orders vs Return Requests */}
        <div className="flex flex-wrap items-center gap-2 border-b border-[#dfcbba] pb-3 print:hidden">
          <button
            type="button"
            onClick={() => setActiveTab('orders')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeTab === 'orders'
                ? 'bg-[#01422e] text-[#EEDCCD] shadow-xs'
                : 'bg-white text-[#01422e] border border-[#dfcbba] hover:bg-[#f5efe6]'
            }`}
          >
            All Orders ({orders.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('returns')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer inline-flex items-center gap-2 ${
              activeTab === 'returns'
                ? 'bg-[#01422e] text-[#EEDCCD] shadow-xs'
                : 'bg-white text-[#01422e] border border-[#dfcbba] hover:bg-[#f5efe6]'
            }`}
          >
            <span>Return Requests</span>
            {pendingReturnsCount > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-[#F5B91E] text-[#01422E] text-[10px] font-black">
                {pendingReturnsCount}
              </span>
            )}
          </button>
        </div>

        {activeTab === 'returns' ? (
          <OrdersReturnRequestsTab
            canEditOrders={canEditOrders}
            onPendingCountChange={setPendingReturnsCount}
            onFeedback={setFeedback}
          />
        ) : (
        <>

        {/* Module 05 Dual Lookup Bar: Order ID Lookup & AWB / Shipment ID Lookup */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 print:hidden">
          <div className="bg-white p-3.5 rounded-2xl border border-[#dfcbba] shadow-2xs flex items-center gap-2">
            <div className="flex-1">
              <label className="block text-[10px] font-bold text-[#01422e] uppercase tracking-wider mb-1">
                Order ID Lookup
              </label>
              <input
                type="text"
                value={orderIdLookup}
                onChange={(e) => setOrderIdLookup(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleQuickLookup('order')}
                placeholder="Enter order number (e.g. AGRI-123456)"
                className="w-full px-3 py-1.5 text-xs bg-[#fcfbf9] border border-gray-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-agri-green"
              />
            </div>
            <button
              type="button"
              onClick={() => handleQuickLookup('order')}
              className="mt-4 px-4 py-2 bg-[#01422e] hover:bg-[#025a3f] text-agri-gold rounded-xl text-xs font-bold cursor-pointer transition shrink-0"
            >
              Search
            </button>
          </div>

          <div className="bg-white p-3.5 rounded-2xl border border-[#dfcbba] shadow-2xs flex items-center gap-2">
            <div className="flex-1">
              <label className="block text-[10px] font-bold text-[#01422e] uppercase tracking-wider mb-1">
                AWB / Shipment ID Lookup
              </label>
              <input
                type="text"
                value={awbLookup}
                onChange={(e) => setAwbLookup(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleQuickLookup('awb')}
                placeholder="Enter AWB / SHP identifier..."
                className="w-full px-3 py-1.5 text-xs bg-[#fcfbf9] border border-gray-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-agri-green"
              />
            </div>
            <button
              type="button"
              onClick={() => handleQuickLookup('awb')}
              className="mt-4 px-4 py-2 bg-[#01422e] hover:bg-[#025a3f] text-agri-gold rounded-xl text-xs font-bold cursor-pointer transition shrink-0"
            >
              Search
            </button>
          </div>
        </div>

        {/* Date Range & Filter Controls (Matching Sales & Accounts) */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-xs border border-[#dfcbba] space-y-3 print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: 'all', label: 'All Orders' },
                { id: 'daily', label: 'Daily (Last 7 Days)' },
                { id: 'monthly', label: 'Monthly (Yearly Trend)' },
                { id: 'yearly', label: 'Yearly (All-Time)' },
                { id: 'custom', label: 'Custom Date Range' }
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setRange(tab.id);
                    if (tab.id !== 'custom') loadOrders();
                  }}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                    range === tab.id
                      ? 'bg-[#01422e] text-[#dfcbba] shadow-2xs'
                      : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-gray-500">Status:</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-1.5 text-xs bg-gray-50 border border-gray-200 rounded-xl font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#01422e]/20 cursor-pointer"
              >
                <option value="all">All Orders ({orders.length})</option>
                {TRACKING_STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={loadOrders}
                disabled={loading}
                title="Refresh Data"
                className="p-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl transition cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {range === 'custom' && (
            <form
              onSubmit={handleApplyCustomDates}
              className="pt-3 border-t border-gray-100 flex flex-wrap items-center gap-3"
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-gray-600">
                <Calendar className="w-4 h-4 text-[#01422e]" />
                Custom Range:
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="px-3 py-1 text-xs bg-gray-50 border border-gray-200 rounded-xl text-gray-800"
                />
                <span className="text-gray-400 text-xs">to</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="px-3 py-1 text-xs bg-gray-50 border border-gray-200 rounded-xl text-gray-800"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-1.5 bg-[#01422e] text-[#dfcbba] text-xs font-bold rounded-xl hover:bg-[#025a3f] transition cursor-pointer"
              >
                Apply Filter
              </button>
              <button
                type="button"
                onClick={handleClearCustomDates}
                title="Clear filter & close Custom Date Range"
                aria-label="Clear filter and close Custom Date Range"
                className="p-1.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-xl transition cursor-pointer flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>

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

          {/* Table Container: Auto vertical scroll after ~5 rows with sticky header */}
          <div className="overflow-x-auto max-h-[415px] overflow-y-auto scrollbar-thin">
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
                  <th className="py-3 px-4 font-bold">WhatsApp</th>
                  <th className="py-3 px-4 font-bold text-right">Manual Tracking Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {loading ? (
                  <tr>
                    <td colSpan="9" className="py-12 text-center text-gray-500">Loading orders...</td>
                  </tr>
                ) : filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan="9" className="py-12 text-center text-gray-500">No orders found.</td>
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
                          <button
                            type="button"
                            onClick={() => openTrackingModal(ord)}
                            className="font-mono font-bold text-agri-green hover:underline text-sm block text-left cursor-pointer"
                            title="Open full order details & WhatsApp status"
                          >
                            {cleanOrderNumber}
                          </button>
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
                            <div>Subtotal: ₹{ord.subtotal ?? ord.totalAmount}</div>
                            {Number(ord.discountAmount || 0) > 0 && (
                              <div className="text-emerald-700 font-bold">
                                Save: ₹{ord.discountAmount}
                              </div>
                            )}
                            {(() => {
                              const rawCombo = Number(ord.comboDiscountAmount || 0);
                              if (rawCombo <= 0) return null;
                              const sub = Number(ord.subtotal ?? ord.totalAmount ?? 0);
                              const disc = Number(ord.discountAmount || 0);
                              const del = Number(ord.deliveryCharge || 0);
                              const wal = Number(ord.walletAmountApplied || 0);
                              const tot = Number(ord.totalAmount || 0);
                              const matchesWithoutCombo = Math.abs(Math.max(0, sub - disc + del - wal) - tot) <= 0.05;
                              const matchesWithCombo = Math.abs(Math.max(0, sub - disc - rawCombo + del - wal) - tot) <= 0.05;
                              if (matchesWithoutCombo && !matchesWithCombo) return null;
                              return (
                                <div className="text-emerald-700 font-bold">
                                  Combo: -₹{rawCombo}
                                </div>
                              );
                            })()}
                            {Number(ord.walletAmountApplied || 0) > 0 && (
                              <div className="text-teal-700 font-bold">
                                Wallet: ₹{ord.walletAmountApplied}
                              </div>
                            )}
                            {Number(ord.deliveryCharge || 0) > 0 && (
                              <div>Delivery: ₹{ord.deliveryCharge}</div>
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
                          <span className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                            ord.currentStatus === 'Delivered'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : ['Failed Delivery', 'RTO', 'Cancelled'].includes(ord.currentStatus)
                              ? 'bg-rose-50 text-rose-800 border-rose-200'
                              : 'bg-amber-50 text-amber-900 border-amber-200'
                          }`}>
                            {ord.currentStatus}
                          </span>
                          <p className="text-[10px] text-gray-400 mt-1">
                            Carrier: {ord.courierPartner?.split('/')[0] || 'Pending'}
                          </p>
                          {Array.isArray(ord.shipments) && ord.shipments.length > 0 && (
                            <p className="text-[10px] font-bold text-[#01422e] mt-0.5">
                              📦 {ord.shipments.length} Shipment{ord.shipments.length > 1 ? 's' : ''}
                            </p>
                          )}
                        </td>

                        {/* WhatsApp Notification Status Column */}
                        <td className="py-3 px-4 whitespace-nowrap">
                          {(() => {
                            const waBadge = getWhatsAppBadge(ord.whatsappNotification);
                            return (
                              <div className="space-y-0.5">
                                <span
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold border ${waBadge.cls}`}
                                  title={ord.whatsappNotification?.failureReason || ''}
                                >
                                  <span className={`w-1.5 h-1.5 rounded-full ${waBadge.dot}`} />
                                  {waBadge.label}
                                </span>
                                {ord.whatsappNotification?.sentAt && (
                                  <p className="text-[9.5px] text-gray-400">
                                    {new Date(ord.whatsappNotification.sentAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                                  </p>
                                )}
                              </div>
                            );
                          })()}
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
                            {canEditOrders && (
                              <button
                                onClick={() => openTrackingModal(ord)}
                                className="p-2 bg-[#01422e] hover:bg-[#025a3f] text-agri-gold rounded-xl shadow-2xs transition flex items-center justify-center cursor-pointer group"
                                title="Update Live Tracking Status"
                              >
                                <Truck className="w-4 h-4 text-agri-gold group-hover:scale-110 transition-transform" />
                              </button>
                            )}

                            {/* Permanently Delete Order (Head Only) */}
                            {isHead && (
                              <button
                                onClick={() => setDeleteTarget(ord)}
                                className="p-2 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-xl transition shadow-2xs cursor-pointer flex items-center justify-center group"
                                title="Delete Order Permanently"
                              >
                                <Trash2 className="w-4 h-4 text-red-600 group-hover:scale-110 transition-transform" />
                              </button>
                            )}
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

        {/* Manual Tracking & Multi-Shipment Updater Modal */}
        {modalOpen && selectedOrder && (
          <div className="fixed inset-0 !mt-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
            <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[92vh] overflow-y-auto border border-agri-cream-dark shadow-2xl">
              
              {/* Modal Header */}
              <div className="bg-agri-green p-5 text-white flex items-center justify-between sticky top-0 z-10">
                <div className="flex items-center gap-2">
                  <Truck className="w-5 h-5 text-agri-gold shrink-0" />
                  <div>
                    <h3 className="font-serif font-bold text-base">
                      Shipping &amp; Tracking Control: {String(selectedOrder.orderNumber || '').replace(/^#/, '')}
                    </h3>
                    <p className="text-[10px] text-agri-cream/80">
                      Customer: {selectedOrder.customerDetails?.name} ({selectedOrder.customerDetails?.phone})
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setModalOpen(false)}
                  className="p-1 text-white/80 hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-5 sm:p-6 space-y-5 text-xs">
                {/* Complete Order Summary: A. Customer, B. Order Items, C. Payment, E. WhatsApp */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {/* A. Customer Details */}
                  <div className="p-3.5 rounded-2xl bg-[#fcfbf9] border border-[#dfcbba] space-y-1.5">
                    <h4 className="font-bold text-[#01422e] text-[11px] uppercase tracking-wider flex items-center gap-1.5">
                      <UserIcon className="w-3.5 h-3.5" /> A. Customer Details
                    </h4>
                    <p className="font-bold text-gray-900">{selectedOrder.customerDetails?.name || 'Customer'}</p>
                    <p className="text-gray-700 flex items-center gap-1.5"><Phone className="w-3 h-3 text-gray-400" /> {selectedOrder.customerDetails?.phone || '—'}</p>
                    <p className="text-gray-600 flex items-center gap-1.5"><Mail className="w-3 h-3 text-gray-400" /> {selectedOrder.customerDetails?.email || '—'}</p>
                    <div className="pt-1 border-t border-gray-100 text-[11px] text-gray-700 leading-snug">
                      <p className="font-semibold">{selectedOrder.customerDetails?.address?.street || '—'}</p>
                      {selectedOrder.customerDetails?.address?.landmark && (
                        <p className="text-gray-500">Landmark: {selectedOrder.customerDetails.address.landmark}</p>
                      )}
                      <p>
                        {[selectedOrder.customerDetails?.address?.city, selectedOrder.customerDetails?.address?.state].filter(Boolean).join(', ')}
                        {selectedOrder.customerDetails?.address?.pincode ? ` – ${selectedOrder.customerDetails.address.pincode}` : ''}
                      </p>
                    </div>
                  </div>

                  {/* C. Payment Details */}
                  <div className="p-3.5 rounded-2xl bg-[#fcfbf9] border border-[#dfcbba] space-y-1.5">
                    <h4 className="font-bold text-[#01422e] text-[11px] uppercase tracking-wider flex items-center gap-1.5">
                      <CreditCard className="w-3.5 h-3.5" /> C. Payment Details
                    </h4>
                    <div className="space-y-1 text-[11px] text-gray-700">
                      <div className="flex justify-between"><span>Subtotal</span><span className="font-mono font-semibold">₹{selectedOrder.subtotal ?? selectedOrder.totalAmount}</span></div>
                      <div className="flex justify-between"><span>Discount</span><span className="font-mono text-emerald-700">-₹{(Number(selectedOrder.discountAmount || 0) + Number(selectedOrder.comboDiscountAmount || 0))}</span></div>
                      {Number(selectedOrder.walletAmountApplied || 0) > 0 && (
                        <div className="flex justify-between"><span>Wallet Applied</span><span className="font-mono text-teal-700">-₹{selectedOrder.walletAmountApplied}</span></div>
                      )}
                      <div className="flex justify-between"><span>Delivery Charges</span><span className="font-mono">{Number(selectedOrder.deliveryCharge || 0) > 0 ? `₹${selectedOrder.deliveryCharge}` : 'Free'}</span></div>
                      <div className="flex justify-between pt-1 border-t border-gray-200 font-bold text-[#01422e] text-xs">
                        <span>Final Amount</span>
                        <span className="font-mono">₹{selectedOrder.totalAmount}</span>
                      </div>
                      <div className="flex justify-between pt-1"><span>Payment Method</span><span className="font-bold uppercase">{selectedOrder.paymentMethod}</span></div>
                      <div className="flex justify-between"><span>Payment Status</span><span className="font-bold">{selectedOrder.paymentStatus}</span></div>
                      {selectedOrder.razorpayPaymentId && (
                        <div className="flex justify-between gap-2">
                          <span>Transaction ID</span>
                          <span className="font-mono text-[10px] truncate">{selectedOrder.razorpayPaymentId}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* B. Order Details */}
                <div className="p-3.5 rounded-2xl bg-[#fcfbf9] border border-[#dfcbba] space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="font-bold text-[#01422e] text-[11px] uppercase tracking-wider flex items-center gap-1.5">
                      <Package className="w-3.5 h-3.5" /> B. Order Details — <span className="font-mono">{String(selectedOrder.orderNumber || '').replace(/^#/, '')}</span>
                    </h4>
                    <span className="text-[10.5px] text-gray-500">
                      {new Date(selectedOrder.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                    </span>
                  </div>
                  <div className="divide-y divide-gray-100">
                    {(selectedOrder.items || []).map((it, idx) => (
                      <div key={idx} className="py-1.5 flex items-center justify-between gap-2 text-[11px]">
                        <div className="min-w-0">
                          <span className="font-semibold text-gray-900">{idx + 1}. {it.name}</span>
                          {it.unit && <span className="text-gray-500 ml-1">({it.unit})</span>}
                          <span className="text-gray-500 ml-1.5">× {it.quantity || 1}</span>
                        </div>
                        <span className="font-mono font-bold text-[#01422e] shrink-0">
                          ₹{Number(it.price || 0) * Math.max(1, Number(it.quantity) || 1)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* E. WhatsApp Notification Status (below Payment Details) */}
                {(() => {
                  const wa = selectedOrder.whatsappNotification || {};
                  const waBadge = getWhatsAppBadge(wa);
                  return (
                    <div className="p-3.5 rounded-2xl bg-emerald-50/40 border border-emerald-200 flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-bold text-[#01422e] text-[11px] uppercase tracking-wider flex items-center gap-1.5">
                            <MessageCircle className="w-3.5 h-3.5 text-emerald-700" /> E. WhatsApp Notification
                          </h4>
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${waBadge.cls}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${waBadge.dot}`} />
                            {waBadge.label}
                          </span>
                        </div>
                        <div className="text-[11px] text-gray-700 flex flex-wrap gap-x-4 gap-y-0.5">
                          <span>Recipient: <strong className="font-mono">{wa.recipientNumber || '+91 9610058300'}</strong></span>
                          {wa.sentAt && (
                            <span>Sent: <strong>{new Date(wa.sentAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</strong></span>
                          )}
                          {wa.messageId && (
                            <span className="font-mono text-[10px] text-gray-500">ID: {wa.messageId}</span>
                          )}
                          {Number(wa.attempts || 0) > 0 && (
                            <span>Attempts: <strong>{wa.attempts}</strong></span>
                          )}
                        </div>
                        {wa.failureReason && (
                          <p className="text-[11px] text-rose-700 font-medium bg-rose-50 border border-rose-200 px-2.5 py-1 rounded-lg">
                            Reason: {wa.failureReason}
                          </p>
                        )}
                      </div>
                      {canEditOrders && (
                        <button
                          type="button"
                          onClick={() => handleResendWhatsApp(selectedOrder)}
                          disabled={resendingWa}
                          className="px-3 py-1.5 rounded-xl bg-[#01422e] hover:bg-[#025a3f] text-[#EEDCCD] text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>{resendingWa ? 'Sending...' : 'Resend Notification'}</span>
                        </button>
                      )}
                    </div>
                  );
                })()}

                {/* Visual Tracking Timeline Bar */}
                <div className="p-3.5 rounded-2xl bg-[#fcfbf9] border border-[#dfcbba]">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Tracking Timeline</span>
                    {['Failed Delivery', 'RTO', 'Cancelled'].includes(selectedOrder.currentStatus) && (
                      <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px] font-bold">
                        Exception: {selectedOrder.currentStatus}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center flex-wrap gap-1.5 text-[11px]">
                    {TIMELINE_MILESTONES.map((step, idx) => {
                      const normCurrent = selectedOrder.currentStatus === 'Order Placed' ? 'Order Received' : selectedOrder.currentStatus;
                      const currentIdx = TIMELINE_MILESTONES.indexOf(normCurrent);
                      const reached = currentIdx >= idx;
                      return (
                        <React.Fragment key={step}>
                          <span className={`px-2.5 py-1 rounded-lg font-bold border ${
                            normCurrent === step
                              ? 'bg-[#01422e] text-agri-gold border-[#01422e]'
                              : reached
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-white text-gray-400 border-gray-200'
                          }`}>
                            {step}
                          </span>
                          {idx < TIMELINE_MILESTONES.length - 1 && (
                            <ChevronRight className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                          )}
                        </React.Fragment>
                      );
                    })}
                  </div>
                </div>

                {/* Multi-Shipment Section */}
                <div className="p-4 rounded-2xl bg-[#f9f6f0] border border-[#dfcbba] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="font-serif font-bold text-sm text-[#01422e]">
                        Shipments ({Array.isArray(selectedOrder.shipments) ? selectedOrder.shipments.length : 0})
                      </h4>
                      <p className="text-[10px] text-gray-500">
                        Manage single or split multi-shipment consignments with courier, AWB &amp; audit reason.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowCreateShipment((p) => !p)}
                      className="px-3 py-1.5 rounded-xl bg-[#01422e] hover:bg-[#025a3f] text-agri-gold font-bold text-[11px] cursor-pointer transition"
                    >
                      {showCreateShipment ? 'Close Shipment Form' : '+ Create Shipment'}
                    </button>
                  </div>

                  {/* Create Shipment Form */}
                  {showCreateShipment && (
                    <form onSubmit={handleCreateShipment} className="p-3.5 rounded-xl bg-white border border-emerald-200 space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div>
                          <label className="block font-bold text-gray-700 mb-1">Courier Partner *</label>
                          <select
                            value={shipmentForm.courierPartner}
                            onChange={(e) => setShipmentForm((p) => ({ ...p, courierPartner: e.target.value }))}
                            className="w-full px-2.5 py-2 rounded-xl border border-gray-300 bg-white"
                          >
                            {COURIER_PARTNERS.map((c) => <option key={c} value={c}>{c}</option>)}
                          </select>
                        </div>
                        {shipmentForm.courierPartner === 'Other' && (
                          <div>
                            <label className="block font-bold text-gray-700 mb-1">Custom Courier Name *</label>
                            <input
                              type="text"
                              value={shipmentForm.customCourier}
                              onChange={(e) => setShipmentForm((p) => ({ ...p, customCourier: e.target.value }))}
                              placeholder="Enter courier name"
                              className="w-full px-2.5 py-2 rounded-xl border border-gray-300"
                              required
                            />
                          </div>
                        )}
                        <div>
                          <label className="block font-bold text-gray-700 mb-1">AWB / Shipment ID *</label>
                          <input
                            type="text"
                            value={shipmentForm.awbNumber}
                            onChange={(e) => setShipmentForm((p) => ({ ...p, awbNumber: e.target.value }))}
                            placeholder="e.g. BD77281994"
                            className="w-full px-2.5 py-2 rounded-xl border border-gray-300 font-mono"
                            required
                          />
                        </div>
                        <div>
                          <label className="block font-bold text-gray-700 mb-1">Dispatch Date</label>
                          <input
                            type="date"
                            value={shipmentForm.dispatchDate}
                            onChange={(e) => setShipmentForm((p) => ({ ...p, dispatchDate: e.target.value }))}
                            className="w-full px-2.5 py-2 rounded-xl border border-gray-300"
                          />
                        </div>
                        <div>
                          <label className="block font-bold text-gray-700 mb-1">Initial Status</label>
                          <select
                            value={shipmentForm.status}
                            onChange={(e) => setShipmentForm((p) => ({ ...p, status: e.target.value }))}
                            className="w-full px-2.5 py-2 rounded-xl border border-gray-300 bg-white"
                          >
                            {TRACKING_STATUS_OPTIONS.map((st) => <option key={st} value={st}>{st}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className="block font-bold text-gray-700 mb-1">Est. Delivery (if available)</label>
                          <input
                            type="text"
                            value={shipmentForm.estimatedDelivery}
                            onChange={(e) => setShipmentForm((p) => ({ ...p, estimatedDelivery: e.target.value }))}
                            placeholder="Leave blank if unavailable"
                            className="w-full px-2.5 py-2 rounded-xl border border-gray-300"
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className="block font-bold text-gray-700 mb-1">Items in this Shipment</label>
                          <input
                            type="text"
                            value={shipmentForm.itemsSummary}
                            onChange={(e) => setShipmentForm((p) => ({ ...p, itemsSummary: e.target.value }))}
                            className="w-full px-2.5 py-2 rounded-xl border border-gray-300"
                          />
                        </div>
                        <div>
                          <label className="block font-bold text-gray-700 mb-1">Audit Reason / Note *</label>
                          <input
                            type="text"
                            value={shipmentForm.reason}
                            onChange={(e) => setShipmentForm((p) => ({ ...p, reason: e.target.value }))}
                            placeholder="e.g. Dispatched Batch #02 via BlueDart"
                            className="w-full px-2.5 py-2 rounded-xl border border-gray-300"
                            required
                          />
                        </div>
                      </div>
                      <div className="flex justify-end">
                        <button
                          type="submit"
                          disabled={creatingShipment}
                          className="px-4 py-2 rounded-xl bg-agri-green text-white font-bold cursor-pointer disabled:opacity-50"
                        >
                          {creatingShipment ? 'Creating Shipment...' : 'Save Shipment'}
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Existing Shipments List */}
                  {Array.isArray(selectedOrder.shipments) && selectedOrder.shipments.length > 0 ? (
                    <div className="space-y-2.5">
                      {selectedOrder.shipments.map((shp) => {
                        const sid = shp.shipmentId || shp._id;
                        const isEditingThis = editingShipmentId === sid;
                        return (
                          <div key={sid} className="p-3 rounded-xl bg-white border border-[#dfcbba] space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="space-y-0.5">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-mono font-bold text-[#01422e]">{shp.shipmentId}</span>
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-900 border border-amber-200">
                                    {shp.status}
                                  </span>
                                  <span className="text-[11px] font-semibold text-gray-700">{shp.courierPartner}</span>
                                </div>
                                <div className="text-[10px] text-gray-500 flex flex-wrap gap-3">
                                  <span>AWB: <strong className="font-mono text-gray-800">{shp.awbNumber}</strong></span>
                                  {shp.dispatchDate && (
                                    <span>Dispatched: <strong>{new Date(shp.dispatchDate).toLocaleDateString('en-IN')}</strong></span>
                                  )}
                                  {shp.estimatedDelivery && (
                                    <span>ETA: <strong>{shp.estimatedDelivery}</strong></span>
                                  )}
                                </div>
                                {shp.itemsSummary && (
                                  <p className="text-[10px] text-gray-500">Items: {shp.itemsSummary}</p>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() => (isEditingThis ? setEditingShipmentId(null) : handleOpenEditShipment(shp))}
                                className="px-2.5 py-1 rounded-lg bg-[#01422e] text-agri-gold text-[10px] font-bold cursor-pointer"
                              >
                                {isEditingThis ? 'Close' : 'Update Tracking'}
                              </button>
                            </div>

                            {isEditingThis && (
                              <form onSubmit={handleSaveShipmentEdit} className="pt-2 border-t border-gray-100 space-y-2.5">
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                  <select
                                    value={shipmentEditForm.status}
                                    onChange={(e) => setShipmentEditForm((p) => ({ ...p, status: e.target.value }))}
                                    className="px-2.5 py-1.5 rounded-lg border border-gray-300 font-bold text-agri-green"
                                  >
                                    {TRACKING_STATUS_OPTIONS.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                                  </select>
                                  <input
                                    type="text"
                                    value={shipmentEditForm.courierPartner}
                                    onChange={(e) => setShipmentEditForm((p) => ({ ...p, courierPartner: e.target.value }))}
                                    placeholder="Courier"
                                    className="px-2.5 py-1.5 rounded-lg border border-gray-300"
                                  />
                                  <input
                                    type="text"
                                    value={shipmentEditForm.awbNumber}
                                    onChange={(e) => setShipmentEditForm((p) => ({ ...p, awbNumber: e.target.value }))}
                                    placeholder="AWB / Tracking ID"
                                    className="px-2.5 py-1.5 rounded-lg border border-gray-300 font-mono"
                                  />
                                  <input
                                    type="date"
                                    value={shipmentEditForm.dispatchDate}
                                    onChange={(e) => setShipmentEditForm((p) => ({ ...p, dispatchDate: e.target.value }))}
                                    className="px-2.5 py-1.5 rounded-lg border border-gray-300"
                                  />
                                  <input
                                    type="text"
                                    value={shipmentEditForm.estimatedDelivery}
                                    onChange={(e) => setShipmentEditForm((p) => ({ ...p, estimatedDelivery: e.target.value }))}
                                    placeholder="ETA (blank if unavailable)"
                                    className="px-2.5 py-1.5 rounded-lg border border-gray-300"
                                  />
                                  <input
                                    type="text"
                                    value={shipmentEditForm.location}
                                    onChange={(e) => setShipmentEditForm((p) => ({ ...p, location: e.target.value }))}
                                    placeholder="Hub / Location"
                                    className="px-2.5 py-1.5 rounded-lg border border-gray-300"
                                  />
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  <input
                                    type="text"
                                    value={shipmentEditForm.note}
                                    onChange={(e) => setShipmentEditForm((p) => ({ ...p, note: e.target.value }))}
                                    placeholder="Customer-visible status note"
                                    className="px-2.5 py-1.5 rounded-lg border border-gray-300"
                                  />
                                  <input
                                    type="text"
                                    value={shipmentEditForm.reason}
                                    onChange={(e) => setShipmentEditForm((p) => ({ ...p, reason: e.target.value }))}
                                    placeholder="Mandatory reason for audit history *"
                                    className="px-2.5 py-1.5 rounded-lg border border-rose-300 bg-rose-50/40"
                                    required
                                  />
                                </div>
                                <div className="flex justify-end">
                                  <button
                                    type="submit"
                                    disabled={updatingShipment}
                                    className="px-3 py-1.5 rounded-lg bg-emerald-700 text-white font-bold text-[11px] cursor-pointer"
                                  >
                                    {updatingShipment ? 'Saving...' : 'Save Shipment Update'}
                                  </button>
                                </div>
                              </form>
                            )}

                            {/* Per-Shipment History */}
                            {Array.isArray(shp.history) && shp.history.length > 0 && (
                              <div className="pt-1.5 border-t border-gray-100 space-y-1 max-h-28 overflow-y-auto">
                                {shp.history.slice().reverse().map((h, hIdx) => (
                                  <div key={hIdx} className="text-[10px] text-gray-600 flex flex-wrap items-center justify-between gap-2">
                                    <span>
                                      <strong>{h.status}</strong> — {h.note}
                                      {h.reason ? <em className="text-gray-400"> (Reason: {h.reason})</em> : null}
                                    </span>
                                    <span className="text-gray-400 font-mono">
                                      {new Date(h.timestamp).toLocaleString('en-IN')} • {h.updatedBy}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-[11px] text-gray-500 italic">
                      No separate shipment consignment created yet. Use "+ Create Shipment" above or update order-level tracking below.
                    </p>
                  )}
                </div>

              <form onSubmit={handleUpdateTracking} className="space-y-4 text-xs">
                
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
                    <label className="block font-bold text-gray-700 mb-1">Estimated Delivery (Only if available)</label>
                    <input
                      type="text"
                      value={estimatedDelivery}
                      onChange={(e) => setEstimatedDelivery(e.target.value)}
                      placeholder="Leave blank if unavailable"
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
        </>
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
