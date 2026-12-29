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
