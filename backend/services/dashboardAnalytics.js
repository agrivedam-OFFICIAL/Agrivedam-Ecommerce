const IST_OFFSET_MS = 330 * 60 * 1000; // Asia/Kolkata UTC+05:30

function round2(n) {
  return Math.round((Number(n || 0) + Number.EPSILON) * 100) / 100;
}

function toPaise(v) {
  return Math.max(0, Math.round((Number(v || 0) + Number.EPSILON) * 100));
}

function fromPaise(p) {
  return Math.round(Number(p) || 0) / 100;
}

function getOrderGrossMerch(order) {
  if (!order || order.isReplacement) return 0;
  if (Number(order.subtotal) > 0) return round2(order.subtotal);
  if (Array.isArray(order.items) && order.items.length > 0) {
    const itemsPaise = order.items.reduce(
      (sum, it) => sum + toPaise(it.price) * Math.max(1, Number(it.quantity) || 1),
      0
    );
    if (itemsPaise > 0) return fromPaise(itemsPaise);
  }
  const payablePaise = toPaise(order.totalAmount) + toPaise(order.walletAmountApplied);
  const deliveryPaise = toPaise(order.deliveryCharge);
  const discountPaise = toPaise(order.discountAmount) + toPaise(order.comboDiscountAmount);
  return fromPaise(Math.max(0, payablePaise - deliveryPaise + discountPaise));
}

/**
 * Returns total discount applied on an order (coupon discount + combo discount),
 * automatically reconciling legacy multi-item split orders where combo was folded into discountAmount.
 */
function getOrderTotalDiscount(order) {
  if (!order) return 0;
  const discPaise = toPaise(order.discountAmount || 0);
  const comboPaise = toPaise(order.comboDiscountAmount || 0);
  if (comboPaise === 0) return fromPaise(discPaise);

  const subPaise = toPaise(getOrderGrossMerch(order));
  const delPaise = toPaise(order.deliveryCharge || 0);
  const walPaise = toPaise(order.walletAmountApplied || 0);
  const totPaise = toPaise(order.totalAmount || 0);

  const expectedWithoutExtraCombo = Math.max(0, subPaise - discPaise + delPaise - walPaise);
  const expectedWithCombo = Math.max(0, subPaise - discPaise - comboPaise + delPaise - walPaise);

  if (Math.abs(expectedWithoutExtraCombo - totPaise) <= 2 && Math.abs(expectedWithCombo - totPaise) > 2) {
    return fromPaise(discPaise);
  }
  return fromPaise(discPaise + comboPaise);
}

function getISTParts(dateInput = new Date()) {
  const d = new Date(dateInput);
  const shifted = new Date(d.getTime() + IST_OFFSET_MS);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth(), // 0-11
    day: shifted.getUTCDate(),
    dayOfWeek: shifted.getUTCDay(), // 0=Sun..6=Sat
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
  };
}

function formatISTDateKey(dateInput) {
  const { year, month, day } = getISTParts(dateInput);
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function formatISTMonthKey(dateInput) {
  const { year, month } = getISTParts(dateInput);
  return `${year}-${String(month + 1).padStart(2, '0')}`;
}

function istStartOfDay(year, monthIndex, day) {
  const utcMidnight = Date.UTC(year, monthIndex, day, 0, 0, 0, 0);
  return new Date(utcMidnight - IST_OFFSET_MS);
}

function istEndOfDay(year, monthIndex, day) {
  const utcEnd = Date.UTC(year, monthIndex, day, 23, 59, 59, 999);
  return new Date(utcEnd - IST_OFFSET_MS);
}

function parseYYYYMMDD(str) {
  if (!str || typeof str !== 'string') return null;
  const match = str.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const check = new Date(Date.UTC(year, month, day));
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month || check.getUTCDate() !== day) {
    return null;
  }
  return { year, month, day };
}

