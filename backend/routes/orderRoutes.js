const express = require('express');
const router = express.Router();
const Storage = require('../services/storage');
const { protect, adminOnly, headOnly, requireModule } = require('../middleware/authMiddleware');
const { createRazorpayOrder, verifyRazorpaySignature } = require('../services/razorpayService');

// @route POST /api/orders (Create order)
router.post('/', protect, async (req, res) => {
  try {
    const {
      items,
      customerDetails,
      totalAmount,
      subtotal,
      discountAmount,
      deliveryCharge,
      couponCode,
      paymentMethod,
      paymentStatus,
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature
    } = req.body;

    if (!items || !items.length || !customerDetails || totalAmount === undefined || totalAmount === null) {
      return res.status(400).json({ success: false, message: 'Invalid order parameters.' });
    }

    // Server-side safeguard: Online orders with payable balance must carry a verified Razorpay signature
    const resolvedMethod = paymentMethod || 'COD';
    if (resolvedMethod === 'Online' && Number(totalAmount) > 0) {
      const sigCheck = verifyRazorpaySignature({
        razorpay_order_id: razorpayOrderId,
        razorpay_payment_id: razorpayPaymentId,
        razorpay_signature: razorpaySignature
      });
      if (!sigCheck.body.verified) {
        return res.status(400).json({
          success: false,
          message: sigCheck.body.message || 'Online payment signature verification required.'
        });
      }
    }

    // If multiple items are in cart, create distinct orders with exact 1-paise integer remainder distribution
    if (items.length > 1) {
      const toPaise = (v) => Math.max(0, Math.round((Number(v || 0) + Number.EPSILON) * 100));
      const fromPaise = (p) => Math.round(p) / 100;

      const createdOrders = [];
      const itemSubtotalsPaise = items.map((it) => toPaise(it.price) * Math.max(1, Number(it.quantity) || 1));
      const totalCartSubtotalPaise = itemSubtotalsPaise.reduce((acc, p) => acc + p, 0);

      let remainingDiscountPaise = Math.min(totalCartSubtotalPaise, toPaise(discountAmount));
      const totalDeliveryPaise = toPaise(deliveryCharge);
      const totalPayableGrossPaise = Math.max(0, totalCartSubtotalPaise - remainingDiscountPaise) + totalDeliveryPaise;
      let remainingWalletPaise = Math.min(totalPayableGrossPaise, toPaise(req.body.walletAmountApplied));

      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        const isLast = i === items.length - 1;
        const itemSubPaise = itemSubtotalsPaise[i];

        const itemDiscPaise = isLast
          ? remainingDiscountPaise
          : (totalCartSubtotalPaise > 0
            ? Math.min(remainingDiscountPaise, Math.round((itemSubPaise / totalCartSubtotalPaise) * toPaise(discountAmount)))
            : 0);
        remainingDiscountPaise = Math.max(0, remainingDiscountPaise - itemDiscPaise);

        const itemDelPaise = i === 0 ? totalDeliveryPaise : 0;
        const itemNetBeforeWalletPaise = Math.max(0, itemSubPaise - itemDiscPaise) + itemDelPaise;

        const itemWalletPaise = isLast
          ? Math.min(itemNetBeforeWalletPaise, remainingWalletPaise)
          : Math.min(itemNetBeforeWalletPaise, remainingWalletPaise);
        remainingWalletPaise = Math.max(0, remainingWalletPaise - itemWalletPaise);

        const itemTotalPaise = Math.max(0, itemNetBeforeWalletPaise - itemWalletPaise);

        const singleOrderData = {
          user: req.user._id,
          customerDetails,
          items: [item],
          subtotal: fromPaise(itemSubPaise),
          discountAmount: fromPaise(itemDiscPaise),
          deliveryCharge: fromPaise(itemDelPaise),
          walletAmountApplied: fromPaise(itemWalletPaise),
          couponCode: couponCode || '',
          totalAmount: fromPaise(itemTotalPaise),
          paymentMethod: resolvedMethod,
          paymentStatus: paymentStatus || (resolvedMethod === 'COD' ? 'Pending' : 'Completed'),
          razorpayOrderId: razorpayOrderId || '',
          razorpayPaymentId: razorpayPaymentId || '',
          razorpaySignature: razorpaySignature || '',
        };

        const singleOrder = await Storage.createOrder(singleOrderData);
        createdOrders.push(singleOrder);
      }

      return res.status(201).json({
        success: true,
        message: `${createdOrders.length} item orders placed successfully with unique consignment IDs!`,
        order: createdOrders[0],
        orders: createdOrders
      });
    }

    const orderData = {
      user: req.user._id,
      customerDetails,
      items,
      subtotal: subtotal || totalAmount,
      discountAmount: Number(discountAmount) || 0,
      deliveryCharge: Number(deliveryCharge) || 0,
      walletAmountApplied: Number(req.body.walletAmountApplied) || 0,
      couponCode: couponCode || '',
      totalAmount,
      paymentMethod: resolvedMethod,
      paymentStatus: paymentStatus || (resolvedMethod === 'COD' ? 'Pending' : 'Completed'),
      razorpayOrderId: razorpayOrderId || '',
      razorpayPaymentId: razorpayPaymentId || '',
      razorpaySignature: razorpaySignature || '',
    };

    const newOrder = await Storage.createOrder(orderData);
    return res.status(201).json({
      success: true,
      message: 'Order placed successfully! Consignment initiated.',
      order: newOrder
    });
  } catch (error) {
    console.error('Order creation error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route POST /api/orders/razorpay/create-order (Create Razorpay order; expects amount in paise >= 100)
router.post('/razorpay/create-order', protect, async (req, res) => {
  try {
    const { amount, currency = 'INR', receipt } = req.body;
    const result = await createRazorpayOrder({ amount, currency, receipt });
    return res.status(result.status).json(result.body);
  } catch (error) {
    console.error('Razorpay order creation error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route POST /api/orders/razorpay/verify-payment (Verify Razorpay payment HMAC-SHA256 signature)
router.post('/razorpay/verify-payment', protect, async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
    const result = verifyRazorpaySignature({ razorpay_order_id, razorpay_payment_id, razorpay_signature });
    return res.status(result.status).json(result.body);
  } catch (error) {
    console.error('Razorpay payment verification error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route GET /api/orders (Get orders: admin sees all, user sees own)
router.get('/', protect, async (req, res) => {
  try {
    let orders;
    if (req.user.role === 'admin') {
      orders = await Storage.getOrders();
    } else {
      orders = await Storage.getOrders({
        userId: req.user._id,
        userEmail: req.user.email,
        userPhone: req.user.phone
      });
    }
    return res.json({ success: true, count: orders.length, orders });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route GET /api/orders/track/:orderNumber (Live order tracking by Order # or Tracking #)
router.get('/track/:orderNumber', async (req, res) => {
  try {
    const order = await Storage.getOrderByNumber(req.params.orderNumber);
    if (!order) {
      return res.status(404).json({ success: false, message: 'No order found with provided Order ID / Tracking Number.' });
    }
    return res.json({ success: true, order });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route PUT /api/orders/:id/tracking (Admin manual tracking, cancellation & return/refund update)
router.put('/:id/tracking', protect, adminOnly, requireModule('orders'), async (req, res) => {
  try {
    const {
      status,
      location,
      note,
      courierPartner,
      estimatedDelivery,
      paymentStatus,
      trackingNumber,
      cancellationReason,
      initiatorType,
      refundStatus,
      refundMethod,
      refundAmount,
      refundReference,
      returnStatus,
      returnAmount,
      returnReason
    } = req.body;
    if (!status) {
      return res.status(400).json({ success: false, message: 'Status is required to update tracking.' });
    }

    const updatedOrder = await Storage.updateOrderTracking(req.params.id, {
      status,
      location: location || 'Agrivedam Fulfillment Hub',
      note: note || `Package status updated to ${status}.`,
      courierPartner,
      estimatedDelivery,
      paymentStatus,
      trackingNumber,
      cancellationReason,
      initiatorType,
      refundStatus,
      refundMethod,
      refundAmount,
      refundReference,
      returnStatus,
      returnAmount,
      returnReason,
      actorId: String(req.user._id || ''),
      actorName: req.user.name || 'Admin',
      actorRole: req.user.role || 'admin',
      updatedBy: req.user.name || 'Admin'
    });

    if (!updatedOrder) {
      return res.status(404).json({ success: false, message: 'Order not found for tracking update.' });
    }

    return res.json({
      success: true,
      message: `Tracking manually updated to "${status}" successfully!`,
      order: updatedOrder
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route DELETE /api/orders/:id (Head only permanent delete order)
router.delete('/:id', protect, headOnly, async (req, res) => {
  try {
    const deleted = await Storage.deleteOrder(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Order not found for deletion.' });
    }
    await Storage.logAdminActivity({
      actionType: 'ORDER_DELETED',
      actorId: String(req.user._id || ''),
      actorName: req.user.name || 'Admin',
      actorRole: req.user.role || 'admin',
      entityType: 'Order',
      entityId: String(req.params.id),
      entityRef: String(req.params.id),
      summary: `Deleted order record ${req.params.id}`
    });
    return res.json({
      success: true,
      message: 'Order consignment permanently deleted successfully.'
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
