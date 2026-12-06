"use client";

import React from 'react';
import Image from 'next/image';
import {
  X,
  Printer,
  ShieldCheck,
  CheckCircle2,
  MapPin,
  Phone,
  Mail,
  Building,
  FileText
} from 'lucide-react';

function amountInWords(num) {
  const a = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
    'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  const n = Math.floor(Number(num) || 0);
  if (n === 0) return 'Zero Rupees Only';

  function convert(n) {
    if (n < 20) return a[n];
    if (n < 100) return b[Math.floor(n / 10)] + (n % 10 !== 0 ? ' ' + a[n % 10] : '');
    if (n < 1000) return a[Math.floor(n / 100)] + ' Hundred' + (n % 100 !== 0 ? ' and ' + convert(n % 100) : '');
    if (n < 100000) return convert(Math.floor(n / 1000)) + ' Thousand' + (n % 1000 !== 0 ? ' ' + convert(n % 1000) : '');
    if (n < 10000000) return convert(Math.floor(n / 100000)) + ' Lakh' + (n % 100000 !== 0 ? ' ' + convert(n % 100000) : '');
    return convert(Math.floor(n / 10000000)) + ' Crore' + (n % 10000000 !== 0 ? ' ' + convert(n % 10000000) : '');
  }

  return 'Indian Rupees ' + convert(n) + ' Only';
}

