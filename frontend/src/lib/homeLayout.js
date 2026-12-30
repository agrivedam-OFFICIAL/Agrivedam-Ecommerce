export const DESKTOP_CATALOGUE_KEYS = [
  'catalogue1',
  'catalogue2',
  'catalogue3',
  'catalogue4',
  'catalogue5',
  'catalogue6',
];

export const LEGACY_TABLET_SECTION_ORDER = [
  'hero',
  'categories',
  'allProducts',
  'catalogue1',
  'catalogue2',
  'catalogue3',
  'catalogue4',
  'catalogue5',
  'catalogue6',
  'signatureProducts',
  'whyChoose',
  'featuredSpotlight',
  'attaRange',
  'knowYourFarmer',
  'reviews',
  'faq',
];

export const DEFAULT_HOME_SECTION_ORDER = [
  'hero',
  'categories',
  'allProducts',
  'catalogue1',
  'catalogue2',
  'catalogue3',
  'catalogue4',
  'catalogue5',
  'catalogue6',
  'signatureProducts',
  'whyChoose',
  'featuredSpotlight',
  'attaRange',
  'knowYourFarmer',
  'reviews',
  'faq',
];

export const HOME_SECTION_META = {
  hero: { label: 'Hero Banner Carousel', tag: 'H1', desc: 'Full-width carousel (desktop height < 450px); upload in Hero Slider' },
  categories: { label: 'Shop by Category', tag: 'H2', desc: 'Common category row across Mobile (3.5), Tablet (4.5) & Desktop (6)' },
  allProducts: { label: 'Shop All Products (Existing)', tag: 'H2 + H3', desc: 'Preserved priority-ordered grid (desktop 4/row, mobile 2/row)' },
  catalogue1: { label: 'Scrollable Catalogue 01 (2.5 visible)', tag: 'H2 + H3', desc: 'All devices — horizontal swipe + desktop arrows (e.g. All Products)' },
  catalogue2: { label: 'Scrollable Catalogue 02 (2.5 visible)', tag: 'H2 + H3', desc: 'All devices — horizontal swipe + desktop arrows (e.g. Atta)' },
  catalogue3: { label: 'Scrollable Catalogue 03 (2.5 visible)', tag: 'H2 + H3', desc: 'All devices — horizontal swipe + desktop arrows (e.g. Ghee)' },
  catalogue4: { label: 'Scrollable Catalogue 04 (2.5 visible)', tag: 'H2 + H3', desc: 'All devices — horizontal swipe + desktop arrows (e.g. Pulses)' },
  catalogue5: { label: 'Scrollable Catalogue 05 (2.5 visible)', tag: 'H2 + H3', desc: 'All devices — horizontal swipe + desktop arrows (e.g. Oil)' },
  catalogue6: { label: 'Scrollable Catalogue 06 (2.5 visible)', tag: 'H2 + H3', desc: 'All devices — horizontal swipe + desktop arrows (e.g. Spices)' },
  signatureProducts: { label: 'Our Signature Products', tag: 'H2 + H3', desc: '3 promo cards (desktop 3/row, mobile swipe carousel)' },
  whyChoose: { label: 'Why Choose Agrivedam', tag: 'H2 + H3', desc: '4 feature icons with descriptions' },
  featuredSpotlight: { label: 'Dedicated Feature Spotlight', tag: 'H2', desc: 'Dedicated image & content split section' },
  attaRange: { label: 'Explore Our Atta Range', tag: 'H2 + H3', desc: '2 side-by-side product promo cards' },
  knowYourFarmer: { label: 'Know Your Farmer', tag: 'H2', desc: 'Image, sourcing details & internal CTA' },
  reviews: { label: 'Customer Reviews', tag: 'H2', desc: 'Dynamic video & customer review carousel' },
  faq: { label: 'Frequently Asked Questions', tag: 'H2 + H3', desc: 'Expandable crawlable accordion' },
};

