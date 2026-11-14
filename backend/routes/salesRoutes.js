const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const OrderModel = require('../models/Order');
const AccountTransaction = require('../models/AccountTransaction');
const { protect, adminOnly } = require('../middleware/authMiddleware');
const { getIsConnected } = require('../config/db');

// Helper to format Date to YYYY-MM-DD
function formatDate(date) {
  const d = new Date(date);
  const month = '' + (d.getMonth() + 1);
  const day = '' + d.getDate();
  const year = d.getFullYear();
  return [year, month.padStart(2, '0'), day.padStart(2, '0')].join('-');
}

// Helper to format Date to short label (e.g. "07 Nov")
function formatDayLabel(date) {
  const d = new Date(date);
  return d.toLocaleDateString('en-US', { day: '2-digit', month: 'short' });
}

// Helper to format Month label (e.g. "Nov 2026")
function formatMonthLabel(date) {
  const d = new Date(date);
  return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

// @route GET /api/sales/report (Sales analytics & report)
router.get('/report', protect, adminOnly, async (req, res) => {
  try {
    const { range = 'daily', startDate, endDate, status } = req.query;

    let start = new Date();
    let end = new Date();
    end.setHours(23, 59, 59, 999);

    if (range === 'daily') {
      // Last 7 days by default or today
      start.setDate(start.getDate() - 6);
      start.setHours(0, 0, 0, 0);
    } else if (range === 'monthly') {
      // Last 6 months or current year
      start.setMonth(start.getMonth() - 5);
      start.setDate(1);
      start.setHours(0, 0, 0, 0);
    } else if (range === 'yearly') {
      // Last 3 years
      start.setFullYear(start.getFullYear() - 2);
      start.setMonth(0, 1);
      start.setHours(0, 0, 0, 0);
    } else if (range === 'custom' && startDate && endDate) {
      start = new Date(startDate);
      start.setHours(0, 0, 0, 0);
      end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
    } else {
      // Default fallback
      start.setDate(start.getDate() - 30);
      start.setHours(0, 0, 0, 0);
    }

    // Build Order Query
    const query = {
      createdAt: { $gte: start, $lte: end }
    };
    if (status && status !== 'all') {
      query.currentStatus = status;
    }

    let orders = [];
    if (getIsConnected()) {
      orders = await OrderModel.find(query).sort({ createdAt: -1 });
    }

    // High level metrics
    let totalRevenue = 0;
    let netSales = 0;
    let totalDiscounts = 0;
    let totalDeliveryCharges = 0;
    let completedOrders = 0;
    let pendingOrders = 0;
    let cancelledOrders = 0;
    let totalItemsSold = 0;
    let codRevenue = 0;
    let onlineRevenue = 0;

    const productSalesMap = {};

    orders.forEach((ord) => {
      const total = Number(ord.totalAmount) || 0;
      const sub = Number(ord.subtotal) || 0;
      const disc = Number(ord.discountAmount) || 0;
      const del = Number(ord.deliveryCharge) || 0;

      if (ord.currentStatus !== 'Cancelled') {
        totalRevenue += total;
        netSales += sub;
        totalDiscounts += disc;
        totalDeliveryCharges += del;

        if (ord.paymentMethod === 'COD') {
          codRevenue += total;
        } else {
          onlineRevenue += total;
        }
      }

      if (ord.currentStatus === 'Delivered' || ord.paymentStatus === 'Completed') {
        completedOrders++;
      } else if (ord.currentStatus === 'Cancelled') {
        cancelledOrders++;
      } else {
        pendingOrders++;
      }

      // Products breakdown
      if (Array.isArray(ord.items)) {
        ord.items.forEach((item) => {
          const qty = Number(item.quantity) || 1;
          const itemPrice = Number(item.price) || 0;
          if (ord.currentStatus !== 'Cancelled') {
            totalItemsSold += qty;
          }

          const prodKey = item.productId || item.name;
          if (!productSalesMap[prodKey]) {
            productSalesMap[prodKey] = {
              productId: item.productId,
              name: item.name,
              category: item.category || 'Vedic Staple',
              unitsSold: 0,
              revenue: 0,
              ordersCount: 0
            };
          }
          if (ord.currentStatus !== 'Cancelled') {
            productSalesMap[prodKey].unitsSold += qty;
            productSalesMap[prodKey].revenue += (itemPrice * qty);
            productSalesMap[prodKey].ordersCount += 1;
          }
        });
      }
    });

    const totalOrders = orders.length;
    const avgOrderValue = totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0;

    // Timeline Aggregation for Bar & Line Charts
    let timeline = [];

    if (range === 'daily' || (range === 'custom' && (end - start) <= 35 * 24 * 60 * 60 * 1000)) {
      // Day by Day
      const daysCount = Math.max(1, Math.ceil((end - start) / (1000 * 60 * 60 * 24)));
      const dayMap = {};

      for (let i = 0; i < daysCount; i++) {
        const cur = new Date(start);
        cur.setDate(cur.getDate() + i);
        const key = formatDate(cur);
        dayMap[key] = {
          dateKey: key,
          label: formatDayLabel(cur),
          fullDate: key,
          revenue: 0,
          orders: 0,
          items: 0,
        };
      }

      orders.forEach((ord) => {
        if (ord.currentStatus === 'Cancelled') return;
        const key = formatDate(ord.createdAt);
        if (dayMap[key]) {
          dayMap[key].revenue += Number(ord.totalAmount) || 0;
          dayMap[key].orders += 1;
          if (Array.isArray(ord.items)) {
            dayMap[key].items += ord.items.reduce((s, it) => s + (Number(it.quantity) || 1), 0);
          }
        }
      });

      timeline = Object.values(dayMap).map(d => ({
        ...d,
        avgValue: d.orders > 0 ? Math.round(d.revenue / d.orders) : 0
      }));

    } else if (range === 'monthly' || (range === 'custom' && (end - start) <= 365 * 2 * 24 * 60 * 60 * 1000)) {
      // Month by Month
      const monthMap = {};
      const cur = new Date(start);
      cur.setDate(1);

      while (cur <= end) {
        const key = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}`;
        monthMap[key] = {
          dateKey: key,
          label: formatMonthLabel(cur),
          fullDate: key,
          revenue: 0,
          orders: 0,
          items: 0
        };
        cur.setMonth(cur.getMonth() + 1);
      }

      orders.forEach((ord) => {
        if (ord.currentStatus === 'Cancelled') return;
        const d = new Date(ord.createdAt);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        if (monthMap[key]) {
          monthMap[key].revenue += Number(ord.totalAmount) || 0;
          monthMap[key].orders += 1;
          if (Array.isArray(ord.items)) {
            monthMap[key].items += ord.items.reduce((s, it) => s + (Number(it.quantity) || 1), 0);
          }
        }
      });

      timeline = Object.values(monthMap).map(m => ({
        ...m,
        avgValue: m.orders > 0 ? Math.round(m.revenue / m.orders) : 0
      }));

    } else {
      // Yearly
      const yearMap = {};
      const startYear = start.getFullYear();
      const endYear = end.getFullYear();

      for (let y = startYear; y <= endYear; y++) {
        const key = String(y);
        yearMap[key] = {
          dateKey: key,
          label: key,
          fullDate: key,
          revenue: 0,
          orders: 0,
          items: 0
        };
      }

      orders.forEach((ord) => {
        if (ord.currentStatus === 'Cancelled') return;
        const y = String(new Date(ord.createdAt).getFullYear());
        if (yearMap[y]) {
          yearMap[y].revenue += Number(ord.totalAmount) || 0;
          yearMap[y].orders += 1;
          if (Array.isArray(ord.items)) {
            yearMap[y].items += ord.items.reduce((s, it) => s + (Number(it.quantity) || 1), 0);
          }
        }
      });

      timeline = Object.values(yearMap).map(y => ({
        ...y,
        avgValue: y.orders > 0 ? Math.round(y.revenue / y.orders) : 0
      }));
    }

    const topSellingProducts = Object.values(productSalesMap)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 10);

    // Fetch Accounts Ledger Expenses within period
    let totalExpenses = 0;
    let manualIncome = 0;
    if (getIsConnected()) {
      const transactions = await AccountTransaction.find({
        date: { $gte: start, $lte: end }
      });
      transactions.forEach((t) => {
        if (t.type === 'expense') totalExpenses += Number(t.amount) || 0;
        if (t.type === 'income') manualIncome += Number(t.amount) || 0;
      });
    }

    const netProfit = (totalRevenue + manualIncome) - totalExpenses;

    return res.json({
      success: true,
      filter: {
        range,
        startDate: formatDate(start),
        endDate: formatDate(end),
      },
      summary: {
        totalRevenue,
        netSales,
        totalDiscounts,
        totalDeliveryCharges,
        totalOrders,
        completedOrders,
        pendingOrders,
        cancelledOrders,
        totalItemsSold,
        avgOrderValue,
        codRevenue,
        onlineRevenue,
        totalExpenses,
        manualIncome,
        netProfit,
      },
      timeline,
      topSellingProducts,
      orders
    });
  } catch (error) {
    console.error('Sales report error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route GET /api/sales/transactions (Accounts Ledger)
router.get('/transactions', protect, adminOnly, async (req, res) => {
  try {
    if (!getIsConnected()) {
      return res.json({ success: true, transactions: [] });
    }
    const transactions = await AccountTransaction.find().sort({ date: -1, createdAt: -1 });
    return res.json({ success: true, count: transactions.length, transactions });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route POST /api/sales/transactions (Create transaction)
router.post('/transactions', protect, adminOnly, async (req, res) => {
  try {
    const { title, type, category, amount, date, paymentMode, notes, referenceNo } = req.body;
    if (!title || !amount) {
      return res.status(400).json({ success: false, message: 'Title and amount are required.' });
    }

    const tx = new AccountTransaction({
      title: title.trim(),
      type: type || 'expense',
      category: category || 'Miscellaneous',
      amount: Number(amount),
      date: date ? new Date(date) : new Date(),
      paymentMode: paymentMode || 'UPI',
      notes: notes || '',
      referenceNo: referenceNo || '',
      createdBy: req.user?.name || 'Admin'
    });

    const saved = await tx.save();
    return res.status(201).json({ success: true, message: 'Transaction recorded successfully!', transaction: saved });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route DELETE /api/sales/transactions/:id (Delete transaction)
router.delete('/transactions/:id', protect, adminOnly, async (req, res) => {
  try {
    await AccountTransaction.findByIdAndDelete(req.params.id);
    return res.json({ success: true, message: 'Transaction deleted successfully.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
