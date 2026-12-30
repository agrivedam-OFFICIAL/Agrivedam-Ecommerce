const https = require('https');
const http = require('http');
const path = require('path');
const dotenv = require('dotenv');
const Storage = require('./storage');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

function readEnvClean(names = []) {
  for (const name of names) {
    const raw = process.env[name];
    if (raw) {
      const clean = String(raw).replace(/[\r\n]/g, '').trim().replace(/^["']|["']$/g, '');
      if (clean) return clean;
    }
  }
  return '';
}

function normalizeWaDigits(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) return `91${digits.slice(1)}`;
  return digits;
}

function formatDisplayPhone(phone) {
  const digits = normalizeWaDigits(phone);
  if (!digits) return '';
  if (digits.length === 12 && digits.startsWith('91')) {
    return `+91 ${digits.slice(2)}`;
  }
  return `+${digits}`;
}

function formatInr(amount) {
  const n = Number(amount || 0);
  if (!Number.isFinite(n)) return '0';
  return n.toLocaleString('en-IN', {
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

function formatIstDateTime(dateVal) {
  const d = dateVal ? new Date(dateVal) : new Date();
  const dateStr = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d);
  const timeStr = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(d);
  return { dateStr, timeStr, combined: `${dateStr}, ${timeStr}` };
}

function sanitizeTemplateVar(str, maxLen = 900) {
  // Meta WhatsApp template body variables reject raw newlines, tabs, and >4 consecutive spaces
  return String(str ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim()
    .slice(0, maxLen) || '-';
}

function resolveEnvConfig() {
  let authKey = readEnvClean(['MSG91_AUTH_KEY', 'MSG91_WHATSAPP_AUTH_KEY']);
  if (!authKey) {
    dotenv.config({ path: path.join(__dirname, '..', '.env'), override: true });
    authKey = readEnvClean(['MSG91_AUTH_KEY', 'MSG91_WHATSAPP_AUTH_KEY']);
  }
  return {
    authKey,
    senderNumber: normalizeWaDigits(readEnvClean(['MSG91_WHATSAPP_SENDER', 'MSG91_WHATSAPP_INTEGRATED_NUMBER'])),
    receiverNumber: normalizeWaDigits(readEnvClean(['MSG91_WHATSAPP_RECEIVER']) || '919610058300'),
    templateName: readEnvClean(['MSG91_WHATSAPP_TEMPLATE']) || 'agrivedam_admin_new_order',
    templateLanguage: readEnvClean(['MSG91_WHATSAPP_LANGUAGE']) || 'en',
    apiUrl: readEnvClean(['MSG91_WHATSAPP_API_URL']) || 'https://api.msg91.com/api/v5/whatsapp/whatsapp-outbound-message/bulk/',
    siteUrl: (readEnvClean(['ADMIN_SITE_URL', 'NEXT_PUBLIC_SITE_URL']) || 'https://agrivedam.com').replace(/\/+$/, ''),
    webhookSecret: readEnvClean(['MSG91_WHATSAPP_WEBHOOK_SECRET']),
  };
}

function getEffectiveConfigStatus(settings = {}) {
  const env = resolveEnvConfig();
  const sender = normalizeWaDigits(settings.senderNumber || env.senderNumber);
  const receiver = normalizeWaDigits(settings.receiverNumber || env.receiverNumber);
  return {
    authKeySet: Boolean(env.authKey),
    senderSet: Boolean(sender),
    receiverSet: Boolean(receiver),
    templateName: settings.templateName || env.templateName,
    templateLanguage: settings.templateLanguage || env.templateLanguage,
    apiEndpointHost: (() => {
      try { return new URL(env.apiUrl).host; } catch { return ''; }
    })(),
  };
}

function formatAddressLines(customerDetails = {}) {
  const addr = customerDetails?.address || {};
  if (typeof addr === 'string') return addr;
  const line1 = [addr.street, addr.landmark ? `Landmark: ${addr.landmark}` : ''].filter(Boolean).join(', ');
  const line2 = [
    [addr.city, addr.state].filter(Boolean).join(', '),
    addr.pincode ? `– ${addr.pincode}` : '',
  ].filter(Boolean).join(' ');
  return [line1, line2].filter(Boolean).join('\n');
}

function buildOrderMessagePreview(order, siteUrl = 'https://agrivedam.com') {
  const { dateStr, timeStr } = formatIstDateTime(order.createdAt);
  const items = Array.isArray(order.items) ? order.items : [];
  const itemLines = items.map((it, idx) => {
    const qty = Math.max(1, Number(it.quantity) || 1);
    const lineTotal = Number(it.price || 0) * qty;
    const unit = it.unit ? ` (${it.unit})` : '';
    return `${idx + 1}. ${it.name || 'Item'}${unit} × ${qty} — ₹${formatInr(lineTotal)}`;
  }).join('\n');

  const cust = order.customerDetails || {};
  const addressStr = formatAddressLines(cust) || 'Address on record';
  const deliveryStr = Number(order.deliveryCharge || 0) > 0 ? `₹${formatInr(order.deliveryCharge)}` : 'Free';
  const totalDisc = Number(order.discountAmount || 0) + Number(order.comboDiscountAmount || 0);
  const walletUsed = Number(order.walletAmountApplied || 0);
  const methodLabel = order.paymentMethod === 'Online' ? 'Online' : order.paymentMethod === 'Wallet' ? 'Wallet' : 'COD';
  const payStatusLabel =
    order.paymentStatus === 'Completed'
      ? '✅ Paid'
      : order.paymentStatus === 'Failed'
      ? '❌ Failed'
      : order.paymentMethod === 'COD'
      ? '⏳ COD Pending'
      : '⏳ Pending';
  const viewUrl = `${siteUrl}/admin/orders?select=${encodeURIComponent(order.orderNumber || '')}`;

  return [
    '🟢 AGRIVEDAM — NEW ORDER RECEIVED',
    '',
    `Order ID: ${order.orderNumber}`,
    `Date: ${dateStr}`,
    `Time: ${timeStr}`,
    '',
    '🛒 Order Details',
    itemLines || '—',
    '',
    '👤 Customer Details',
    `Name: ${cust.name || 'Customer'}`,
    `Mobile: ${formatDisplayPhone(cust.phone) || cust.phone || '-'}`,
    '',
    '📍 Delivery Address',
    addressStr,
    '',
    '💰 Payment Details',
    `Subtotal: ₹${formatInr(order.subtotal ?? order.totalAmount)}`,
    `Delivery: ${deliveryStr}`,
    `Discount: ₹${formatInr(totalDisc)}`,
    ...(walletUsed > 0 ? [`Wallet Applied: -₹${formatInr(walletUsed)}`] : []),
    `Total Amount: ₹${formatInr(order.totalAmount)}`,
    '',
    `Payment Method: ${methodLabel}`,
    `Payment Status: ${payStatusLabel}`,
    '',
    `📦 Order Status: ${order.currentStatus === 'Order Placed' ? 'New Order' : (order.currentStatus || 'New Order')}`,
    '',
    `[ View Order ]: ${viewUrl}`,
  ].join('\n');
}

function buildMsg91TemplatePayload({ order, receiver, sender, templateName, templateLanguage, siteUrl }) {
  const { combined } = formatIstDateTime(order.createdAt);
  const items = Array.isArray(order.items) ? order.items : [];
  const itemsSummary = items.map((it, idx) => {
    const qty = Math.max(1, Number(it.quantity) || 1);
    const lineTotal = Number(it.price || 0) * qty;
    const unit = it.unit ? ` (${it.unit})` : '';
    return `${idx + 1}. ${it.name || 'Item'}${unit} x ${qty} - Rs.${formatInr(lineTotal)}`;
  }).join(' | ');

  const cust = order.customerDetails || {};
  const addr = formatAddressLines(cust).replace(/\n/g, ', ');
  const methodLabel = order.paymentMethod === 'Online' ? 'Online' : order.paymentMethod === 'Wallet' ? 'Wallet' : 'COD';
  const payStatusLabel =
    order.paymentStatus === 'Completed'
      ? 'Paid'
      : order.paymentStatus === 'Failed'
      ? 'Failed'
      : order.paymentMethod === 'COD'
      ? 'COD (Pending)'
      : 'Pending';

  return {
    integrated_number: sender,
    content_type: 'template',
    payload: {
      messaging_product: 'whatsapp',
      type: 'template',
      template: {
        name: templateName,
        language: {
          code: templateLanguage || 'en',
          policy: 'deterministic',
        },
        to_and_components: [
          {
            to: [receiver],
            components: {
              body_1: { type: 'text', value: sanitizeTemplateVar(order.orderNumber, 60) },
              body_2: { type: 'text', value: sanitizeTemplateVar(combined, 60) },
              body_3: { type: 'text', value: sanitizeTemplateVar(itemsSummary, 900) },
              body_4: { type: 'text', value: sanitizeTemplateVar(cust.name || 'Customer', 120) },
              body_5: { type: 'text', value: sanitizeTemplateVar(formatDisplayPhone(cust.phone) || cust.phone || '-', 40) },
              body_6: { type: 'text', value: sanitizeTemplateVar(addr || 'Address on record', 400) },
              body_7: { type: 'text', value: sanitizeTemplateVar(formatInr(order.totalAmount), 40) },
              body_8: { type: 'text', value: sanitizeTemplateVar(methodLabel, 30) },
              body_9: { type: 'text', value: sanitizeTemplateVar(payStatusLabel, 40) },
              button_1: {
                subtype: 'url',
                type: 'text',
                value: `${encodeURIComponent(order.orderNumber || '')}`,
              },
            },
          },
        ],
      },
    },
    // Metadata stored only locally if needed; stripped before HTTP send
    _previewUrl: `${siteUrl}/admin/orders?select=${encodeURIComponent(order.orderNumber || '')}`,
  };
}

function postJson({ url, headers, body, timeoutMs = 12000 }) {
  return new Promise((resolve) => {
    let parsedUrl;
    try {
      parsedUrl = new URL(url);
    } catch {
      return resolve({ ok: false, status: 0, retryable: false, error: 'Invalid MSG91 WhatsApp API URL.' });
    }

    const payloadStr = JSON.stringify(body);
    const client = parsedUrl.protocol === 'http:' ? http : https;
    const req = client.request(
      parsedUrl,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(payloadStr),
          ...headers,
        },
      },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => { raw += chunk; });
        res.on('end', () => {
          let parsed = null;
          try { parsed = JSON.parse(raw || '{}'); } catch {}
          const status = res.statusCode || 0;
          const isHttpOk = status >= 200 && status < 300;
          const apiHasError = parsed && (
            String(parsed.status || '').toLowerCase() === 'fail' ||
            String(parsed.type || '').toLowerCase() === 'error' ||
            Boolean(parsed.hasError)
          );
          if (isHttpOk && !apiHasError) {
            const msgId = String(
              parsed?.data?.request_id ||
              parsed?.request_id ||
              parsed?.data?.id ||
              parsed?.message_id ||
              parsed?.uuid ||
              ''
            ).trim();
            return resolve({ ok: true, status, messageId: msgId, data: parsed });
          }
          const errMsg =
            parsed?.message ||
            parsed?.errors ||
            parsed?.error ||
            raw?.slice(0, 220) ||
            `MSG91 returned HTTP ${status}`;
          return resolve({
            ok: false,
            status,
            retryable: status === 0 || status === 429 || status >= 500,
            error: typeof errMsg === 'string' ? errMsg : JSON.stringify(errMsg).slice(0, 240),
          });
        });
      }
    );

    req.setTimeout(timeoutMs, () => {
      req.destroy(new Error('MSG91 WhatsApp request timed out'));
    });

    req.on('error', (err) => {
      resolve({ ok: false, status: 0, retryable: true, error: err.message || 'Network error calling MSG91' });
    });

    req.write(payloadStr);
    req.end();
  });
}

