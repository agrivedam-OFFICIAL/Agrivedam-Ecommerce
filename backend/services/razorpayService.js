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
async function createRazorpayOrder({ amount, currency = 'INR', receipt } = {}) {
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
      status: 401,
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

    const options = {
      amount: Math.round(numericAmount),
      currency: String(currency || 'INR').toUpperCase(),
      receipt: receipt ? String(receipt).slice(0, 40) : `rcpt_${Date.now()}`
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
        status: 401,
        body: {
          success: false,
          message: error?.error?.description || 'Razorpay API authentication failed.'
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
      status: 401,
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

module.exports = {
  createRazorpayOrder,
  verifyRazorpaySignature
};
