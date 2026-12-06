const express = require('express');
const router = express.Router();
const ReturnService = require('../services/returnService');
const Storage = require('../services/storage');
const {
  getOrderGrossMerch,
  getOrderTotalDiscount,
  isFailedPayment,
  isAbandonedPrepaid,
  isRecognizedSaleOrder,
  classifyPaymentMode,
  toPaise,
  fromPaise,
  round2,
  getISTParts,
  formatISTDateKey,
  formatISTMonthKey,
  istStartOfDay,
  istEndOfDay,
} = require('../services/dashboardAnalytics');
const { protect, adminOnly, requirePermission } = require('../middleware/authMiddleware');

function formatDayLabelIST(date) {
  return new Date(date).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    timeZone: 'Asia/Kolkata',
  });
}

function formatMonthLabelIST(date) {
  return new Date(date).toLocaleDateString('en-IN', {
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  });
}

function resolveSalesRangeWindow(range, startDate, endDate) {
  const nowParts = getISTParts(new Date());
  const end = istEndOfDay(nowParts.year, nowParts.month, nowParts.day);
  let start;

  if (range === 'daily') {
    start = istStartOfDay(nowParts.year, nowParts.month, nowParts.day - 6);
  } else if (range === 'monthly') {
    start = istStartOfDay(nowParts.year, nowParts.month - 5, 1);
  } else if (range === 'yearly') {
    start = istStartOfDay(nowParts.year - 2, 0, 1);
  } else if (range === 'custom' && startDate && endDate) {
    const sMatch = String(startDate).trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
    const eMatch = String(endDate).trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (sMatch && eMatch) {
      start = istStartOfDay(Number(sMatch[1]), Number(sMatch[2]) - 1, Number(sMatch[3]));
      const customEnd = istEndOfDay(Number(eMatch[1]), Number(eMatch[2]) - 1, Number(eMatch[3]));
      return { start, end: customEnd };
    }
    start = istStartOfDay(nowParts.year, nowParts.month, nowParts.day - 30);
  } else {
    start = istStartOfDay(nowParts.year, nowParts.month, nowParts.day - 30);
  }

  return { start, end };
}

/**
 * Compute authoritative financial sales report & ledger metrics from DB storage
 * (Works identically for MongoDB and local persistent db_store.json).
 */