export const DESKTOP_SPACING_OPTIONS = [
  { value: 'tight', label: 'Tight', cls: 'lg:py-4' },
  { value: 'compact', label: 'Compact', cls: 'lg:py-6' },
  { value: 'normal', label: 'Normal', cls: 'lg:py-9' },
  { value: 'spacious', label: 'Spacious', cls: 'lg:py-14' },
];

export function desktopSpacingClass(spacingY, fallback = 'lg:py-6') {
  const found = DESKTOP_SPACING_OPTIONS.find((o) => o.value === spacingY);
  return found ? found.cls : fallback;
}

function emptyCrop() {
  return { posX: 50, posY: 50, zoom: 1, align: 'left' };
}

function createEmptyCatalogue(defaultMode = 'auto') {
  return {
    visible: true,
    bgColor: '',
    textColor: '',
    spacingY: 'compact',
    heading: '',
    description: '',
    viewAllText: '',
    viewAllLink: '',
    mode: defaultMode, // 'all' | 'auto' | 'manual'
    categoryName: '',
    selectedProductIds: [],
    priorityKeywords: ['a2 bilona cow ghee', 'high protein atta', 'multigrain atta'],
    maxItems: 10,
  };
}

export function createEmptyHomeLayout() {
  return {
    sectionOrderVersion: 2,
    sectionOrder: [...DEFAULT_HOME_SECTION_ORDER],
    seo: {
      metaTitle: '',
      metaDescription: '',
      metaKeywords: '',
      canonicalUrl: '',
      ogTitle: '',
      ogDescription: '',
      ogImageUrl: '',
    },
    theme: {
      primaryGreen: '#01422E',
      brandCream: '#EEDCCD',
      ctaGold: '#F5B91E',
      darkBg: '#0C1410',
      pageBg: '#FBF6F1',
      altBg: '#EEDCCD',
      headingColor: '#01422E',
      bodyColor: '#2A4038',
      headingFont: 'Merriweather',
      bodyFont: 'Source Sans 3',
    },
    hero: {
      visible: true,
      bgColor: '',
      textColor: '',
      desktopMaxHeight: 380,
      slides: [
        {
          id: 'hero_slide_1',
          desktopImageUrl: '',
          mobileImageUrl: '',
          imageAlt: '',
          eyebrow: '',
          heading: '',
          description: '',
          ctaText: '',
          ctaLink: '',
          overlayOpacity: 0.45,
          cropConfig: emptyCrop(),
        },
      ],
    },
    signatureProducts: {
      visible: true,
      bgColor: '',
      textColor: '',
      eyebrow: '',
      heading: '',
      cards: [
        { id: 'sig_1', desktopImageUrl: '', mobileImageUrl: '', imageAlt: '', title: '', description: '', ctaText: '', ctaLink: '', cropConfig: emptyCrop() },
        { id: 'sig_2', desktopImageUrl: '', mobileImageUrl: '', imageAlt: '', title: '', description: '', ctaText: '', ctaLink: '', cropConfig: emptyCrop() },
        { id: 'sig_3', desktopImageUrl: '', mobileImageUrl: '', imageAlt: '', title: '', description: '', ctaText: '', ctaLink: '', cropConfig: emptyCrop() },
      ],
    },
    whyChoose: {
      visible: true,
      bgColor: '',
      textColor: '',
      eyebrow: '',
      heading: '',
      items: [
        { id: 'why_1', iconUrl: '', iconAlt: '', title: '', description: '' },
        { id: 'why_2', iconUrl: '', iconAlt: '', title: '', description: '' },
        { id: 'why_3', iconUrl: '', iconAlt: '', title: '', description: '' },
        { id: 'why_4', iconUrl: '', iconAlt: '', title: '', description: '' },
      ],
    },
    categories: {
      visible: true,
      bgColor: '',
      textColor: '',
      spacingY: 'compact',
      eyebrow: '',
      heading: '',
      subtitle: '',
      customItems: [],
    },
    catalogue1: createEmptyCatalogue('all'),
    catalogue2: createEmptyCatalogue('auto'),
    catalogue3: createEmptyCatalogue('auto'),
    catalogue4: createEmptyCatalogue('auto'),
    catalogue5: createEmptyCatalogue('auto'),
    catalogue6: createEmptyCatalogue('auto'),
    featuredSpotlight: {
      visible: true,
      bgColor: '',
      textColor: '',
      eyebrow: '',
      heading: '',
      description: '',
      ctaText: '',
      ctaLink: '',
      desktopImageUrl: '',
      mobileImageUrl: '',
      imageAlt: '',
      imageSide: 'right',
      cropConfig: emptyCrop(),
    },
    attaRange: {
      visible: true,
      bgColor: '',
      textColor: '',
      eyebrow: '',
      heading: '',
      cards: [
        { id: 'atta_1', desktopImageUrl: '', mobileImageUrl: '', imageAlt: '', title: '', description: '', ctaText: '', ctaLink: '', cropConfig: emptyCrop() },
        { id: 'atta_2', desktopImageUrl: '', mobileImageUrl: '', imageAlt: '', title: '', description: '', ctaText: '', ctaLink: '', cropConfig: emptyCrop() },
      ],
    },
    allProducts: {
      visible: true,
      bgColor: '',
      textColor: '',
      eyebrow: '',
      heading: '',
      subtitle: '',
      viewAllText: '',
      viewAllLink: '/products',
      priorityProductIds: [],
      priorityKeywords: ['a2 bilona cow ghee', 'high protein atta', 'multigrain atta'],
      maxItems: 12,
    },
    knowYourFarmer: {
      visible: true,
      bgColor: '',
      textColor: '',
      eyebrow: '',
      heading: '',
      description: '',
      ctaText: '',
      ctaLink: '',
      desktopImageUrl: '',
      mobileImageUrl: '',
      imageAlt: '',
      imageSide: 'left',
      cropConfig: emptyCrop(),
    },
    reviews: {
      visible: true,
      bgColor: '',
      textColor: '',
      eyebrow: '',
      heading: '',
      subtitle: '',
    },
    faq: {
      visible: true,
      bgColor: '',
      textColor: '',
      eyebrow: '',
      heading: '',
      items: [],
    },
  };
}