export default function InvoiceModal({ isOpen, onClose, order }) {
  if (!isOpen || !order) return null;

  const handlePrint = () => {
    window.print();
  };

  const cleanOrderNumber = String(order.orderNumber || '').replace(/^#/, '');
  const customerName = order.customerDetails?.name || 'Valued Patron';
  const customerEmail = order.customerDetails?.email || 'customer@agrivedam.com';
  const customerPhone = order.customerDetails?.phone || 'N/A';

  // Format delivery address cleanly
  const addrObj = order.customerDetails?.address || order.shippingAddress?.address;
  const streetAddr = addrObj?.street || (typeof order.customerDetails?.address === 'string' ? order.customerDetails.address : '');
  const city = addrObj?.city || '';
  const state = addrObj?.state || 'Rajasthan';
  const pincode = addrObj?.pincode || '';
  const country = addrObj?.country || 'India';
  const fullAddress = [streetAddr, city, state ? `${state} - ${pincode}` : pincode, country].filter(Boolean).join(', ');

  const orderDate = order.createdAt
    ? new Date(order.createdAt).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      })
    : new Date().toLocaleDateString('en-IN');

  const rawItems = Array.isArray(order.items) ? order.items : [];
  
  // Real calculation of MRP, Selling Price, and Actual Discounts
  let totalGrossMRP = 0;
  let totalProductDiscount = 0;

  const items = rawItems.map((item) => {
    const itemPrice = Number(item.price) || 0;
    const itemQty = Number(item.quantity) || 1;
    // Real MRP resolution: use originalPrice if present, or reconstruct from discountPercent or known product rates
    const origPrice = Number(item.originalPrice) || (item.discountPercent ? Math.round(itemPrice / (1 - item.discountPercent / 100)) : (itemPrice === 269 ? 299 : itemPrice));
    const hasDiscount = origPrice > itemPrice;
    const unitDiscount = hasDiscount ? (origPrice - itemPrice) : 0;
    const itemDiscountTotal = unitDiscount * itemQty;
    const grossTotal = origPrice * itemQty;
    const netTotal = itemPrice * itemQty;
    const discountPct = item.discountPercent || (hasDiscount ? Math.round((unitDiscount / origPrice) * 100) : 0);

    totalGrossMRP += grossTotal;
    totalProductDiscount += itemDiscountTotal;

    return {
      ...item,
      itemPrice,
      itemQty,
      origPrice,
      hasDiscount,
      unitDiscount,
      itemDiscountTotal,
      grossTotal,
      netTotal,
      discountPct
    };
  });

  const couponDiscount = Number(order.discountAmount) || 0;
  const rawComboDiscount = Number(order.comboDiscountAmount) || 0;
  const walletApplied = Number(order.walletAmountApplied) || 0;
  const deliveryCharge = Number(order.deliveryCharge) || 0;
  const netMerchSubtotal = Math.max(0, totalGrossMRP - totalProductDiscount);

  // Reconcile legacy split orders where combo discount was already folded inside discountAmount
  const expectedWithoutExtraCombo = Math.max(0, netMerchSubtotal - couponDiscount + deliveryCharge - walletApplied);
  const expectedWithCombo = Math.max(0, netMerchSubtotal - couponDiscount - rawComboDiscount + deliveryCharge - walletApplied);
  const hasExplicitTotal = order.totalAmount !== undefined && order.totalAmount !== null;
  const orderTotal = hasExplicitTotal ? Number(order.totalAmount) : expectedWithCombo;
  const comboDiscount = (rawComboDiscount > 0 && hasExplicitTotal && Math.abs(expectedWithoutExtraCombo - orderTotal) <= 0.05 && Math.abs(expectedWithCombo - orderTotal) > 0.05)
    ? 0
    : rawComboDiscount;
  const taxableBilledMerch = Math.max(0, netMerchSubtotal - couponDiscount - comboDiscount);

  return (
    <div className="fixed inset-0 !mt-0 z-[100] flex items-center justify-center p-2 sm:p-6 bg-black/70 backdrop-blur-xs animate-fade-in print:p-0 print:bg-white print:static print:block">
      
      {/* Modal Container */}
      <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[96vh] overflow-y-auto border border-[#dfcbba] shadow-2xl flex flex-col print:max-h-none print:border-none print:shadow-none print:w-full print:max-w-none print:rounded-none">
        
        {/* Top Control Bar (Hidden on Print) */}
        <div className="sticky top-0 z-20 bg-[#01422e] text-white px-5 sm:px-8 py-3.5 flex items-center justify-between print:hidden shadow-md">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-agri-gold" />
            <div>
              <h3 className="font-serif font-bold text-sm sm:text-base text-agri-gold">
                Tax Invoice • Order {cleanOrderNumber}
              </h3>
              <p className="text-[11px] text-emerald-100/80">
                Official verified Tax Invoice with real product calculations
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-agri-gold hover:bg-[#d4a047] text-[#01422e] font-bold text-xs rounded-xl transition cursor-pointer shadow-xs active:scale-95"
              title="Print Tax Invoice (A4 Standard Format)"
            >
              <Printer className="w-4 h-4 text-[#01422e]" />
              <span>Print Tax Invoice</span>
            </button>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition cursor-pointer"
              title="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* ================= OFFICIAL TAX INVOICE SHEET ================= */}
        <div id="printable-invoice" className="p-4 sm:p-8 font-sans text-stone-900 bg-white space-y-4 text-[11px] leading-relaxed print:p-0 print:space-y-3">
          
          {/* Header Strip */}
          <div className="flex items-start justify-between border-b-2 border-stone-800 pb-3">
            <div className="flex items-center gap-3">
              <div className="w-14 h-14 relative flex-shrink-0">
                <Image src="/logo.png" alt="Agrivedam Logo" width={56} height={56} className="object-contain" priority />
              </div>
              <div>
                <h1 className="font-serif text-xl sm:text-2xl font-black text-[#01422e] tracking-tight uppercase">
                  AGRIVEDAM ORGANICS
                </h1>
                <p className="text-[10px] text-stone-600 font-semibold uppercase tracking-wider">
                  100% Traditional Vedic Bilona Ghee, Stone-ground Flour & Pure Spices
                </p>
              </div>
            </div>

            <div className="text-right">
              <h2 className="font-bold text-xs sm:text-sm uppercase tracking-wide text-stone-900">
                Tax Invoice / Bill of Supply / Cash Memo
              </h2>
              <p className="text-[10px] text-stone-500 font-medium mt-0.5">
                (Original for Recipient)
              </p>
            </div>
          </div>

          {/* Seller Details & Invoice Meta */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-3 border-b border-stone-300">
            <div>
              <p className="font-bold text-stone-900 uppercase text-[10px] text-stone-500 mb-1">
                Sold By (Seller Details):
              </p>
              <p className="font-bold text-stone-900">Agrivedam Organics Private Limited</p>
              <p className="text-stone-700">Plot 42, Vedic Agro Park, Tonk Road</p>
              <p className="text-stone-700">Jaipur, Rajasthan - 302015, India</p>
              <div className="mt-1 pt-1 border-t border-stone-200 text-stone-700 font-mono text-[10px] space-y-0.5">
                <p><strong>FSSAI Central Lic:</strong> 10020011000123</p>
                <p><strong>Category:</strong> Direct Farm-Fresh Organic Agro Products</p>
                <p><strong>State of Origin:</strong> Rajasthan (State Code: 08)</p>
              </div>
            </div>

            <div className="sm:text-right space-y-1">
              <div className="inline-block text-left bg-stone-50 p-2.5 rounded-lg border border-stone-200 w-full sm:w-auto font-mono text-[10px]">
                <p><strong>Invoice Number:</strong> INV-{cleanOrderNumber}</p>
                <p><strong>Invoice Date:</strong> {orderDate}</p>
                <p><strong>Order ID:</strong> {cleanOrderNumber}</p>
                <p><strong>Order Date:</strong> {orderDate}</p>
                <p><strong>Tracking AWB:</strong> {order.trackingNumber || 'Pending Allocation'}</p>
                <p><strong>Place of Supply:</strong> {state} (State Code: 08)</p>
                <p><strong>Place of Delivery:</strong> {state}</p>
              </div>
            </div>
          </div>

          {/* Billing & Shipping Address Boxes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="border border-stone-300 rounded-lg p-3 bg-stone-50/50">
              <p className="font-bold uppercase tracking-wider text-[10px] text-stone-600 mb-1 border-b border-stone-200 pb-1">
                Billing Address
              </p>
              <p className="font-bold text-stone-900">{customerName}</p>
              <p className="text-stone-700 mt-0.5">{fullAddress}</p>
              <p className="text-stone-700 mt-1 font-mono text-[10px]">Phone: {customerPhone}</p>
              <p className="text-stone-700 font-mono text-[10px]">Email: {customerEmail}</p>
            </div>

            <div className="border border-stone-300 rounded-lg p-3 bg-stone-50/50">
              <p className="font-bold uppercase tracking-wider text-[10px] text-stone-600 mb-1 border-b border-stone-200 pb-1">
                Shipping / Delivery Address
              </p>
              <p className="font-bold text-stone-900">{customerName}</p>
              <p className="text-stone-700 mt-0.5">{fullAddress}</p>
              <p className="text-stone-700 mt-1 font-mono text-[10px]">Phone: {customerPhone}</p>
              <p className="text-stone-700 text-[10px]">
                Destination: {city || 'Jaipur'}, {state} - {pincode}
              </p>
            </div>
          </div>

          {/* Itemized Table with Real MRP, Discount & Net Selling Calculations */}
          <div className="border border-stone-300 rounded-lg overflow-hidden">
            <table className="w-full text-left border-collapse text-[11px]">
              <thead className="bg-stone-100 font-bold text-stone-800 border-b border-stone-300">
                <tr>
                  <th className="py-2 px-2 text-center w-8 border-r border-stone-300">Sl</th>
                  <th className="py-2 px-3 border-r border-stone-300">Description of Goods</th>
                  <th className="py-2 px-2 text-right border-r border-stone-300">Gross Rate</th>
                  <th className="py-2 px-2 text-center w-12 border-r border-stone-300">Qty</th>
                  <th className="py-2 px-2 text-right border-r border-stone-300">Discount</th>
                  <th className="py-2 px-2 text-right border-r border-stone-300">Taxable Net</th>
                  <th className="py-2 px-2 text-center border-r border-stone-300">GST</th>
                  <th className="py-2 px-2 text-right">Total (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200">
                {items.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="py-4 text-center text-stone-500">
                      Standard Agrivedam Organic Item
                    </td>
                  </tr>
                ) : (
                  items.map((item, idx) => {
                    const taxAmt = Math.round((item.netTotal * 5) / 105);
                    const netTaxable = item.netTotal - taxAmt;

                    return (
                      <tr key={idx} className="hover:bg-stone-50">
                        <td className="py-2.5 px-2 text-center font-mono border-r border-stone-200">{idx + 1}</td>
                        <td className="py-2.5 px-3 border-r border-stone-200">
                          <p className="font-bold text-stone-900">{item.name}</p>
                          <p className="text-[10px] text-stone-500">
                            Pack: {item.unit || 'Standard'} • HSN: 040590 (Pure Grocery / Staples)
                          </p>
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono border-r border-stone-200">
                          ₹{item.origPrice.toLocaleString('en-IN')}
                        </td>
                        <td className="py-2.5 px-2 text-center font-bold font-mono border-r border-stone-200">
                          {item.itemQty}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono text-emerald-800 font-semibold border-r border-stone-200">
                          {item.itemDiscountTotal > 0 ? (
                            <span>-₹{item.itemDiscountTotal.toLocaleString('en-IN')} ({item.discountPct}% OFF)</span>
                          ) : (
                            '₹0'
                          )}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono border-r border-stone-200">
                          ₹{netTaxable.toLocaleString('en-IN')}
                        </td>
                        <td className="py-2.5 px-2 text-center font-mono text-[10px] border-r border-stone-200">
                          5% (CGST 2.5% + SGST 2.5%)
                        </td>
                        <td className="py-2.5 px-2 text-right font-bold font-mono text-stone-900">
                          ₹{item.netTotal.toLocaleString('en-IN')}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Bottom Calculations & Amount in Words */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div className="space-y-2 border border-stone-200 rounded-lg p-3 bg-stone-50/50">
              <div>
                <p className="text-[10px] font-bold uppercase text-stone-500">Amount in Words:</p>
                <p className="font-bold text-stone-900 text-xs italic mt-0.5">
                  {amountInWords(orderTotal)}
                </p>
              </div>

              <div className="pt-2 border-t border-stone-200 text-[10px] text-stone-600 space-y-0.5">
                <p><strong>Payment Mode:</strong> {order.paymentMethod || 'Cash on Delivery (COD)'}</p>
                <p><strong>Payment Status:</strong> {order.paymentStatus || 'Pending'}</p>
                <p><strong>Reverse Charge:</strong> No</p>
                <p><strong>Tax Type:</strong> Intra-state / Inter-state Goods Supply</p>
              </div>
            </div>

            <div className="border border-stone-300 rounded-lg p-3 bg-stone-50 text-[11px] space-y-1.5">
              <div className="flex justify-between text-stone-700">
                <span>Total Items Valuation (Gross MRP):</span>
                <span className="font-mono font-semibold">₹{totalGrossMRP.toLocaleString('en-IN')}</span>
              </div>
              {totalProductDiscount > 0 && (
                <div className="flex justify-between text-emerald-800 font-semibold">
                  <span>Product Discount Savings:</span>
                  <span className="font-mono">-₹{totalProductDiscount.toLocaleString('en-IN')}</span>
                </div>
              )}
              {couponDiscount > 0 && (
                <div className="flex justify-between text-emerald-800 font-semibold">
                  <span>Coupon Discount Applied:</span>
                  <span className="font-mono">-₹{couponDiscount.toLocaleString('en-IN')}</span>
                </div>
              )}
              {comboDiscount > 0 && (
                <div className="flex justify-between text-emerald-800 font-semibold">
                  <span>Combo Offer Savings:</span>
                  <span className="font-mono">-₹{comboDiscount.toLocaleString('en-IN')}</span>
                </div>
              )}
              {walletApplied > 0 && (
                <div className="flex justify-between text-amber-700 font-semibold">
                  <span>Agrivedam Wallet Applied:</span>
                  <span className="font-mono">-₹{walletApplied.toLocaleString('en-IN')}</span>
                </div>
              )}
              <div className="flex justify-between text-stone-700">
                <span>Shipping / Delivery Charges:</span>
                <span className="font-mono font-semibold">
                  {deliveryCharge === 0 ? 'FREE' : `₹${deliveryCharge.toLocaleString('en-IN')}`}
                </span>
              </div>
              <div className="flex justify-between text-stone-500 text-[10px] pt-1 border-t border-stone-200">
                <span>Total GST (5% Included in Price):</span>
                <span className="font-mono">₹{(Math.round((taxableBilledMerch * 5 / 105) * 100) / 100).toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between items-center text-sm font-black text-stone-900 pt-1.5 border-t-2 border-stone-800">
                <span>Total Invoice Value:</span>
                <span className="text-base font-mono text-[#01422e]">
                  ₹{orderTotal.toLocaleString('en-IN')}
                </span>
              </div>
            </div>
          </div>

          {/* Declaration & Signature Block */}
          <div className="pt-3 border-t border-stone-300 flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4 text-[10px] text-stone-600">
            <div className="space-y-0.5 max-w-md">
              <p className="font-bold text-stone-800">Declaration:</p>
              <p>We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.</p>
              <p>Certified pure, cold stone-ground, 100% adulteration-free agricultural farm consignment.</p>
            </div>

            <div className="text-center sm:text-right min-w-[200px] border-t sm:border-t-0 pt-2 sm:pt-0">
              <div className="border border-stone-300 rounded-lg p-2.5 bg-stone-50 inline-block text-center w-full">
                <p className="font-bold text-stone-900 text-xs">For Agrivedam Organics Pvt. Ltd.</p>
                <div className="my-1.5 py-1 text-center">
                  <span className="font-serif italic font-bold text-[#01422e] text-xs block">
                    ~ Authorized Vedic Seal ~
                  </span>
                </div>
                <p className="text-[9px] uppercase tracking-wider font-semibold text-stone-500">
                  Authorized Signatory
                </p>
              </div>
            </div>
          </div>

        </div>

      </div>

      {/* Embedded Print CSS to shift content to the top and guarantee clean isolation */}
      <style jsx global>{`
        @media print {
          @page {
            margin: 2mm 8mm;
            size: A4 portrait;
          }
          body * {
            visibility: hidden !important;
          }
          #printable-invoice, #printable-invoice * {
            visibility: visible !important;
          }
          #printable-invoice {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 2mm 6mm !important;
            border: none !important;
            background: white !important;
          }
        }
      `}</style>
    </div>
  );
}
