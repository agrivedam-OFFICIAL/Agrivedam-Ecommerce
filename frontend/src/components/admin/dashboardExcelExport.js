import * as XLSX from 'xlsx';

function formatISTDateTime(val) {
  if (!val) return '-';
  return new Date(val).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
}

/**
 * Exports filtered Dashboard Overview data to a 6-sheet Excel (.xlsx) workbook
 * matching Section 07 of the Agrivedam Admin Development specification.
 */
export function exportDashboardWorkbook(overview) {
  if (!overview || !overview.success) {
    throw new Error('Dashboard data is not loaded yet.');
  }

  const { period, kpis, charts, cancellationAccountability, alertCenter, exportDatasets } = overview;
  const wb = XLSX.utils.book_new();

  // Sheet 1: Dashboard Summary
  const summaryRows = [
    { Section: 'Report Metadata', Field: 'Brand / Store', Value: 'Agrivedam Organic Vedic Storefront', Notes: '' },
    { Section: 'Report Metadata', Field: 'Applied Filter Mode', Value: String(period.range || '').toUpperCase(), Notes: period.label },
    { Section: 'Report Metadata', Field: 'Start Date (IST)', Value: period.startDate, Notes: period.timezone },
    { Section: 'Report Metadata', Field: 'End Date (IST)', Value: period.endDate, Notes: period.timezone },
    { Section: 'Report Metadata', Field: 'Currency', Value: 'INR (₹)', Notes: '' },
    { Section: 'Report Metadata', Field: 'Export Timestamp (IST)', Value: formatISTDateTime(new Date()), Notes: '' },
    { Section: '', Field: '', Value: '', Notes: '' },
    { Section: 'KPI Metrics', Field: 'Total Sales (Excl. GST)', Value: Number(kpis.totalSales?.value || 0), Notes: kpis.totalSales?.definition || '' },
    { Section: 'KPI Metrics', Field: 'Total Discounts (Excl. GST)', Value: Number(kpis.netRevenue?.totalDiscounts || 0), Notes: 'Deducted from Gross Sales to compute Net Revenue' },
    { Section: 'KPI Metrics', Field: 'Completed Returns (Excl. GST)', Value: Number(kpis.netRevenue?.completedReturnsAmount || 0), Notes: 'Deducted once in Net Revenue' },
    { Section: 'KPI Metrics', Field: 'Net Revenue (Excl. GST)', Value: Number(kpis.netRevenue?.value || 0), Notes: kpis.netRevenue?.definition || '' },
    { Section: 'KPI Metrics', Field: 'Total Orders', Value: Number(kpis.totalOrders?.value || 0), Notes: kpis.totalOrders?.definition || '' },
    { Section: 'KPI Metrics', Field: 'Delivered Orders', Value: Number(kpis.deliveredOrders?.value || 0), Notes: kpis.deliveredOrders?.definition || '' },
    { Section: 'KPI Metrics', Field: 'Pending Orders (Period)', Value: Number(kpis.pendingOrders?.value || 0), Notes: `Live Open Queue: ${kpis.pendingOrders?.liveOpenCount || 0}` },
    { Section: 'KPI Metrics', Field: 'Total Customers (Registered)', Value: Number(kpis.totalCustomers?.value || 0), Notes: `New in period: ${kpis.totalCustomers?.newRegistrations || 0}` },
    { Section: 'KPI Metrics', Field: 'Cancelled Orders (Total)', Value: Number(kpis.cancelledOrders?.value || 0), Notes: `Manager: ${kpis.cancelledOrders?.cancelledByManager || 0}, Other: ${kpis.cancelledOrders?.otherCancellations || 0}` },
    { Section: 'KPI Metrics', Field: 'Cancelled by Manager', Value: Number(kpis.cancelledOrders?.cancelledByManager || 0), Notes: '' },
    { Section: 'KPI Metrics', Field: 'Other Cancellations', Value: Number(kpis.cancelledOrders?.otherCancellations || 0), Notes: 'Customer + Head + System + Other' },
    { Section: 'KPI Metrics', Field: 'Total Processed Refunds (₹)', Value: Number(kpis.totalRefunds?.value || 0), Notes: `Processed: ${kpis.totalRefunds?.processedCount || 0}, Pending Refund ₹: ${kpis.totalRefunds?.pendingAmount || 0}` },
    { Section: 'KPI Metrics', Field: 'Total Returns (Count)', Value: Number(kpis.totalReturns?.value || 0), Notes: `Requested: ${kpis.totalReturns?.returnRequestsCount || 0}, Completed: ${kpis.totalReturns?.completedReturnsCount || 0}` },
    { Section: 'KPI Metrics', Field: 'Stock Products Health', Value: Number(kpis.stockProducts?.totalProducts || 0), Notes: `In Stock: ${kpis.stockProducts?.inStockCount || 0} | Low: ${kpis.stockProducts?.lowStockCount || 0} | Out: ${kpis.stockProducts?.outOfStockCount || 0}` },
  ];
  const wsSummary = XLSX.utils.json_to_sheet(summaryRows);
  wsSummary['!cols'] = [{ wch: 18 }, { wch: 30 }, { wch: 24 }, { wch: 62 }];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Dashboard Summary');

  // Sheet 2: Sales Performance
  const salesRows = (charts?.salesPerformance || []).map((row) => ({
    'Period Bucket': row.label,
    'Bucket Key': row.key,
    'Total Sales Excl. GST (₹)': Number(row.totalSales || 0),
    'Discounts Excl. GST (₹)': Number(row.discounts || 0),
    'Returns Excl. GST (₹)': Number(row.returns || 0),
    'Net Revenue Excl. GST (₹)': Number(row.netRevenue || 0),
    'Orders Placed': Number(row.ordersCount || 0),
  }));
  const wsSales = XLSX.utils.json_to_sheet(salesRows.length ? salesRows : [{ Info: 'No buckets for selected range' }]);
  wsSales['!cols'] = [{ wch: 18 }, { wch: 14 }, { wch: 24 }, { wch: 22 }, { wch: 22 }, { wch: 24 }, { wch: 14 }];
  XLSX.utils.book_append_sheet(wb, wsSales, 'Sales Performance');

  // Sheet 3: Category Sales
  const categoryRows = (charts?.categorySales || []).map((c, idx) => ({
    'Rank': idx + 1,
    'Category Name': c.category,
    'Gross Sales Excl. GST (₹)': Number(c.totalSales || 0),
    'Share (%)': Number(c.percentage || 0),
    'Units Sold': Number(c.unitsSold || 0),
    'Orders Count': Number(c.ordersCount || 0),
  }));
  const wsCats = XLSX.utils.json_to_sheet(categoryRows.length ? categoryRows : [{ Info: 'No category sales in selected period' }]);
  wsCats['!cols'] = [{ wch: 8 }, { wch: 26 }, { wch: 24 }, { wch: 12 }, { wch: 14 }, { wch: 14 }];
  XLSX.utils.book_append_sheet(wb, wsCats, 'Category Sales');

  // Sheet 4: Payment Breakdown
  const paymentRows = (charts?.paymentBreakdown?.slices || []).map((s) => ({
    'Payment Mode': s.mode,
    'Confirmed Collected (₹)': Number(s.collectedAmount || 0),
    'Orders Count': Number(s.ordersCount || 0),
    'Share (%)': Number(s.percentage || 0),
    'Pending COD (₹)': Number(s.pendingCodAmount || 0),
    'Pending COD Orders': Number(s.pendingCodCount || 0),
  }));
  paymentRows.push({
    'Payment Mode': 'TOTAL CONFIRMED COLLECTIONS',
    'Confirmed Collected (₹)': Number(charts?.paymentBreakdown?.totalCollected || 0),
    'Orders Count': (charts?.paymentBreakdown?.slices || []).reduce((acc, s) => acc + Number(s.ordersCount || 0), 0),
    'Share (%)': 100,
    'Pending COD (₹)': Number(charts?.paymentBreakdown?.pendingCodAmount || 0),
    'Pending COD Orders': Number(charts?.paymentBreakdown?.pendingCodCount || 0),
  });
  paymentRows.push({
    'Payment Mode': 'Refunds (Tracked Separately)',
    'Confirmed Collected (₹)': Number(charts?.paymentBreakdown?.refundsSeparateAmount || 0),
    'Orders Count': Number(charts?.paymentBreakdown?.refundsSeparateCount || 0),
    'Share (%)': 0,
    'Pending COD (₹)': 0,
    'Pending COD Orders': 0,
  });
  paymentRows.push({
    'Payment Mode': 'Failed Payments Excluded',
    'Confirmed Collected (₹)': 0,
    'Orders Count': Number(charts?.paymentBreakdown?.failedExcludedCount || 0),
    'Share (%)': 0,
    'Pending COD (₹)': 0,
    'Pending COD Orders': 0,
  });
  const wsPay = XLSX.utils.json_to_sheet(paymentRows);
  wsPay['!cols'] = [{ wch: 28 }, { wch: 24 }, { wch: 14 }, { wch: 12 }, { wch: 18 }, { wch: 18 }];
  XLSX.utils.book_append_sheet(wb, wsPay, 'Payment Breakdown');

  // Sheet 5: Order & Cancellation
  const orderRows = (exportDatasets?.orderAndCancellationRows || []).map((o, i) => ({
    'S.No.': i + 1,
    'Order Number': o.orderNumber,
    'Order Date (IST)': formatISTDateTime(o.orderDate),
    'Customer Name': o.customerName,
    'Phone': o.customerPhone,
    'Payment Mode': o.paymentMethod,
    'Payment Status': o.paymentStatus,
    'Order Status': o.currentStatus,
    'Tracking / AWB': o.trackingNumber || 'Not Assigned',
    'Subtotal Excl. GST (₹)': Number(o.subtotalExclGst || 0),
    'Discount (₹)': Number(o.discountAmount || 0),
    'Delivery Fee (₹)': Number(o.deliveryCharge || 0),
    'Total Bill (₹)': Number(o.totalAmount || 0),
    'Refund Status': o.refundStatus,
    'Refund Amount (₹)': Number(o.refundAmount || 0),
    'Return Status': o.returnStatus,
    'Return Amount (₹)': Number(o.returnAmount || 0),
    'Cancelled At (IST)': o.cancelledAt ? formatISTDateTime(o.cancelledAt) : '',
    'Cancelled By Role': o.cancelledByRole || '',
    'Cancelled By Name': o.cancelledByName || '',
    'Cancellation Reason': o.cancellationReason || '',
  }));
  const wsOrders = XLSX.utils.json_to_sheet(orderRows.length ? orderRows : [{ Info: 'No orders found in selected date window' }]);
  wsOrders['!cols'] = Array(21).fill({ wch: 18 });
  XLSX.utils.book_append_sheet(wb, wsOrders, 'Order & Cancellation');

  // Sheet 6: Stock & Alerts
  const alertRows = (alertCenter?.items || []).map((a) => ({
    'Record Type': 'Active Alert',
    'Category / Health': a.category,
    'Priority': a.priority,
    'Reference': a.entityRef,
    'Title': a.title,
    'Detail / Stock': a.message,
    'Age': a.age,
    'State': a.isResolved ? 'Resolved' : a.isRead ? 'Read' : 'Unread',
  }));
  const stockRows = (exportDatasets?.stockInventorySummary || []).map((s) => ({
    'Record Type': 'Catalog Stock',
    'Category / Health': s.stockHealth,
    'Priority': s.stockHealth === 'Out of Stock' ? 'Critical' : s.stockHealth === 'Low Stock' ? 'Action Required' : 'Healthy',
    'Reference': s.category,
    'Title': `${s.name} (${s.unit})`,
    'Detail / Stock': `Stock: ${s.stock} | Alert At: ${s.minStockAlert} | Price: ₹${s.price}`,
    'Age': 'Live',
    'State': s.stockHealth,
  }));
  const combinedSheet6 = [...alertRows, ...stockRows];
  const wsStockAlerts = XLSX.utils.json_to_sheet(combinedSheet6.length ? combinedSheet6 : [{ Info: 'No active alerts or stock items' }]);
  wsStockAlerts['!cols'] = [{ wch: 15 }, { wch: 18 }, { wch: 16 }, { wch: 20 }, { wch: 28 }, { wch: 44 }, { wch: 10 }, { wch: 14 }];
  XLSX.utils.book_append_sheet(wb, wsStockAlerts, 'Stock & Alerts');

  const safeStart = period.startDate || 'start';
  const safeEnd = period.endDate || 'end';
  const fileName = `Agrivedam_Dashboard_${period.range}_${safeStart}_to_${safeEnd}.xlsx`;
  XLSX.writeFile(wb, fileName);

  return { fileName, sheetsCount: 6, totalOrders: orderRows.length };
}