function clamp(v, min, max, fb) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fb;
  return Math.min(max, Math.max(min, n));
}

function mergeCrop(c) {
  return {
    posX: clamp(c?.posX, 0, 100, 50),
    posY: clamp(c?.posY, 0, 100, 50),
    zoom: clamp(c?.zoom, 1, 2, 1),
    align: ['left', 'center', 'right'].includes(c?.align) ? c.align : 'left',
  };
}

function mergeCard(card, fallbackId) {
  return {
    id: card?.id || fallbackId,
    desktopImageUrl: card?.desktopImageUrl || '',
    mobileImageUrl: card?.mobileImageUrl || '',
    imageAlt: card?.imageAlt || '',
    title: card?.title || '',
    description: card?.description || '',
    ctaText: card?.ctaText || '',
    ctaLink: card?.ctaLink || '',
    cropConfig: mergeCrop(card?.cropConfig),
  };
}

function mergeCatalogue(rawCat, defaultMode = 'auto') {
  const base = createEmptyCatalogue(defaultMode);
  if (!rawCat || typeof rawCat !== 'object') return base;
  const resolvedMode = ['all', 'auto', 'manual'].includes(rawCat.mode) ? rawCat.mode : defaultMode;
  return {
    ...base,
    ...rawCat,
    visible: rawCat.visible !== false,
    spacingY: DESKTOP_SPACING_OPTIONS.some((o) => o.value === rawCat.spacingY) ? rawCat.spacingY : 'compact',
    mode: resolvedMode,
    categoryName: String(rawCat.categoryName || '').trim(),
    selectedProductIds: Array.isArray(rawCat.selectedProductIds)
      ? rawCat.selectedProductIds.map((id) => String(id)).filter(Boolean)
      : [],
    priorityKeywords:
      Array.isArray(rawCat.priorityKeywords) && rawCat.priorityKeywords.length > 0
        ? rawCat.priorityKeywords.map((k) => String(k).trim().toLowerCase()).filter(Boolean)
        : base.priorityKeywords,
    maxItems: clamp(rawCat.maxItems, 1, 24, 10),
  };
}

