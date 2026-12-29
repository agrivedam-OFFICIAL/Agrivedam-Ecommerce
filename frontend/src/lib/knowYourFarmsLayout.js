export const DEFAULT_KYF_SECTION_ORDER = [
  'hero',
  'roots',
  'howMade',
  'journey',
  'certifications',
  'documentary',
];

export const KYF_SECTION_META = {
  hero: {
    label: 'Hero Banner',
    tag: 'H1',
    desc: 'Top hero banner, tagline, CTA buttons & trust pills',
  },
  roots: {
    label: 'Where Goodness Begins (Farm Story)',
    tag: 'H2',
    desc: 'Wide farm video player, editorial story, quote & highlights',
  },
  howMade: {
    label: 'How Your Food Is Made',
    tag: 'H2 + H3',
    desc: 'Category craft cards & View Certificates popups',
  },
  journey: {
    label: 'Our Farm-to-Plate Journey',
    tag: 'H2 + H3',
    desc: '6-stage provenance & organic integrity protocol cards',
  },
  certifications: {
    label: 'Official Certifications & NABL Reports',
    tag: 'H2',
    desc: 'Verified national accreditations & lab test certificates',
  },
  documentary: {
    label: 'A Closer Look at Our Farms (Video)',
    tag: 'H2',
    desc: 'Bottom farm cinema documentary video showcase',
  },
};

export function createEmptyKyfLayout() {
  return {
    sectionOrder: [...DEFAULT_KYF_SECTION_ORDER],
    visibility: {
      hero: true,
      roots: true,
      howMade: true,
      journey: true,
      certifications: true,
      documentary: true,
    },
  };
}

export function mergeKyfLayout(raw) {
  const base = createEmptyKyfLayout();
  if (!raw || typeof raw !== 'object') return base;

  const incoming = Array.isArray(raw.sectionOrder) ? raw.sectionOrder : [];
  const validOrder = [];
  for (const key of incoming) {
    if (DEFAULT_KYF_SECTION_ORDER.includes(key) && !validOrder.includes(key)) {
      validOrder.push(key);
    }
  }
  for (const key of DEFAULT_KYF_SECTION_ORDER) {
    if (!validOrder.includes(key)) validOrder.push(key);
  }

  const visibility = { ...base.visibility };
  if (raw.visibility && typeof raw.visibility === 'object') {
    for (const key of DEFAULT_KYF_SECTION_ORDER) {
      if (raw.visibility[key] !== undefined) {
        visibility[key] = raw.visibility[key] !== false;
      }
    }
  }

  return {
    sectionOrder: validOrder,
    visibility,
  };
}

export const CERT_SLOT_COUNT = 6;

export function isSafeCertUrl(rawUrl) {
  const s = String(rawUrl || '').trim();
  if (!s) return false;
  if (s.startsWith('/uploads/') || s.startsWith('/')) return true;
  try {
    const parsed = new URL(s);
    return ['https:', 'http:'].includes(parsed.protocol);
  } catch {
    return false;
  }
}

export function createEmptyCertificateSlots() {
  return Array.from({ length: CERT_SLOT_COUNT }, (_, idx) => ({
    id: `cert_slot_${idx + 1}`,
    name: '',
    buttonLabel: idx === CERT_SLOT_COUNT - 1 ? 'View Report' : 'View Certificate',
    url: '',
  }));
}

export function normalizeCertificateSlots(raw) {
  const defaults = createEmptyCertificateSlots();
  if (!Array.isArray(raw)) return defaults;
  return defaults.map((base, idx) => {
    const row = raw[idx];
    if (!row || typeof row !== 'object') return base;
    return {
      id: String(row.id || base.id),
      name: String(row.name || '').trim(),
      buttonLabel: String(row.buttonLabel !== undefined ? row.buttonLabel : base.buttonLabel).trim(),
      url: String(row.url || '').trim(),
    };
  });
}
