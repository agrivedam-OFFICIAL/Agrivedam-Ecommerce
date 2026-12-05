"use client";

import React, { useState } from 'react';
import { BarChart3, TrendingUp, PieChart, Layers, Info } from 'lucide-react';

function formatINR(val) {
  return `₹${Number(val || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

export function SalesPerformanceChart({ data = [] }) {
  const [chartType, setChartType] = useState('bar'); // 'bar' | 'line'
  const [metric, setMetric] = useState('totalSales'); // 'totalSales' | 'netRevenue'
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const hasData = data.length > 0 && data.some((d) => Number(d[metric] || 0) > 0 || Number(d.ordersCount || 0) > 0);
  const maxVal = Math.max(100, ...data.map((d) => Math.max(Number(d.totalSales || 0), Number(d.netRevenue || 0))));

  const svgWidth = Math.max(820, data.length * 48);
  const svgHeight = 250;
  const padLeft = 58;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 34;
  const plotW = svgWidth - padLeft - padRight;
  const plotH = svgHeight - padTop - padBottom;

  const yTicks = [0, 0.25, 0.5, 0.75, 1];

  const getPoint = (idx, val) => {
    const step = data.length > 1 ? plotW / (data.length - 1) : plotW / 2;
    const x = padLeft + (data.length > 1 ? idx * step : plotW / 2);
    const y = padTop + plotH - (Math.max(0, Number(val || 0)) / maxVal) * plotH;
    return { x, y };
  };

  const linePath = data
    .map((d, i) => {
      const pt = getPoint(i, d[metric]);
      return `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
    })
    .join(' ');

  const hoveredItem = hoveredIdx !== null ? data[hoveredIdx] : null;

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex flex-col justify-between">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="font-serif font-bold text-lg text-gray-900 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-agri-green" />
            <span>Sales Performance</span>
          </h3>
          <p className="text-xs text-gray-500 mt-0.5">
            Recognized sales & net revenue progression (excl. GST) across selected reporting period
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-gray-100 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setMetric('totalSales')}
              className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                metric === 'totalSales' ? 'bg-white text-agri-green shadow-sm' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Gross Sales
            </button>
            <button
              type="button"
              onClick={() => setMetric('netRevenue')}
              className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                metric === 'netRevenue' ? 'bg-white text-agri-green shadow-sm' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Net Revenue
            </button>
          </div>

          <div className="inline-flex rounded-xl bg-gray-100 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setChartType('bar')}
              className={`px-2.5 py-1 rounded-lg flex items-center gap-1 transition cursor-pointer ${
                chartType === 'bar' ? 'bg-agri-green text-white shadow-sm' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Bar</span>
            </button>
            <button
              type="button"
              onClick={() => setChartType('line')}
              className={`px-2.5 py-1 rounded-lg flex items-center gap-1 transition cursor-pointer ${
                chartType === 'line' ? 'bg-agri-green text-white shadow-sm' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Line</span>
            </button>
          </div>
        </div>
      </div>

      {/* Hover Tooltip Bar */}
      <div className="min-h-[34px] mb-2 px-3 py-1.5 rounded-xl bg-agri-cream/60 border border-agri-gold/20 flex flex-wrap items-center justify-between gap-2 text-xs">
        {hoveredItem ? (
          <>
            <span className="font-bold text-gray-900">{hoveredItem.label}</span>
            <div className="flex flex-wrap items-center gap-4">
              <span className="text-agri-green font-bold">Sales: {formatINR(hoveredItem.totalSales)}</span>
              <span className="text-emerald-700 font-semibold">Net: {formatINR(hoveredItem.netRevenue)}</span>
              <span className="text-gray-600">Orders: {hoveredItem.ordersCount}</span>
              <span className="text-amber-700">Discounts: {formatINR(hoveredItem.discounts)}</span>
              <span className="text-rose-700">Returns: {formatINR(hoveredItem.returns)}</span>
            </div>
          </>
        ) : (
          <span className="text-gray-500">Hover over any bar or data point to inspect exact revenue, net revenue, discounts, and order count.</span>
        )}
      </div>

      {!hasData ? (
        <div className="h-[220px] flex flex-col items-center justify-center rounded-xl bg-gray-50 border border-dashed border-gray-200 text-center px-4">
          <BarChart3 className="w-9 h-9 text-gray-300 mb-2" />
          <p className="text-sm font-semibold text-gray-600">No recognized sales recorded in this period</p>
          <p className="text-xs text-gray-400 mt-1">Select another week, month, year, or custom date range above to compare trends.</p>
        </div>
      ) : (
        <div className="overflow-x-auto pb-1">
          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            className="w-full min-w-[360px] sm:min-w-[540px] h-[220px] sm:h-[250px] select-none"
          >
            {/* Horizontal grid & Y axis ticks */}
            {yTicks.map((t) => {
              const y = padTop + plotH - t * plotH;
              const val = Math.round(maxVal * t);
              return (
                <g key={t}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={svgWidth - padRight}
                    y2={y}
                    stroke="#E5E7EB"
                    strokeDasharray="3 3"
                  />
                  <text
                    x={padLeft - 8}
                    y={y + 3}
                    textAnchor="end"
                    className="fill-gray-400 text-[10px]"
                  >
                    {val >= 1000 ? `₹${(val / 1000).toFixed(1)}k` : `₹${val}`}
                  </text>
                </g>
              );
            })}

            {chartType === 'bar' ? (
              data.map((d, i) => {
                const slotW = plotW / Math.max(1, data.length);
                const barW = Math.min(26, Math.max(8, slotW * 0.56));
                const x = padLeft + i * slotW + (slotW - barW) / 2;
                const val = Number(d[metric] || 0);
                const barH = Math.max(val > 0 ? 4 : 0, (val / maxVal) * plotH);
                const y = padTop + plotH - barH;
                const isHovered = hoveredIdx === i;
                const showLabel = data.length <= 14 || i % Math.ceil(data.length / 12) === 0 || i === data.length - 1;

                return (
                  <g
                    key={d.key}
                    onMouseEnter={() => setHoveredIdx(i)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={x - 3}
                      y={padTop}
                      width={barW + 6}
                      height={plotH}
                      fill={isHovered ? 'rgba(1, 66, 46, 0.05)' : 'transparent'}
                      rx="4"
                    />
                    <rect
                      x={x}
                      y={y}
                      width={barW}
                      height={barH}
                      rx="5"
                      fill={metric === 'totalSales' ? (isHovered ? '#B8860B' : '#01422e') : (isHovered ? '#059669' : '#0d9488')}
                    />
                    {showLabel && (
                      <text
                        x={x + barW / 2}
                        y={svgHeight - 10}
                        textAnchor="middle"
                        className="fill-gray-500 text-[9.5px]"
                      >
                        {d.label}
                      </text>
                    )}
                  </g>
                );
              })
            ) : (
              <>
                {linePath && (
                  <path
                    d={linePath}
                    fill="none"
                    stroke={metric === 'totalSales' ? '#01422e' : '#0d9488'}
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}
                {data.map((d, i) => {
                  const pt = getPoint(i, d[metric]);
                  const isHovered = hoveredIdx === i;
                  const showLabel = data.length <= 14 || i % Math.ceil(data.length / 12) === 0 || i === data.length - 1;
                  return (
                    <g
                      key={d.key}
                      onMouseEnter={() => setHoveredIdx(i)}
                      onMouseLeave={() => setHoveredIdx(null)}
                      className="cursor-pointer"
                    >
                      <circle cx={pt.x} cy={pt.y} r="14" fill="transparent" />
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isHovered ? 6 : 4}
                        fill={isHovered ? '#B8860B' : '#01422e'}
                        stroke="#FFFFFF"
                        strokeWidth="2"
                      />
                      {showLabel && (
                        <text
                          x={pt.x}
                          y={svgHeight - 10}
                          textAnchor="middle"
                          className="fill-gray-500 text-[9.5px]"
                        >
                          {d.label}
                        </text>
                      )}
                    </g>
                  );
                })}
              </>
            )}
          </svg>
        </div>
      )}
    </div>
  );
}

const CAT_COLORS = ['#01422e', '#B8860B', '#0d9488', '#d97706', '#2563eb', '#7c3aed', '#059669'];

export function CategorySalesChart({ categories = [] }) {
  const hasSales = categories.some((c) => Number(c.totalSales || 0) > 0);
  const maxSales = Math.max(1, ...categories.map((c) => Number(c.totalSales || 0)));

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 sm:p-6 h-full flex flex-col justify-between">
      <div className="mb-4">
        <h3 className="font-serif font-bold text-lg text-gray-900 flex items-center gap-2">
          <Layers className="w-5 h-5 text-agri-gold-dark" />
          <span>Category-wise Sales</span>
        </h3>
        <p className="text-xs text-gray-500 mt-0.5">
          Dynamic store categories ranked by sales excl. GST & % share
        </p>
      </div>

      {!categories.length || !hasSales ? (
        <div className="flex-1 min-h-[210px] flex flex-col items-center justify-center rounded-xl bg-gray-50 border border-dashed border-gray-200 text-center px-4 py-8">
          <Layers className="w-8 h-8 text-gray-300 mb-2" />
          <p className="text-sm font-semibold text-gray-600">No category sales in selected period</p>
          <p className="text-xs text-gray-400 mt-1">All store categories automatically populate here as orders arrive.</p>
        </div>
      ) : (
        <div className="space-y-3.5 max-h-[265px] overflow-y-auto pr-1">
          {categories.map((cat, idx) => {
            const widthPct = Math.max(cat.totalSales > 0 ? 4 : 0, Math.round((Number(cat.totalSales || 0) / maxSales) * 100));
            const color = CAT_COLORS[idx % CAT_COLORS.length];
            return (
              <div key={cat.category} className="group">
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-bold text-gray-800 truncate pr-2">{cat.category}</span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-gray-500">{cat.unitsSold} units</span>
                    <span className="font-bold text-gray-900">{formatINR(cat.totalSales)}</span>
                    <span className="px-1.5 py-0.5 rounded-md bg-gray-100 text-gray-700 font-bold text-[10px]">
                      {cat.percentage}%
                    </span>
                  </div>
                </div>
                <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${widthPct}%`, backgroundColor: color }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

const MODE_COLORS = {
  Online: '#01422e',
  COD: '#B8860B',
  Wallet: '#0d9488',
  UPI: '#047857',
  Card: '#2563eb',
  Other: '#6B7280',
};

export function PaymentModeChart({ paymentBreakdown }) {
  const [hoveredMode, setHoveredMode] = useState(null);
  const slices = paymentBreakdown?.slices || [];
  const totalCollected = Number(paymentBreakdown?.totalCollected || 0);
  const activeSlices = slices.filter((s) => Number(s.collectedAmount || 0) > 0);

  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  let runningOffset = 0;

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 sm:p-6 h-full flex flex-col justify-between">
      <div className="mb-3">
        <h3 className="font-serif font-bold text-lg text-gray-900 flex items-center gap-2">
          <PieChart className="w-5 h-5 text-agri-green" />
          <span>Payment Mode Breakdown</span>
        </h3>
        <p className="text-xs text-gray-500 mt-0.5">
          Actual prepaid receipts + confirmed COD (pending COD & refunds tracked separately)
        </p>
      </div>

      {totalCollected <= 0 ? (
        <div className="flex-1 min-h-[175px] flex flex-col items-center justify-center rounded-xl bg-gray-50 border border-dashed border-gray-200 text-center px-4 py-6">
          <PieChart className="w-8 h-8 text-gray-300 mb-2" />
          <p className="text-sm font-semibold text-gray-600">No confirmed payment collections in period</p>
          {Number(paymentBreakdown?.pendingCodAmount || 0) > 0 && (
            <p className="text-xs text-amber-700 font-semibold mt-1">
              Pending COD Awaiting Delivery: {formatINR(paymentBreakdown.pendingCodAmount)} ({paymentBreakdown.pendingCodCount} orders)
            </p>
          )}
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row items-center gap-5">
          <div className="relative w-36 h-36 shrink-0">
            <svg viewBox="0 0 144 144" className="w-full h-full -rotate-90">
              <circle cx="72" cy="72" r={radius} fill="none" stroke="#F3F4F6" strokeWidth="18" />
              {activeSlices.map((s) => {
                const segLen = (s.collectedAmount / totalCollected) * circumference;
                const dashArray = `${segLen} ${circumference - segLen}`;
                const dashOffset = -runningOffset;
                runningOffset += segLen;
                const isHov = hoveredMode === s.mode;
                return (
                  <circle
                    key={s.mode}
                    cx="72"
                    cy="72"
                    r={radius}
                    fill="none"
                    stroke={MODE_COLORS[s.mode] || '#6B7280'}
                    strokeWidth={isHov ? 22 : 18}
                    strokeDasharray={dashArray}
                    strokeDashoffset={dashOffset}
                    onMouseEnter={() => setHoveredMode(s.mode)}
                    onMouseLeave={() => setHoveredMode(null)}
                    className="cursor-pointer transition-all"
                  />
                );
              })}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-2">
              <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Collected</span>
              <span className="text-sm font-sans font-bold tabular-nums text-gray-900 leading-tight">{formatINR(totalCollected)}</span>
            </div>
          </div>

          <div className="flex-1 w-full space-y-2">
            {slices.map((s) => (
              <div
                key={s.mode}
                onMouseEnter={() => setHoveredMode(s.mode)}
                onMouseLeave={() => setHoveredMode(null)}
                className={`flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs transition ${
                  hoveredMode === s.mode ? 'bg-gray-50' : ''
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: MODE_COLORS[s.mode] || '#6B7280' }}
                  />
                  <span className="font-bold text-gray-800">{s.mode}</span>
                  <span className="text-[11px] text-gray-400">({s.ordersCount})</span>
                </div>
                <div className="text-right">
                  <span className="font-bold text-gray-900">{formatINR(s.collectedAmount)}</span>
                  <span className="ml-1.5 text-[11px] font-semibold text-gray-500">{s.percentage}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Accounting Safeguards Summary */}
      <div className="mt-4 pt-3 border-t border-gray-100 grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
        <div className="p-2 rounded-xl bg-amber-50 border border-amber-100">
          <div className="text-amber-700 font-semibold">Pending COD</div>
          <div className="font-bold text-amber-900 mt-0.5">
            {formatINR(paymentBreakdown?.pendingCodAmount)} ({paymentBreakdown?.pendingCodCount || 0})
          </div>
        </div>
        <div className="p-2 rounded-xl bg-rose-50 border border-rose-100">
          <div className="text-rose-700 font-semibold">Refunds (Sep.)</div>
          <div className="font-bold text-rose-900 mt-0.5">
            {formatINR(paymentBreakdown?.refundsSeparateAmount)} ({paymentBreakdown?.refundsSeparateCount || 0})
          </div>
        </div>
        <div className="p-2 rounded-xl bg-gray-50 border border-gray-200">
          <div className="text-gray-600 font-semibold flex items-center gap-1">
            <span>Failed Excl.</span>
            <Info className="w-3 h-3 text-gray-400" />
          </div>
          <div className="font-bold text-gray-900 mt-0.5">
            {paymentBreakdown?.failedExcludedCount || 0} orders
          </div>
        </div>
      </div>
    </div>
  );
}
