const express = require('express');
const router = express.Router();
const Storage = require('../services/storage');
const { protect, adminOnly, headOnly, requirePermission } = require('../middleware/authMiddleware');
const {
  resolveEnvConfig,
  getEffectiveConfigStatus,
  sendOrderWhatsAppNotification,
  sendTestWhatsAppNotification,
  mapWebhookStatus,
} = require('../services/whatsappService');

// @route GET /api/whatsapp/settings (Admin reads settings & env readiness; never returns secrets)
router.get('/settings', protect, adminOnly, async (req, res) => {
  try {
    const settings = await Storage.getWhatsAppSettings();
    const envStatus = getEffectiveConfigStatus(settings);
    return res.json({ success: true, settings, envStatus });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route PUT /api/whatsapp/settings (Head only — restricts changing receiver number & config)
router.put('/settings', protect, headOnly, async (req, res) => {
  try {
    const updated = await Storage.updateWhatsAppSettings({
      ...req.body,
      updatedBy: req.user?.name || req.user?.email || 'Head Admin',
    });
    const envStatus = getEffectiveConfigStatus(updated);
    await Storage.logAdminActivity({
      actionType: 'SETTINGS_UPDATED',
      module: 'settings',
      outcome: 'Success',
      actorId: String(req.user._id || ''),
      actorName: req.user.name || 'Head Admin',
      actorRole: req.user.role || 'head',
      entityType: 'WhatsAppSettings',
      entityRef: updated.receiverNumber || '',
      summary: `Updated WhatsApp notification settings (enabled: ${updated.enabled}, receiver: ${updated.receiverNumber})`,
    }).catch(() => {});
    return res.json({
      success: true,
      message: 'WhatsApp notification settings saved successfully!',
      settings: updated,
      envStatus,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route GET /api/whatsapp/logs (Admin views notification logs)
router.get('/logs', protect, adminOnly, async (req, res) => {
  try {
    const { status = 'all', orderNumber = '', limit = 100 } = req.query || {};
    const logs = await Storage.getWhatsAppLogs({ status, orderNumber, limit });
    return res.json({ success: true, count: logs.length, logs });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route POST /api/whatsapp/test (Admin sends a test WhatsApp message to configured receiver)
router.post('/test', protect, adminOnly, async (req, res) => {
  try {
    const result = await sendTestWhatsAppNotification();
    if (!result.success) {
      return res.status(400).json({
        success: false,
        message: result.reason || 'Test WhatsApp message failed.',
        result,
      });
    }
    return res.json({
      success: true,
      message: `Test WhatsApp message sent to ${result.recipientNumber}!`,
      result,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route POST /api/whatsapp/resend/:orderId (Manual resend button on order details modal)
router.post('/resend/:orderId', protect, adminOnly, requirePermission('orders', 'edit'), async (req, res) => {
  try {
    const order = await Storage.getOrderByNumber(req.params.orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }
    const result = await sendOrderWhatsAppNotification(order, {
      forceResend: true,
      eventType: 'new_order',
    });
    const refreshedOrder = await Storage.getOrderByNumber(order.orderNumber);
    if (!result.success) {
      return res.status(400).json({
        success: false,
        message: result.reason || 'WhatsApp resend failed.',
        result,
        order: refreshedOrder || order,
      });
    }
    return res.json({
      success: true,
      message: `WhatsApp notification resent to ${result.recipientNumber}!`,
      result,
      order: refreshedOrder || order,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route POST /api/whatsapp/webhook (MSG91 delivery status callback)
router.post('/webhook', async (req, res) => {
  try {
    const env = resolveEnvConfig();
    if (env.webhookSecret) {
      const provided = String(
        req.headers['x-webhook-secret'] ||
        req.headers['x-msg91-secret'] ||
        req.query?.secret ||
        ''
      ).trim();
      if (provided !== env.webhookSecret) {
        return res.status(401).json({ success: false, message: 'Unauthorized webhook request.' });
      }
    }

    const body = req.body || {};
    const events = Array.isArray(body) ? body : Array.isArray(body.events) ? body.events : [body];
    let processed = 0;

    for (const evt of events) {
      const messageId = String(
        evt?.requestId ||
        evt?.request_id ||
        evt?.uuid ||
        evt?.message_id ||
        evt?.messageId ||
        evt?.id ||
        ''
      ).trim();
      const rawStatus = evt?.status || evt?.eventName || evt?.delivery_status || evt?.event || '';
      const mapped = mapWebhookStatus(rawStatus);
      if (!messageId || !mapped) continue;

      const now = new Date();
      const reason = String(evt?.reason || evt?.failure_reason || evt?.error || '').trim();
      const logPatch = {
        status: mapped,
        webhookPayload: evt,
        ...(mapped === 'Delivered' ? { deliveredAt: now } : {}),
        ...(mapped === 'Read' ? { readAt: now } : {}),
        ...(mapped === 'Failed' && reason ? { failureReason: reason } : {}),
      };
      const updatedLog = await Storage.updateWhatsAppLogByMessageId(messageId, logPatch);
      if (updatedLog?.orderNumber) {
        await Storage.updateOrderWhatsappStatus(updatedLog.orderNumber, {
          status: mapped,
          ...(mapped === 'Delivered' ? { deliveredAt: now } : {}),
          ...(mapped === 'Read' ? { readAt: now } : {}),
          ...(mapped === 'Failed' && reason ? { failureReason: reason } : {}),
        }).catch(() => {});
      }
      processed += 1;
    }

    return res.json({ success: true, processed });
  } catch (error) {
    console.error('[WhatsAppWebhook] Error:', error.message);
    return res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