function formatDisplayDateIST(date) {
  return new Date(date).toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatAgeText(fromDate, now = new Date()) {
  const diffMs = Math.max(0, now.getTime() - new Date(fromDate).getTime());
  const totalMins = Math.floor(diffMs / 60000);
  const hours = Math.floor(totalMins / 60);
  const days = Math.floor(hours / 24);
  if (days > 0) return `${days}d ${hours % 24}h`;
  if (hours > 0) return `${hours}h ${totalMins % 60}m`;
  return `${Math.max(1, totalMins)}m`;
}

/**
 * Resolves reporting period & exact comparison window in Asia/Kolkata (IST).
 * Supported ranges: today, yesterday, weekly (Mon-Sun), monthly (default), yearly (Calendar or FY), custom.
 */
function resolveReportingWindow(params = {}) {
  const range = String(params.range || 'monthly').toLowerCase();
  const nowParts = getISTParts(new Date());

  let start;
  let end;
  let prevStart;
  let prevEnd;
  let label = '';
  let granularity = 'daily';

  if (range === 'today') {
    start = istStartOfDay(nowParts.year, nowParts.month, nowParts.day);
    end = istEndOfDay(nowParts.year, nowParts.month, nowParts.day);
    const yDate = new Date(Date.UTC(nowParts.year, nowParts.month, nowParts.day - 1));
    prevStart = istStartOfDay(yDate.getUTCFullYear(), yDate.getUTCMonth(), yDate.getUTCDate());
    prevEnd = istEndOfDay(yDate.getUTCFullYear(), yDate.getUTCMonth(), yDate.getUTCDate());
    label = `Today (${formatDisplayDateIST(start)})`;
    granularity = 'daily';
  } else if (range === 'yesterday') {
    const yDate = new Date(Date.UTC(nowParts.year, nowParts.month, nowParts.day - 1));
    const yy = yDate.getUTCFullYear();
    const ym = yDate.getUTCMonth();
    const yd = yDate.getUTCDate();
    start = istStartOfDay(yy, ym, yd);
    end = istEndOfDay(yy, ym, yd);
    const pDate = new Date(Date.UTC(yy, ym, yd - 1));
    prevStart = istStartOfDay(pDate.getUTCFullYear(), pDate.getUTCMonth(), pDate.getUTCDate());
    prevEnd = istEndOfDay(pDate.getUTCFullYear(), pDate.getUTCMonth(), pDate.getUTCDate());
    label = `Yesterday (${formatDisplayDateIST(start)})`;
    granularity = 'daily';
  } else if (range === 'weekly') {
    let baseYear = nowParts.year;
    let baseMonth = nowParts.month;
    let baseDay = nowParts.day;
    let baseDow = nowParts.dayOfWeek;

    if (params.weekStart) {
      const parsed = parseYYYYMMDD(params.weekStart);
      if (!parsed) {
        return { error: 'Invalid weekStart format. Expected YYYY-MM-DD.' };
      }
      const d = new Date(Date.UTC(parsed.year, parsed.month, parsed.day));
      baseYear = parsed.year;
      baseMonth = parsed.month;
      baseDay = parsed.day;
      baseDow = d.getUTCDay();
    }

    // Monday = 1 ... Sunday = 0 (treat as 7)
    const offsetToMonday = baseDow === 0 ? -6 : 1 - baseDow;
    const mon = new Date(Date.UTC(baseYear, baseMonth, baseDay + offsetToMonday));
    const sun = new Date(Date.UTC(mon.getUTCFullYear(), mon.getUTCMonth(), mon.getUTCDate() + 6));
    const prevMon = new Date(Date.UTC(mon.getUTCFullYear(), mon.getUTCMonth(), mon.getUTCDate() - 7));
    const prevSun = new Date(Date.UTC(mon.getUTCFullYear(), mon.getUTCMonth(), mon.getUTCDate() - 1));

    start = istStartOfDay(mon.getUTCFullYear(), mon.getUTCMonth(), mon.getUTCDate());
    end = istEndOfDay(sun.getUTCFullYear(), sun.getUTCMonth(), sun.getUTCDate());
    prevStart = istStartOfDay(prevMon.getUTCFullYear(), prevMon.getUTCMonth(), prevMon.getUTCDate());
    prevEnd = istEndOfDay(prevSun.getUTCFullYear(), prevSun.getUTCMonth(), prevSun.getUTCDate());
    label = `Weekly: ${formatDisplayDateIST(start)} - ${formatDisplayDateIST(end)}`;
    granularity = 'daily';
  } else if (range === 'yearly') {
    const isFY = String(params.fy || '').toLowerCase() === 'true' || params.fy === true;
    const targetYear = Number(params.year) || (isFY && nowParts.month < 3 ? nowParts.year - 1 : nowParts.year);

    if (isFY) {
      start = istStartOfDay(targetYear, 3, 1); // Apr 1
      end = istEndOfDay(targetYear + 1, 2, 31); // Mar 31
      prevStart = istStartOfDay(targetYear - 1, 3, 1);
      prevEnd = istEndOfDay(targetYear, 2, 31);
      label = `FY ${targetYear}-${String(targetYear + 1).slice(-2)} (Apr ${targetYear} - Mar ${targetYear + 1})`;
    } else {
      start = istStartOfDay(targetYear, 0, 1);
      end = istEndOfDay(targetYear, 11, 31);
      prevStart = istStartOfDay(targetYear - 1, 0, 1);
      prevEnd = istEndOfDay(targetYear - 1, 11, 31);
      label = `Year ${targetYear} (Jan - Dec)`;
    }
    granularity = 'monthly';
  } else if (range === 'custom') {
    const parsedStart = parseYYYYMMDD(params.startDate);
    const parsedEnd = parseYYYYMMDD(params.endDate);
    if (!parsedStart || !parsedEnd) {
      return { error: 'Both From Date and To Date are required in YYYY-MM-DD format for custom range.' };
    }
    start = istStartOfDay(parsedStart.year, parsedStart.month, parsedStart.day);
    end = istEndOfDay(parsedEnd.year, parsedEnd.month, parsedEnd.day);
    if (start.getTime() > end.getTime()) {
      return { error: 'Invalid date range: From Date cannot be after To Date.' };
    }
    const totalDays = Math.max(1, Math.round((end.getTime() - start.getTime() + 1) / 86400000));
    const prevEndUtc = new Date(Date.UTC(parsedStart.year, parsedStart.month, parsedStart.day - 1));
    const prevStartUtc = new Date(Date.UTC(parsedStart.year, parsedStart.month, parsedStart.day - totalDays));
    prevStart = istStartOfDay(prevStartUtc.getUTCFullYear(), prevStartUtc.getUTCMonth(), prevStartUtc.getUTCDate());
    prevEnd = istEndOfDay(prevEndUtc.getUTCFullYear(), prevEndUtc.getUTCMonth(), prevEndUtc.getUTCDate());
    label = `Custom: ${formatDisplayDateIST(start)} - ${formatDisplayDateIST(end)}`;
    granularity = totalDays > 90 ? 'monthly' : totalDays > 31 ? 'weekly' : 'daily';
  } else {
    // Monthly (Default)
    const targetYear = Number(params.year) || nowParts.year;
    const targetMonthZero = params.month ? Math.max(0, Math.min(11, Number(params.month) - 1)) : nowParts.month;
    const lastDayObj = new Date(Date.UTC(targetYear, targetMonthZero + 1, 0));
    start = istStartOfDay(targetYear, targetMonthZero, 1);
    end = istEndOfDay(targetYear, targetMonthZero, lastDayObj.getUTCDate());

    const prevMonthLastObj = new Date(Date.UTC(targetYear, targetMonthZero, 0));
    const py = prevMonthLastObj.getUTCFullYear();
    const pm = prevMonthLastObj.getUTCMonth();
    prevStart = istStartOfDay(py, pm, 1);
    prevEnd = istEndOfDay(py, pm, prevMonthLastObj.getUTCDate());

    const monthName = new Date(Date.UTC(targetYear, targetMonthZero, 1)).toLocaleDateString('en-IN', {
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    });
    label = `Monthly: ${monthName}`;
    granularity = 'daily';
  }

  return {
    range: ['today', 'yesterday', 'weekly', 'monthly', 'yearly', 'custom'].includes(range) ? range : 'monthly',
    start,
    end,
    startISO: formatISTDateKey(start),
    endISO: formatISTDateKey(end),
    prevStart,
    prevEnd,
    label,
    granularity,
    timezone: 'Asia/Kolkata',
  };
}

function inWindow(dateVal, start, end) {
  if (!dateVal) return false;
  const t = new Date(dateVal).getTime();
  return !Number.isNaN(t) && t >= start.getTime() && t <= end.getTime();
}

/**
 * Exclude GST (using explicit gstAmount if stored on order, else 5% inclusive GST standard on Agrivedam agri/food goods).
 */
function stripGst(amount, explicitGst = 0, grossReference = 0) {
  const val = Number(amount || 0);
  if (val <= 0) return 0;
  if (explicitGst > 0 && grossReference > 0) {
    const ratio = val / grossReference;
    return Math.max(0, round2(val - explicitGst * ratio));
  }
  return round2(val / 1.05);
}

function isFailedPayment(order) {
  const ps = String(order.paymentStatus || '').toLowerCase();
  return ps === 'failed' || ps === 'declined' || ps === 'payment failed';
}

function isAbandonedPrepaid(order) {
  const method = String(order.paymentMethod || 'COD').toUpperCase();
  const ps = String(order.paymentStatus || 'Pending').toLowerCase();
  return (
    method !== 'COD' &&
    method !== 'WALLET' &&
    ps === 'pending' &&
    !order.razorpayPaymentId &&
    !(Number(order.walletAmountApplied) > 0 && Number(order.totalAmount) === 0)
  );
}

function isRecognizedSaleOrder(order) {
  if (!order) return false;
  if (order.isReplacement) return false;
  if (isFailedPayment(order)) return false;
  if (order.currentStatus === 'Cancelled') return false;
  if (isAbandonedPrepaid(order)) return false;
  return true;
}

function classifyPaymentMode(order) {
  const raw = String(order.paymentMethod || 'COD').toLowerCase().trim();
  if (raw === 'wallet') return 'Wallet';
  if (raw.includes('upi')) return 'UPI';
  if (raw.includes('card')) return 'Card';
  if (raw.includes('cod') || raw.includes('cash')) return 'COD';
  if (raw === 'online' || raw.includes('razorpay') || raw.includes('netbank') || raw.includes('prepaid')) return 'Online';
  return 'Other';
}

function buildProductCategoryLookup(products = []) {
  const byId = new Map();
  const byName = new Map();
  for (const p of products) {
    if (p._id) byId.set(String(p._id), p.category || 'Vedic Staples');
    if (p.id) byId.set(String(p.id), p.category || 'Vedic Staples');
    if (p.name) byName.set(String(p.name).trim().toLowerCase(), p.category || 'Vedic Staples');
  }
  return { byId, byName };
}

function resolveItemCategory(item, lookup) {
  if (item.category && String(item.category).trim()) return String(item.category).trim();
  const pid = item.productId ? String(item.productId) : '';
  if (pid && lookup.byId.has(pid)) return lookup.byId.get(pid);
  const nameKey = item.name ? String(item.name).trim().toLowerCase() : '';
  if (nameKey && lookup.byName.has(nameKey)) return lookup.byName.get(nameKey);
  return 'Vedic Staples';
}

function computeKpisForWindow({ orders, users, returnRequests = [], windowStart, windowEnd }) {
  const ordersInWindow = orders.filter((o) => inWindow(o.createdAt, windowStart, windowEnd));
  const orderById = new Map();
  for (const o of orders) {
    if (o._id) orderById.set(String(o._id), o);
    if (o.orderNumber) orderById.set(String(o.orderNumber), o);
  }

  // Total Sales (gross recognized merchandise sales before discounts & returns, excl. GST)
  const recognizedOrders = ordersInWindow.filter(isRecognizedSaleOrder);

  let totalSalesExclGstPaise = 0;
  let totalDiscountsExclGstPaise = 0;

  for (const o of recognizedOrders) {
    const grossMerch = getOrderGrossMerch(o);
    const gst = Number(o.gstAmount || 0);
    totalSalesExclGstPaise += toPaise(stripGst(grossMerch, gst, grossMerch));
    totalDiscountsExclGstPaise += toPaise(stripGst(getOrderTotalDiscount(o), gst, grossMerch));
  }

  // Reconcile Returns & Refunds cleanly across ReturnRequest records + legacy Order fields
  const orderIdsWithReturnDocs = new Set(
    (returnRequests || []).map((r) => String(r.orderId || '')).filter(Boolean)
  );

  let completedReturnsExclGstPaise = 0;
  let returnCasesInWindowCount = 0;
  let requestedReturnCasesCount = 0;
  let completedReturnCasesCount = 0;

  let processedRefundAmountPaise = 0;
  let processedRefundCount = 0;
  let pendingRefundAmountPaise = 0;
  let pendingRefundCount = 0;

  // Track capped return amounts per order when multiple partial ReturnRequests exist
  const cumulativeReturnPaiseByOrder = new Map();

  for (const ret of returnRequests || []) {
    const status = String(ret.status || '').toLowerCase();
    if (status === 'rejected' || status === 'cancelled') continue;
    const ord = orderById.get(String(ret.orderId || '')) || orderById.get(String(ret.orderNumber || ''));
    const isCancelledOrd = ord?.currentStatus === 'Cancelled';
    const isReplacementCase = ret.refund?.method === 'replacement';
    const refundSt = String(ret.refund?.status || '').toLowerCase();
    const isSettledReturnOrRefund = ['completed', 'closed'].includes(status) || refundSt === 'processed';
    const refDate = isSettledReturnOrRefund
      ? (ret.refund?.processedAt || ret.refund?.settledAt || ret.closedAt || ret.updatedAt || ret.createdAt)
      : (ret.createdAt || ret.updatedAt);

    if (inWindow(refDate, windowStart, windowEnd)) {
      returnCasesInWindowCount += 1;
      if (isSettledReturnOrRefund) {
        completedReturnCasesCount += 1;
        if (!isCancelledOrd && !isReplacementCase) {
          const ordIdKey = String(ret.orderId || ret.orderNumber || ret._id);
          const rawRetAmt = Number(ret.refund?.approvedAmount ?? ret.refund?.calculatedAmount ?? 0);
          const grossMerch = ord ? getOrderGrossMerch(ord) : rawRetAmt;
          const gst = Number(ord?.gstAmount || 0);
          const netOrderMerchCapPaise = ord
            ? Math.max(0, toPaise(grossMerch) - toPaise(getOrderTotalDiscount(ord)))
            : toPaise(rawRetAmt);
          const prevUsed = cumulativeReturnPaiseByOrder.get(ordIdKey) || 0;
          const allowedRawPaise = Math.max(0, Math.min(toPaise(rawRetAmt), netOrderMerchCapPaise - prevUsed));
          cumulativeReturnPaiseByOrder.set(ordIdKey, prevUsed + allowedRawPaise);
          completedReturnsExclGstPaise += toPaise(stripGst(fromPaise(allowedRawPaise), gst, grossMerch || rawRetAmt));
        }
      } else {
        requestedReturnCasesCount += 1;
      }
    }

    // Track Refunds from ReturnRequests
    if (!isReplacementCase && refundSt && !['not_applicable', 'waived'].includes(refundSt)) {
      const refundDate = ret.refund?.processedAt || ret.refund?.initiatedAt || ret.updatedAt || ret.createdAt;
      if (inWindow(refundDate, windowStart, windowEnd)) {
        const refAmtPaise = refundSt === 'processed'
          ? toPaise(ret.refund?.approvedAmount || 0)
          : toPaise(ret.refund?.approvedAmount ?? ret.refund?.calculatedAmount ?? 0);
        if (refundSt === 'processed') {
          processedRefundAmountPaise += refAmtPaise;
          processedRefundCount += 1;
        } else if (['pending', 'initiated', 'failed'].includes(refundSt)) {
          pendingRefundAmountPaise += refAmtPaise;
          pendingRefundCount += 1;
        }
      }
    }
  }

  // Fallback for Orders without ReturnRequest docs (legacy returns, manual refunds, or pre-dispatch cancellations)
  const returnOrdersFallback = orders.filter((o) => {
    if (orderIdsWithReturnDocs.has(String(o._id))) return false;
    const rs = o.returnStatus || 'None';
    const refSt = o.refundStatus || 'None';
    const hasReturn = rs !== 'None' && rs !== 'Rejected';
    const hasRefund = refSt !== 'None' && refSt !== 'Rejected';
    if (!hasReturn && !hasRefund) return false;
    const refDate = o.refundedAt || o.returnedAt || o.returnRequestedAt || o.refundRequestedAt || o.createdAt;
    return inWindow(refDate, windowStart, windowEnd);
  });

  for (const o of returnOrdersFallback) {
    returnCasesInWindowCount += 1;
    if (o.returnStatus === 'Completed' || o.refundStatus === 'Refunded') {
      completedReturnCasesCount += 1;
      if (o.currentStatus !== 'Cancelled' && o.refundMethod !== 'replacement') {
        const grossMerch = getOrderGrossMerch(o);
        const netCap = Math.max(0, grossMerch - getOrderTotalDiscount(o));
        const rawFallback = o.refundStatus === 'Refunded' && o.refundAmount !== undefined && o.refundAmount !== null
          ? Number(o.refundAmount || 0)
          : (o.returnAmount !== undefined && o.returnAmount !== null ? Number(o.returnAmount || 0) : netCap);
        const retRaw = Math.min(netCap, rawFallback);
        completedReturnsExclGstPaise += toPaise(stripGst(retRaw, Number(o.gstAmount || 0), grossMerch || retRaw));
      }
    } else if (['Requested', 'Approved'].includes(o.returnStatus) || ['Requested', 'Approved'].includes(o.refundStatus)) {
      requestedReturnCasesCount += 1;
    }
  }

  const totalSalesExclGst = fromPaise(totalSalesExclGstPaise);
  const totalDiscountsExclGst = fromPaise(totalDiscountsExclGstPaise);
  const completedReturnsExclGst = fromPaise(completedReturnsExclGstPaise);
  const netRevenueExclGst = Math.max(0, fromPaise(totalSalesExclGstPaise - totalDiscountsExclGstPaise - completedReturnsExclGstPaise));

  // Pending Orders in period (exclude Delivered, Cancelled, Failed, or abandoned prepaid attempts)
  const pendingOrdersList = ordersInWindow.filter(
    (o) => !['Delivered', 'Cancelled'].includes(o.currentStatus) && !isFailedPayment(o) && !isAbandonedPrepaid(o)
  );

  // Delivered Orders in period
  const deliveredOrdersList = ordersInWindow.filter((o) => o.currentStatus === 'Delivered');

  // Cancelled Orders in period (based on cancelledAt or createdAt)
  const cancelledOrdersList = orders.filter((o) => {
    if (o.currentStatus !== 'Cancelled') return false;
    return inWindow(o.cancelledAt || o.createdAt, windowStart, windowEnd);
  });

  // Breakdown of cancellations by initiator
  let cancelledByManager = 0;
  let cancelledByHead = 0;
  let cancelledByCustomer = 0;
  let cancelledBySystem = 0;
  let cancelledByOther = 0;
  const managerCancellationsMap = new Map();

  for (const o of cancelledOrdersList) {
    let init = o.cancellationDetails?.initiatorType;
    if (!init || init === 'None') {
      // Infer from tracking history if historical order
      const cancelEntry = (o.trackingHistory || []).slice().reverse().find((h) => h.status === 'Cancelled');
      const by = String(cancelEntry?.updatedBy || '').toLowerCase();
      if (by.includes('customer')) init = 'Customer';
      else if (by.includes('manager')) init = 'Manager';
      else if (by.includes('system')) init = 'System';
      else if (by.includes('head') || by.includes('admin')) init = 'Head';
      else init = 'Other';
    }

    if (init === 'Manager') {
      cancelledByManager++;
      const actorName = o.cancellationDetails?.actorName || 'Store Manager';
      const actorKey = o.cancellationDetails?.actorId || actorName;
      if (!managerCancellationsMap.has(actorKey)) {
        managerCancellationsMap.set(actorKey, {
          actorId: actorKey,
          actorName,
          count: 0,
          totalValue: 0,
        });
      }
      const entry = managerCancellationsMap.get(actorKey);
      entry.count += 1;
      entry.totalValue = round2(entry.totalValue + Number(o.totalAmount || 0));
    } else if (init === 'Head') {
      cancelledByHead++;
    } else if (init === 'Customer') {
      cancelledByCustomer++;
    } else if (init === 'System') {
      cancelledBySystem++;
    } else {
      cancelledByOther++;
    }
  }

  // Refunds in period: include pre-dispatch cancellations & legacy orders not already accounted for by ReturnRequest docs
  const refundOrdersFallback = orders.filter((o) => {
    if (orderIdsWithReturnDocs.has(String(o._id))) return false;
    const st = o.refundStatus || 'None';
    if (st === 'None' || st === 'Rejected') return false;
    return inWindow(o.refundedAt || o.refundRequestedAt || o.cancelledAt || o.createdAt, windowStart, windowEnd);
  });
  for (const o of refundOrdersFallback) {
    const maxRefundable = toPaise(o.totalAmount || 0) + toPaise(o.walletAmountApplied || 0);
    const refPaise = o.refundAmount !== undefined && o.refundAmount !== null
      ? Math.min(maxRefundable, toPaise(o.refundAmount))
      : maxRefundable;
    if (o.refundStatus === 'Refunded') {
      processedRefundAmountPaise += refPaise;
      processedRefundCount += 1;
    } else if (['Requested', 'Approved'].includes(o.refundStatus)) {
      pendingRefundAmountPaise += refPaise;
      pendingRefundCount += 1;
    }
  }

  const totalRefundAmount = fromPaise(processedRefundAmountPaise);
  const pendingRefundAmount = fromPaise(pendingRefundAmountPaise);

  // Customers (never count admin/head/manager)
  const customerUsers = users.filter((u) => !['admin', 'head', 'manager'].includes(String(u.role || 'user').toLowerCase()));
  const newCustomersInWindow = customerUsers.filter((u) => inWindow(u.createdAt, windowStart, windowEnd));

  return {
    totalSales: round2(totalSalesExclGst),
    totalDiscounts: round2(totalDiscountsExclGst),
    completedReturnsAmount: round2(completedReturnsExclGst),
    netRevenue: round2(netRevenueExclGst),
    totalOrders: ordersInWindow.filter((o) => !o.isReplacement && !isAbandonedPrepaid(o)).length,
    totalCustomers: customerUsers.length,
    newCustomers: newCustomersInWindow.length,
    pendingOrders: pendingOrdersList.length,
    deliveredOrders: deliveredOrdersList.length,
    cancelledOrders: cancelledOrdersList.length,
    cancelledByManager,
    otherCancellations: cancelledByHead + cancelledByCustomer + cancelledBySystem + cancelledByOther,
    cancellationBreakdown: {
      Manager: cancelledByManager,
      Head: cancelledByHead,
      Customer: cancelledByCustomer,
      System: cancelledBySystem,
      Other: cancelledByOther,
    },
    managerWiseCancellations: Array.from(managerCancellationsMap.values()).sort((a, b) => b.count - a.count),
    totalRefunds: totalRefundAmount,
    processedRefundCount,
    pendingRefundAmount,
    pendingRefundCount,
    totalReturns: returnCasesInWindowCount,
    returnRequestsCount: requestedReturnCasesCount,
    completedReturnsCount: completedReturnCasesCount,
    ordersInWindow,
    pendingOrdersList,
    cancelledOrdersList,
  };
}

function calcDeltaPercent(current, previous) {
  if (previous === 0) {
    return current > 0 ? 100 : 0;
  }
  return round2(((current - previous) / previous) * 100);
}

function buildSalesTimeline({ orders = [], ordersInWindow, returnRequests = [], start, end, granularity }) {
  const buckets = new Map();

  // Pre-seed buckets so timeline has continuous zero-filled points
  const startParts = getISTParts(start);
  const endParts = getISTParts(end);

  if (granularity === 'monthly') {
    let cursor = new Date(Date.UTC(startParts.year, startParts.month, 1));
    const endMonth = new Date(Date.UTC(endParts.year, endParts.month, 1));
    while (cursor.getTime() <= endMonth.getTime()) {
      const y = cursor.getUTCFullYear();
      const m = cursor.getUTCMonth();
      const key = `${y}-${String(m + 1).padStart(2, '0')}`;
      const label = cursor.toLocaleDateString('en-IN', { month: 'short', year: '2-digit', timeZone: 'UTC' });
      buckets.set(key, { key, label, totalSales: 0, netRevenue: 0, ordersCount: 0, discounts: 0, returns: 0 });
      cursor = new Date(Date.UTC(y, m + 1, 1));
    }
  } else if (granularity === 'weekly') {
    let cursor = new Date(Date.UTC(startParts.year, startParts.month, startParts.day));
    const endDateUtc = new Date(Date.UTC(endParts.year, endParts.month, endParts.day));
    let weekNum = 1;
    while (cursor.getTime() <= endDateUtc.getTime()) {
      const key = `W${weekNum}`;
      const wkLabel = `${cursor.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', timeZone: 'UTC' })}`;
      buckets.set(key, {
        key,
        label: `Wk ${weekNum} (${wkLabel})`,
        startMs: istStartOfDay(cursor.getUTCFullYear(), cursor.getUTCMonth(), cursor.getUTCDate()).getTime(),
        endMs: istEndOfDay(cursor.getUTCFullYear(), cursor.getUTCMonth(), cursor.getUTCDate() + 6).getTime(),
        totalSales: 0,
        netRevenue: 0,
        ordersCount: 0,
        discounts: 0,
        returns: 0,
      });
      cursor = new Date(Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth(), cursor.getUTCDate() + 7));
      weekNum++;
    }
  } else {
    let cursor = new Date(Date.UTC(startParts.year, startParts.month, startParts.day));
    const endDateUtc = new Date(Date.UTC(endParts.year, endParts.month, endParts.day));
    while (cursor.getTime() <= endDateUtc.getTime()) {
      const y = cursor.getUTCFullYear();
      const m = cursor.getUTCMonth();
      const d = cursor.getUTCDate();
      const key = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const label = cursor.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', timeZone: 'UTC' });
      buckets.set(key, { key, label, totalSales: 0, netRevenue: 0, ordersCount: 0, discounts: 0, returns: 0 });
      cursor = new Date(Date.UTC(y, m, d + 1));
    }
  }

  const pickBucket = (dateInput) => {
    if (!dateInput) return null;
    if (granularity === 'monthly') return buckets.get(formatISTMonthKey(dateInput));
    if (granularity === 'weekly') {
      const t = new Date(dateInput).getTime();
      for (const b of buckets.values()) {
        if (t >= b.startMs && t <= b.endMs) return b;
      }
      return null;
    }
    return buckets.get(formatISTDateKey(dateInput));
  };

  for (const ord of ordersInWindow) {
    if (ord.isReplacement || isAbandonedPrepaid(ord)) continue;
    const targetBucket = pickBucket(ord.createdAt);
    if (!targetBucket) continue;
    targetBucket.ordersCount += 1;

    if (isRecognizedSaleOrder(ord)) {
      const grossMerch = getOrderGrossMerch(ord);
      const gst = Number(ord.gstAmount || 0);
      const salesExcl = stripGst(grossMerch, gst, grossMerch);
      const discExcl = stripGst(getOrderTotalDiscount(ord), gst, grossMerch);

      targetBucket.totalSales = round2(targetBucket.totalSales + salesExcl);
      targetBucket.discounts = round2(targetBucket.discounts + discExcl);
    }
  }

  // Attribute completed monetary returns cleanly onto their return date bucket
  const allOrders = orders.length ? orders : ordersInWindow;
  const orderById = new Map();
  for (const o of allOrders) {
    if (o._id) orderById.set(String(o._id), o);
    if (o.orderNumber) orderById.set(String(o.orderNumber), o);
  }
  const orderIdsWithReturnDocs = new Set(
    (returnRequests || []).map((r) => String(r.orderId || '')).filter(Boolean)
  );
  const cumulativeReturnPaiseByOrder = new Map();

  for (const ret of returnRequests || []) {
    const status = String(ret.status || '').toLowerCase();
    const refundSt = String(ret.refund?.status || '').toLowerCase();
    const isSettled = ['completed', 'closed'].includes(status) || refundSt === 'processed';
    if (!isSettled || status === 'rejected' || status === 'cancelled') continue;
    if (ret.refund?.method === 'replacement') continue;
    const ord = orderById.get(String(ret.orderId || '')) || orderById.get(String(ret.orderNumber || ''));
    if (ord?.currentStatus === 'Cancelled') continue;
    const retDate = ret.refund?.processedAt || ret.refund?.settledAt || ret.closedAt || ret.updatedAt || ret.createdAt;
    if (!inWindow(retDate, start, end)) continue;
    const targetBucket = pickBucket(retDate);
    if (!targetBucket) continue;

    const ordIdKey = String(ret.orderId || ret.orderNumber || ret._id);
    const rawRetAmt = Number(ret.refund?.approvedAmount ?? ret.refund?.calculatedAmount ?? 0);
    const grossMerch = ord ? getOrderGrossMerch(ord) : rawRetAmt;
    const gst = Number(ord?.gstAmount || 0);
    const netCapPaise = ord
      ? Math.max(0, toPaise(grossMerch) - toPaise(getOrderTotalDiscount(ord)))
      : toPaise(rawRetAmt);
    const prevUsed = cumulativeReturnPaiseByOrder.get(ordIdKey) || 0;
    const allowedPaise = Math.max(0, Math.min(toPaise(rawRetAmt), netCapPaise - prevUsed));
    cumulativeReturnPaiseByOrder.set(ordIdKey, prevUsed + allowedPaise);
    const retExcl = stripGst(fromPaise(allowedPaise), gst, grossMerch || rawRetAmt);
    targetBucket.returns = round2(targetBucket.returns + retExcl);
  }

  for (const ord of allOrders) {
    if (orderIdsWithReturnDocs.has(String(ord._id))) continue;
    if ((ord.returnStatus !== 'Completed' && ord.refundStatus !== 'Refunded') || ord.currentStatus === 'Cancelled' || ord.refundMethod === 'replacement') continue;
    const retDate = ord.refundedAt || ord.returnedAt || ord.returnRequestedAt || ord.refundRequestedAt || ord.createdAt;
    if (!inWindow(retDate, start, end)) continue;
    const targetBucket = pickBucket(retDate);
    if (!targetBucket) continue;
    const grossMerch = getOrderGrossMerch(ord);
    const netCap = Math.max(0, grossMerch - getOrderTotalDiscount(ord));
    const rawFallback = ord.refundStatus === 'Refunded' && ord.refundAmount !== undefined && ord.refundAmount !== null
      ? Number(ord.refundAmount || 0)
      : (ord.returnAmount !== undefined && ord.returnAmount !== null ? Number(ord.returnAmount || 0) : netCap);
    const retRaw = Math.min(netCap, rawFallback);
    const retExcl = stripGst(retRaw, Number(ord.gstAmount || 0), grossMerch || retRaw);
    targetBucket.returns = round2(targetBucket.returns + retExcl);
  }

  return Array.from(buckets.values()).map(({ startMs, endMs, ...rest }) => ({
    ...rest,
    netRevenue: Math.max(0, round2(rest.totalSales - rest.discounts - rest.returns)),
  }));
}

