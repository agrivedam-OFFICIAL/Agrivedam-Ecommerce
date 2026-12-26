export const DEFAULT_HOME_SECTION_ORDER = [
  'hero',
  'signatureProducts',
  'whyChoose',
  'categories',
  'featuredSpotlight',
  'attaRange',
  'allProducts',
  'knowYourFarmer',
  'reviews',
  'faq',
];

export const HOME_SECTION_META = {
  hero: { label: '03. Hero Banner Carousel', tag: 'H1', desc: 'Full-width carousel with editable SEO text overlay & CTA' },
  signatureProducts: { label: '04. Our Signature Products', tag: 'H2 + H3', desc: '3 promo cards (desktop 3/row, mobile swipe carousel)' },
  whyChoose: { label: '05. Why Choose Agrivedam', tag: 'H2 + H3', desc: '4 feature icons with descriptions' },
  categories: { label: '06. Shop by Category', tag: 'H2', desc: 'Circular category images linked to category pages' },
  featuredSpotlight: { label: '07. Dedicated Feature Spotlight', tag: 'H2', desc: 'Dedicated image & content split section' },
  attaRange: { label: '08. Explore Our Atta Range', tag: 'H2 + H3', desc: '2 side-by-side product promo cards' },
  allProducts: { label: '09. All Products Listing', tag: 'H2 + H3', desc: 'Priority-ordered grid (desktop 4/row, mobile 2/row)' },
  knowYourFarmer: { label: '10. Know Your Farmer', tag: 'H2', desc: 'Image, sourcing details & internal CTA' },
  reviews: { label: '11. Customer Reviews', tag: 'H2', desc: 'Dynamic video & customer review carousel' },
  faq: { label: '12. Frequently Asked Questions', tag: 'H2 + H3', desc: 'Expandable crawlable accordion' },
};

function emptyCrop() {
  return { posX: 50, posY: 50, zoom: 1, align: 'left' };
}

export function createEmptyHomeLayout() {
  return {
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
      eyebrow: '',
      heading: '',
      subtitle: '',
      customItems: [],
    },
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

export function mergeHomeLayout(raw) {
  const base = createEmptyHomeLayout();
  if (!raw || typeof raw !== 'object') return base;

  const incomingOrder = Array.isArray(raw.sectionOrder) ? raw.sectionOrder : [];
  const validOrder = [];
  for (const key of incomingOrder) {
    if (DEFAULT_HOME_SECTION_ORDER.includes(key) && !validOrder.includes(key)) {
      validOrder.push(key);
    }
  }
  for (const key of DEFAULT_HOME_SECTION_ORDER) {
    if (!validOrder.includes(key)) validOrder.push(key);
  }

  return {
    sectionOrder: validOrder,
    seo: { ...base.seo, ...(raw.seo || {}) },
    theme: { ...base.theme, ...(raw.theme || {}) },
    hero: {
      ...base.hero,
      ...(raw.hero || {}),
      visible: raw.hero?.visible !== false,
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
      customItems: Array.isArray(raw.categories?.customItems)
        ? raw.categories.customItems.map((c, i) => ({
            id: c?.id || `hcat_${i + 1}`,
            categoryId: c?.categoryId || '',
            name: c?.name || '',
            imageUrl: c?.imageUrl || '',
            imageAlt: c?.imageAlt || '',
            link: c?.link || '',
            order: Number.isFinite(Number(c?.order)) ? Number(c.order) : i,
            visible: c?.visible !== false,
          }))
        : [],
    },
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