export function resolveCatalogueProducts(catalogue, products = []) {
  const list = Array.isArray(products) ? products : [];
  if (!catalogue || list.length === 0) return [];
  const cap = clamp(catalogue.maxItems, 1, 24, 10);

  if (catalogue.mode === 'all') {
    return sortProductsByPriority(
      list,
      catalogue.selectedProductIds || [],
      catalogue.priorityKeywords || ['a2 bilona cow ghee', 'high protein atta', 'multigrain atta']
    ).slice(0, cap);
  }

  if (catalogue.mode === 'manual') {
    const ids = Array.isArray(catalogue.selectedProductIds) ? catalogue.selectedProductIds : [];
    if (ids.length === 0) return [];
    const byId = new Map(list.map((p) => [String(p._id || p.id), p]));
    return ids.map((id) => byId.get(String(id))).filter(Boolean).slice(0, cap);
  }

  const target = String(catalogue.categoryName || '').trim().toLowerCase();
  if (!target) return [];

  const exact = list.filter((p) => {
    const cat = String(p.category || '').trim().toLowerCase();
    const sub = String(p.subCategory || '').trim().toLowerCase();
    return cat === target || sub === target;
  });
  if (exact.length > 0) return exact.slice(0, cap);

  return list
    .filter((p) => {
      const cat = String(p.category || '').trim().toLowerCase();
      const sub = String(p.subCategory || '').trim().toLowerCase();
      return cat.includes(target) || sub.includes(target);
    })
    .slice(0, cap);
}