function buildCategorySales({ ordersInWindow, categories, products }) {
  const lookup = buildProductCategoryLookup(products);
  const catMap = new Map();

  // Seed active categories so dynamic store categories appear cleanly
  for (const cat of categories) {
    const name = cat.name || cat.title;
    if (name && !catMap.has(name)) {
      catMap.set(name, { category: name, totalSales: 0, unitsSold: 0, ordersSet: new Set() });
    }
  }

  let totalCategorySalesPaise = 0;

  for (const ord of ordersInWindow) {
    if (!isRecognizedSaleOrder(ord)) continue;
    const grossMerch = getOrderGrossMerch(ord);
    const gst = Number(ord.gstAmount || 0);
    const items = Array.isArray(ord.items) ? ord.items : [];

    for (const item of items) {
      const qty = Math.max(1, Number(item.quantity) || 1);
      const lineGross = Number(item.price || 0) * qty;
      const lineSalesExclGst = stripGst(lineGross, gst, grossMerch || lineGross);
      const catName = resolveItemCategory(item, lookup);

      if (!catMap.has(catName)) {
        catMap.set(catName, { category: catName, totalSales: 0, unitsSold: 0, ordersSet: new Set() });
      }
      const entry = catMap.get(catName);
      entry.totalSales = round2(entry.totalSales + lineSalesExclGst);
      entry.unitsSold += qty;
      entry.ordersSet.add(String(ord._id || ord.orderNumber));
      totalCategorySalesPaise += toPaise(lineSalesExclGst);
    }
  }

  const totalCategorySales = fromPaise(totalCategorySalesPaise);
  return Array.from(catMap.values())
    .map((entry) => ({
      category: entry.category,
      totalSales: entry.totalSales,
      unitsSold: entry.unitsSold,
      ordersCount: entry.ordersSet.size,
      percentage: totalCategorySales > 0 ? round2((entry.totalSales / totalCategorySales) * 100) : 0,
    }))
    .sort((a, b) => b.totalSales - a.totalSales);
}

