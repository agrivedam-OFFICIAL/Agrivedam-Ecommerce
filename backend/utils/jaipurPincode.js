const https = require('https');

// Sub-blocks within 303xxx postal sorting division that belong strictly to Dausa district (outside Jaipur district)
const NON_JAIPUR_303_PINCODES = new Set([
  '303303', '303304', '303305', '303308', '303313', '303315', '303323', '303325', '303326',
  '303501', '303502', '303503', '303504', '303505', '303506', '303507', '303508', '303509', '303510', '303511'
]);

const JAIPUR_ONLY_MESSAGE = 'Delivery available only in Jaipur';

function cleanPincode(pincode) {
  return String(pincode || '').replace(/\D/g, '').trim();
}

function isValidJaipurPincodeSync(pincode) {
  const pin = cleanPincode(pincode);
  if (!/^\d{6}$/.test(pin)) return false;
  if (!/^30[23]\d{3}$/.test(pin)) return false;
  if (NON_JAIPUR_303_PINCODES.has(pin)) return false;
  return true;
}

/**
 * Validates Jaipur district pincode synchronously (302xxx / Jaipur 303xxx) and
 * double-checks 303xxx mofussil codes against India Post directory when reachable.
 */
async function verifyJaipurPincodeLive(pincode) {
  const pin = cleanPincode(pincode);
  if (!/^\d{6}$/.test(pin)) {
    return { valid: false, message: 'Please enter a valid 6-digit Jaipur pincode. Delivery available only in Jaipur.' };
  }

  if (!isValidJaipurPincodeSync(pin)) {
    return { valid: false, message: JAIPUR_ONLY_MESSAGE };
  }

  // All 302xxx pincodes belong exclusively to Jaipur
  if (pin.startsWith('302')) {
    return { valid: true, pincode: pin };
  }

  // For 303xxx mofussil range, verify live with India Post API when available (non-blocking on network failure)
  return new Promise((resolve) => {
    const req = https.get(`https://api.postalpincode.in/pincode/${pin}`, (res) => {
      let raw = '';
      res.on('data', (chunk) => { raw += chunk; });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(raw);
          const entry = Array.isArray(parsed) ? parsed[0] : null;
          if (entry && entry.Status === 'Success' && Array.isArray(entry.PostOffice) && entry.PostOffice.length > 0) {
            const hasJaipurArea = entry.PostOffice.some((po) => {
              const dist = String(po.District || '').toLowerCase();
              return dist.includes('jaipur') || dist.includes('dudu') || dist.includes('kotputli');
            });
            if (!hasJaipurArea) {
              return resolve({ valid: false, message: JAIPUR_ONLY_MESSAGE });
            }
          }
        } catch (_) {}
        resolve({ valid: true, pincode: pin });
      });
    });

    req.setTimeout(2500, () => {
      req.destroy();
      resolve({ valid: true, pincode: pin });
    });

    req.on('error', () => {
      resolve({ valid: true, pincode: pin });
    });
  });
}

module.exports = {
  JAIPUR_ONLY_MESSAGE,
  cleanPincode,
  isValidJaipurPincodeSync,
  verifyJaipurPincodeLive,
};
