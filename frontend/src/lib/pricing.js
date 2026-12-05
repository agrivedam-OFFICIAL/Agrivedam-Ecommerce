/**
 * Exact integer-paise monetary helpers so rupee/paise math has zero floating-point drift.
 */

export function toPaise(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return Math.round((num + Number.EPSILON) * 100);
}

export function fromPaise(paise) {
  const num = Math.round(Number(paise || 0));
  return num / 100;
}

export function roundRupee(amount) {
  return fromPaise(toPaise(amount));
}

export function formatRupee(amount) {
  const paise = toPaise(amount);
  if (paise % 100 === 0) {
    return (paise / 100).toLocaleString('en-IN');
  }
  return (paise / 100).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

/**
 * Computes exact discount details for a product or pack variant.
 * Rules:
 * - Discount is real ONLY when MRP (originalPrice) > sellingPrice > 0,
 *   OR when no MRP was saved at all (mrpPaise === 0) and discountPercent is strictly between 0 and 100.
 * - If originalPrice > 0 and originalPrice <= price, no false discount is shown.
 * - Savings is always exact to 1 paise: (origPaise - sellPaise) / 100.
 */
export function computeProductPricing({ price, originalPrice, discountPercent } = {}) {
  const sellPaiseRaw = toPaise(price);
  const mrpPaiseRaw = toPaise(originalPrice);
  const rawDiscNum = Number(discountPercent || 0);

  const currentPaise = sellPaiseRaw > 0 ? sellPaiseRaw : mrpPaiseRaw;
  let origPaise = currentPaise;
  let savingsPaise = 0;
  let discountPct = 0;
  let hasDiscount = false;

  if (mrpPaiseRaw > currentPaise && currentPaise > 0) {
    origPaise = mrpPaiseRaw;
    savingsPaise = origPaise - currentPaise;
    discountPct = Math.round((savingsPaise / origPaise) * 100);
    hasDiscount = savingsPaise > 0 && discountPct > 0;
  } else if (mrpPaiseRaw === 0 && rawDiscNum > 0 && rawDiscNum < 100 && currentPaise > 0) {
    // Only if MRP wasn't stored separately while a valid percentage was stored
    origPaise = Math.round((currentPaise * 100) / (100 - rawDiscNum));
    savingsPaise = Math.max(0, origPaise - currentPaise);
    discountPct = Math.round(rawDiscNum);
    hasDiscount = savingsPaise > 0 && discountPct > 0;
  }

  return {
    currentPrice: fromPaise(currentPaise),
    origPrice: fromPaise(origPaise),
    savings: fromPaise(savingsPaise),
    currentPaise,
    origPaise,
    savingsPaise,
    discountPct,
    hasDiscount
  };
}
