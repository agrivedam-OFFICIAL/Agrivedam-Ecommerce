import * as XLSX from 'xlsx';

function fmtIST(val) {
  if (!val) return '-';
  try {
    return new Date(val).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
  } catch {
    return String(val);
  }
}

/**
 * Exports Returns & Refunds filtered dataset to a 3-sheet Excel workbook (.xlsx)
 * matching Module 04 Specification (Page 5/5).
 */
export function exportReturnsWorkbook({ returns = [], summary = {}, reports = {}, period = {}, canViewPii = false }) {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Item-Level Return Register
  const itemRows = [];
  returns.forEach((ret) => {
    const items = Array.isArray(ret.items) && ret.items.length > 0 ? ret.items : [{}];
    items.forEach((it) => {
      const row = {
        'Return ID': ret.returnNumber,
        'Case Type': ret.caseType === 'rto' ? 'RTO' : ret.caseType === 'cancellation' ? 'Cancellation' : 'Customer Return',
        'Order ID': ret.orderNumber,
        'Invoice #': ret.invoiceNumber || ret.orderNumber,
        'SKU': it.sku || '-',
        'Product & Variant': `${it.name || '-'}${it.variant ? ` (${it.variant})` : ''}`,
        'Batch': it.batchNumber || '-',
        'Category': it.category || '-',
        'Quantity': Number(it.returnQuantity || 0),
        'Reason Category': ret.reasonCategory,
        'Reason Notes': ret.reasonNotes || '-',
        'Request Date (IST)': fmtIST(ret.createdAt),
        'Return Status': ret.status,
        'Pickup AWB': ret.noPickupRequired ? 'NO-PICKUP WAIVED' : (ret.pickup?.awb || '-'),
        'Inspection Result': ret.inspection?.status || 'not_started',
        'Inventory Disposition': it.disposition || 'quarantined',
        'Refund Method': ret.refund?.method || 'none',
        'Refund Status': ret.refund?.status || 'not_applicable',
        'Item Eligible Refund (INR)': Number(it.eligibleRefundAmount || 0),
        'Total Settled Refund (INR)': Number(ret.refund?.approvedAmount || ret.refund?.calculatedAmount || 0),
        'Refund / Gateway ID': ret.refund?.gatewayRefundId || '-',
        'Credit Note #': ret.creditNote?.number || '-',
        'Replacement Order #': ret.replacement?.orderNumber || '-',
        'Assigned Manager': ret.assignedManager?.name || ret.decision?.decidedBy || 'Unassigned',
        'Closure Date (IST)': ret.closedAt ? fmtIST(ret.closedAt) : '-',
      };
      if (canViewPii) {
        row['Customer Name'] = ret.customerName || '-';
        row['Customer Email'] = ret.customerEmail || '-';
        row['Customer Phone'] = ret.customerPhone || '-';
      }
      itemRows.push(row);
    });
  });

  const wsRegister = XLSX.utils.json_to_sheet(itemRows.length > 0 ? itemRows : [{ Info: 'No matching return records for selected filters' }]);
  wsRegister['!cols'] = Array(28).fill({ wch: 18 });
  XLSX.utils.book_append_sheet(wb, wsRegister, 'Return Register Item-Level');

  // Sheet 2: Refund Reconciliation Summary
  const recon = reports?.refundReconciliation || {};
  const reconRows = [
    { Metric: 'Report Period', Value: period?.label || 'All Dates' },
    { Metric: 'Export Timestamp (IST)', Value: fmtIST(new Date()) },
    { Metric: 'Total Matching Cases', Value: Number(summary?.totalCases ?? returns.length) },
    { Metric: 'Customer Returns Count', Value: Number(summary?.customerReturnsCount ?? 0) },
    { Metric: 'RTO Cases Count', Value: Number(summary?.rtoCount ?? 0) },
    { Metric: 'Cancelled Orders Count (Period)', Value: Number(summary?.cancellationsCount ?? 0) },
    { Metric: 'Customer Return Rate (%)', Value: Number(summary?.returnRatePct ?? 0) },
    { Metric: 'Total Processed Refunds (INR)', Value: Number(summary?.totalRefundAmount ?? 0) },
    { Metric: 'Pending / Failed Refunds (INR)', Value: Number(summary?.pendingRefundAmount ?? 0) },
    { Metric: 'Prepaid Original Payment Refunds (INR)', Value: Number(recon.originalPaymentProcessed ?? 0) },
    { Metric: 'Customer-Selected Wallet Credits (INR)', Value: Number(recon.walletCreditProcessed ?? 0) },
    { Metric: 'COD Verified Payouts (INR)', Value: Number(recon.codPayoutProcessed ?? 0) },
    { Metric: 'Replacement Consignments Issued', Value: Number(summary?.replacementCount ?? 0) },
    { Metric: 'Credit Notes Issued Count', Value: Number(recon.creditNotesIssued ?? 0) },
    { Metric: 'Credit Notes Total Value (INR)', Value: Number(recon.creditNotesTotal ?? 0) },
  ];
  const wsRecon = XLSX.utils.json_to_sheet(reconRows);
  wsRecon['!cols'] = [{ wch: 38 }, { wch: 24 }];
  XLSX.utils.book_append_sheet(wb, wsRecon, 'Refund Reconciliation Summary');

  // Sheet 3: Management Breakdowns
  const mgmtRows = [
    ...(reports?.byReason || []).map((r) => ({ Section: 'By Reason', Key: r.reason, CountOrQty: r.count, Extra: '' })),
    ...(reports?.byCategory || []).map((c) => ({ Section: 'By Category', Key: c.category, CountOrQty: c.qty, Extra: 'units' })),
    ...(reports?.byProduct || []).map((p) => ({ Section: 'Product Return Rate', Key: p.name, CountOrQty: p.returnedQty, Extra: `Sold: ${p.soldQty} | Rate: ${p.returnRatePct}%` })),
    ...(reports?.byManager || []).map((m) => ({ Section: 'Manager Decisions', Key: m.manager, CountOrQty: m.total, Extra: `Approved: ${m.approved}, Rejected: ${m.rejected}, Refunds: ₹${m.refundTotal}` })),
  ];
  const wsMgmt = XLSX.utils.json_to_sheet(mgmtRows.length > 0 ? mgmtRows : [{ Info: 'No report breakdown available' }]);
  wsMgmt['!cols'] = [{ wch: 22 }, { wch: 28 }, { wch: 16 }, { wch: 42 }];
  XLSX.utils.book_append_sheet(wb, wsMgmt, 'Management Reports');

  const safeDate = new Date().toISOString().slice(0, 10);
  const fileName = `Agrivedam_Returns_Refunds_${period?.range || 'report'}_${safeDate}.xlsx`;
  XLSX.writeFile(wb, fileName);
  return fileName;
}