export function mergeHomeLayout(raw) {
  const base = createEmptyHomeLayout();
  if (!raw || typeof raw !== 'object') return base;

  const incomingOrder = Array.isArray(raw.sectionOrder) ? raw.sectionOrder : [];
  const isV2 = Number(raw.sectionOrderVersion) >= 2 && incomingOrder.includes('catalogue5') && incomingOrder.includes('catalogue6');
  const validOrder = [];

  if (isV2) {
    for (const key of incomingOrder) {
      if (DEFAULT_HOME_SECTION_ORDER.includes(key) && !validOrder.includes(key)) {
        validOrder.push(key);
      }
    }
    for (const key of DEFAULT_HOME_SECTION_ORDER) {
      if (!validOrder.includes(key)) validOrder.push(key);
    }
  } else {
    // Migrate legacy order cleanly:
    // hero -> categories -> allProducts -> catalogue1..6 -> remaining existing sections
    validOrder.push('hero', 'categories', 'allProducts', ...DESKTOP_CATALOGUE_KEYS);
    for (const key of incomingOrder) {
      if (DEFAULT_HOME_SECTION_ORDER.includes(key) && !validOrder.includes(key)) {
        validOrder.push(key);
      }
    }
    for (const key of DEFAULT_HOME_SECTION_ORDER) {
      if (!validOrder.includes(key)) validOrder.push(key);
    }
  }

  return {
    sectionOrderVersion: 2,
    sectionOrder: validOrder,
    seo: { ...base.seo, ...(raw.seo || {}) },
    theme: { ...base.theme, ...(raw.theme || {}) },
    hero: {
      ...base.hero,
      ...(raw.hero || {}),
      visible: raw.hero?.visible !== false,
      desktopMaxHeight: clamp(raw.hero?.desktopMaxHeight, 280, 440, 380),
      slides:
        Array.isArray(raw.hero?.slides) && raw.hero.slides.length > 0
          ? raw.hero.slides.map((s, i) => ({
              id: s?.id || `hero_slide_${i + 1}`,
              desktopImageUrl: s?.desktopImageUrl || '',
              mobileImageUrl: s?.mobileImageUrl || '',
              imageAlt: s?.imageAlt || '',
              eyebrow: s?.eyebrow || '',
              heading: s?.heading || '',
              description: s?.description || '',
              ctaText: s?.ctaText || '',
              ctaLink: s?.ctaLink || '',
              overlayOpacity: clamp(s?.overlayOpacity, 0, 0.85, 0.45),
              cropConfig: mergeCrop(s?.cropConfig),
            }))
          : base.hero.slides,
    },
    signatureProducts: {
      ...base.signatureProducts,
      ...(raw.signatureProducts || {}),
      visible: raw.signatureProducts?.visible !== false,
      cards:
        Array.isArray(raw.signatureProducts?.cards) && raw.signatureProducts.cards.length > 0
          ? raw.signatureProducts.cards.map((c, i) => mergeCard(c, `sig_${i + 1}`))
          : base.signatureProducts.cards,
    },
    whyChoose: {
      ...base.whyChoose,
      ...(raw.whyChoose || {}),
      visible: raw.whyChoose?.visible !== false,
      items:
        Array.isArray(raw.whyChoose?.items) && raw.whyChoose.items.length > 0
          ? raw.whyChoose.items.map((it, i) => ({
              id: it?.id || `why_${i + 1}`,
              iconUrl: it?.iconUrl || '',
              iconAlt: it?.iconAlt || '',
              title: it?.title || '',
              description: it?.description || '',
            }))
          : base.whyChoose.items,
    },
    categories: {
      ...base.categories,
      ...(raw.categories || {}),
      visible: raw.categories?.visible !== false,
      spacingY: DESKTOP_SPACING_OPTIONS.some((o) => o.value === raw.categories?.spacingY) ? raw.categories.spacingY : 'compact',
      customItems: Array.isArray(raw.categories?.customItems)
        ? raw.categories.customItems.map((c, i) => ({
            id: c?.id || `hcat_${i + 1}`,
            categoryId: c?.categoryId || '',
            name: c?.name || '',
            imageUrl: c?.imageUrl || '',
            imageAlt: c?.imageAlt || '',
            link: c?.link || '',
            scrollTarget: String(c?.scrollTarget || '').trim(),
            order: Number.isFinite(Number(c?.order)) ? Number(c.order) : i,
            visible: c?.visible !== false,
          }))
        : [],
    },
    catalogue1: mergeCatalogue(raw.catalogue1, 'all'),
    catalogue2: mergeCatalogue(raw.catalogue2, 'auto'),
    catalogue3: mergeCatalogue(raw.catalogue3, 'auto'),
    catalogue4: mergeCatalogue(raw.catalogue4, 'auto'),
    catalogue5: mergeCatalogue(raw.catalogue5, 'auto'),
    catalogue6: mergeCatalogue(raw.catalogue6, 'auto'),
    featuredSpotlight: {
      ...base.featuredSpotlight,
      ...(raw.featuredSpotlight || {}),
      visible: raw.featuredSpotlight?.visible !== false,
      imageSide: raw.featuredSpotlight?.imageSide === 'left' ? 'left' : 'right',
      cropConfig: mergeCrop(raw.featuredSpotlight?.cropConfig),
    },
    attaRange: {
      ...base.attaRange,
      ...(raw.attaRange || {}),
      visible: raw.attaRange?.visible !== false,
      cards:
        Array.isArray(raw.attaRange?.cards) && raw.attaRange.cards.length > 0
          ? raw.attaRange.cards.map((c, i) => mergeCard(c, `atta_${i + 1}`))
          : base.attaRange.cards,
    },
    allProducts: {
      ...base.allProducts,
      ...(raw.allProducts || {}),
      visible: raw.allProducts?.visible !== false,
      priorityProductIds: Array.isArray(raw.allProducts?.priorityProductIds)
        ? raw.allProducts.priorityProductIds.map((id) => String(id)).filter(Boolean)
        : [],
      priorityKeywords:
        Array.isArray(raw.allProducts?.priorityKeywords) && raw.allProducts.priorityKeywords.length > 0
          ? raw.allProducts.priorityKeywords.map((k) => String(k).trim().toLowerCase()).filter(Boolean)
          : base.allProducts.priorityKeywords,
      maxItems: clamp(raw.allProducts?.maxItems, 2, 40, 12),
    },
    knowYourFarmer: {
      ...base.knowYourFarmer,
      ...(raw.knowYourFarmer || {}),
      visible: raw.knowYourFarmer?.visible !== false,
      imageSide: raw.knowYourFarmer?.imageSide === 'right' ? 'right' : 'left',
      cropConfig: mergeCrop(raw.knowYourFarmer?.cropConfig),
    },
    reviews: {
      ...base.reviews,
      ...(raw.reviews || {}),
      visible: raw.reviews?.visible !== false,
    },
    faq: {
      ...base.faq,
      ...(raw.faq || {}),
      visible: raw.faq?.visible !== false,
      items: Array.isArray(raw.faq?.items)
        ? raw.faq.items.map((item, i) => ({
            id: item?.id || `faq_${i + 1}`,
            question: item?.question || '',
            answer: item?.answer || '',
          }))
        : [],
    },
  };
}

