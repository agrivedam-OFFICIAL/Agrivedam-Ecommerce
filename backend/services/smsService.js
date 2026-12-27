const https = require('https');
const http = require('http');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

/**
 * Extracts a clean 10-digit Indian mobile number from user input.
 * Accepts 10 digits, +91XXXXXXXXXX, 91XXXXXXXXXX, or 0XXXXXXXXXX.
 */
function extractIndianPhone10(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.length === 10) return digits;
  if (digits.length > 10) return digits.slice(-10);
  return '';
}

function isValidIndianMobile(phone) {
  return /^[6-9]\d{9}$/.test(extractIndianPhone10(phone));
}

function maskIndianPhone(phone) {
  const ten = extractIndianPhone10(phone);
  if (ten.length !== 10) return '+91 XXXXX XXXXX';
  return `+91 XXXXX XX${ten.slice(-3)}`;
}

function readEnvClean(names) {
  for (const name of names) {
    const raw = process.env[name];
    if (raw) {
      const clean = String(raw).replace(/[\r\n]/g, '').trim().replace(/^["']|["']$/g, '');
      if (clean) return clean;
    }
  }
  return '';
}

function resolveTwoFactorConfig() {
  const envPath = path.join(__dirname, '..', '.env');
  const getCfg = () => ({
    apiKey: readEnvClean(['TWOFACTOR_API_KEY', 'TWO_FACTOR_API_KEY', 'TWO_FACTOR_SMS_API_KEY', 'OTP_API_KEY']),
    // Approved DLT-linked 2Factor SMS OTP template (AGRIVEDAM_OTP / Sender ID: AGRIVD)
    templateName:
      readEnvClean(['TWOFACTOR_TEMPLATE_NAME', 'TWO_FACTOR_TEMPLATE_NAME', 'TWO_FACTOR_SMS_TEMPLATE_NAME']) ||
      'AGRIVEDAM_OTP',
    baseUrl: (readEnvClean(['TWOFACTOR_BASE_URL', 'TWO_FACTOR_BASE_URL']) || 'https://2factor.in/API/V1').replace(/\/+$/, ''),
  });

  let cfg = getCfg();
  if (!cfg.apiKey) {
    // Re-read backend/.env in case it was updated on the server after process boot
    require('dotenv').config({ path: envPath, override: true });
    cfg = getCfg();
  }
  return cfg;
}

/**
 * Performs an HTTPS/HTTP GET request without ever logging the URL or credentials.
 */
function getJsonRedacted(targetUrl, timeoutMs = 10000) {
  return new Promise((resolve) => {
    let parsedUrl;
    try {
      parsedUrl = new URL(targetUrl);
    } catch {
      return resolve({ ok: false, status: 0, error: 'Invalid SMS provider endpoint configuration.' });
    }

    const client = parsedUrl.protocol === 'http:' ? http : https;
    const req = client.get(parsedUrl, (res) => {
      let body = '';
      res.on('data', (chunk) => {
        body += chunk;
      });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(body || '{}');
          return resolve({ ok: true, status: res.statusCode, data: parsed });
        } catch {
          return resolve({
            ok: false,
            status: res.statusCode,
            error:
              res.statusCode >= 200 && res.statusCode < 300
                ? 'Unexpected response from SMS provider.'
                : `SMS provider returned HTTP ${res.statusCode}.`,
          });
        }
      });
    });

    req.setTimeout(timeoutMs, () => {
      req.destroy(new Error('SMS provider request timed out'));
    });

    req.on('error', (err) => {
      resolve({ ok: false, status: 0, error: err.message || 'SMS provider network error' });
    });
  });
}

/**
 * 2Factor.in AUTOGEN Send OTP API (Backend only).
 * Endpoint: {BASE_URL}/{API_KEY}/SMS/91{MOBILE_NUMBER}/AUTOGEN[/{TEMPLATE_NAME}]
 */
async function sendAutogenOtp(phone) {
  const { apiKey, templateName, baseUrl } = resolveTwoFactorConfig();
  if (!apiKey) {
    console.error('[SmsService] TWOFACTOR_API_KEY is missing in backend environment');
    return {
      success: false,
      code: 'SMS_NOT_CONFIGURED',
      error: 'SMS OTP service is temporarily unavailable. Please try again later or continue with Email.',
    };
  }

  const tenDigit = extractIndianPhone10(phone);
  if (!isValidIndianMobile(tenDigit)) {
    return { success: false, code: 'INVALID_PHONE', error: 'Please enter a valid 10-digit Indian mobile number.' };
  }

  const basePath = `${baseUrl}/${encodeURIComponent(apiKey)}/SMS/91${tenDigit}/AUTOGEN`;
  const url = templateName ? `${basePath}/${encodeURIComponent(templateName)}` : basePath;

  const result = await getJsonRedacted(url);
  if (!result.ok) {
    console.error(`[SmsService] AUTOGEN network/parse error for ${maskIndianPhone(tenDigit)}: ${result.error}`);
    return {
      success: false,
      code: 'PROVIDER_ERROR',
      error: 'Unable to send OTP right now. Please try again in a moment.',
    };
  }

  const parsed = result.data || {};
  if (String(parsed.Status || '').toLowerCase() === 'success' && parsed.Details) {
    console.log(
      `[SmsService] SMS AUTOGEN OTP dispatched to ${maskIndianPhone(tenDigit)} [template=${templateName || 'DEFAULT'}] [session redacted]`
    );
    return {
      success: true,
      sessionId: String(parsed.Details),
    };
  }

  const details = String(parsed.Details || parsed.message || 'SMS dispatch failed');
  console.error(`[SmsService] AUTOGEN rejected for ${maskIndianPhone(tenDigit)}: HTTP ${result.status} - ${details}`);
  const isBalance = /balance|credit|insufficient/i.test(details);
  return {
    success: false,
    code: isBalance ? 'INSUFFICIENT_BALANCE' : 'PROVIDER_REJECTED',
    error: isBalance
      ? 'SMS service is temporarily unavailable. Please continue with Email or try again later.'
      : 'Could not send OTP to this mobile number. Please check the number and try again.',
  };
}