function shouldSendOrderNotification(order, settings, { forceResend = false, eventType = 'new_order' } = {}) {
  if (!order) return { send: false, reason: 'Order missing' };
  if (!settings.enabled) return { send: false, reason: 'WhatsApp notifications are disabled in settings.' };

  if (forceResend) return { send: true };

  if (eventType === 'cancellation') {
    if (!settings.cancellationEnabled) return { send: false, reason: 'Cancellation notifications are OFF.' };
    return { send: true };
  }

  if (eventType === 'failed_payment') {
    if (!settings.failedPaymentEnabled) return { send: false, reason: 'Failed payment notifications are OFF.' };
    return { send: true };
  }

  // Strictly block duplicates for already-sent/delivered/read new-order notifications
  const prevStatus = String(order.whatsappNotification?.status || 'Not Sent');
  if (['Sent', 'Delivered', 'Read'].includes(prevStatus)) {
    return { send: false, reason: `Notification already ${prevStatus} for this order (duplicate prevented).` };
  }

  if (!settings.newOrderEnabled) {
    return { send: false, reason: 'New order notifications are disabled in settings.' };
  }

  const method = String(order.paymentMethod || 'COD');
  const payStatus = String(order.paymentStatus || 'Pending');

  // Strict trigger rules: NEVER send for failed or pending online payments
  if (method === 'Online') {
    if (payStatus !== 'Completed') {
      return { send: false, reason: `Online payment is "${payStatus}" (not verified/paid).` };
    }
    if (!settings.onlinePaidEnabled) {
      return { send: false, reason: 'Online paid order notifications are OFF.' };
    }
    return { send: true };
  }

  if (method === 'COD') {
    if (!settings.codOrderEnabled) {
      return { send: false, reason: 'COD order notifications are OFF.' };
    }
    return { send: true };
  }

  // 100% Wallet paid order
  if (payStatus === 'Completed') {
    if (!settings.onlinePaidEnabled) {
      return { send: false, reason: 'Paid order notifications are OFF.' };
    }
    return { send: true };
  }

  return { send: false, reason: `Order payment status "${payStatus}" does not qualify.` };
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

/**
 * Core sender for confirmed admin order WhatsApp notifications (NEVER sends to customers).
 */
async function sendOrderWhatsAppNotification(orderInput, options = {}) {
  const { forceResend = false, eventType = 'new_order' } = options;
  const order = typeof orderInput?.toObject === 'function' ? orderInput.toObject() : orderInput;
  if (!order?.orderNumber) {
    return { success: false, status: 'Failed', reason: 'Invalid order object' };
  }

  const settings = await Storage.getWhatsAppSettings();
  const env = resolveEnvConfig();
  const receiver = normalizeWaDigits(settings.receiverNumber || env.receiverNumber);
  const sender = normalizeWaDigits(settings.senderNumber || env.senderNumber);
  const templateName = settings.templateName || env.templateName;
  const templateLanguage = settings.templateLanguage || env.templateLanguage;
  const preview = buildOrderMessagePreview(order, env.siteUrl);

  const check = shouldSendOrderNotification(order, settings, { forceResend, eventType });
  if (!check.send) {
    const skippedStatus = ['Sent', 'Delivered', 'Read'].includes(order.whatsappNotification?.status)
      ? order.whatsappNotification.status
      : 'Skipped';
    if (!['Sent', 'Delivered', 'Read'].includes(order.whatsappNotification?.status)) {
      await Storage.updateOrderWhatsappStatus(order._id || order.orderNumber, {
        status: 'Skipped',
        recipientNumber: receiver ? formatDisplayPhone(receiver) : '',
        failureReason: check.reason,
        eventType,
      }).catch(() => {});
    }
    return { success: false, status: skippedStatus, skipped: true, reason: check.reason };
  }

  if (!env.authKey || !sender || !receiver) {
    const missing = [
      !env.authKey ? 'MSG91_AUTH_KEY' : '',
      !sender ? 'MSG91_WHATSAPP_SENDER (or Sender Number in settings)' : '',
      !receiver ? 'Receiver Number' : '',
    ].filter(Boolean).join(', ');
    const reason = `Not sent — missing configuration: ${missing}`;
    const attempts = Number(order.whatsappNotification?.attempts || 0) + 1;
    await Storage.updateOrderWhatsappStatus(order._id || order.orderNumber, {
      status: 'Failed',
      recipientNumber: receiver ? formatDisplayPhone(receiver) : '',
      senderNumber: sender ? formatDisplayPhone(sender) : '',
      templateName,
      attempts,
      lastAttemptAt: new Date(),
      failureReason: reason,
      eventType,
    }).catch(() => {});
    await Storage.createWhatsAppLog({
      orderId: String(order._id || ''),
      orderNumber: order.orderNumber,
      eventType: forceResend ? 'manual_resend' : eventType,
      recipientNumber: receiver ? formatDisplayPhone(receiver) : '',
      senderNumber: sender ? formatDisplayPhone(sender) : '',
      templateName,
      status: 'Failed',
      attempts,
      failureReason: reason,
      payloadPreview: preview,
    }).catch(() => {});
    return { success: false, status: 'Failed', reason };
  }

  const maxAttempts = settings.autoRetry ? Math.min(5, Math.max(1, Number(settings.maxRetries) || 3)) : 1;
  const fullPayload = buildMsg91TemplatePayload({
    order,
    receiver,
    sender,
    templateName,
    templateLanguage,
    siteUrl: env.siteUrl,
  });
  const { _previewUrl, ...msg91Body } = fullPayload;

  await Storage.updateOrderWhatsappStatus(order._id || order.orderNumber, {
    status: 'Pending',
    recipientNumber: formatDisplayPhone(receiver),
    senderNumber: formatDisplayPhone(sender),
    templateName,
    lastAttemptAt: new Date(),
    failureReason: '',
    eventType,
  }).catch(() => {});

  const retryDelaysMs = [2000, 6000, 15000, 25000];
  let lastError = '';
  let attemptsDone = 0;

  for (let i = 0; i < maxAttempts; i++) {
    attemptsDone = i + 1;
    const res = await postJson({
      url: env.apiUrl,
      headers: { authkey: env.authKey },
      body: msg91Body,
      timeoutMs: 12000,
    });

    if (res.ok) {
      const now = new Date();
      await Storage.updateOrderWhatsappStatus(order._id || order.orderNumber, {
        status: 'Sent',
        recipientNumber: formatDisplayPhone(receiver),
        senderNumber: formatDisplayPhone(sender),
        templateName,
        messageId: res.messageId || '',
        attempts: attemptsDone,
        lastAttemptAt: now,
        sentAt: now,
        failureReason: '',
        eventType,
      }).catch(() => {});
      await Storage.createWhatsAppLog({
        orderId: String(order._id || ''),
        orderNumber: order.orderNumber,
        eventType: forceResend ? 'manual_resend' : eventType,
        recipientNumber: formatDisplayPhone(receiver),
        senderNumber: formatDisplayPhone(sender),
        templateName,
        messageId: res.messageId || '',
        status: 'Sent',
        attempts: attemptsDone,
        sentAt: now,
        payloadPreview: preview,
      }).catch(() => {});
      return {
        success: true,
        status: 'Sent',
        messageId: res.messageId || '',
        recipientNumber: formatDisplayPhone(receiver),
        attempts: attemptsDone,
      };
    }

    lastError = res.error || 'Unknown MSG91 error';
    if (!res.retryable || i === maxAttempts - 1) break;
    await sleep(retryDelaysMs[i] || 10000);
  }

  const now = new Date();
  await Storage.updateOrderWhatsappStatus(order._id || order.orderNumber, {
    status: 'Failed',
    recipientNumber: formatDisplayPhone(receiver),
    senderNumber: formatDisplayPhone(sender),
    templateName,
    attempts: attemptsDone,
    lastAttemptAt: now,
    failureReason: lastError,
    eventType,
  }).catch(() => {});
  await Storage.createWhatsAppLog({
    orderId: String(order._id || ''),
    orderNumber: order.orderNumber,
    eventType: forceResend ? 'manual_resend' : eventType,
    recipientNumber: formatDisplayPhone(receiver),
    senderNumber: formatDisplayPhone(sender),
    templateName,
    status: 'Failed',
    attempts: attemptsDone,
    failureReason: lastError,
    payloadPreview: preview,
  }).catch(() => {});

  return { success: false, status: 'Failed', reason: lastError, attempts: attemptsDone };
}

/**
 * Fires notification strictly in the background so checkout never waits or fails.
 */
function triggerOrderWhatsAppInBackground(order, options = {}) {
  setImmediate(() => {
    sendOrderWhatsAppNotification(order, options).catch((err) => {
      console.error('[WhatsAppService] Background notify error:', err.message);
    });
  });
}

async function sendTestWhatsAppNotification() {
  const sampleOrder = {
    _id: 'test',
    orderNumber: 'AGR-TEST-0001',
    createdAt: new Date().toISOString(),
    items: [
      { name: 'Test WhatsApp Alert (Agrivedam Admin)', unit: 'Check', quantity: 1, price: 0 },
    ],
    customerDetails: {
      name: 'Admin Test',
      phone: '+919610058300',
      address: { street: 'MSG91 WhatsApp Connectivity Test', city: 'Jaipur', state: 'Rajasthan', pincode: '302001' },
    },
    subtotal: 0,
    deliveryCharge: 0,
    discountAmount: 0,
    totalAmount: 0,
    paymentMethod: 'Online',
    paymentStatus: 'Completed',
    currentStatus: 'New Order',
  };

  const settings = await Storage.getWhatsAppSettings();
  const env = resolveEnvConfig();
  const receiver = normalizeWaDigits(settings.receiverNumber || env.receiverNumber);
  const sender = normalizeWaDigits(settings.senderNumber || env.senderNumber);
  const templateName = settings.templateName || env.templateName;
  const templateLanguage = settings.templateLanguage || env.templateLanguage;
  const preview = buildOrderMessagePreview(sampleOrder, env.siteUrl);

  if (!env.authKey || !sender || !receiver) {
    const missing = [
      !env.authKey ? 'MSG91_AUTH_KEY' : '',
      !sender ? 'Sender Number' : '',
      !receiver ? 'Receiver Number' : '',
    ].filter(Boolean).join(', ');
    const reason = `Cannot send test — missing: ${missing}`;
    await Storage.createWhatsAppLog({
      orderNumber: sampleOrder.orderNumber,
      eventType: 'test',
      recipientNumber: receiver ? formatDisplayPhone(receiver) : '',
      senderNumber: sender ? formatDisplayPhone(sender) : '',
      templateName,
      status: 'Failed',
      attempts: 1,
      failureReason: reason,
      payloadPreview: preview,
    }).catch(() => {});
    return { success: false, status: 'Failed', reason };
  }

  const fullPayload = buildMsg91TemplatePayload({
    order: sampleOrder,
    receiver,
    sender,
    templateName,
    templateLanguage,
    siteUrl: env.siteUrl,
  });
  const { _previewUrl, ...msg91Body } = fullPayload;

  const res = await postJson({
    url: env.apiUrl,
    headers: { authkey: env.authKey },
    body: msg91Body,
    timeoutMs: 12000,
  });

  const now = new Date();
  await Storage.createWhatsAppLog({
    orderNumber: sampleOrder.orderNumber,
    eventType: 'test',
    recipientNumber: formatDisplayPhone(receiver),
    senderNumber: formatDisplayPhone(sender),
    templateName,
    messageId: res.messageId || '',
    status: res.ok ? 'Sent' : 'Failed',
    attempts: 1,
    failureReason: res.ok ? '' : (res.error || 'MSG91 send failed'),
    sentAt: res.ok ? now : null,
    payloadPreview: preview,
  }).catch(() => {});

  return {
    success: res.ok,
    status: res.ok ? 'Sent' : 'Failed',
    messageId: res.messageId || '',
    reason: res.ok ? '' : (res.error || 'MSG91 send failed'),
    recipientNumber: formatDisplayPhone(receiver),
  };
}

function mapWebhookStatus(rawStatus) {
  const s = String(rawStatus || '').trim().toLowerCase();
  if (['read', 'seen'].includes(s)) return 'Read';
  if (['delivered', 'dlvrd'].includes(s)) return 'Delivered';
  if (['sent', 'submitted', 'accepted', 'queued'].includes(s)) return 'Sent';
  if (['failed', 'undelivered', 'rejected', 'error', 'bounced'].includes(s)) return 'Failed';
  return '';
}

module.exports = {
  resolveEnvConfig,
  getEffectiveConfigStatus,
  normalizeWaDigits,
  formatDisplayPhone,
  buildOrderMessagePreview,
  sendOrderWhatsAppNotification,
  triggerOrderWhatsAppInBackground,
  sendTestWhatsAppNotification,
  mapWebhookStatus,
};
