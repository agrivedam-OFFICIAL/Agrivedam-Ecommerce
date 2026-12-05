const crypto = require('crypto');
const Razorpay = require('razorpay');

function getRazorpayCredentials() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  return { keyId, keySecret };
}

/**
 * Create a Razorpay order via Razorpay Orders API.
 * Expects `amount` in paise (minimum 100 paise = ₹1).
 */
async function createRazorpayOrder({ amount, currency = 'INR', receipt, notes } = {}) {
  const numericAmount = Number(amount);
  if (!Number.isFinite(numericAmount) || numericAmount < 100) {
    return {
      status: 400,
      body: {
        success: false,
        message: 'Invalid amount: must be a numeric value of at least 100 paise (₹1).'
      }
    };
  }

  const { keyId, keySecret } = getRazorpayCredentials();
  if (!keyId || !keySecret) {
    return {
      status: 502,
      body: {
        success: false,
        message: 'Razorpay authentication credentials are not configured on the server.'
      }
    };
  }

  try {
    const instance = new Razorpay({
      key_id: keyId,
      key_secret: keySecret
    });

    const sanitizedNotes = {};
    if (notes && typeof notes === 'object' && !Array.isArray(notes)) {
      Object.entries(notes).slice(0, 15).forEach(([k, v]) => {
        if (k && v !== undefined && v !== null) {
          sanitizedNotes[String(k).slice(0, 40)] = String(v).slice(0, 250);
        }
      });
    }

    const options = {
      amount: Math.round(numericAmount),
      currency: String(currency || 'INR').toUpperCase(),
      receipt: receipt ? String(receipt).slice(0, 40) : `rcpt_${Date.now()}`,
      ...(Object.keys(sanitizedNotes).length > 0 ? { notes: sanitizedNotes } : {})
    };

    const order = await instance.orders.create(options);
    return {
      status: 200,
      body: {
        success: true,
        order_id: order.id,
        amount: order.amount,
        currency: order.currency,
        order,
        keyId
      }
    };
  } catch (error) {
    const sdkStatus = error?.statusCode || error?.response?.status;
    if (sdkStatus === 401) {
      return {
        status: 502,
        body: {
          success: false,
          message:
            'Razorpay API authentication failed (invalid or expired Test/Live Key ID or Secret in backend/.env). Update RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET from your Razorpay Dashboard and restart backend.'
        }
      };
    }
    return {
      status: 500,
      body: {
        success: false,
        message: error?.error?.description || error?.message || 'Failed to create Razorpay order.'
      }
    };
  }
}

/**
 * Verify Razorpay Checkout payment signature using HMAC-SHA256.
 * Algorithm: HMAC-SHA256(razorpay_order_id + "|" + razorpay_payment_id, RAZORPAY_KEY_SECRET)
 */
function verifyRazorpaySignature({ razorpay_order_id, razorpay_payment_id, razorpay_signature } = {}) {
  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return {
      status: 400,
      body: {
        success: false,
        verified: false,
        message: 'Missing required fields: razorpay_order_id, razorpay_payment_id, and razorpay_signature are required.'
      }
    };
  }

  const { keySecret } = getRazorpayCredentials();
  if (!keySecret) {
    return {
      status: 502,
      body: {
        success: false,
        verified: false,
        message: 'Razorpay key secret is not configured on the server.'
      }
    };
  }

  const expectedSignature = crypto
    .createHmac('sha256', keySecret)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');

  const expectedBuf = Buffer.from(expectedSignature, 'utf8');
  const receivedBuf = Buffer.from(String(razorpay_signature), 'utf8');

  const isMatch =
    expectedBuf.length === receivedBuf.length &&
    crypto.timingSafeEqual(expectedBuf, receivedBuf);

  if (!isMatch) {
    return {
      status: 400,
      body: {
        success: false,
        verified: false,
        message: 'Payment signature verification failed. Payment not confirmed.'
      }
    };
  }

  return {
    status: 200,
    body: {
      success: true,
      verified: true,
      message: 'Payment signature verified successfully.',
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature
    }
  };
}

/**
 * Initiate Razorpay Refund for a captured prepaid payment (Module 04).
 */
async function refundRazorpayPayment({ paymentId, amountPaise, notes = {}, speed = 'normal' } = {}) {
  if (!paymentId) {
    return { status: 400, body: { success: false, message: 'Original Razorpay payment ID is required for gateway refund.' } };
  }
  const paise = Math.round(Number(amountPaise) || 0);
  if (paise < 100) {
    return { status: 400, body: { success: false, message: 'Refund amount must be at least ₹1 (100 paise).' } };
  }

  const { keyId, keySecret } = getRazorpayCredentials();
  if (!keyId || !keySecret) {
    return {
      status: 503,
      body: {
        success: false,
        gatewayConfigured: false,
        message: 'Razorpay credentials are not configured on this environment.',
      },
    };
  }

  try {
    const instance = new Razorpay({ key_id: keyId, key_secret: keySecret });
    const refund = await instance.payments.refund(paymentId, {
      amount: paise,
      speed: speed === 'optimum' ? 'optimum' : 'normal',
      notes,
    });
    return {
      status: 200,
      body: {
        success: true,
        refundId: refund.id,
        status: refund.status,
        amountPaise: refund.amount,
        refund,
      },
    };
  } catch (error) {
    return {
      status: error?.statusCode || 502,
      body: {
        success: false,
        message: error?.error?.description || error?.message || 'Razorpay refund initiation failed.',
      },
    };
  }
}

/**
 * Verify Razorpay Webhook Signature using HMAC-SHA256.
 */
function verifyRazorpayWebhookSignature({ rawBody, signature } = {}) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET || process.env.RAZORPAY_KEY_SECRET;
  if (!secret || !signature || !rawBody) return false;
  const payload = typeof rawBody === 'string' ? rawBody : JSON.stringify(rawBody);
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  const expectedBuf = Buffer.from(expected, 'utf8');
  const sigBuf = Buffer.from(String(signature), 'utf8');
  return expectedBuf.length === sigBuf.length && crypto.timingSafeEqual(expectedBuf, sigBuf);
}

module.exports = {
  createRazorpayOrder,
  verifyRazorpaySignature,
  refundRazorpayPayment,
  verifyRazorpayWebhookSignature,
};