/**
 * 2Factor.in VERIFY OTP API (Backend only).
 * Endpoint: {BASE_URL}/{API_KEY}/SMS/VERIFY/{SESSION_ID}/{OTP}
 */
async function verifyAutogenOtp(sessionId, otp) {
  const { apiKey, baseUrl } = resolveTwoFactorConfig();
  if (!apiKey) {
    console.error('[SmsService] TWOFACTOR_API_KEY is missing in backend environment');
    return {
      success: false,
      code: 'SMS_NOT_CONFIGURED',
      error: 'SMS OTP service is temporarily unavailable.',
    };
  }

  const cleanSession = String(sessionId || '').trim();
  const cleanOtp = String(otp || '').replace(/\D/g, '').trim();
  if (!cleanSession || cleanOtp.length !== 6) {
    return { success: false, code: 'INVALID_INPUT', error: 'Please enter a valid 6-digit OTP.' };
  }

  const url = `${baseUrl}/${encodeURIComponent(apiKey)}/SMS/VERIFY/${encodeURIComponent(cleanSession)}/${encodeURIComponent(cleanOtp)}`;
  const result = await getJsonRedacted(url);
  if (!result.ok) {
    console.error(`[SmsService] VERIFY network/parse error: ${result.error}`);
    return {
      success: false,
      code: 'PROVIDER_ERROR',
      error: 'Could not verify OTP right now. Please try again.',
    };
  }

  const parsed = result.data || {};
  const details = String(parsed.Details || '').trim();
  if (String(parsed.Status || '').toLowerCase() === 'success') {
    return { success: true, details: details || 'OTP Matched' };
  }

  const expired = /expired/i.test(details);
  return {
    success: false,
    expired,
    code: expired ? 'OTP_EXPIRED' : 'OTP_MISMATCH',
    error: expired
      ? 'OTP has expired. Please request a new OTP.'
      : 'Incorrect OTP. Please check the code and try again.',
  };
}

/**
 * Legacy manual OTP dispatch via 2Factor.in (kept for password-reset / delete-account flows).
 */
async function sendSmsOtp(phone, otp, purpose = 'Verification') {
  const { apiKey, templateName, baseUrl } = resolveTwoFactorConfig();
  if (!apiKey) {
    console.error('[SmsService] TWOFACTOR_API_KEY is missing in environment / backend .env');
    return { success: false, error: 'SMS OTP service is not configured on the server.' };
  }

  const tenDigit = extractIndianPhone10(phone);
  if (!tenDigit || tenDigit.length !== 10) {
    return { success: false, error: 'Please provide a valid 10-digit Indian mobile number.' };
  }

  const cleanOtp = String(otp || '').trim();
  if (!cleanOtp) {
    return { success: false, error: 'OTP value is required for SMS dispatch.' };
  }

  const basePath = `${baseUrl}/${encodeURIComponent(apiKey)}/SMS/91${tenDigit}/${encodeURIComponent(cleanOtp)}`;
  const url = templateName ? `${basePath}/${encodeURIComponent(templateName)}` : basePath;

  const result = await getJsonRedacted(url);
  if (!result.ok) {
    console.error(`[SmsService] Legacy SMS error for ${maskIndianPhone(tenDigit)}: ${result.error}`);
    return { success: false, error: result.error || 'SMS network error' };
  }

  const parsed = result.data || {};
  if (String(parsed.Status || '').toLowerCase() === 'success') {
    console.log(
      `[SmsService] ${purpose} SMS OTP sent to ${maskIndianPhone(tenDigit)} [template=${templateName || 'DEFAULT'}] [session redacted]`
    );
    return {
      success: true,
      sessionId: parsed.Details || '',
      details: 'SMS dispatched',
    };
  }

  const errMsg = parsed?.Details || parsed?.message || `2Factor returned HTTP ${result.status}`;
  console.error(`[SmsService] Legacy 2Factor failed for ${maskIndianPhone(tenDigit)}: HTTP ${result.status}`);
  return { success: false, error: errMsg };
}

module.exports = {
  extractIndianPhone10,
  isValidIndianMobile,
  maskIndianPhone,
  sendAutogenOtp,
  verifyAutogenOtp,
  sendSmsOtp,
};