async function buildSalesReportPayload({ range = 'daily', startDate, endDate, status } = {}) {
  const { start, end } = resolveSalesRangeWindow(range, startDate, endDate);
  const startMs = start.getTime();
  const endMs = end.getTime();

  const [allOrdersRaw, allReturnsRaw, scopedTransactions, allProducts] = await Promise.all([
    Storage.getOrders(),
    ReturnService.getAllReturnDocs(),
    Storage.getAccountTransactions({ startDate: start, endDate: end }),
    Storage.getProducts(),
  ]);

  const productById = new Map();
  const productByName = new Map();
  for (const p of allProducts || []) {
    if (p._id) productById.set(String(p._id), p);
    if (p.id) productById.set(String(p.id), p);
    if (p.name) productByName.set(String(p.name).trim().toLowerCase(), p);
  }

  const orders = (allOrdersRaw || [])
    .filter((ord) => {
      const t = new Date(ord.createdAt || 0).getTime();
      if (Number.isNaN(t) || t < startMs || t > endMs) return false;
      if (status && status !== 'all' && ord.currentStatus !== status) return false;
      return true;
    })
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  // Index returns & settled return refunds per order
  const orderById = new Map();
  for (const o of allOrdersRaw || []) {
    if (o._id) orderById.set(String(o._id), o);
    if (o.orderNumber) orderById.set(String(o.orderNumber), o);
  }
  const orderIdsWithReturnDocs = new Set(
    (allReturnsRaw || []).map((r) => String(r.orderId || '')).filter(Boolean)
  );

  const scopedReturns = (allReturnsRaw || []).filter((r) => {
    const t = new Date(r.refund?.processedAt || r.refund?.settledAt || r.closedAt || r.createdAt || 0).getTime();
    return !Number.isNaN(t) && t >= startMs && t <= endMs;
  });

  // Settled monetary returns against non-cancelled recognized orders (capped per order to avoid over-deduction)
  let settledReturnsNonCancelledPaise = 0;
  let returnRefundsTotalPaise = 0;
  let nonCancelledRefundsPaise = 0;
  const cumulativeReturnPaiseByOrder = new Map();

  for (const r of scopedReturns) {
    const isReplacementCase = r.refund?.method === 'replacement';
    const rStatus = String(r.status || '').toLowerCase();
    const refStatus = String(r.refund?.status || '').toLowerCase();
    const ord = orderById.get(String(r.orderId || '')) || orderById.get(String(r.orderNumber || ''));
    const isSettledReturnOrRefund = ['completed', 'closed'].includes(rStatus) || refStatus === 'processed';

    if (!isReplacementCase && refStatus === 'processed') {
      const refAmtPaise = toPaise(r.refund?.approvedAmount || 0);
      returnRefundsTotalPaise += refAmtPaise;
      if (ord?.currentStatus !== 'Cancelled') {
        const ordCap = ord ? (toPaise(ord.totalAmount || 0) + toPaise(ord.walletAmountApplied || 0)) : refAmtPaise;
        nonCancelledRefundsPaise += Math.min(ordCap, refAmtPaise);
      }
    }

    if (!isReplacementCase && isSettledReturnOrRefund && ord?.currentStatus !== 'Cancelled') {
      const key = String(r.orderId || r.orderNumber || r._id);
      const rawRetPaise = toPaise(r.refund?.approvedAmount ?? r.refund?.calculatedAmount ?? 0);
      const grossMerchPaise = ord ? toPaise(getOrderGrossMerch(ord)) : rawRetPaise;
      const capPaise = ord ? Math.max(0, grossMerchPaise - toPaise(getOrderTotalDiscount(ord))) : rawRetPaise;
      const used = cumulativeReturnPaiseByOrder.get(key) || 0;
      const allowed = Math.max(0, Math.min(rawRetPaise, capPaise - used));
      cumulativeReturnPaiseByOrder.set(key, used + allowed);
      settledReturnsNonCancelledPaise += allowed;
    }
  }

  // Fallback for legacy orders or manual refunds without ReturnRequest documents
  for (const o of allOrdersRaw || []) {
    if (orderIdsWithReturnDocs.has(String(o._id))) continue;
    if (o.refundMethod === 'replacement') continue;
    if ((o.returnStatus === 'Completed' || o.refundStatus === 'Refunded') && o.currentStatus !== 'Cancelled') {
      const t = new Date(o.refundedAt || o.returnedAt || o.returnRequestedAt || o.createdAt || 0).getTime();
      if (!Number.isNaN(t) && t >= startMs && t <= endMs) {
        const capPaise = Math.max(0, toPaise(getOrderGrossMerch(o)) - toPaise(getOrderTotalDiscount(o)));
        const rawFallbackPaise = o.refundStatus === 'Refunded' && o.refundAmount !== undefined && o.refundAmount !== null
          ? toPaise(o.refundAmount)
          : (o.returnAmount !== undefined && o.returnAmount !== null ? toPaise(o.returnAmount) : capPaise);
        const retPaise = Math.min(capPaise, rawFallbackPaise);
        settledReturnsNonCancelledPaise += retPaise;
        if (o.refundStatus === 'Refunded') {
          const ordBilledCap = toPaise(o.totalAmount || 0) + toPaise(o.walletAmountApplied || 0);
          const explicitRefPaise = o.refundAmount !== undefined && o.refundAmount !== null
            ? Math.min(ordBilledCap, toPaise(o.refundAmount))
            : Math.min(ordBilledCap, retPaise);
          returnRefundsTotalPaise += explicitRefPaise;
          nonCancelledRefundsPaise += explicitRefPaise;
        }
      }
    } else if (o.refundStatus === 'Refunded' && o.currentStatus === 'Cancelled') {
      const t = new Date(o.refundedAt || o.cancelledAt || o.createdAt || 0).getTime();
      if (!Number.isNaN(t) && t >= startMs && t <= endMs) {
        const ordBilledCap = toPaise(o.totalAmount || 0) + toPaise(o.walletAmountApplied || 0);
        const explicitRefPaise = o.refundAmount !== undefined && o.refundAmount !== null
          ? Math.min(ordBilledCap, toPaise(o.refundAmount))
          : ordBilledCap;
        returnRefundsTotalPaise += explicitRefPaise;
      }
    }
  }

  // Order-level aggregates using exact integer paise
  let grossMerchPaiseSum = 0;
  let totalRevenuePaise = 0;
  let totalDiscountsPaise = 0;
  let totalDeliveryChargesPaise = 0;
  let codRevenuePaise = 0;
  let codCollectedRevenuePaise = 0;
  let codPendingRevenuePaise = 0;
  let onlineRevenuePaise = 0;
  let walletRevenuePaise = 0;

  let recognizedOrdersCount = 0;
  let completedOrders = 0;
  let pendingOrders = 0;
  let cancelledOrders = 0;
  let failedOrders = 0;
  let totalItemsSold = 0;

  const productSalesMap = {};

  for (const ord of orders) {
    if (ord.isReplacement) continue;

    if (isFailedPayment(ord) || isAbandonedPrepaid(ord)) {
      failedOrders++;
      continue;
    }

    if (ord.currentStatus === 'Cancelled') {
      cancelledOrders++;
      continue;
    }

    if (ord.currentStatus === 'Delivered') {
      completedOrders++;
    } else {
      pendingOrders++;
    }

    if (!isRecognizedSaleOrder(ord)) continue;
    recognizedOrdersCount++;

    const payableCashPaise = toPaise(ord.totalAmount || 0);
    const walletPaise = toPaise(ord.walletAmountApplied || 0);
    const orderTotalCollectedOrBilledPaise = payableCashPaise + walletPaise;
    const grossMerchPaise = toPaise(getOrderGrossMerch(ord));
    const discPaise = toPaise(getOrderTotalDiscount(ord));
    const delPaise = toPaise(ord.deliveryCharge || 0);

    totalRevenuePaise += orderTotalCollectedOrBilledPaise;
    grossMerchPaiseSum += grossMerchPaise;
    totalDiscountsPaise += discPaise;
    totalDeliveryChargesPaise += delPaise;
    walletRevenuePaise += walletPaise;

    const modeKey = classifyPaymentMode(ord);
    if (modeKey === 'COD') {
      codRevenuePaise += payableCashPaise;
      const ps = String(ord.paymentStatus || 'Pending').toLowerCase();
      if (ps === 'completed' || ps === 'refunded' || ord.currentStatus === 'Delivered') {
        codCollectedRevenuePaise += payableCashPaise;
      } else {
        codPendingRevenuePaise += payableCashPaise;
      }
    } else if (payableCashPaise > 0) {
      onlineRevenuePaise += payableCashPaise;
    }

    if (Array.isArray(ord.items)) {
      const itemsGrossSumPaise = ord.items.reduce(
        (acc, it) => acc + toPaise(it.price || 0) * Math.max(1, Number(it.quantity) || 1),
        0
      );
      ord.items.forEach((item) => {
        const qty = Math.max(1, Number(item.quantity) || 1);
        const lineGrossPaise = toPaise(item.price || 0) * qty;
        // Allocate discount proportionally so top-selling product revenue reconciles cleanly
        const lineDiscountSharePaise = itemsGrossSumPaise > 0
          ? Math.round((lineGrossPaise / itemsGrossSumPaise) * Math.min(itemsGrossSumPaise, discPaise))
          : 0;
        const lineNetPaise = Math.max(0, lineGrossPaise - lineDiscountSharePaise);

        totalItemsSold += qty;

        const prodKey = String(item.productId || item.name || 'Unknown');
        if (!productSalesMap[prodKey]) {
          productSalesMap[prodKey] = {
            productId: item.productId || '',
            name: item.name || 'Product',
            category: item.category || 'Vedic Staple',
            unitsSold: 0,
            revenuePaise: 0,
            ordersSet: new Set(),
          };
        }
        productSalesMap[prodKey].unitsSold += qty;
        productSalesMap[prodKey].revenuePaise += lineNetPaise;
        productSalesMap[prodKey].ordersSet.add(String(ord._id || ord.orderNumber));
      });
    }
  }

  const grossBilledBeforeRefundPaise = totalRevenuePaise;
  const netCollectedRevenuePaise = Math.max(0, grossBilledBeforeRefundPaise - nonCancelledRefundsPaise);
  const totalRevenue = fromPaise(netCollectedRevenuePaise);
  const netSales = Math.max(0, fromPaise(grossMerchPaiseSum - totalDiscountsPaise - settledReturnsNonCancelledPaise));
  const totalDiscounts = fromPaise(totalDiscountsPaise);
  const totalDeliveryCharges = fromPaise(totalDeliveryChargesPaise);
  const codRevenue = fromPaise(codRevenuePaise);
  const codCollectedRevenue = fromPaise(codCollectedRevenuePaise);
  const codPendingRevenue = fromPaise(codPendingRevenuePaise);
  const onlineRevenue = fromPaise(onlineRevenuePaise);
  const walletRevenue = fromPaise(walletRevenuePaise);
  const totalOrders = recognizedOrdersCount + cancelledOrders;
  const avgOrderValue = recognizedOrdersCount > 0 ? round2(totalRevenue / recognizedOrdersCount) : 0;

  // IST-aligned Timeline Aggregation
  const timelineBuckets = new Map();
  const startParts = getISTParts(start);
  const endParts = getISTParts(end);

  let timelineMode = 'yearly';
  if (range === 'daily' || (range === 'custom' && (endMs - startMs) <= 35 * 24 * 60 * 60 * 1000)) {
    timelineMode = 'daily';
    let cursor = new Date(Date.UTC(startParts.year, startParts.month, startParts.day));
    const endDateUtc = new Date(Date.UTC(endParts.year, endParts.month, endParts.day));
    while (cursor.getTime() <= endDateUtc.getTime()) {
      const y = cursor.getUTCFullYear();
      const m = cursor.getUTCMonth();
      const d = cursor.getUTCDate();
      const key = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const istMidday = new Date(Date.UTC(y, m, d, 6, 30, 0));
      timelineBuckets.set(key, {
        dateKey: key,
        label: formatDayLabelIST(istMidday),
        fullDate: key,
        revenuePaise: 0,
        orders: 0,
        items: 0,
      });
      cursor = new Date(Date.UTC(y, m, d + 1));
    }
  } else if (range === 'monthly' || (range === 'custom' && (endMs - startMs) <= 365 * 2 * 24 * 60 * 60 * 1000)) {
    timelineMode = 'monthly';
    let cursor = new Date(Date.UTC(startParts.year, startParts.month, 1));
    const endMonthUtc = new Date(Date.UTC(endParts.year, endParts.month, 1));
    while (cursor.getTime() <= endMonthUtc.getTime()) {
      const y = cursor.getUTCFullYear();
      const m = cursor.getUTCMonth();
      const key = `${y}-${String(m + 1).padStart(2, '0')}`;
      const istMidMonth = new Date(Date.UTC(y, m, 15, 6, 30, 0));
      timelineBuckets.set(key, {
        dateKey: key,
        label: formatMonthLabelIST(istMidMonth),
        fullDate: key,
        revenuePaise: 0,
        orders: 0,
        items: 0,
      });
      cursor = new Date(Date.UTC(y, m + 1, 1));
    }
  } else {
    for (let y = startParts.year; y <= endParts.year; y++) {
      const key = String(y);
      timelineBuckets.set(key, {
        dateKey: key,
        label: key,
        fullDate: key,
        revenuePaise: 0,
        orders: 0,
        items: 0,
      });
    }
  }

  for (const ord of orders) {
    if (!isRecognizedSaleOrder(ord)) continue;
    let bucketKey;
    if (timelineMode === 'daily') bucketKey = formatISTDateKey(ord.createdAt);
    else if (timelineMode === 'monthly') bucketKey = formatISTMonthKey(ord.createdAt);
    else bucketKey = String(getISTParts(ord.createdAt).year);

    const bucket = timelineBuckets.get(bucketKey);
    if (!bucket) continue;

    bucket.revenuePaise += toPaise(ord.totalAmount || 0) + toPaise(ord.walletAmountApplied || 0);
    bucket.orders += 1;
    if (Array.isArray(ord.items)) {
      bucket.items += ord.items.reduce((s, it) => s + Math.max(1, Number(it.quantity) || 1), 0);
    }
  }

  const timeline = Array.from(timelineBuckets.values()).map(({ revenuePaise, ...b }) => {
    const rev = fromPaise(revenuePaise);
    return {
      ...b,
      revenue: rev,
      avgValue: b.orders > 0 ? round2(rev / b.orders) : 0,
    };
  });

  const topSellingProducts = Object.values(productSalesMap)
    .map((p) => ({
      productId: p.productId,
      name: p.name,
      category: p.category,
      unitsSold: p.unitsSold,
      revenue: fromPaise(p.revenuePaise),
      ordersCount: p.ordersSet.size,
    }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 15);

  // Accounts Ledger expenses & income: deduplicate auto-recorded Credit Note refund rows vs Return Refunds
  // Exclude credit notes that belong to already-excluded Cancelled orders so netProfit isn't reduced twice
  const creditNoteByNumber = new Map(
    scopedReturns.filter((r) => r.creditNote?.number).map((r) => [r.creditNote.number, r])
  );
  let operatingExpensesPaise = 0;
  let ledgerCreditNoteExpensesPaise = 0;
  let manualIncomePaise = 0;

  for (const t of scopedTransactions || []) {
    const amtPaise = toPaise(t.amount || 0);
    const refNo = String(t.referenceNo || '').trim();
    const linkedRet = refNo ? creditNoteByNumber.get(refNo) : null;
    const isCreditNoteEntry = Boolean(linkedRet || (refNo && refNo.startsWith('CN-')));
    if (String(t.type || '').toLowerCase() === 'expense') {
      if (isCreditNoteEntry) {
        const linkedOrd = linkedRet ? (orderById.get(String(linkedRet.orderId || '')) || orderById.get(String(linkedRet.orderNumber || ''))) : null;
        if (!linkedOrd || linkedOrd.currentStatus !== 'Cancelled') {
          ledgerCreditNoteExpensesPaise += amtPaise;
        }
      } else {
        operatingExpensesPaise += amtPaise;
      }
    } else if (String(t.type || '').toLowerCase() === 'income') {
      manualIncomePaise += amtPaise;
    }
  }

  // Total Refunds deducted once: use max of non-cancelled refunds/returns and non-cancelled credit note ledger entries
  const effectiveReturnDeductionPaise = Math.max(settledReturnsNonCancelledPaise, nonCancelledRefundsPaise, ledgerCreditNoteExpensesPaise);
  const totalExpenses = fromPaise(operatingExpensesPaise);
  const manualIncome = fromPaise(manualIncomePaise);
  const returnRefundsTotal = fromPaise(returnRefundsTotalPaise);

  const creditNotesCount = scopedReturns.filter((r) => r.creditNote?.number).length;
  const creditNotesTaxTotal = fromPaise(
    scopedReturns
      .filter((r) => r.creditNote?.number)
      .reduce((sum, r) => sum + toPaise(r.creditNote?.taxAmount || 0), 0)
  );
  const rtoOrdersCount = scopedReturns.filter((r) => r.caseType === 'rto').length;

  const netProfit = fromPaise(
    grossBilledBeforeRefundPaise - effectiveReturnDeductionPaise + manualIncomePaise - operatingExpensesPaise
  );

  // Build Module 05 Structured Excel Export Datasets (Invoice Summary, Product Details, Returns & Refunds, Report Summary)
  const formatCsvDateIST = (d) => (d ? formatISTDateKey(d) : '');
  const resolveOrderDeliveredDate = (o) => {
    if (o.deliveredAt) return formatCsvDateIST(o.deliveredAt);
    const delEntry = Array.isArray(o.trackingHistory)
      ? o.trackingHistory.slice().reverse().find((h) => h.status === 'Delivered')
      : null;
    if (delEntry?.timestamp) return formatCsvDateIST(delEntry.timestamp);
    return o.currentStatus === 'Delivered' ? formatCsvDateIST(o.updatedAt || o.createdAt) : '';
  };

  let totalTaxableSalesPaise = 0;
  let totalGstCollectedPaise = 0;
  const invoiceSummaryRows = [];
  const productDetailsRows = [];

  for (const ord of orders) {
    const cleanOrderId = String(ord.orderNumber || ord._id || '').replace(/^#/, '');
    const invoiceNo = `INV-${cleanOrderId}`;
    const orderDateStr = formatCsvDateIST(ord.createdAt);
    const deliveredDateStr = resolveOrderDeliveredDate(ord);

    // Never invent Transaction IDs: use actual Razorpay payment ID or stored settlement/refund reference only
    const methodUpper = String(ord.paymentMethod || 'COD').toUpperCase();
    const txId = methodUpper === 'COD'
      ? String(ord.codSettlementId || ord.settlementReference || ord.refundReference || '')
      : String(ord.razorpayPaymentId || ord.refundReference || '');

    const rawItems = Array.isArray(ord.items) ? ord.items : [];
    const itemsGrossSumPaise = rawItems.reduce(
      (sum, it) => sum + toPaise(it.price || 0) * Math.max(1, Number(it.quantity) || 1),
      0
    );
    const orderDiscPaise = toPaise(getOrderTotalDiscount(ord));

    let ordTaxablePaise = 0;
    let ordGstPaise = 0;

    rawItems.forEach((it) => {
      const qty = Math.max(1, Number(it.quantity) || 1);
      const lineGrossPaise = toPaise(it.price || 0) * qty;
      const lineDiscSharePaise = itemsGrossSumPaise > 0
        ? Math.round((lineGrossPaise / itemsGrossSumPaise) * Math.min(itemsGrossSumPaise, orderDiscPaise))
        : 0;
      const lineInclPaise = Math.max(0, lineGrossPaise - lineDiscSharePaise);

      const matchedProd =
        productById.get(String(it.productId || '')) ||
        productByName.get(String(it.name || '').trim().toLowerCase());
      const gstPct = Number(it.gstPercent ?? it.taxPercent ?? matchedProd?.gstPercent ?? matchedProd?.taxPercent ?? 5);
      const lineTaxablePaise = gstPct > 0
        ? Math.round(lineInclPaise / (1 + gstPct / 100))
        : lineInclPaise;
      const lineGstPaise = Math.max(0, lineInclPaise - lineTaxablePaise);

      ordTaxablePaise += lineTaxablePaise;
      ordGstPaise += lineGstPaise;

      productDetailsRows.push({
        orderId: cleanOrderId,
        invoiceNumber: invoiceNo,
        orderDate: orderDateStr,
        productName: String(it.name || ''),
        sku: String(it.sku || matchedProd?.sku || ''),
        quantity: qty,
        gstPercent: gstPct,
        taxableValue: fromPaise(lineTaxablePaise),
        gstAmount: fromPaise(lineGstPaise),
        lineTotal: fromPaise(lineInclPaise),
      });
    });

    // If order had explicit gstAmount stored cleanly and no item breakdown, honor it
    if (Number(ord.gstAmount || 0) > 0 && rawItems.length === 0) {
      ordGstPaise = toPaise(ord.gstAmount);
      ordTaxablePaise = Math.max(0, toPaise(ord.totalAmount || 0) - toPaise(ord.deliveryCharge || 0) - ordGstPaise);
    }

    if (isRecognizedSaleOrder(ord)) {
      totalTaxableSalesPaise += ordTaxablePaise;
      totalGstCollectedPaise += ordGstPaise;
    }

    invoiceSummaryRows.push({
      orderDate: orderDateStr,
      invoiceDate: orderDateStr,
      invoiceNumber: invoiceNo,
      orderId: cleanOrderId,
      customerName: String(ord.customerDetails?.name || ''),
      email: String(ord.customerDetails?.email || ''),
      phoneNumber: String(ord.customerDetails?.phone || ''),
      gstin: String(ord.gstDetails?.gstin || ''),
      transactionId: txId,
      paymentMethod: String(ord.paymentMethod || 'COD'),
      paymentStatus: String(ord.paymentStatus || 'Pending'),
      promoCode: String(ord.couponCode || ''),
      taxableValue: fromPaise(ordTaxablePaise),
      gstAmount: fromPaise(ordGstPaise),
      invoiceValue: Number(ord.totalAmount || 0) + Number(ord.walletAmountApplied || 0),
      discount: getOrderTotalDiscount(ord),
      shippingCharges: Number(ord.deliveryCharge || 0),
      refundAmount: Number(ord.refundAmount || 0),
      orderStatus: String(ord.currentStatus || 'Order Placed'),
      deliveryStatus: String(ord.currentStatus || 'Order Placed'),
      deliveredDate: deliveredDateStr,
    });
  }

  // Returns & Refunds Sheet rows (Returns + cancelled-order refunds)
  const returnsRefundsRows = [];
  const returnOrderIdSeen = new Set();
  for (const r of scopedReturns) {
    const cleanOrdId = String(r.orderNumber || r.orderId || '').replace(/^#/, '');
    if (r.orderId) returnOrderIdSeen.add(String(r.orderId));
    const retQty = Array.isArray(r.items)
      ? r.items.reduce((sum, it) => sum + Math.max(0, Number(it.returnQuantity || it.quantity || 0)), 0)
      : 0;
    const prodNames = Array.isArray(r.items) ? r.items.map((it) => it.name).filter(Boolean).join(', ') : '';
    const processedByName =
      r.refund?.processedByName ||
      r.decision?.decidedByName ||
      r.inspection?.inspectedByName ||
      (Array.isArray(r.auditTrail) && r.auditTrail.length ? r.auditTrail[r.auditTrail.length - 1]?.actorName : '') ||
      '';

    returnsRefundsRows.push({
      returnId: String(r.returnNumber || ''),
      orderId: cleanOrdId,
      invoiceNumber: cleanOrdId ? `INV-${cleanOrdId}` : '',
      customerName: String(r.customerName || ''),
      productName: prodNames,
      returnStatus: String(r.status || ''),
      returnedBy: String(r.initiatedByRole === 'customer' || !r.initiatedByRole ? (r.customerName || 'Customer') : `${r.initiatedByRole}${r.initiatedByName ? ` (${r.initiatedByName})` : ''}`),
      processedBy: String(processedByName),
      returnDate: formatCsvDateIST(r.closedAt || r.refund?.processedAt || r.createdAt),
      returnedQuantity: retQty,
      returnReason: String(r.reasonNotes || r.reasonCategory || ''),
      refundAmount: Number(r.refund?.approvedAmount ?? r.refund?.calculatedAmount ?? 0),
      refundStatus: String(r.refund?.status || ''),
    });
  }

  // Include pre-dispatch cancellation refunds that do not have a ReturnRequest doc
  for (const ord of orders) {
    if (returnOrderIdSeen.has(String(ord._id))) continue;
    if (ord.refundStatus && ord.refundStatus !== 'None') {
      const cleanOrdId = String(ord.orderNumber || ord._id || '').replace(/^#/, '');
      returnsRefundsRows.push({
        returnId: String(ord.refundReference || ''),
        orderId: cleanOrdId,
        invoiceNumber: `INV-${cleanOrdId}`,
        customerName: String(ord.customerDetails?.name || ''),
        productName: (ord.items || []).map((i) => i.name).filter(Boolean).join(', '),
        returnStatus: String(ord.returnStatus !== 'None' ? ord.returnStatus : ord.currentStatus),
        returnedBy: String(ord.cancellationDetails?.initiatorType && ord.cancellationDetails.initiatorType !== 'None' ? ord.cancellationDetails.initiatorType : (ord.customerDetails?.name || 'Customer')),
        processedBy: String(ord.cancellationDetails?.actorName || ''),
        returnDate: formatCsvDateIST(ord.refundedAt || ord.cancelledAt || ord.createdAt),
        returnedQuantity: (ord.items || []).reduce((s, i) => s + Math.max(0, Number(i.quantity || 0)), 0),
        returnReason: String(ord.returnReason || ord.cancellationReason || ''),
        refundAmount: Number(ord.refundAmount || 0),
        refundStatus: String(ord.refundStatus || ''),
      });
    }
  }

  const reportSummaryRows = [
    { metric: 'Report Timeframe', value: String(range || 'daily').toUpperCase() },
    { metric: 'Start Date (IST)', value: formatISTDateKey(start) },
    { metric: 'End Date (IST)', value: formatISTDateKey(end) },
    { metric: 'Delivery Status Filter', value: status && status !== 'all' ? status : 'All' },
    { metric: 'Invoice Count (Recognized)', value: recognizedOrdersCount },
    { metric: 'Total Billed / Gross Sales (INR)', value: totalRevenue },
    { metric: 'Taxable Sales Value (INR)', value: fromPaise(totalTaxableSalesPaise) },
    { metric: 'Total GST Amount (INR)', value: fromPaise(totalGstCollectedPaise) },
    { metric: 'Total Discounts (INR)', value: totalDiscounts },
    { metric: 'Total Shipping Charges (INR)', value: totalDeliveryCharges },
    { metric: 'Total Refunds & Settled Returns (INR)', value: returnRefundsTotal },
    { metric: 'Net Sales (After Discounts & Returns)', value: netSales },
    { metric: 'Operating Expenses (INR)', value: totalExpenses },
    { metric: 'Manual Income (INR)', value: manualIncome },
    { metric: 'Net Profit (INR)', value: netProfit },
  ];

  return {
    success: true,
    filter: {
      range,
      startDate: formatISTDateKey(start),
      endDate: formatISTDateKey(end),
    },
    summary: {
      totalRevenue,
      netSales,
      totalDiscounts,
      totalDeliveryCharges,
      totalOrders,
      recognizedOrdersCount,
      completedOrders,
      pendingOrders,
      cancelledOrders,
      failedOrders,
      totalItemsSold,
      avgOrderValue,
      codRevenue,
      codCollectedRevenue,
      codPendingRevenue,
      onlineRevenue,
      walletRevenue,
      totalExpenses,
      operatingExpenses: totalExpenses,
      manualIncome,
      netProfit,
      returnRefundsTotal,
      settledReturnsTotal: fromPaise(settledReturnsNonCancelledPaise),
      creditNotesCount,
      creditNotesTaxTotal,
      rtoOrdersCount,
    },
    exportDatasets: {
      invoiceSummaryRows,
      productDetailsRows,
      returnsRefundsRows,
      reportSummaryRows,
    },
    timeline,
    topSellingProducts,
    topProducts: topSellingProducts,
    orders,
  };
}

// @route GET /api/sales/report (Sales analytics & report - requires sales permission)
router.get('/report', protect, adminOnly, requirePermission('sales', 'view'), async (req, res) => {
  try {
    const { range = 'daily', startDate, endDate, status } = req.query;
    const payload = await buildSalesReportPayload({ range, startDate, endDate, status });
    return res.json(payload);
  } catch (error) {
    console.error('Sales report error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route POST /api/sales/export-log (Record Excel export audit trail with server-side permission check)
router.post('/export-log', protect, adminOnly, requirePermission('sales', 'export'), async (req, res) => {
  try {
    const { range, startDate, endDate, statusFilter, fileName, invoiceCount, productRowsCount, returnsCount } = req.body || {};
    const log = await Storage.logAdminActivity({
      actionType: 'EXPORT',
      actorId: String(req.user._id || ''),
      actorName: req.user.name || 'Admin',
      actorRole: req.user.role || 'admin',
      entityType: 'SalesReport',
      entityId: String(range || 'daily'),
      entityRef: fileName || 'Agrivedam_Sales_Report.xlsx',
      summary: `Exported Sales Excel (${range || 'daily'}: ${startDate || ''} to ${endDate || ''}, Invoices: ${invoiceCount ?? 0})`,
      details: { range, startDate, endDate, statusFilter, fileName, invoiceCount, productRowsCount, returnsCount },
    });
    return res.json({ success: true, log });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route GET /api/sales/export (Server-authorized export payload + automatic audit log)
router.get('/export', protect, adminOnly, requirePermission('sales', 'export'), async (req, res) => {
  try {
    const { range = 'daily', startDate, endDate, status } = req.query;
    const payload = await buildSalesReportPayload({ range, startDate, endDate, status });
    await Storage.logAdminActivity({
      actionType: 'EXPORT',
      actorId: String(req.user._id || ''),
      actorName: req.user.name || 'Admin',
      actorRole: req.user.role || 'admin',
      entityType: 'SalesReport',
      entityId: String(range || 'daily'),
      entityRef: `sales_export_${range}.xlsx`,
      summary: `Generated Sales & Accounts Export (${payload.filter.startDate} to ${payload.filter.endDate}, ${payload.exportDatasets.invoiceSummaryRows.length} invoices)`,
      details: { range, startDate: payload.filter.startDate, endDate: payload.filter.endDate, status: status || 'all' },
    });
    return res.json(payload);
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route GET /api/sales/transactions (Accounts Ledger)
router.get('/transactions', protect, adminOnly, requirePermission('sales', 'view'), async (req, res) => {
  try {
    const transactions = await Storage.getAccountTransactions();
    return res.json({ success: true, count: transactions.length, transactions });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route POST /api/sales/transactions (Create transaction)
router.post('/transactions', protect, adminOnly, requirePermission('sales', 'add'), async (req, res) => {
  try {
    const { title, type, category, amount, date, paymentMode, notes, referenceNo } = req.body;
    if (!title || !amount || Number(amount) <= 0) {
      return res.status(400).json({ success: false, message: 'Title and valid positive amount are required.' });
    }

    const saved = await Storage.createAccountTransaction({
      title: String(title).trim(),
      type: type || 'expense',
      category: category || 'Miscellaneous',
      amount: round2(amount),
      date: date ? new Date(date) : new Date(),
      paymentMode: paymentMode || 'UPI',
      notes: notes || '',
      referenceNo: referenceNo || '',
      createdBy: req.user?.name || 'Admin',
    });

    await Storage.logAdminActivity({
      actionType: 'LEDGER_TXN_CREATED',
      actorId: String(req.user._id || ''),
      actorName: req.user.name || 'Admin',
      actorRole: req.user.role || 'admin',
      entityType: 'AccountTransaction',
      entityId: String(saved._id || ''),
      entityRef: saved.title,
      summary: `Recorded ${saved.type} entry "${saved.title}" (₹${saved.amount})`,
    });

    return res.status(201).json({ success: true, message: 'Transaction recorded successfully!', transaction: saved });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route DELETE /api/sales/transactions/:id (Delete transaction)
router.delete('/transactions/:id', protect, adminOnly, requirePermission('sales', 'delete'), async (req, res) => {
  try {
    await Storage.deleteAccountTransaction(req.params.id);
    return res.json({ success: true, message: 'Transaction deleted successfully.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

router.buildSalesReportPayload = buildSalesReportPayload;

module.exports = router;