function buildPaymentModeBreakdown(ordersInWindow, returnRequests = []) {
  const modes = {
    Online: { mode: 'Online', collectedAmount: 0, ordersCount: 0, pendingCodAmount: 0, pendingCodCount: 0 },
    COD: { mode: 'COD', collectedAmount: 0, ordersCount: 0, pendingCodAmount: 0, pendingCodCount: 0 },
    Wallet: { mode: 'Wallet', collectedAmount: 0, ordersCount: 0, pendingCodAmount: 0, pendingCodCount: 0 },
    UPI: { mode: 'UPI', collectedAmount: 0, ordersCount: 0, pendingCodAmount: 0, pendingCodCount: 0 },
    Card: { mode: 'Card', collectedAmount: 0, ordersCount: 0, pendingCodAmount: 0, pendingCodCount: 0 },
    Other: { mode: 'Other', collectedAmount: 0, ordersCount: 0, pendingCodAmount: 0, pendingCodCount: 0 },
  };

  let failedExcludedCount = 0;
  let refundsSeparatePaise = 0;
  let refundsSeparateCount = 0;

  const processedReturnsByOrderId = new Map();
  for (const ret of returnRequests || []) {
    if (ret.refund?.method === 'replacement') continue;
    if (String(ret.refund?.status || '').toLowerCase() !== 'processed') continue;
    const key = String(ret.orderId || '');
    if (!key) continue;
    const prev = processedReturnsByOrderId.get(key) || { paise: 0, count: 0 };
    prev.paise += toPaise(ret.refund?.approvedAmount || 0);
    prev.count += 1;
    processedReturnsByOrderId.set(key, prev);
  }

  for (const ord of ordersInWindow) {
    if (isFailedPayment(ord)) {
      failedExcludedCount++;
      continue;
    }
    if (isAbandonedPrepaid(ord) || ord.isReplacement) continue;

    const walletAppliedPaise = toPaise(ord.walletAmountApplied || 0);
    const primaryPayablePaise = toPaise(ord.totalAmount || 0);
    const totalOrderPaise = primaryPayablePaise + walletAppliedPaise;

    const retRefundInfo = processedReturnsByOrderId.get(String(ord._id || ''));
    let orderRefundedPaise = 0;
    if (retRefundInfo) {
      orderRefundedPaise = Math.min(totalOrderPaise, retRefundInfo.paise);
      refundsSeparatePaise += retRefundInfo.paise;
      refundsSeparateCount += retRefundInfo.count;
    } else if (ord.refundStatus === 'Refunded') {
      const refAmt = ord.refundAmount !== undefined && ord.refundAmount !== null
        ? Math.min(totalOrderPaise, toPaise(ord.refundAmount))
        : totalOrderPaise;
      orderRefundedPaise = refAmt;
      refundsSeparatePaise += refAmt;
      refundsSeparateCount += 1;
    }

    if (ord.currentStatus === 'Cancelled') continue;

    // Deduct refunded portion from collected totals on non-cancelled orders so payment breakdown updates after refund
    const netCollectedTotalPaise = Math.max(0, totalOrderPaise - orderRefundedPaise);
    const walletNetPaise = totalOrderPaise > 0
      ? Math.min(walletAppliedPaise, Math.round((walletAppliedPaise / totalOrderPaise) * netCollectedTotalPaise))
      : 0;
    const primaryNetPaise = Math.max(0, netCollectedTotalPaise - walletNetPaise);

    // Split payment allocation: allocate wallet portion explicitly to Wallet and remaining payable to primary method
    if (walletNetPaise > 0) {
      modes.Wallet.collectedAmount = fromPaise(toPaise(modes.Wallet.collectedAmount) + walletNetPaise);
      if (primaryPayablePaise <= 0) {
        modes.Wallet.ordersCount += 1;
      }
    }

    if (primaryPayablePaise > 0) {
      const bucketKey = classifyPaymentMode(ord);
      const bucket = modes[bucketKey] || modes.Other;
      const ps = String(ord.paymentStatus || 'Pending').toLowerCase();

      if (bucketKey === 'COD') {
        const isCollected = ps === 'completed' || ps === 'refunded' || ord.currentStatus === 'Delivered';
        if (isCollected) {
          bucket.collectedAmount = fromPaise(toPaise(bucket.collectedAmount) + primaryNetPaise);
          bucket.ordersCount += 1;
        } else {
          bucket.pendingCodAmount = fromPaise(toPaise(bucket.pendingCodAmount) + primaryNetPaise);
          bucket.pendingCodCount += 1;
        }
      } else {
        const isReceived = ps === 'completed' || ps === 'refunded' || Boolean(ord.razorpayPaymentId);
        if (isReceived) {
          bucket.collectedAmount = fromPaise(toPaise(bucket.collectedAmount) + primaryNetPaise);
          bucket.ordersCount += 1;
        }
      }
    }
  }

  const totalCollectedPaise = Object.values(modes).reduce((sum, m) => sum + toPaise(m.collectedAmount), 0);
  const totalCollected = fromPaise(totalCollectedPaise);

  const activeSlices = Object.values(modes).filter(
    (m) => m.collectedAmount > 0 || m.ordersCount > 0 || m.pendingCodAmount > 0 || m.pendingCodCount > 0
  );
  const displayPool = activeSlices.length > 0 ? activeSlices : [modes.Online, modes.COD, modes.Wallet];

  const slices = displayPool.map((m) => ({
    ...m,
    percentage: totalCollected > 0 ? round2((m.collectedAmount / totalCollected) * 100) : 0,
  }));

  return {
    slices,
    totalCollected,
    pendingCodAmount: modes.COD.pendingCodAmount,
    pendingCodCount: modes.COD.pendingCodCount,
    failedExcludedCount,
    refundsSeparateAmount: fromPaise(refundsSeparatePaise),
    refundsSeparateCount,
  };
}

