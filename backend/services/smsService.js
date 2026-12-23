const https = require('https');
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

function resolveTwoFactorApiKey() {
  const envPath = path.join(__dirname, '..', '.env');
  const pickKey = () => {
    const raw =
      process.env.TWO_FACTOR_API_KEY ||
      process.env.TWOFACTOR_API_KEY ||
      process.env.TWO_FACTOR_SMS_API_KEY ||
      process.env.OTP_API_KEY ||
      '';
    return String(raw).replace(/[\r\n]/g, '').trim().replace(/^["']|["']$/g, '');
  };

  let apiKey = pickKey();
  if (!apiKey) {
    // Re-read backend/.env in case it was updated on the server after process boot
    require('dotenv').config({ path: envPath, override: true });
    apiKey = pickKey();
  }
  return apiKey;
}

/**
 * Sends a 6-digit OTP via 2Factor.in SMS API V1.
 * Endpoint: https://2factor.in/API/V1/{api_key}/SMS/91{10_digit}/{otp}[/{template}]
 */
async function sendSmsOtp(phone, otp, purpose = 'Verification') {
  const apiKey = resolveTwoFactorApiKey();
  if (!apiKey) {
    console.error('[SmsService] TWO_FACTOR_API_KEY is missing in environment / backend .env');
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

  const templateName = String(process.env.TWO_FACTOR_TEMPLATE_NAME || '').trim();
  const basePath = `/API/V1/${encodeURIComponent(apiKey)}/SMS/91${tenDigit}/${encodeURIComponent(cleanOtp)}`;
  const fullPath = templateName ? `${basePath}/${encodeURIComponent(templateName)}` : basePath;
  const url = `https://2factor.in${fullPath}`;

  return new Promise((resolve) => {
    const req = https.get(url, (res) => {
      let body = '';
      res.on('data', (chunk) => {
        body += chunk;
      });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(body || '{}');
          if (parsed && String(parsed.Status || '').toLowerCase() === 'success') {
            console.log(`[SmsService] ${purpose} SMS OTP sent to 91${tenDigit}: session=${parsed.Details}`);
            return resolve({
              success: true,
              sessionId: parsed.Details || '',
              details: parsed.Details || 'SMS dispatched',
            });
          }
          const errMsg = parsed?.Details || parsed?.message || `2Factor returned HTTP ${res.statusCode}`;
          console.error(`[SmsService] 2Factor failed for 91${tenDigit}:`, errMsg);
          return resolve({ success: false, error: errMsg });
        } catch (parseErr) {
          console.error(`[SmsService] Invalid JSON from 2Factor (HTTP ${res.statusCode}):`, body);
          return resolve({
            success: false,
            error: res.statusCode >= 200 && res.statusCode < 300
              ? 'Unexpected response from SMS provider.'
              : `SMS provider HTTP ${res.statusCode}`,
          });
        }
      });
    });

    req.setTimeout(10000, () => {
      req.destroy(new Error('2Factor SMS API request timed out'));
    });

    req.on('error', (err) => {
      console.error(`[SmsService] Request error sending SMS to 91${tenDigit}:`, err.message);
      resolve({ success: false, error: err.message || 'SMS network error' });
    });
  });
}

module.exports = {
  extractIndianPhone10,
  sendSmsOtp,
};
