const express = require('express');
const router = express.Router();
const Storage = require('../services/storage');
const { protect, adminOnly, headOnly, requireModule } = require('../middleware/authMiddleware');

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

    if (!items || !items.length || !customerDetails || !totalAmount) {
      return res.status(400).json({ success: false, message: 'Invalid order parameters.' });
    }

    // If multiple items are in cart, create distinct orders so each item receives its own unique Order ID & Consignment
    if (items.length > 1) {
      const createdOrders = [];
      const totalCartSubtotal = items.reduce((acc, it) => acc + ((Number(it.price) || 0) * (Number(it.quantity) || 1)), 0);

      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        const itemSubtotal = (Number(item.price) || 0) * (Number(item.quantity) || 1);
        const itemDiscount = totalCartSubtotal > 0
          ? Math.round((itemSubtotal / totalCartSubtotal) * Number(discountAmount || 0))
          : 0;
        const itemDelivery = i === 0 ? Number(deliveryCharge || 0) : 0;
        const itemTotal = Math.max(0, itemSubtotal - itemDiscount) + itemDelivery;

        const singleOrderData = {
          user: req.user._id,
          customerDetails,
          items: [item],
          subtotal: itemSubtotal,
          discountAmount: itemDiscount,
          deliveryCharge: itemDelivery,
          couponCode: couponCode || '',
          totalAmount: itemTotal,
          paymentMethod: paymentMethod || 'COD',
          paymentStatus: paymentStatus || (paymentMethod === 'COD' ? 'Pending' : 'Completed'),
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
      couponCode: couponCode || '',
      totalAmount,
      paymentMethod: paymentMethod || 'COD',
      paymentStatus: paymentStatus || (paymentMethod === 'COD' ? 'Pending' : 'Completed'),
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

// @route POST /api/orders/razorpay/create-order (Razorpay Gateway Setup)
router.post('/razorpay/create-order', protect, async (req, res) => {
  try {
    const { amount, currency = 'INR', receipt } = req.body;
    if (!amount) {
      return res.status(400).json({ success: false, message: 'Amount is required' });
    }

    // Check if live Razorpay credentials exist in environment
    if (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) {
      const Razorpay = require('razorpay');
      const instance = new Razorpay({
        key_id: process.env.RAZORPAY_KEY_ID,
        key_secret: process.env.RAZORPAY_KEY_SECRET,
      });

      const options = {
        amount: Math.round(Number(amount) * 100), // in paise
        currency,
        receipt: receipt || `rcpt_${Date.now()}`
      };

      const order = await instance.orders.create(options);
      return res.json({
        success: true,
        order,
        keyId: process.env.RAZORPAY_KEY_ID,
        isSimulated: false
      });
    }

    // Seamless Simulation Mode (Ready for Razorpay key insertion)
    return res.json({
      success: true,
      order: {
        id: `order_sim_${Date.now()}`,
        amount: Math.round(Number(amount) * 100),
        currency,
        status: 'created'
      },
      keyId: 'rzp_test_simulated',
      isSimulated: true
    });
  } catch (error) {
    console.error('Razorpay order creation error:', error);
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
