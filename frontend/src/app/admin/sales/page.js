"use client";

import React, { useState, useEffect, useMemo } from 'react';
import AdminHeader from '../../../components/AdminHeader';
import ConfirmModal from '../../../components/ConfirmModal';
import { api } from '../../../lib/api';
import { useAuth } from '../../../context/AuthContext';
import * as XLSX from 'xlsx';
import {
  TrendingUp,
  BarChart3,
  LineChart as LineChartIcon,
  Download,
  Calendar,
  RefreshCw,
  Plus,
  Trash2,
  DollarSign,
  ShoppingBag,
  CheckCircle2,
  Clock,
  XCircle,
  CreditCard,
  Banknote,
  PackageCheck,
  Percent,
  FileSpreadsheet,
  AlertCircle,
  Filter,
  Sparkles,
  ArrowUpRight,
  ArrowDownRight,
  Layers,
  ChevronRight
} from 'lucide-react';

export default function SalesManagementPage() {
  const { isHead, canPerformAction } = useAuth();
  const canAddTx = isHead || canPerformAction('sales', 'add');
  const canDeleteTx = isHead || canPerformAction('sales', 'delete');
  const canExportSales = isHead || canPerformAction('sales', 'export');

  const [range, setRange] = useState('daily'); // 'daily' | 'monthly' | 'yearly' | 'custom'
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return d.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [ledgerStatusFilter, setLedgerStatusFilter] = useState('all');

  const [loading, setLoading] = useState(true);
  const [report, setReport] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [allProducts, setAllProducts] = useState([]);
  const [chartType, setChartType] = useState('both'); // 'bar' | 'line' | 'both'
  const [hoveredPoint, setHoveredPoint] = useState(null);

  // Helper to reliably retrieve or compute SKU and Product Discount for any item
  const getItemDetails = (it) => {
    const matched = allProducts.find(p => 
      (p._id || p.id) === it.productId || 
      p.name?.toLowerCase().trim() === it.name?.toLowerCase().trim()
    );

    const sku = it.sku || matched?.sku || 'N/A';

    let discountPct = Number(it.discountPercent) || 0;
    if (!discountPct && it.originalPrice && it.price && it.originalPrice > it.price) {
      discountPct = Math.round(((it.originalPrice - it.price) / it.originalPrice) * 100);
    }
    if (!discountPct && matched) {
      discountPct = Number(matched.discountPercent) || 0;
      if (!discountPct && matched.originalPrice && matched.price && matched.originalPrice > matched.price) {
        discountPct = Math.round(((matched.originalPrice - matched.price) / matched.originalPrice) * 100);
      }
    }

    return { sku, discountPct, matched };
  };

  // Delivery-status filtered orders for Detailed Order Transactions Ledger & Excel Export
  const filteredLedgerOrders = useMemo(() => {
    const list = [...(report?.orders || [])].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    if (ledgerStatusFilter === 'all') return list;
    return list.filter(o => (o.currentStatus || o.status || 'Order Placed') === ledgerStatusFilter);
  }, [report?.orders, ledgerStatusFilter]);

  // Custom Delete Confirm Modal State
  const [deleteConfirm, setDeleteConfirm] = useState({
    isOpen: false,
    id: null,
    loading: false
  });

  // New Transaction Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submittingTxn, setSubmittingTxn] = useState(false);
  const [txnForm, setTxnForm] = useState({
    title: '',
    amount: '',
    type: 'expense',
    category: 'Packaging',
    paymentMethod: 'Bank Transfer',
    date: new Date().toISOString().split('T')[0],
    referenceNo: '',
    description: ''
  });

  const [actionMessage, setActionMessage] = useState({ type: '', text: '' });

  // Fetch report data
  const fetchReport = async () => {
    try {
      setLoading(true);
      setActionMessage({ type: '', text: '' });
      let query = `?range=${range}`;
      if (range === 'custom') {
        query += `&startDate=${startDate}&endDate=${endDate}`;
      }
      if (statusFilter && statusFilter !== 'all') {
        query += `&status=${statusFilter}`;
      }

      const [repRes, txnRes, prodRes] = await Promise.all([
        api.getSalesReport(query),
        api.getAccountTransactions(),
        api.getProducts().catch(() => ({ success: false }))
      ]);

      if (prodRes && prodRes.success && Array.isArray(prodRes.products)) {
        setAllProducts(prodRes.products);
      }

      if (repRes.success) {
        setReport(repRes);
      } else {
        setActionMessage({ type: 'error', text: repRes.message || 'Failed to fetch sales report' });
      }

      if (txnRes.success) {
        setTransactions((txnRes.transactions || []).sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)));
      }
    } catch (err) {
      console.error('Error fetching sales data:', err);
      setActionMessage({ type: 'error', text: err.message || 'Error communicating with server' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [range, statusFilter]);

  const handleApplyCustomDates = (e) => {
    e.preventDefault();
    if (range === 'custom') {
      fetchReport();
    }
  };

  // Add new Account Transaction (Expense/Income)
  const handleCreateTransaction = async (e) => {
    e.preventDefault();
    if (!txnForm.title || !txnForm.amount) {
      alert('Please provide title and amount');
      return;
    }
    try {
      setSubmittingTxn(true);
      const res = await api.createAccountTransaction({
        ...txnForm,
        amount: Number(txnForm.amount)
      });
      if (res.success) {
        setIsModalOpen(false);
        setTxnForm({
          title: '',
          amount: '',
          type: 'expense',
          category: 'Packaging',
          paymentMethod: 'Bank Transfer',
          date: new Date().toISOString().split('T')[0],
          referenceNo: '',
          description: ''
        });
        setActionMessage({ type: 'success', text: 'Transaction recorded in database successfully!' });
        fetchReport();
      } else {
        alert(res.message || 'Failed to save transaction');
      }
    } catch (err) {
      alert(err.message || 'Error creating transaction');
    } finally {
      setSubmittingTxn(false);
    }
  };

  const handleDeleteTransaction = (id) => {
    setDeleteConfirm({
      isOpen: true,
      id,
      loading: false
    });
  };

  const confirmDeleteTransaction = async () => {
    if (!deleteConfirm.id) return;
    try {
      setDeleteConfirm((prev) => ({ ...prev, loading: true }));
      const res = await api.deleteAccountTransaction(deleteConfirm.id);
      if (res && res.success) {
        fetchReport();
      }
    } catch (err) {
      console.error('Error deleting transaction:', err);
    } finally {
      setDeleteConfirm({ isOpen: false, id: null, loading: false });
    }
  };

  // Helper to map order object to standardized 22-column Excel row
  const formatOrderForExcel = (o, index) => {
    const addrObj = o.customerDetails?.address || o.shippingAddress?.address;
    const street = addrObj?.street || (typeof o.customerDetails?.address === 'string' ? o.customerDetails.address : '');
    const city = addrObj?.city || '';
    const state = addrObj?.state || '';
    const pincode = addrObj?.pincode || '';
    const fullAddr = [street, city, state, pincode].filter(Boolean).join(', ');

    const itemsSummary = Array.isArray(o.items)
      ? o.items.map(it => {
          const { sku, discountPct } = getItemDetails(it);
          return `${it.name} (${it.quantity || 1}x ${it.unit || ''}) [SKU: ${sku}]${discountPct > 0 ? ` [${discountPct}% Off]` : ''}`;
        }).join('; ')
      : '';

    const skusSummary = Array.isArray(o.items)
      ? o.items.map(it => getItemDetails(it).sku).filter(Boolean).join(', ')
      : '-';

    const discountsSummary = Array.isArray(o.items)
      ? o.items.map(it => {
          const { discountPct } = getItemDetails(it);
          return discountPct > 0 ? `${it.name}: ${discountPct}% Off` : null;
        }).filter(Boolean).join('; ') || (o.discountAmount > 0 ? `Order Discount: ₹${o.discountAmount}` : 'None')
      : (o.discountAmount > 0 ? `Order Discount: ₹${o.discountAmount}` : 'None');

    const totalQty = Array.isArray(o.items)
      ? o.items.reduce((sum, it) => sum + (Number(it.quantity) || 1), 0)
      : 0;

    const rawCouponDisc = Number(o.discountAmount || 0);
    const rawComboDisc = Number(o.comboDiscountAmount || 0);
    const subVal = o.subtotal !== undefined && o.subtotal !== null ? Number(o.subtotal) : Number(o.totalAmount || 0);
    const delVal = Number(o.deliveryCharge || 0);
    const walVal = Number(o.walletAmountApplied || 0);
    const totVal = Number(o.totalAmount || 0);
    const matchesNoExtraCombo = rawComboDisc > 0 && Math.abs(Math.max(0, subVal - rawCouponDisc + delVal - walVal) - totVal) <= 0.05 && Math.abs(Math.max(0, subVal - rawCouponDisc - rawComboDisc + delVal - walVal) - totVal) > 0.05;
    const totalOrdDiscount = Math.round(((matchesNoExtraCombo ? rawCouponDisc : (rawCouponDisc + rawComboDisc)) + Number.EPSILON) * 100) / 100;

    return {
      "S.No.": index + 1,
      "Order Number": String(o.orderNumber || o._id).replace(/^#/, ''),
      "Tracking Number (AWB)": o.trackingNumber || "Pending Allocation",
      "Order Date": new Date(o.createdAt).toLocaleDateString('en-IN'),
      "Order Date & Time": new Date(o.createdAt).toLocaleString('en-IN'),
      "Customer Name": o.customerDetails?.name || o.shippingAddress?.fullName || o.customerName || "Customer",
      "Customer Phone": o.customerDetails?.phone || o.shippingAddress?.phone || o.customerPhone || "-",
      "Customer Email": o.customerDetails?.email || o.customerEmail || "-",
      "Delivery Address": fullAddr || "N/A",
      "Consignment Items": itemsSummary,
      "Product SKU(s)": skusSummary,
      "Product Discount": discountsSummary,
      "Total Quantity": totalQty,
      "Items Subtotal (₹)": subVal,
      "Coupon Code": o.couponCode || "None",
      "Total Discount Amount (₹)": totalOrdDiscount,
      "Delivery Fee (₹)": delVal,
      "Grand Total Bill (₹)": totVal,
      "Payment Method": o.paymentMethod || "COD",
      "Payment Status": o.paymentStatus || "Pending",
      "Live Delivery Status": o.currentStatus || o.status || "Order Placed",
      "Courier Partner": o.courierPartner || "Agrivedam Express"
    };
  };

  // Force specified identifier/phone columns strictly as Excel Text ('s' / '@') to prevent scientific notation
  const applyWorksheetColumnRules = (ws, textHeaders = [], widths = []) => {
    if (!ws || !ws['!ref']) return;
    const rangeRef = XLSX.utils.decode_range(ws['!ref']);
    const textColIndices = new Set();
    for (let C = rangeRef.s.c; C <= rangeRef.e.c; C++) {
      const hdrCell = ws[XLSX.utils.encode_cell({ r: 0, c: C })];
      if (hdrCell && textHeaders.includes(String(hdrCell.v || ''))) {
        textColIndices.add(C);
      }
    }
    for (let R = 1; R <= rangeRef.e.r; R++) {
      textColIndices.forEach((C) => {
        const addr = XLSX.utils.encode_cell({ r: R, c: C });
        const cell = ws[addr];
        if (cell) {
          cell.t = 's';
          cell.v = cell.v === null || cell.v === undefined ? '' : String(cell.v);
          cell.z = '@';
        }
      });
    }
    if (widths.length) {
      ws['!cols'] = widths.map((w) => ({ wch: w }));
    }
  };

  // 1. FULL PAGE EXCEL EXPORT (Module 05 Structured 4-Sheet Workbook + Audit Log)
  const handleExportFullPageExcel = async () => {
    if (!report) return;

    try {
      const ds = report.exportDatasets || {};
      const wb = XLSX.utils.book_new();

      // Sheet 1: Invoice Summary (1 row per order/invoice; keeps phone, invoice no, GSTIN, TXN ID as Text)
      const invRows = (ds.invoiceSummaryRows || []).length > 0
        ? ds.invoiceSummaryRows.map((r) => ({
            "Order Date": r.orderDate || '',
            "Invoice Date": r.invoiceDate || '',
            "Invoice Number": String(r.invoiceNumber || ''),
            "Order ID": String(r.orderId || ''),
            "Customer Name": r.customerName || '',
            "Email": r.email || '',
            "Phone Number": String(r.phoneNumber || ''),
            "GSTIN": String(r.gstin || ''),
            "Transaction ID": String(r.transactionId || ''),
            "Payment Method": r.paymentMethod || '',
            "Payment Status": r.paymentStatus || '',
            "Promo Code": r.promoCode || '',
            "Taxable Value": Number(r.taxableValue || 0),
            "GST Amount": Number(r.gstAmount || 0),
            "Invoice Value": Number(r.invoiceValue || 0),
            "Discount": Number(r.discount || 0),
            "Shipping Charges": Number(r.shippingCharges || 0),
            "Refund Amount": Number(r.refundAmount || 0),
            "Order Status": r.orderStatus || '',
            "Delivery Status": r.deliveryStatus || '',
            "Delivered Date": r.deliveredDate || '',
          }))
        : (report.orders || []).map((o) => {
            const cleanId = String(o.orderNumber || o._id || '').replace(/^#/, '');
            const isCod = String(o.paymentMethod || 'COD').toUpperCase() === 'COD';
            return {
              "Order Date": o.createdAt ? new Date(o.createdAt).toISOString().split('T')[0] : '',
              "Invoice Date": o.createdAt ? new Date(o.createdAt).toISOString().split('T')[0] : '',
              "Invoice Number": `INV-${cleanId}`,
              "Order ID": cleanId,
              "Customer Name": o.customerDetails?.name || '',
              "Email": o.customerDetails?.email || '',
              "Phone Number": String(o.customerDetails?.phone || ''),
              "GSTIN": String(o.gstDetails?.gstin || ''),
              "Transaction ID": isCod ? String(o.refundReference || '') : String(o.razorpayPaymentId || o.refundReference || ''),
              "Payment Method": o.paymentMethod || 'COD',
              "Payment Status": o.paymentStatus || 'Pending',
              "Promo Code": o.couponCode || '',
              "Taxable Value": Number(o.subtotal || 0),
              "GST Amount": Number(o.gstAmount || 0),
              "Invoice Value": Number(o.totalAmount || 0) + Number(o.walletAmountApplied || 0),
              "Discount": Number(o.discountAmount || 0),
              "Shipping Charges": Number(o.deliveryCharge || 0),
              "Refund Amount": Number(o.refundAmount || 0),
              "Order Status": o.currentStatus || '',
              "Delivery Status": o.currentStatus || '',
              "Delivered Date": o.deliveredAt ? new Date(o.deliveredAt).toISOString().split('T')[0] : '',
            };
          });

      const wsInvoices = XLSX.utils.json_to_sheet(
        invRows.length ? invRows : [{ "Info": "No invoices found for selected dates/filter." }]
      );
      applyWorksheetColumnRules(
        wsInvoices,
        ['Invoice Number', 'Order ID', 'Phone Number', 'GSTIN', 'Transaction ID'],
        [14, 14, 20, 18, 22, 24, 16, 18, 24, 14, 14, 14, 14, 12, 14, 12, 16, 14, 16, 16, 14]
      );
      XLSX.utils.book_append_sheet(wb, wsInvoices, "Invoice Summary");

      // Sheet 2: Product Details (Line-item granularity avoids double-counting invoice totals)
      const prodDetailRows = (ds.productDetailsRows || []).map((p) => ({
        "Order ID": String(p.orderId || ''),
        "Invoice Number": String(p.invoiceNumber || ''),
        "Order Date": p.orderDate || '',
        "Product Name": p.productName || '',
        "SKU": String(p.sku || ''),
        "Quantity": Number(p.quantity || 0),
        "GST %": Number(p.gstPercent ?? 5),
        "Taxable Value": Number(p.taxableValue || 0),
        "GST Amount": Number(p.gstAmount || 0),
        "Line Total": Number(p.lineTotal || 0),
      }));
      const wsProducts = XLSX.utils.json_to_sheet(
        prodDetailRows.length ? prodDetailRows : [{ "Info": "No product line items found in selected date window." }]
      );
      applyWorksheetColumnRules(wsProducts, ['Order ID', 'Invoice Number', 'SKU'], [18, 20, 14, 30, 18, 10, 10, 14, 14, 14]);
      XLSX.utils.book_append_sheet(wb, wsProducts, "Product Details");

      // Sheet 3: Returns & Refunds
      const retRows = (ds.returnsRefundsRows || []).map((r) => ({
        "Return ID": String(r.returnId || ''),
        "Order ID": String(r.orderId || ''),
        "Invoice Number": String(r.invoiceNumber || ''),
        "Customer Name": r.customerName || '',
        "Product": r.productName || '',
        "Return Status": r.returnStatus || '',
        "Returned By": r.returnedBy || '',
        "Processed By": r.processedBy || '',
        "Return Date": r.returnDate || '',
        "Returned Quantity": Number(r.returnedQuantity || 0),
        "Return Reason": r.returnReason || '',
        "Refund Amount": Number(r.refundAmount || 0),
        "Refund Status": r.refundStatus || '',
      }));
      const wsReturns = XLSX.utils.json_to_sheet(
        retRows.length ? retRows : [{ "Info": "No returns or refunds in selected date window." }]
      );
      applyWorksheetColumnRules(wsReturns, ['Return ID', 'Order ID', 'Invoice Number'], [18, 18, 20, 22, 28, 16, 20, 20, 14, 16, 28, 14, 14]);
      XLSX.utils.book_append_sheet(wb, wsReturns, "Returns & Refunds");

      // Sheet 4: Report Summary
      const summaryRows = (ds.reportSummaryRows || []).length > 0
        ? ds.reportSummaryRows.map((row) => ({ "Metric": row.metric, "Value": row.value }))
        : [
            { "Metric": "Report Timeframe", "Value": range.toUpperCase() },
            { "Metric": "Start Date (IST)", "Value": report.filter?.startDate || startDate || "" },
            { "Metric": "End Date (IST)", "Value": report.filter?.endDate || endDate || "" },
            { "Metric": "Invoice Count", "Value": report.summary?.recognizedOrdersCount || 0 },
            { "Metric": "Gross Sales (₹)", "Value": report.summary?.totalRevenue || 0 },
            { "Metric": "Discounts (₹)", "Value": report.summary?.totalDiscounts || 0 },
            { "Metric": "Shipping Charges (₹)", "Value": report.summary?.totalDeliveryCharges || 0 },
            { "Metric": "Refunds (₹)", "Value": report.summary?.returnRefundsTotal || 0 },
            { "Metric": "Net Sales (₹)", "Value": report.summary?.netSales || 0 },
            { "Metric": "Operating Expenses (₹)", "Value": report.summary?.totalExpenses || 0 },
            { "Metric": "Manual Income (₹)", "Value": report.summary?.manualIncome || 0 },
            { "Metric": "Net Profit (₹)", "Value": report.summary?.netProfit || 0 },
          ];
      const wsSummary = XLSX.utils.json_to_sheet(summaryRows);
      wsSummary['!cols'] = [{ wch: 36 }, { wch: 24 }];
      XLSX.utils.book_append_sheet(wb, wsSummary, "Report Summary");

      // Extra Sheet: Accounts Ledger (when operating/manual ledger entries exist)
      if (transactions && transactions.length > 0) {
        const txnRows = transactions.map(t => ({
          "Date": t.date ? new Date(t.date).toISOString().split('T')[0] : '',
          "Title": t.title || '',
          "Type": t.type ? t.type.toUpperCase() : "EXPENSE",
          "Category": t.category || '',
          "Amount": Number(t.amount || 0),
          "Payment Method": t.paymentMode || t.paymentMethod || '',
          "Reference No": String(t.referenceNo || ''),
          "Notes": t.notes || t.description || '',
        }));
        const wsTxns = XLSX.utils.json_to_sheet(txnRows);
        applyWorksheetColumnRules(wsTxns, ['Reference No'], [14, 28, 12, 20, 14, 16, 20, 30]);
        XLSX.utils.book_append_sheet(wb, wsTxns, "Accounts Ledger");
      }

      const filename = `Agrivedam_Sales_Accounts_${range}_${new Date().toISOString().split('T')[0]}.xlsx`;
      XLSX.writeFile(wb, filename);

      // Record Export Audit Log (Non-blocking)
      api.logSalesExport({
        range,
        startDate: report.filter?.startDate || startDate || '',
        endDate: report.filter?.endDate || endDate || '',
        fileName: filename,
        invoiceCount: invRows.length,
        productRowsCount: prodDetailRows.length,
        returnsCount: retRows.length,
      }).catch(() => {});
    } catch (err) {
      console.error('Error exporting full sales excel:', err);
      alert('Failed to generate Excel file: ' + err.message);
    }
  };

  // 2. LEDGER-ONLY EXCEL EXPORT (Respects Active Status Filter & Text/Number Types + Audit Log)
  const handleExportLedgerOnlyExcel = async () => {
    if (!filteredLedgerOrders || filteredLedgerOrders.length === 0) {
      alert('No orders found matching the current filter.');
      return;
    }

    try {
      const wb = XLSX.utils.book_new();
      const filteredOrderIds = new Set(
        filteredLedgerOrders.map((o) => String(o.orderNumber || o._id || '').replace(/^#/, ''))
      );
      const ds = report?.exportDatasets || {};
      const invRows = (ds.invoiceSummaryRows || [])
        .filter((r) => filteredOrderIds.has(String(r.orderId || '')))
        .map((r) => ({
          "Order Date": r.orderDate || '',
          "Invoice Date": r.invoiceDate || '',
          "Invoice Number": String(r.invoiceNumber || ''),
          "Order ID": String(r.orderId || ''),
          "Customer Name": r.customerName || '',
          "Email": r.email || '',
          "Phone Number": String(r.phoneNumber || ''),
          "GSTIN": String(r.gstin || ''),
          "Transaction ID": String(r.transactionId || ''),
          "Payment Method": r.paymentMethod || '',
          "Payment Status": r.paymentStatus || '',
          "Promo Code": r.promoCode || '',
          "Taxable Value": Number(r.taxableValue || 0),
          "GST Amount": Number(r.gstAmount || 0),
          "Invoice Value": Number(r.invoiceValue || 0),
          "Discount": Number(r.discount || 0),
          "Shipping Charges": Number(r.shippingCharges || 0),
          "Refund Amount": Number(r.refundAmount || 0),
          "Order Status": r.orderStatus || '',
          "Delivery Status": r.deliveryStatus || '',
          "Delivered Date": r.deliveredDate || '',
        }));

      const rowsToWrite = invRows.length ? invRows : filteredLedgerOrders.map((o, idx) => formatOrderForExcel(o, idx));
      const sheetTitle = ledgerStatusFilter !== 'all' ? `Orders (${ledgerStatusFilter})` : "Invoice Summary";
      const wsOrders = XLSX.utils.json_to_sheet(rowsToWrite);
      applyWorksheetColumnRules(
        wsOrders,
        ['Invoice Number', 'Order ID', 'Order Number', 'Phone Number', 'Customer Phone', 'GSTIN', 'Transaction ID'],
        [14, 14, 20, 18, 22, 24, 16, 18, 24]
      );
      XLSX.utils.book_append_sheet(wb, wsOrders, sheetTitle);

      const statusSlug = ledgerStatusFilter !== 'all' ? `_${ledgerStatusFilter.toLowerCase().replace(/\s+/g, '_')}` : '';
      const filename = `Agrivedam_Detailed_Ledger${statusSlug}_${range}_${new Date().toISOString().split('T')[0]}.xlsx`;
      XLSX.writeFile(wb, filename);

      api.logSalesExport({
        range,
        statusFilter: ledgerStatusFilter,
        fileName: filename,
        invoiceCount: rowsToWrite.length,
      }).catch(() => {});
    } catch (err) {
      console.error('Error exporting ledger excel:', err);
      alert('Failed to export table Excel: ' + err.message);
    }
  };

  // Compute Chart Dimensions & Points
  const timelineData = useMemo(() => {
    return report?.timeline || [];
  }, [report]);

  const maxRevenue = useMemo(() => {
    if (!timelineData.length) return 1000;
    const max = Math.max(...timelineData.map(d => d.revenue || 0));
    return max > 0 ? max * 1.15 : 1000;
  }, [timelineData]);

  return (
    <>
      <AdminHeader
        title="Sales & Accounts Management"
        subtitle="Real-time sales tracking, Daily/Monthly/Yearly reports, visual bar & line graph analytics, and Excel export"
      />

      <main className="p-3.5 sm:p-6 lg:p-8 space-y-5 sm:space-y-8 max-w-[1550px] w-full mx-auto pb-16">
        {/* Top Control Strip */}
        <div className="bg-white rounded-3xl p-5 md:p-6 shadow-xs border border-[#dfcbba] flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-0.5 bg-[#01422e]/10 text-[#01422e] rounded-full text-[11px] font-bold mb-1">
              <Sparkles className="w-3.5 h-3.5 text-[#ecac10]" />
              Financial Intelligence & Reports
            </div>
            <h2 className="text-xl md:text-2xl font-bold text-[#01422e]">
              Sales, Revenue & Expense Overview
            </h2>
            <p className="text-gray-500 text-xs mt-0.5 max-w-xl">
              100% database-backed real-time sales calculations, multi-timeframe reports, and instant Excel export.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {canAddTx && (
              <button
                onClick={() => setIsModalOpen(true)}
                className="flex items-center gap-2 px-4 py-2 bg-[#dfcbba]/30 hover:bg-[#dfcbba]/60 text-[#01422e] rounded-xl font-bold text-xs transition border border-[#01422e]/15 cursor-pointer shadow-2xs"
              >
                <Plus className="w-4 h-4 text-[#01422e]" />
                Add Expense / Income
              </button>
            )}

            {canExportSales && (
              <button
                onClick={handleExportFullPageExcel}
                disabled={loading || !report}
                className="flex items-center gap-2 px-5 py-2 bg-[#01422e] hover:bg-[#025a3f] text-[#dfcbba] rounded-xl font-bold text-xs transition shadow-xs hover:shadow-md disabled:opacity-50 cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4 text-[#ecac10]" />
                Export Excel (.xlsx)
              </button>
            )}

            <button
              onClick={fetchReport}
              disabled={loading}
              title="Refresh Data"
              className="p-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl transition cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {actionMessage.text && (
          <div
            className={`p-4 rounded-2xl flex items-center gap-3 text-xs font-semibold ${
              actionMessage.type === 'error'
                ? 'bg-red-50 text-red-700 border border-red-200'
                : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
            }`}
          >
            {actionMessage.type === 'error' ? (
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            )}
            <span>{actionMessage.text}</span>
          </div>
        )}

        {/* Date Range & Filter Controls */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-xs border border-[#dfcbba] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: 'daily', label: 'Daily (Last 7 Days)' },
                { id: 'monthly', label: 'Monthly (Yearly Trend)' },
                { id: 'yearly', label: 'Yearly (All-Time)' },
                { id: 'custom', label: 'Custom Date Range' }
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setRange(tab.id)}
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
                className="px-3 py-1.5 text-xs bg-gray-50 border border-gray-200 rounded-xl font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#01422e]/20"
              >
                <option value="all">All Orders</option>
                <option value="Delivered">Delivered</option>
                <option value="Confirmed">Confirmed / Processing</option>
                <option value="Order Placed">Order Placed</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>
          </div>

          {/* Custom Range Picker */}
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
            </form>
          )}
        </div>

        {/* KPI Cards Grid - Well-proportioned with clear padding from sidebar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
          {/* Gross Revenue */}
          <div className="bg-white rounded-2xl p-5 border border-[#dfcbba] shadow-xs hover:shadow-sm transition flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Gross Revenue</span>
              <div className="w-9 h-9 rounded-xl bg-[#01422e]/10 flex items-center justify-center text-[#01422e]">
                <TrendingUp className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-xl sm:text-2xl font-black text-[#01422e]">
                ₹{(report?.summary?.totalRevenue || 0).toLocaleString('en-IN')}
              </div>
              <div className="text-[11px] text-gray-500 mt-0.5">
                Net Sales: <strong className="text-gray-700">₹{(report?.summary?.netSales || 0).toLocaleString('en-IN')}</strong>
              </div>
            </div>
          </div>

          {/* Total Orders */}
          <div className="bg-white rounded-2xl p-5 border border-[#dfcbba] shadow-xs hover:shadow-sm transition flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Total Orders</span>
              <div className="w-9 h-9 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-700">
                <ShoppingBag className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-xl sm:text-2xl font-black text-gray-900">
                {report?.summary?.totalOrders || 0}
              </div>
              <div className="text-[11px] text-gray-500 mt-0.5 flex items-center gap-2">
                <span className="text-emerald-700 font-semibold">{report?.summary?.completedOrders || 0} Delivered</span>
                <span>•</span>
                <span className="text-amber-700 font-semibold">{report?.summary?.pendingOrders || 0} In Transit</span>
              </div>
            </div>
          </div>

          {/* Units Sold & AOV */}
          <div className="bg-white rounded-2xl p-5 border border-[#dfcbba] shadow-xs hover:shadow-sm transition flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Avg Order Value (AOV)</span>
              <div className="w-9 h-9 rounded-xl bg-[#ecac10]/15 flex items-center justify-center text-[#9b6f00]">
                <DollarSign className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-xl sm:text-2xl font-black text-gray-900">
                ₹{(report?.summary?.avgOrderValue || 0).toLocaleString('en-IN')}
              </div>
              <div className="text-[11px] text-gray-500 mt-0.5">
                Total Units Sold: <strong className="text-gray-900">{report?.summary?.totalItemsSold || 0}</strong>
              </div>
            </div>
          </div>

          {/* Net Profit / Accounts */}
          <div className="bg-white rounded-2xl p-5 border border-[#dfcbba] shadow-xs hover:shadow-sm transition flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Net Profit (Ledger)</span>
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                (report?.summary?.netProfit || 0) >= 0 ? 'bg-emerald-500/10 text-emerald-700' : 'bg-red-500/10 text-red-700'
              }`}>
                {(report?.summary?.netProfit || 0) >= 0 ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
              </div>
            </div>
            <div className="mt-3">
              <div className={`text-xl sm:text-2xl font-black ${
                (report?.summary?.netProfit || 0) >= 0 ? 'text-emerald-700' : 'text-red-600'
              }`}>
                ₹{(report?.summary?.netProfit || 0).toLocaleString('en-IN')}
              </div>
              <div className="text-[11px] text-gray-500 mt-0.5">
                Expenses: <strong className="text-gray-700">₹{(report?.summary?.totalExpenses || 0).toLocaleString('en-IN')}</strong>
              </div>
            </div>
          </div>
        </div>

        {/* Payment Split & Additional Metrics Bar */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl p-4 border border-[#dfcbba] shadow-2xs flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
                <CreditCard className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[11px] text-gray-500 font-medium">Online Payments</div>
                <div className="text-sm sm:text-base font-bold text-gray-900">
                  ₹{(report?.summary?.onlineRevenue || 0).toLocaleString('en-IN')}
                </div>
                {Number(report?.summary?.walletRevenue || 0) > 0 && (
                  <div className="text-[10px] text-teal-700 font-semibold">
                    + Wallet Applied: ₹{(report?.summary?.walletRevenue || 0).toLocaleString('en-IN')}
                  </div>
                )}
              </div>
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 bg-blue-50 text-blue-700 rounded-lg">Prepaid</span>
          </div>

          <div className="bg-white rounded-2xl p-4 border border-[#dfcbba] shadow-2xs flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <Banknote className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[11px] text-gray-500 font-medium">Cash on Delivery (COD)</div>
                <div className="text-sm sm:text-base font-bold text-gray-900">
                  ₹{(report?.summary?.codRevenue || 0).toLocaleString('en-IN')}
                </div>
                <div className="text-[10px] text-gray-500">
                  Collected: ₹{(report?.summary?.codCollectedRevenue || 0).toLocaleString('en-IN')} • Pending: ₹{(report?.summary?.codPendingRevenue || 0).toLocaleString('en-IN')}
                </div>
              </div>
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded-lg">Cash</span>
          </div>

          <div className="bg-white rounded-2xl p-4 border border-[#dfcbba] shadow-2xs flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center">
                <Percent className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[11px] text-gray-500 font-medium">Discounts / Vouchers Given</div>
                <div className="text-sm sm:text-base font-bold text-purple-900">
                  ₹{(report?.summary?.totalDiscounts || 0).toLocaleString('en-IN')}
                </div>
              </div>
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 bg-purple-50 text-purple-700 rounded-lg">Coupons</span>
          </div>
        </div>

        {/* Visual Analytics: Bar Graph & Line Graph */}
        <div className="bg-white rounded-3xl p-5 md:p-7 border border-[#dfcbba] shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-base md:text-lg font-bold text-[#01422e] flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-[#ecac10]" />
                Visual Sales Analytics ({range.toUpperCase()})
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Interactive revenue trajectory and order frequency trend
              </p>
            </div>

            <div className="flex items-center gap-1.5 p-1 bg-gray-100 rounded-xl self-start">
              <button
                onClick={() => setChartType('bar')}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  chartType === 'bar' ? 'bg-white text-[#01422e] shadow-2xs' : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                Bar Chart
              </button>
              <button
                onClick={() => setChartType('line')}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  chartType === 'line' ? 'bg-white text-[#01422e] shadow-2xs' : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <LineChartIcon className="w-3.5 h-3.5" />
                Line Chart
              </button>
              <button
                onClick={() => setChartType('both')}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  chartType === 'both' ? 'bg-white text-[#01422e] shadow-2xs' : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                Both
              </button>
            </div>
          </div>

          {/* Chart Viewport */}
          {loading ? (
            <div className="h-64 flex items-center justify-center text-gray-400 text-xs">
              <RefreshCw className="w-5 h-5 animate-spin text-[#01422e] mr-2" />
              Computing analytics data...
            </div>
          ) : timelineData.length === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center text-gray-400 text-xs border-2 border-dashed border-gray-100 rounded-2xl">
              <Calendar className="w-8 h-8 text-gray-300 mb-2" />
              No sales recorded in the selected period.
            </div>
          ) : (
            <div className="relative">
              <div className="overflow-x-auto pb-4">
                <div className="min-w-[650px] h-[280px] relative select-none">
                  <svg
                    viewBox="0 0 800 260"
                    className="w-full h-full overflow-visible"
                  >
                    <defs>
                      <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#01422e" stopOpacity="0.95" />
                        <stop offset="100%" stopColor="#025a3f" stopOpacity="0.75" />
                      </linearGradient>
                      <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#ecac10" stopOpacity="0.45" />
                        <stop offset="100%" stopColor="#ecac10" stopOpacity="0.0" />
                      </linearGradient>
                    </defs>

                    {/* Horizontal Gridlines */}
                    {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => {
                      const y = 30 + (190 * (1 - ratio));
                      const val = Math.round(maxRevenue * ratio);
                      return (
                        <g key={i}>
                          <line
                            x1="60"
                            y1={y}
                            x2="780"
                            y2={y}
                            stroke="#e5e7eb"
                            strokeDasharray="4 4"
                            strokeWidth="1"
                          />
                          <text
                            x="50"
                            y={y + 4}
                            textAnchor="end"
                            fontSize="10"
                            fill="#9ca3af"
                            fontFamily="sans-serif"
                          >
                            ₹{val > 1000 ? `${(val / 1000).toFixed(1)}k` : val}
                          </text>
                        </g>
                      );
                    })}

                    {/* Bar Chart Elements */}
                    {(chartType === 'bar' || chartType === 'both') &&
                      timelineData.map((d, index) => {
                        const count = timelineData.length;
                        const plotWidth = 720;
                        const slotWidth = plotWidth / count;
                        const barWidth = Math.min(34, slotWidth * 0.5);
                        const x = 60 + index * slotWidth + (slotWidth - barWidth) / 2;
                        const height = (d.revenue / maxRevenue) * 190;
                        const y = 220 - height;

                        return (
                          <g
                            key={`bar-${index}`}
                            className="cursor-pointer transition-opacity hover:opacity-90"
                            onMouseEnter={() => setHoveredPoint(d)}
                            onMouseLeave={() => setHoveredPoint(null)}
                          >
                            <rect
                              x={x}
                              y={Math.max(30, y)}
                              width={barWidth}
                              height={Math.max(4, height)}
                              fill="url(#barGradient)"
                              rx="5"
                            />
                          </g>
                        );
                      })}

                    {/* Line Chart Elements */}
                    {(chartType === 'line' || chartType === 'both') && (() => {
                      const count = timelineData.length;
                      const plotWidth = 720;
                      const slotWidth = plotWidth / count;

                      const points = timelineData.map((d, index) => {
                        const x = 60 + index * slotWidth + slotWidth / 2;
                        const height = (d.revenue / maxRevenue) * 190;
                        const y = 220 - height;
                        return { x, y: Math.max(30, y), ...d };
                      });

                      const pathD = points.reduce((acc, pt, idx) => {
                        return idx === 0 ? `M ${pt.x} ${pt.y}` : `${acc} L ${pt.x} ${pt.y}`;
                      }, '');

                      const areaD = `${pathD} L ${points[points.length - 1].x} 220 L ${points[0].x} 220 Z`;

                      return (
                        <g>
                          <path d={areaD} fill="url(#areaGradient)" />
                          <path
                            d={pathD}
                            fill="none"
                            stroke="#ecac10"
                            strokeWidth="3.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                          {points.map((pt, idx) => (
                            <circle
                              key={`pt-${idx}`}
                              cx={pt.x}
                              cy={pt.y}
                              r="5"
                              fill="#01422e"
                              stroke="#ecac10"
                              strokeWidth="2.5"
                              className="cursor-pointer hover:scale-150 transition-transform"
                              onMouseEnter={() => setHoveredPoint(pt)}
                              onMouseLeave={() => setHoveredPoint(null)}
                            />
                          ))}
                        </g>
                      );
                    })()}

                    {/* X Axis Labels */}
                    {timelineData.map((d, index) => {
                      const count = timelineData.length;
                      const plotWidth = 720;
                      const slotWidth = plotWidth / count;
                      const x = 60 + index * slotWidth + slotWidth / 2;
                      return (
                        <text
                          key={`lbl-${index}`}
                          x={x}
                          y="245"
                          textAnchor="middle"
                          fontSize="10"
                          fontWeight="600"
                          fill="#4b5563"
                          fontFamily="sans-serif"
                        >
                          {d.label}
                        </text>
                      );
                    })}
                  </svg>
                </div>
              </div>

              {/* Hover Tooltip Card */}
              {hoveredPoint && (
                <div className="absolute top-2 right-4 bg-[#01422e] text-[#dfcbba] p-3 rounded-2xl shadow-xl border border-[#ecac10]/40 text-xs space-y-1 pointer-events-none z-10">
                  <div className="font-bold text-[#ecac10] flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    {hoveredPoint.label} ({hoveredPoint.fullDate})
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-gray-300">Revenue:</span>
                    <span className="font-bold text-white">₹{(hoveredPoint.revenue || 0).toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-gray-300">Orders:</span>
                    <span className="font-bold text-white">{hoveredPoint.orders || 0}</span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-gray-300">Avg Value:</span>
                    <span className="font-bold text-white">₹{(hoveredPoint.avgValue || 0).toLocaleString('en-IN')}</span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Legend */}
          <div className="flex items-center justify-center gap-6 pt-2 border-t border-gray-100 text-xs font-semibold text-gray-600">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-sm bg-[#01422e]" />
              <span>Revenue Bars</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-1 bg-[#ecac10] rounded-full" />
              <span>Revenue Trajectory (Trendline)</span>
            </div>
          </div>
        </div>

        {/* Two Column Section: Top Selling Products & Accounts Ledger */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
          {/* Top Selling Products */}
          <div className="bg-white rounded-3xl p-5 md:p-6 border border-[#dfcbba] shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#01422e] flex items-center gap-2">
                <PackageCheck className="w-4 h-4 text-[#ecac10]" />
                Top Selling Products
              </h3>
              <span className="text-[11px] text-gray-500">By total sales value</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 text-gray-600 uppercase font-semibold">
                  <tr>
                    <th className="p-2.5 rounded-l-xl">Product</th>
                    <th className="p-2.5 text-center">Units</th>
                    <th className="p-2.5 text-center">Orders</th>
                    <th className="p-2.5 text-right rounded-r-xl">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {!report?.topProducts || report.topProducts.length === 0 ? (
                    <tr>
                      <td colSpan="4" className="text-center py-6 text-gray-400">
                        No product sales recorded in this interval.
                      </td>
                    </tr>
                  ) : (
                    report.topProducts.map((p, idx) => (
                      <tr key={idx} className="hover:bg-gray-50/80">
                        <td className="p-2.5 font-medium text-gray-900">
                          <div>{p.name}</div>
                          <span className="text-[10px] text-gray-400">{p.category}</span>
                        </td>
                        <td className="p-2.5 text-center font-bold text-gray-700">{p.unitsSold}</td>
                        <td className="p-2.5 text-center text-gray-600">{p.ordersCount}</td>
                        <td className="p-2.5 text-right font-bold text-[#01422e]">
                          ₹{p.revenue.toLocaleString('en-IN')}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Business Expenses & Ledger */}
          <div className="bg-white rounded-3xl p-5 md:p-6 border border-[#dfcbba] shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#01422e] flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-[#ecac10]" />
                Accounts Ledger (Expenses & Income)
              </h3>
              <button
                onClick={() => setIsModalOpen(true)}
                className="text-xs font-bold text-[#01422e] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Entry
              </button>
            </div>

            <div className="overflow-x-auto max-h-[580px] overflow-y-auto scrollbar-thin">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-[#f5efe6] text-gray-700 uppercase font-semibold sticky top-0 z-10 shadow-2xs">
                  <tr>
                    <th className="p-2.5 rounded-l-xl">Details</th>
                    <th className="p-2.5 text-center">Category</th>
                    <th className="p-2.5 text-right">Amount</th>
                    <th className="p-2.5 text-center rounded-r-xl">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {transactions.length === 0 ? (
                    <tr>
                      <td colSpan="4" className="text-center py-6 text-gray-400">
                        No manual expense or income recorded yet. Click &quot;Add Expense / Income&quot; to log entries.
                      </td>
                    </tr>
                  ) : (
                    transactions.map((t) => (
                      <tr key={t._id} className="hover:bg-gray-50/80">
                        <td className="p-2.5">
                          <div className="font-semibold text-gray-900">{t.title}</div>
                          <div className="text-[10px] text-gray-400">
                            {new Date(t.date).toLocaleDateString('en-IN')} • {t.paymentMethod}
                          </div>
                        </td>
                        <td className="p-2.5 text-center">
                          <span className="px-2 py-0.5 bg-gray-100 rounded-md text-[10px] font-medium text-gray-700">
                            {t.category}
                          </span>
                        </td>
                        <td className={`p-2.5 text-right font-bold ${
                          t.type === 'expense' ? 'text-red-600' : 'text-emerald-700'
                        }`}>
                          {t.type === 'expense' ? '-' : '+'}₹{Number(t.amount).toLocaleString('en-IN')}
                        </td>
                        <td className="p-2.5 text-center">
                          {canDeleteTx && (
                            <button
                              onClick={() => handleDeleteTransaction(t._id)}
                              className="p-1 text-gray-400 hover:text-red-600 transition cursor-pointer"
                              title="Delete"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Orders Ledger / List */}
        <div className="bg-white rounded-3xl p-5 md:p-6 border border-[#dfcbba] shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base md:text-lg font-bold text-[#01422e]">
                  Detailed Order Transactions Ledger ({filteredLedgerOrders.length})
                </h3>
                {ledgerStatusFilter !== 'all' && (
                  <span className="px-2 py-0.5 text-[11px] font-bold bg-[#01422e] text-white rounded-full">
                    {ledgerStatusFilter}
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-500">Every order recorded in MongoDB with full financial &amp; shipping breakdown</p>
            </div>

            <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
              {/* Delivery Status Filter Dropdown */}
              <div className="flex items-center gap-1.5 bg-[#fcfbf9] px-3 py-1.5 rounded-xl border border-[#dfcbba]">
                <Filter className="w-3.5 h-3.5 text-gray-500" />
                <span className="text-[11px] font-semibold text-gray-600">Delivery Status:</span>
                <select
                  value={ledgerStatusFilter}
                  onChange={(e) => setLedgerStatusFilter(e.target.value)}
                  className="text-xs font-bold text-[#01422e] bg-transparent focus:outline-none cursor-pointer"
                >
                  <option value="all">All Delivery Statuses ({report?.orders?.length || 0})</option>
                  <option value="Order Placed">Order Placed</option>
                  <option value="Confirmed">Confirmed</option>
                  <option value="Packed">Packed</option>
                  <option value="Shipped">Shipped</option>
                  <option value="In Transit">In Transit</option>
                  <option value="Out for Delivery">Out for Delivery</option>
                  <option value="Delivered">Delivered</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>

              {/* Download XLSX Button */}
              {canExportSales && (
                <button
                  onClick={handleExportLedgerOnlyExcel}
                  className="flex items-center gap-1.5 px-3 py-2 bg-emerald-50 text-emerald-900 border border-emerald-300 rounded-xl text-xs font-bold hover:bg-emerald-100 transition cursor-pointer shadow-2xs"
                  title={`Download ${ledgerStatusFilter === 'all' ? 'All' : ledgerStatusFilter} Orders Table Excel (.xlsx)`}
                >
                  <Download className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Download XLSX ({filteredLedgerOrders.length})</span>
                </button>
              )}
            </div>
          </div>

          <div className="overflow-x-auto max-h-[600px] overflow-y-auto scrollbar-thin">
            <table className="w-full text-left text-xs min-w-[1250px] border-collapse">
              <thead className="sticky top-0 z-10 bg-[#f5efe6] text-gray-700 border-b border-[#dfcbba] shadow-2xs">
                <tr>
                  <th className="py-3 px-3 font-bold w-12 text-center">S.No.</th>
                  <th className="py-3 px-4 font-bold">Order Details</th>
                  <th className="py-3 px-4 font-bold">Customer Info</th>
                  <th className="py-3 px-4 font-bold">Delivery Address</th>
                  <th className="py-3 px-4 font-bold">Consignment Items &amp; SKU</th>
                  <th className="py-3 px-4 font-bold">Amount &amp; Discounts</th>
                  <th className="py-3 px-4 font-bold">Live Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {!filteredLedgerOrders || filteredLedgerOrders.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="text-center py-10 text-gray-400">
                      No orders found for the selected delivery status filter ({ledgerStatusFilter}).
                    </td>
                  </tr>
                ) : (
                  filteredLedgerOrders.map((ord, index) => {
                    const addrObj = ord.customerDetails?.address || ord.shippingAddress?.address;
                    const street = addrObj?.street || (typeof ord.customerDetails?.address === 'string' ? ord.customerDetails.address : '');
                    const city = addrObj?.city || '';
                    const state = addrObj?.state || '';
                    const pincode = addrObj?.pincode || '';
                    const fullAddrTooltip = [street, city, state, pincode].filter(Boolean).join(', ');
                    const cleanOrderNumber = String(ord.orderNumber || ord._id?.slice(-6) || '').replace(/^#/, '');

                    return (
                      <tr key={ord._id || index} className="hover:bg-amber-50/20 transition">
                        <td className="py-3 px-3 text-center font-bold text-gray-600 font-mono text-xs">
                          {index + 1}
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-mono font-bold text-[#01422e] text-sm block">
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
                          <p className="font-bold text-gray-900 truncate">
                            {ord.customerDetails?.name || ord.shippingAddress?.fullName || ord.customerName || 'Customer'}
                          </p>
                          <p className="text-[11px] text-gray-500 truncate">
                            {ord.customerDetails?.phone || ord.shippingAddress?.phone || ord.customerPhone || ''}
                          </p>
                          <p className="text-[10px] text-gray-400 truncate">
                            {ord.customerDetails?.email || ord.customerEmail || ''}
                          </p>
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
                            {(ord.customerDetails?.phone || ord.shippingAddress?.phone) && (
                              <p className="text-[10px] text-gray-400 font-mono">
                                Contact: {ord.customerDetails?.phone || ord.shippingAddress?.phone}
                              </p>
                            )}
                          </div>
                        </td>

                        <td className="py-3 px-4 min-w-[260px]">
                          <div className="space-y-2">
                            {(ord.items || []).map((it, i) => {
                              const { sku, discountPct } = getItemDetails(it);
                              return (
                                <div key={i} className="text-[11px] text-gray-800 leading-snug bg-gray-50/70 p-2 rounded-xl border border-gray-100">
                                  <div className="font-semibold text-gray-900 flex items-center gap-1.5 flex-wrap">
                                    <span>• {it.name}</span>
                                    <span className="font-bold text-[#01422e]">({it.quantity || 1}x {it.unit || ''})</span>
                                  </div>
                                  <div className="text-[10px] flex items-center gap-2 mt-1 flex-wrap">
                                    <span className="font-mono bg-white px-1.5 py-0.5 rounded border border-gray-200 text-gray-800 font-bold">
                                      SKU: {sku}
                                    </span>
                                    {discountPct > 0 ? (
                                      <span className="text-emerald-800 font-bold bg-emerald-100/80 px-1.5 py-0.5 rounded border border-emerald-300">
                                        {discountPct}% Product Off
                                      </span>
                                    ) : (
                                      <span className="text-gray-500 font-medium bg-gray-100 px-1.5 py-0.5 rounded">
                                        Pure Fresh
                                      </span>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </td>

                        <td className="py-3 px-4 min-w-[180px]">
                          <span className="font-sans font-bold tabular-nums text-sm text-[#01422e] block">
                            ₹{(ord.totalAmount || 0).toLocaleString('en-IN')}
                          </span>
                          <div className="text-[10px] text-gray-500 space-y-0.5 mt-0.5">
                            <div>Subtotal: ₹{((ord.subtotal !== undefined && ord.subtotal !== null) ? ord.subtotal : (ord.totalAmount || 0)).toLocaleString('en-IN')}</div>
                            {ord.discountAmount > 0 && (
                              <div className="text-emerald-700 font-bold">
                                Discount: -₹{ord.discountAmount.toLocaleString('en-IN')}
                                {ord.couponCode ? ` (${ord.couponCode})` : ''}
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
                              const matchesNoExtra = Math.abs(Math.max(0, sub - disc + del - wal) - tot) <= 0.05 && Math.abs(Math.max(0, sub - disc - rawCombo + del - wal) - tot) > 0.05;
                              if (matchesNoExtra) return null;
                              return (
                                <div className="text-emerald-700 font-bold">
                                  Combo Savings: -₹{rawCombo.toLocaleString('en-IN')}
                                </div>
                              );
                            })()}
                            {Number(ord.walletAmountApplied || 0) > 0 && (
                              <div className="text-teal-700 font-bold">
                                Wallet: -₹{Number(ord.walletAmountApplied).toLocaleString('en-IN')}
                              </div>
                            )}
                            {ord.deliveryCharge > 0 && (
                              <div className="text-gray-500">
                                Delivery: ₹{ord.deliveryCharge}
                              </div>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 mt-1">
                            <span className="text-[10px] font-bold px-1.5 py-0.5 bg-gray-100 rounded text-gray-700 uppercase">
                              {ord.paymentMethod || 'COD'}
                            </span>
                            <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                              ord.paymentStatus === 'Completed' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                            }`}>
                              {ord.paymentStatus || 'Pending'}
                            </span>
                          </div>
                        </td>

                        <td className="py-3 px-4">
                          <span className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-bold ${
                            ord.currentStatus === 'Delivered'
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                              : ord.currentStatus === 'Cancelled'
                              ? 'bg-red-100 text-red-800 border border-red-300'
                              : 'bg-amber-50 text-amber-900 border border-amber-200'
                          }`}>
                            {ord.currentStatus || ord.status || 'Order Placed'}
                          </span>
                          <p className="text-[10px] text-gray-400 mt-1">
                            Carrier: {ord.courierPartner?.split('/')[0] || 'Agrivedam Express'}
                          </p>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Add Transaction Modal */}
        {isModalOpen && (
          <div className="fixed inset-0 !mt-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in">
            <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-gray-100 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                <h3 className="text-base font-bold text-[#01422e] flex items-center gap-2">
                  <Plus className="w-5 h-5 text-[#ecac10]" />
                  Record Account Transaction
                </h3>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="text-gray-400 hover:text-gray-600 text-sm font-semibold cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleCreateTransaction} className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Transaction Type</label>
                    <select
                      value={txnForm.type}
                      onChange={(e) => setTxnForm({ ...txnForm, type: e.target.value })}
                      className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl"
                    >
                      <option value="expense">Expense (Outflow)</option>
                      <option value="income">Income (Inflow)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Amount (₹)</label>
                    <input
                      type="number"
                      required
                      value={txnForm.amount}
                      onChange={(e) => setTxnForm({ ...txnForm, amount: e.target.value })}
                      placeholder="e.g. 5000"
                      className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl font-bold"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Title / Purpose</label>
                  <input
                    type="text"
                    required
                    value={txnForm.title}
                    onChange={(e) => setTxnForm({ ...txnForm, title: e.target.value })}
                    placeholder="e.g. Glass Jars Packaging Purchase"
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Category</label>
                    <select
                      value={txnForm.category}
                      onChange={(e) => setTxnForm({ ...txnForm, category: e.target.value })}
                      className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl"
                    >
                      <option value="Packaging">Packaging</option>
                      <option value="Raw Materials">Raw Materials (Milk, Seeds, Wheat)</option>
                      <option value="Logistics">Logistics & Courier Fees</option>
                      <option value="Marketing">Marketing & Ads</option>
                      <option value="Salaries">Labor & Salaries</option>
                      <option value="Utilities">Farm Electricity & Maintenance</option>
                      <option value="Other">Other Expenses</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Payment Method</label>
                    <select
                      value={txnForm.paymentMethod}
                      onChange={(e) => setTxnForm({ ...txnForm, paymentMethod: e.target.value })}
                      className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl"
                    >
                      <option value="Bank Transfer">Bank Transfer / NEFT</option>
                      <option value="UPI">UPI / GPay / PhonePe</option>
                      <option value="Cash">Cash</option>
                      <option value="Cheque">Cheque</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Date</label>
                    <input
                      type="date"
                      value={txnForm.date}
                      onChange={(e) => setTxnForm({ ...txnForm, date: e.target.value })}
                      className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Bill / Ref Number</label>
                    <input
                      type="text"
                      value={txnForm.referenceNo}
                      onChange={(e) => setTxnForm({ ...txnForm, referenceNo: e.target.value })}
                      placeholder="e.g. INV-9041"
                      className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Notes / Description</label>
                  <textarea
                    rows="2"
                    value={txnForm.description}
                    onChange={(e) => setTxnForm({ ...txnForm, description: e.target.value })}
                    placeholder="Optional details or vendor name..."
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingTxn}
                    className="px-5 py-2 bg-[#01422e] hover:bg-[#025a3f] text-[#dfcbba] rounded-xl font-bold transition disabled:opacity-50 cursor-pointer"
                  >
                    {submittingTxn ? 'Saving to DB...' : 'Save Transaction'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
        {/* Custom Confirmation Modal for Transaction Delete */}
        <ConfirmModal
          isOpen={deleteConfirm.isOpen}
          title="Delete Transaction Record?"
          message="Are you sure you want to delete this ledger transaction? This will update profit and expense calculations immediately."
          confirmText="Delete Record"
          cancelText="Cancel"
          type="danger"
          loading={deleteConfirm.loading}
          onConfirm={confirmDeleteTransaction}
          onCancel={() => setDeleteConfirm({ isOpen: false, id: null, loading: false })}
        />
      </main>
    </>
  );
}