function buildAlertCenter({ orders, products, alertStates = [], role = 'head', assignedModules = [] }) {
  const now = new Date();
  const stateMap = new Map();
  for (const s of alertStates) {
    stateMap.set(s.alertKey, s);
  }

  const normalizedRole = String(role || 'head').toLowerCase();
  const hasModule = (mod) =>
    normalizedRole === 'admin' ||
    normalizedRole === 'head' ||
    (Array.isArray(assignedModules) && assignedModules.includes(mod));

  const alerts = [];

  if (hasModule('orders')) {
    const last24h = now.getTime() - 24 * 60 * 60 * 1000;

    for (const ord of orders) {
      const oid = String(ord._id || ord.orderNumber);
      const createdMs = new Date(ord.createdAt).getTime();
      const ageText = formatAgeText(ord.createdAt, now);
      const customerName = ord.customerDetails?.name || 'Customer';

      // 1. New Order (< 24h & still Order Placed)
      if (ord.currentStatus === 'Order Placed' && createdMs >= last24h) {
        const key = `new_${oid}`;
        const st = stateMap.get(key);
        if (!st?.isResolved) {
          alerts.push({
            alertKey: key,
            category: 'New Order',
            priority: 'Informational',
            title: `New Order #${ord.orderNumber}`,
            message: `${customerName} • ₹${Number(ord.totalAmount || 0).toLocaleString('en-IN')} (${ord.paymentMethod || 'COD'})`,
            age: ageText,
            entityType: 'Order',
            entityId: oid,
            entityRef: ord.orderNumber,
            actionUrl: `/admin/orders?select=${encodeURIComponent(ord.orderNumber)}`,
            isRead: Boolean(st?.isRead),
            isResolved: false,
            createdAt: ord.createdAt,
          });
        }
      }

      // 2. Pending Order (awaiting confirmation / fulfillment)
      if (!['Delivered', 'Cancelled'].includes(ord.currentStatus)) {
        const ageHours = (now.getTime() - createdMs) / 3600000;
        const priority = ageHours >= 48 ? 'Critical' : ageHours >= 12 ? 'Action Required' : 'Informational';
        const key = `pending_${oid}`;
        const st = stateMap.get(key);
        if (!st?.isResolved) {
          alerts.push({
            alertKey: key,
            category: 'Pending Order',
            priority,
            title: `Pending Order #${ord.orderNumber} (${ord.currentStatus})`,
            message: `${customerName} • Waiting ${ageText} • ₹${Number(ord.totalAmount || 0).toLocaleString('en-IN')}`,
            age: ageText,
            entityType: 'Order',
            entityId: oid,
            entityRef: ord.orderNumber,
            actionUrl: `/admin/orders?select=${encodeURIComponent(ord.orderNumber)}`,
            isRead: Boolean(st?.isRead),
            isResolved: false,
            createdAt: ord.createdAt,
          });
        }
      }

      // 3. Shipping Pending (Confirmed / Packed but no AWB / trackingNumber assigned)
      if (['Confirmed', 'Packed'].includes(ord.currentStatus) && !String(ord.trackingNumber || '').trim()) {
        const key = `shipping_${oid}`;
        const st = stateMap.get(key);
        if (!st?.isResolved) {
          alerts.push({
            alertKey: key,
            category: 'Shipping Pending',
            priority: 'Action Required',
            title: `Shipping Pending #${ord.orderNumber}`,
            message: `Order is ${ord.currentStatus} without AWB / tracking number.`,
            age: ageText,
            entityType: 'Order',
            entityId: oid,
            entityRef: ord.orderNumber,
            actionUrl: `/admin/orders?select=${encodeURIComponent(ord.orderNumber)}`,
            isRead: Boolean(st?.isRead),
            isResolved: false,
            createdAt: ord.createdAt,
          });
        }
      }

      // 4. Dispatch Pending (Packed and awaiting courier handover / Shipped transition)
      if (ord.currentStatus === 'Packed') {
        const key = `dispatch_${oid}`;
        const st = stateMap.get(key);
        if (!st?.isResolved) {
          alerts.push({
            alertKey: key,
            category: 'Dispatch Pending',
            priority: 'Action Required',
            title: `Dispatch Pending #${ord.orderNumber}`,
            message: `Packed consignment awaiting courier dispatch handover.`,
            age: ageText,
            entityType: 'Order',
            entityId: oid,
            entityRef: ord.orderNumber,
            actionUrl: `/admin/orders?select=${encodeURIComponent(ord.orderNumber)}`,
            isRead: Boolean(st?.isRead),
            isResolved: false,
            createdAt: ord.createdAt,
          });
        }
      }
    }
  }

  if (hasModule('products')) {
    for (const p of products) {
      const pid = String(p._id || p.id || p.slug);
      const stock = Number(p.stock || 0);
      const threshold = Number(p.minStockAlert ?? 10);

      // 5. Out of Stock
      if (stock <= 0 || p.inStock === false || p.stockStatus === 'Out of Stock') {
        const key = `outofstock_${pid}`;
        const st = stateMap.get(key);
        if (!st?.isResolved) {
          alerts.push({
            alertKey: key,
            category: 'Out of Stock',
            priority: 'Critical',
            title: `Out of Stock: ${p.name}`,
            message: `${p.category || 'Product'} has 0 units available (${p.unit || ''}).`,
            age: 'Live',
            entityType: 'Product',
            entityId: pid,
            entityRef: p.name,
            actionUrl: '/admin/products',
            isRead: Boolean(st?.isRead),
            isResolved: false,
            createdAt: p.updatedAt || p.createdAt || now,
          });
        }
      } else if (stock > 0 && stock <= threshold) {
        // 6. Low Stock
        const key = `lowstock_${pid}`;
        const st = stateMap.get(key);
        if (!st?.isResolved) {
          alerts.push({
            alertKey: key,
            category: 'Low Stock',
            priority: 'Action Required',
            title: `Low Stock: ${p.name}`,
            message: `Only ${stock} units left (Alert threshold: ${threshold}).`,
            age: 'Live',
            entityType: 'Product',
            entityId: pid,
            entityRef: p.name,
            actionUrl: '/admin/products',
            isRead: Boolean(st?.isRead),
            isResolved: false,
            createdAt: p.updatedAt || p.createdAt || now,
          });
        }
      }
    }
  }

  const priorityRank = { Critical: 0, 'Action Required': 1, Informational: 2 };
  alerts.sort((a, b) => {
    const pDiff = (priorityRank[a.priority] ?? 9) - (priorityRank[b.priority] ?? 9);
    if (pDiff !== 0) return pDiff;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  const categoryCounts = {
    'New Order': 0,
    'Pending Order': 0,
    'Shipping Pending': 0,
    'Dispatch Pending': 0,
    'Low Stock': 0,
    'Out of Stock': 0,
  };
  let unreadCount = 0;

  for (const al of alerts) {
    if (categoryCounts[al.category] !== undefined) {
      categoryCounts[al.category] += 1;
    }
    if (!al.isRead) unreadCount++;
  }

  return {
    items: alerts,
    totalCount: alerts.length,
    unreadCount,
    categoryCounts,
  };
}

function generateDashboardOverview({ orders, products, categories, users, alertStates, activityLogs, returnRequests = [], queryParams, userRole, assignedModules }) {
  const windowInfo = resolveReportingWindow(queryParams);
  if (windowInfo.error) {
    return { success: false, message: windowInfo.error };
  }

  const current = computeKpisForWindow({
    orders,
    users,
    returnRequests,
    windowStart: windowInfo.start,
    windowEnd: windowInfo.end,
  });

  const previous = computeKpisForWindow({
    orders,
    users,
    returnRequests,
    windowStart: windowInfo.prevStart,
    windowEnd: windowInfo.prevEnd,
  });

  const inStockCount = products.filter((p) => Number(p.stock || 0) > Number(p.minStockAlert ?? 10) && p.inStock !== false).length;
  const lowStockItems = products.filter((p) => Number(p.stock || 0) > 0 && Number(p.stock || 0) <= Number(p.minStockAlert ?? 10));
  const outOfStockItems = products.filter((p) => Number(p.stock || 0) <= 0 || p.inStock === false || p.stockStatus === 'Out of Stock');

  const salesPerformance = buildSalesTimeline({
    orders,
    ordersInWindow: current.ordersInWindow,
    returnRequests,
    start: windowInfo.start,
    end: windowInfo.end,
    granularity: windowInfo.granularity,
  });

  const categorySales = buildCategorySales({
    ordersInWindow: current.ordersInWindow,
    categories,
    products,
  });

  const paymentBreakdown = buildPaymentModeBreakdown(current.ordersInWindow, returnRequests);

  const alertCenter = buildAlertCenter({
    orders,
    products,
    alertStates,
    role: userRole,
    assignedModules,
  });

  const normalizedRole = String(userRole || 'head').toLowerCase();
  const isHeadOrAdmin = ['admin', 'head'].includes(normalizedRole);
  const modList = Array.isArray(assignedModules) ? assignedModules : [];
  const hasMod = (m) => isHeadOrAdmin || modList.includes(m);

  const pendingOrdersPreview = hasMod('orders')
    ? current.pendingOrdersList
        .slice()
        .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
        .map((o) => ({
          _id: o._id,
          orderNumber: o.orderNumber,
          customerName: o.customerDetails?.name || 'Customer',
          customerPhone: o.customerDetails?.phone || '',
          totalAmount: Number(o.totalAmount || 0),
          paymentMethod: o.paymentMethod || 'COD',
          paymentStatus: o.paymentStatus || 'Pending',
          currentStatus: o.currentStatus,
          trackingNumber: o.trackingNumber || '',
          createdAt: o.createdAt,
          age: formatAgeText(o.createdAt),
        }))
    : [];

  const cancellationLogs = hasMod('orders')
    ? current.cancelledOrdersList
        .slice()
        .sort((a, b) => new Date(b.cancelledAt || b.createdAt) - new Date(a.cancelledAt || a.createdAt))
        .map((o) => {
          const cancelEntry = (o.trackingHistory || []).slice().reverse().find((h) => h.status === 'Cancelled');
          const prevEntry = (o.trackingHistory || []).slice().reverse().find((h) => h.status !== 'Cancelled');
          return {
            orderId: String(o._id || o.orderNumber),
            orderNumber: o.orderNumber,
            cancelledAt: o.cancelledAt || cancelEntry?.timestamp || o.createdAt,
            initiatorType:
              o.cancellationDetails?.initiatorType && o.cancellationDetails.initiatorType !== 'None'
                ? o.cancellationDetails.initiatorType
                : (String(cancelEntry?.updatedBy || '').toLowerCase().includes('customer') ? 'Customer' : 'Head'),
            actorId: o.cancellationDetails?.actorId || '',
            actorName: o.cancellationDetails?.actorName || cancelEntry?.updatedBy || 'Admin',
            reason: o.cancellationDetails?.reason || o.cancellationReason || cancelEntry?.note || 'No reason provided',
            previousStatus: o.cancellationDetails?.previousStatus || prevEntry?.status || 'Order Placed',
            newStatus: 'Cancelled',
            refundStatus: o.refundStatus || 'None',
            refundAmount: Number(o.refundAmount || 0),
            totalAmount: Number(o.totalAmount || 0),
            customerName: o.customerDetails?.name || 'Customer',
          };
        })
    : [];

  // Full period order list for Excel Sheet 5 ("Order & Cancellation") and drill-downs (role scoped)
  const orderAndCancellationRows = hasMod('orders')
    ? current.ordersInWindow.map((o) => {
        const cancelInfo = o.currentStatus === 'Cancelled'
          ? cancellationLogs.find((c) => c.orderNumber === o.orderNumber)
          : null;
        return {
          orderNumber: o.orderNumber,
          orderDate: o.createdAt,
          customerName: o.customerDetails?.name || 'Customer',
          customerPhone: o.customerDetails?.phone || '',
          paymentMethod: o.paymentMethod || 'COD',
          paymentStatus: o.paymentStatus || 'Pending',
          currentStatus: o.currentStatus,
          trackingNumber: o.trackingNumber || '',
          subtotalExclGst: stripGst(getOrderGrossMerch(o), Number(o.gstAmount || 0), getOrderGrossMerch(o)),
          discountAmount: getOrderTotalDiscount(o),
          deliveryCharge: Number(o.deliveryCharge || 0),
          totalAmount: Number(o.totalAmount || 0),
          refundStatus: o.refundStatus || 'None',
          refundAmount: Number(o.refundAmount || 0),
          returnStatus: o.returnStatus || 'None',
          returnAmount: Number(o.returnAmount || 0),
          cancelledAt: cancelInfo?.cancelledAt || null,
          cancelledByRole: cancelInfo?.initiatorType || '',
          cancelledByName: cancelInfo?.actorName || '',
          cancellationReason: cancelInfo?.reason || o.cancellationReason || '',
        };
      })
    : [];

  // Live stock list for Excel Sheet 6 ("Stock & Alerts") (role scoped)
  const stockInventorySummary = hasMod('products')
    ? products.map((p) => {
        const stock = Number(p.stock || 0);
        const minAlert = Number(p.minStockAlert ?? 10);
        let stockHealth = 'In Stock';
        if (stock <= 0 || p.inStock === false || p.stockStatus === 'Out of Stock') stockHealth = 'Out of Stock';
        else if (stock <= minAlert) stockHealth = 'Low Stock';
        return {
          productId: String(p._id || p.id || ''),
          name: p.name,
          category: p.category || 'Vedic Staples',
          unit: p.unit || '1 Unit',
          price: Number(p.price || 0),
          stock,
          minStockAlert: minAlert,
          stockHealth,
        };
      })
    : [];

  const istNowYear = getISTParts(new Date()).year;
  const yearSet = new Set([istNowYear]);
  for (const ord of orders) {
    if (!ord.createdAt) continue;
    const yr = getISTParts(ord.createdAt).year;
    if (yr >= 2020) yearSet.add(yr);
  }
  const availableYears = Array.from(yearSet).sort((a, b) => a - b);

  return {
    success: true,
    generatedAt: new Date().toISOString(),
    period: {
      range: windowInfo.range,
      label: windowInfo.label,
      startDate: windowInfo.startISO,
      endDate: windowInfo.endISO,
      granularity: windowInfo.granularity,
      timezone: windowInfo.timezone,
      availableYears,
    },
    kpis: {
      totalSales: {
        value: current.totalSales,
        previous: previous.totalSales,
        deltaPercent: calcDeltaPercent(current.totalSales, previous.totalSales),
        definition: 'Recognized gross merchandise sales before discounts and sales returns, excluding 5% included GST.',
      },
      netRevenue: {
        value: current.netRevenue,
        previous: previous.netRevenue,
        deltaPercent: calcDeltaPercent(current.netRevenue, previous.netRevenue),
        totalDiscounts: current.totalDiscounts,
        completedReturnsAmount: current.completedReturnsAmount,
        definition: 'Recognized Sales (excl. GST) less Discounts (excl. GST) and Completed Sales Returns (excl. GST). Refunds are not deducted twice.',
      },
      totalOrders: {
        value: current.totalOrders,
        previous: previous.totalOrders,
        deltaPercent: calcDeltaPercent(current.totalOrders, previous.totalOrders),
        definition: 'Total unique customer orders placed within the selected reporting window.',
      },
      totalCustomers: {
        value: current.totalCustomers,
        newRegistrations: current.newCustomers,
        previousNew: previous.newCustomers,
        deltaPercent: calcDeltaPercent(current.newCustomers, previous.newCustomers),
        definition: 'Total unique registered customers across the storefront, plus new signups in this period.',
      },
      pendingOrders: {
        value: current.pendingOrders,
        previous: previous.pendingOrders,
        liveOpenCount: alertCenter.categoryCounts['Pending Order'],
        definition: 'Orders placed in period still awaiting confirmation, packing, shipping, or delivery confirmation.',
      },
      cancelledOrders: {
        value: current.cancelledOrders,
        previous: previous.cancelledOrders,
        cancelledByManager: current.cancelledByManager,
        otherCancellations: current.otherCancellations,
        breakdown: current.cancellationBreakdown,
        definition: 'Unique cancelled orders in period broken down by Manager, Head, Customer, System, and Other initiators.',
      },
      totalRefunds: {
        value: current.totalRefunds,
        processedCount: current.processedRefundCount,
        pendingAmount: current.pendingRefundAmount,
        pendingCount: current.pendingRefundCount,
        previous: previous.totalRefunds,
        definition: 'Processed refund disbursements in the selected window; pending refund requests are tracked separately.',
      },
      totalReturns: {
        value: current.totalReturns,
        returnRequestsCount: current.returnRequestsCount,
        completedReturnsCount: current.completedReturnsCount,
        completedReturnsAmount: current.completedReturnsAmount,
        definition: 'Returned orders in period, separating open return requests from completed returns.',
      },
      deliveredOrders: {
        value: current.deliveredOrders,
        previous: previous.deliveredOrders,
        deltaPercent: calcDeltaPercent(current.deliveredOrders, previous.deliveredOrders),
        definition: 'Orders confirmed as Delivered in the selected reporting period.',
      },
      stockProducts: {
        totalProducts: products.length,
        inStockCount,
        lowStockCount: lowStockItems.length,
        outOfStockCount: outOfStockItems.length,
        definition: 'Live inventory health synced from catalog products.',
      },
    },
    charts: {
      salesPerformance,
      categorySales,
      paymentBreakdown,
    },
    pendingOrdersPreview,
    cancellationAccountability: {
      breakdown: current.cancellationBreakdown,
      managerWiseSummary: current.managerWiseCancellations,
      logs: cancellationLogs,
    },
    alertCenter,
    recentActivityLogs: (activityLogs || []).slice(0, 12),
    exportDatasets: {
      orderAndCancellationRows,
      stockInventorySummary,
    },
  };
}

module.exports = {
  resolveReportingWindow,
  generateDashboardOverview,
  getOrderGrossMerch,
  getOrderTotalDiscount,
  isFailedPayment,
  isAbandonedPrepaid,
  isRecognizedSaleOrder,
  classifyPaymentMode,
  stripGst,
  toPaise,
  fromPaise,
  round2,
  getISTParts,
  formatISTDateKey,
  formatISTMonthKey,
  istStartOfDay,
  istEndOfDay,
};