export function sortProductsByPriority(products, priorityIds = [], priorityKeywords = []) {
  const list = Array.isArray(products) ? [...products] : [];
  if (list.length === 0) return [];

  const idOrder = new Map(priorityIds.map((id, idx) => [String(id), idx]));
  const kwOrder = (priorityKeywords || [])
    .map((k) => String(k || '').trim().toLowerCase())
    .filter(Boolean);

  const rankOf = (p) => {
    const pid = String(p._id || p.id || '');
    if (idOrder.has(pid)) return idOrder.get(pid);
    const name = String(p.name || '').toLowerCase();
    for (let i = 0; i < kwOrder.length; i++) {
      if (name.includes(kwOrder[i])) return 1000 + i;
    }
    return 10000;
  };

  return list.sort((a, b) => rankOf(a) - rankOf(b));
}

export function cropStyle(crop) {
  const posX = clamp(crop?.posX, 0, 100, 50);
  const posY = clamp(crop?.posY, 0, 100, 50);
  const zoom = clamp(crop?.zoom, 1, 2, 1);
  return {
    objectPosition: `${posX}% ${posY}%`,
    transform: zoom > 1 ? `scale(${zoom})` : undefined,
  };
}

export function safeHref(url) {
  const raw = String(url || '').trim();
  if (!raw) return '';
  if (raw.startsWith('/') || raw.startsWith('#')) return raw;
  try {
    const parsed = new URL(raw);
    if (['https:', 'http:', 'mailto:', 'tel:'].includes(parsed.protocol)) return raw;
  } catch {
    return '';
  }
  return '';
}

export async function compressImageForUpload(file, { maxWidth = 1800, quality = 0.84 } = {}) {
  if (typeof window === 'undefined' || !file || !/^image\/(jpeg|jpg|png|webp)$/i.test(file.type)) {
    return file;
  }
  if (file.size < 180 * 1024) return file; // Already lightweight
  try {
    const bitmap = await createImageBitmap(file);
    const scale = bitmap.width > maxWidth ? maxWidth / bitmap.width : 1;
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, width, height);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', quality));
    if (!blob || blob.size >= file.size) return file;
    const cleanName = file.name.replace(/\.[^.]+$/, '') + '.webp';
    return new File([blob], cleanName, { type: 'image/webp' });
  } catch {
    return file;
  }
}
