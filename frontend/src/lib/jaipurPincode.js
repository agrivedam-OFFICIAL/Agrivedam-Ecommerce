// Sub-blocks within 303xxx postal sorting division that belong strictly to Dausa district (outside Jaipur district)
const NON_JAIPUR_303_PINCODES = new Set([
  '303303', '303304', '303305', '303308', '303313', '303315', '303323', '303325', '303326',
  '303501', '303502', '303503', '303504', '303505', '303506', '303507', '303508', '303509', '303510', '303511'
]);

export const JAIPUR_ONLY_MESSAGE = 'Delivery available only in Jaipur';

export function cleanPincode(pincode) {
  return String(pincode || '').replace(/\D/g, '').trim();
}

export function isValidJaipurPincode(pincode) {
  const pin = cleanPincode(pincode);
  if (!/^\d{6}$/.test(pin)) return false;
  if (!/^30[23]\d{3}$/.test(pin)) return false;
  if (NON_JAIPUR_303_PINCODES.has(pin)) return false;
  return true;
}

export function getJaipurPincodeError(pincode) {
  const pin = cleanPincode(pincode);
  if (!pin) return 'Please enter a 6-digit Jaipur pincode. Delivery available only in Jaipur.';
  if (pin.length < 6) return 'Please enter a valid 6-digit pincode. Delivery available only in Jaipur.';
  if (!isValidJaipurPincode(pin)) return JAIPUR_ONLY_MESSAGE;
  return '';
}
