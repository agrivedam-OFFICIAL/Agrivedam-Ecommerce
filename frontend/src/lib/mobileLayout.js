export const MOBILE_CATALOGUE_KEYS = [
  'catalogue1',
  'catalogue2',
  'catalogue3',
  'catalogue4',
];

export const DEFAULT_MOBILE_SECTION_ORDER = [
  'hero',
  'categories',
  'trust',
  'featured',
  'catalogue1',
  'catalogue2',
  'catalogue3',
  'catalogue4',
  'newArrivals',
  'gheeBanner',
  'attaRange',
  'allProducts',
  'knowYourFarmer',
  'reviews',
  'faq',
];

export const MOBILE_SECTION_META = {
  hero: { label: '04. Hero Banner Carousel', tag: 'H1', spec: 'Mobile carousel (1200 × 420 px)' },
  categories: { label: '05. Shop by Category', tag: 'H2', spec: '3-col × 2-row grid below hero (400 × 400 px)' },
  trust: { label: '06. Trust Strip', tag: 'Text', spec: '4 compact icons (128 × 128 px)' },
  featured: { label: '07. Featured Products', tag: 'H2 + H3', spec: '3 priority products (1200 × 1200 px)' },
  catalogue1: { label: 'Product Catalogue 01 (Mobile)', tag: 'H2 + H3', spec: 'Category-wise product row (auto or manual)' },
  catalogue2: { label: 'Product Catalogue 02 (Mobile)', tag: 'H2 + H3', spec: 'Category-wise product row (auto or manual)' },
  catalogue3: { label: 'Product Catalogue 03 (Mobile)', tag: 'H2 + H3', spec: 'Category-wise product row (auto or manual)' },
  catalogue4: { label: 'Product Catalogue 04 (Mobile)', tag: 'H2 + H3', spec: 'Category-wise product row (auto or manual)' },
  newArrivals: { label: '08. New Arrivals', tag: 'H2 + H3', spec: 'Horizontal scrollable product cards' },
  gheeBanner: { label: '09. Ghee Promotional Banner', tag: 'H2', spec: 'Dedicated mobile banner (1080 × 810 px)' },
  attaRange: { label: '10. Speciality Atta Range', tag: 'H2 + H3', spec: '2 promotional cards (800 × 600 px)' },
  allProducts: { label: '11. All Products', tag: 'H2 + H3', spec: 'Responsive grid with priority sorting' },
  knowYourFarmer: { label: '12. Know Your Farmer', tag: 'H2', spec: 'Image & sourcing CTA (1080 × 810 px)' },
  reviews: { label: '13. Customer Reviews', tag: 'H2', spec: 'Swipeable video & review carousel' },
  faq: { label: '14. FAQs', tag: 'H2 + H3', spec: 'Expandable accordion' },
};

export const HEADING_FONT_OPTIONS = [
  { label: 'Merriweather', value: 'Merriweather', stack: '"Merriweather", Georgia, Cambria, serif' },
  { label: 'Cormorant Garamond', value: 'Cormorant Garamond', stack: '"Cormorant Garamond", Georgia, serif' },
  { label: 'Georgia', value: 'Georgia', stack: 'Georgia, Cambria, "Times New Roman", serif' },
  { label: 'System UI', value: 'System UI', stack: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif' },
];

export const BODY_FONT_OPTIONS = [
  { label: 'Source Sans 3', value: 'Source Sans 3', stack: '"Source Sans 3", system-ui, -apple-system, "Segoe UI", sans-serif' },
  { label: 'System UI', value: 'System UI', stack: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif' },
  { label: 'Georgia', value: 'Georgia', stack: 'Georgia, Cambria, serif' },
];

export function resolveFontStack(name, fallback = 'Source Sans 3') {
  const all = [...HEADING_FONT_OPTIONS, ...BODY_FONT_OPTIONS];
  const match = all.find((f) => f.value === name) || all.find((f) => f.value === fallback);
  return match ? match.stack : 'system-ui, -apple-system, sans-serif';
}

function emptyCrop() {
  return { posX: 50, posY: 50, zoom: 1 };
}

function createEmptyMobileCatalogue() {
  return {
    heading: '',
    description: '',
    viewAllText: '',
    viewAllLink: '',
    mode: 'auto', // 'auto' | 'manual'
    categoryName: '',
    selectedProductIds: [],
    maxItems: 8,
  };
}

export function createEmptyMobileLayout() {
  return {
    sectionOrder: [...DEFAULT_MOBILE_SECTION_ORDER],
    visibility: {
      announcement: true,
      navbar: true,
      deliveryBar: true,
      search: true,
      categories: true,
      hero: true,
      catalogue1: true,
      catalogue2: true,
      catalogue3: true,
      catalogue4: true,
      trust: true,
      featured: true,
      newArrivals: true,
      gheeBanner: true,
      attaRange: true,
      allProducts: true,
      knowYourFarmer: true,
      reviews: true,
      faq: true,
    },
    theme: {
      pageBg: '#FFFFFF',
      surfaceBg: '#FFFFFF',
      accentColor: '#01422E',
      brandCream: '#EEDCCD',
      darkBg: '#0C1410',
      ctaBg: '#01422E',
      ctaText: '#FFFFFF',
      headingColor: '#01422E',
      bodyColor: '#374151',
      headingFont: 'Merriweather',
      bodyFont: 'Source Sans 3',
      sectionSpacing: 22,
      cardRadius: 12,
    },
    announcement: {
      text: '',
      iconUrl: '',
      iconAlt: '',
      bgColor: '#EEDCCD',
      textColor: '#01422E',
      link: '',
    },
    navbar: {
      logoUrl: '',
      desktopLogoUrl: '',
      brandTitle: '',
      brandTagline: '',
      useCustomMenu: false,
      menuItems: [],
    },
    deliveryBar: {
      deliveryText: '',
      prefixText: '',
      bgColor: '#EEF3EC',
      textColor: '#01422E',
    },
    search: {
      placeholder: 'Search',
      showVoiceSearch: true,
    },
    categories: {
      heading: '',
      itemsPerRow: 3,
      customItems: [],
    },
    catalogue1: createEmptyMobileCatalogue(),
    catalogue2: createEmptyMobileCatalogue(),
    catalogue3: createEmptyMobileCatalogue(),
    catalogue4: createEmptyMobileCatalogue(),
    hero: {
      desktopImageUrl: '',
      mobileImageUrl: '',
      imageAlt: '',
      badge: '',
      heading: '',
      description: '',
      ctaText: '',
      ctaLink: '',
      overlayOpacity: 0.35,
      cropConfig: emptyCrop(),
      slides: [
        {
          id: 'mhero_1',
          mobileImageUrl: '',
          imageAlt: '',
          badge: '',
          heading: '',
          description: '',
          ctaText: '',
          ctaLink: '',
          overlayOpacity: 0.35,
          cropConfig: emptyCrop(),
        },
      ],
    },
    trust: {
      bgColor: '#F6F4EF',
      items: [
        { id: 'mtrust_1', iconUrl: '', iconAlt: '', text: '' },
        { id: 'mtrust_2', iconUrl: '', iconAlt: '', text: '' },
        { id: 'mtrust_3', iconUrl: '', iconAlt: '', text: '' },
        { id: 'mtrust_4', iconUrl: '', iconAlt: '', text: '' },
      ],
    },
    featured: {
      heading: '',
      subtitle: '',
      viewAllText: '',
      viewAllLink: '/products',
      selectedProductIds: [],
    },
    newArrivals: {
      heading: '',
      subtitle: '',
      viewAllText: '',
      viewAllLink: '/products?section=new_arrival',
      selectedProductIds: [],
      maxItems: 8,
    },
    gheeBanner: {
      mobileImageUrl: '',
      imageAlt: '',
      badge: '',
      heading: '',
      description: '',
      ctaText: '',
      ctaLink: '',
      cropConfig: emptyCrop(),
    },
    attaRange: {
      heading: '',
      subtitle: '',
      cards: [
        { id: 'matta_1', mobileImageUrl: '', imageAlt: '', title: '', description: '', ctaText: '', ctaLink: '', cropConfig: emptyCrop() },
        { id: 'matta_2', mobileImageUrl: '', imageAlt: '', title: '', description: '', ctaText: '', ctaLink: '', cropConfig: emptyCrop() },
      ],
    },
    products: {
      heading: '',
      subtitle: '',
      viewAllText: '',
      viewAllLink: '/products',
      selectedProductIds: [],
      priorityKeywords: ['a2 bilona cow ghee', 'high protein atta', 'multigrain atta'],
      maxItems: 12,
    },
    knowYourFarmer: {
      mobileImageUrl: '',
      imageAlt: '',
      badge: '',
      heading: '',
      description: '',
      ctaText: '',
      ctaLink: '/farm-life',
      cropConfig: emptyCrop(),
    },
    reviews: {
      heading: '',
      subtitle: '',
    },
    faq: {
      heading: '',
      items: [],
    },
    welcome: {
      subtitle: '',
      heading: '',
      description: '',
      badgeBg: '#EEDCCD',
    },
  };
}

function clamp(v, min, max, fb) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fb;
  return Math.min(max, Math.max(min, n));
}

function mergeCrop(raw) {
  return {
    posX: clamp(raw?.posX, 0, 100, 50),
    posY: clamp(raw?.posY, 0, 100, 50),
    zoom: clamp(raw?.zoom, 1, 2, 1),
  };
}

function mergeMobileCatalogue(rawCat) {
  const base = createEmptyMobileCatalogue();
  if (!rawCat || typeof rawCat !== 'object') return base;
  return {
    ...base,
    ...rawCat,
    mode: rawCat.mode === 'manual' ? 'manual' : 'auto',
    categoryName: String(rawCat.categoryName || '').trim(),
    selectedProductIds: Array.isArray(rawCat.selectedProductIds)
      ? rawCat.selectedProductIds.map(String).filter(Boolean)
      : [],
    maxItems: clamp(rawCat.maxItems, 1, 24, 8),
  };
}

export function mergeMobileLayout(raw) {
  const base = createEmptyMobileLayout();
  if (!raw || typeof raw !== 'object') return base;

  const incomingOrder = Array.isArray(raw.sectionOrder) ? raw.sectionOrder : [];
  const mappedOrder = incomingOrder.map((k) => (k === 'products' ? 'allProducts' : k));
  const hasCatalogues = MOBILE_CATALOGUE_KEYS.some((k) => mappedOrder.includes(k));
  const validOrder = [];
  if (hasCatalogues) {
    for (const key of mappedOrder) {
      if (DEFAULT_MOBILE_SECTION_ORDER.includes(key) && !validOrder.includes(key)) {
        validOrder.push(key);
      }
    }
    for (const key of DEFAULT_MOBILE_SECTION_ORDER) {
      if (!validOrder.includes(key)) validOrder.push(key);
    }
  } else {
    // Migrate legacy saved order cleanly: hero -> categories -> trust -> featured -> catalogue1..4 -> remaining
    const baseWithoutPlaced = mappedOrder.filter(
      (k) =>
        DEFAULT_MOBILE_SECTION_ORDER.includes(k) &&
        !['hero', 'categories', 'trust', 'featured', ...MOBILE_CATALOGUE_KEYS].includes(k)
    );
    validOrder.push('hero', 'categories', 'trust', 'featured', ...MOBILE_CATALOGUE_KEYS);
    for (const key of baseWithoutPlaced) {
      if (!validOrder.includes(key)) validOrder.push(key);
    }
    for (const key of DEFAULT_MOBILE_SECTION_ORDER) {
      if (!validOrder.includes(key)) validOrder.push(key);
    }
  }

  const vis = { ...base.visibility, ...(raw.visibility || {}) };
  if (raw.visibility?.products !== undefined && raw.visibility?.allProducts === undefined) {
    vis.allProducts = raw.visibility.products !== false;
  }

  const heroSlides =
    Array.isArray(raw.hero?.slides) && raw.hero.slides.length > 0
      ? raw.hero.slides.map((s, i) => ({
          id: s?.id || `mhero_${i + 1}`,
          mobileImageUrl: s?.mobileImageUrl || '',
          imageAlt: s?.imageAlt || '',
          badge: s?.badge || '',
          heading: s?.heading || '',
          description: s?.description || '',
          ctaText: s?.ctaText || '',
          ctaLink: s?.ctaLink || '',
          overlayOpacity: clamp(s?.overlayOpacity, 0, 0.85, 0.35),
          cropConfig: mergeCrop(s?.cropConfig),
        }))
      : [
          {
            id: 'mhero_1',
            mobileImageUrl: raw.hero?.mobileImageUrl || '',
            imageAlt: raw.hero?.imageAlt || '',
            badge: raw.hero?.badge || '',
            heading: raw.hero?.heading || '',
            description: raw.hero?.description || '',
            ctaText: raw.hero?.ctaText || '',
            ctaLink: raw.hero?.ctaLink || '',
            overlayOpacity: clamp(raw.hero?.overlayOpacity, 0, 0.85, 0.35),
            cropConfig: mergeCrop(raw.hero?.cropConfig),
          },
        ];

  return {
    sectionOrder: validOrder,
    visibility: vis,
    theme: {
      ...base.theme,
      ...(raw.theme || {}),
      sectionSpacing: clamp(raw.theme?.sectionSpacing, 12, 40, base.theme.sectionSpacing),
      cardRadius: clamp(raw.theme?.cardRadius, 6, 22, base.theme.cardRadius),
    },
    announcement: { ...base.announcement, ...(raw.announcement || {}) },
    navbar: {
      ...base.navbar,
      ...(raw.navbar || {}),
      useCustomMenu: Boolean(raw.navbar?.useCustomMenu),
      menuItems: Array.isArray(raw.navbar?.menuItems)
        ? raw.navbar.menuItems.map((m, i) => ({
            id: m?.id || `menu_${i + 1}`,
            title: m?.title || '',
            url: m?.url || '',
            visible: m?.visible !== false,
          }))
        : [],
    },
    deliveryBar: { ...base.deliveryBar, ...(raw.deliveryBar || {}) },
    search: {
      placeholder: raw.search?.placeholder !== undefined && String(raw.search.placeholder).trim() !== ''
        ? String(raw.search.placeholder)
        : 'Search',
      showVoiceSearch: raw.search?.showVoiceSearch !== false,
    },
    categories: {
      ...base.categories,
      ...(raw.categories || {}),
      itemsPerRow: clamp(raw.categories?.itemsPerRow, 2, 4, 3),
      customItems: Array.isArray(raw.categories?.customItems)
        ? raw.categories.customItems.map((c, i) => ({
            id: c?.id || `mcat_${i + 1}`,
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
    catalogue1: mergeMobileCatalogue(raw.catalogue1),
    catalogue2: mergeMobileCatalogue(raw.catalogue2),
    catalogue3: mergeMobileCatalogue(raw.catalogue3),
    catalogue4: mergeMobileCatalogue(raw.catalogue4),
    hero: {
      ...base.hero,
      ...(raw.hero || {}),
      overlayOpacity: clamp(raw.hero?.overlayOpacity, 0, 0.85, 0.35),
      cropConfig: mergeCrop(raw.hero?.cropConfig),
      slides: heroSlides,
    },
    trust: {
      ...base.trust,
      ...(raw.trust || {}),
      items:
        Array.isArray(raw.trust?.items) && raw.trust.items.length > 0
          ? raw.trust.items.map((it, i) => ({
              id: it?.id || `mtrust_${i + 1}`,
              iconUrl: it?.iconUrl || '',
              iconAlt: it?.iconAlt || '',
              text: it?.text || '',
            }))
          : base.trust.items,
    },
    featured: {
      ...base.featured,
      ...(raw.featured || {}),
      selectedProductIds: Array.isArray(raw.featured?.selectedProductIds)
        ? raw.featured.selectedProductIds.map(String).filter(Boolean)
        : [],
    },
    newArrivals: {
      ...base.newArrivals,
      ...(raw.newArrivals || {}),
      selectedProductIds: Array.isArray(raw.newArrivals?.selectedProductIds)
        ? raw.newArrivals.selectedProductIds.map(String).filter(Boolean)
        : [],
      maxItems: clamp(raw.newArrivals?.maxItems, 2, 16, 8),
    },
    gheeBanner: {
      ...base.gheeBanner,
      ...(raw.gheeBanner || {}),
      cropConfig: mergeCrop(raw.gheeBanner?.cropConfig),
    },
    attaRange: {
      ...base.attaRange,
      ...(raw.attaRange || {}),
      cards:
        Array.isArray(raw.attaRange?.cards) && raw.attaRange.cards.length > 0
          ? raw.attaRange.cards.map((c, i) => ({
              id: c?.id || `matta_${i + 1}`,
              mobileImageUrl: c?.mobileImageUrl || '',
              imageAlt: c?.imageAlt || '',
              title: c?.title || '',
              description: c?.description || '',
              ctaText: c?.ctaText || '',
              ctaLink: c?.ctaLink || '',
              cropConfig: mergeCrop(c?.cropConfig),
            }))
          : base.attaRange.cards,
    },
    products: {
      ...base.products,
      ...(raw.products || {}),
      selectedProductIds: Array.isArray(raw.products?.selectedProductIds)
        ? raw.products.selectedProductIds.map(String).filter(Boolean)
        : [],
      priorityKeywords:
        Array.isArray(raw.products?.priorityKeywords) && raw.products.priorityKeywords.length > 0
          ? raw.products.priorityKeywords.map((k) => String(k).trim().toLowerCase()).filter(Boolean)
          : base.products.priorityKeywords,
      maxItems: clamp(raw.products?.maxItems, 2, 24, 12),
    },
    knowYourFarmer: {
      ...base.knowYourFarmer,
      ...(raw.knowYourFarmer || {}),
      cropConfig: mergeCrop(raw.knowYourFarmer?.cropConfig),
    },
    reviews: { ...base.reviews, ...(raw.reviews || {}) },
    faq: {
      ...base.faq,
      ...(raw.faq || {}),
      items: Array.isArray(raw.faq?.items)
        ? raw.faq.items.map((it, i) => ({
            id: it?.id || `mfaq_${i + 1}`,
            question: it?.question || '',
            answer: it?.answer || '',
          }))
        : [],
    },
    welcome: { ...base.welcome, ...(raw.welcome || {}) },
  };
}

export function safeMobileHref(url) {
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

export function heroCropStyle(cropConfig) {
  const posX = clamp(cropConfig?.posX, 0, 100, 50);
  const posY = clamp(cropConfig?.posY, 0, 100, 50);
  const zoom = clamp(cropConfig?.zoom, 1, 2, 1);
  return {
    objectPosition: `${posX}% ${posY}%`,
    transform: zoom > 1 ? `scale(${zoom})` : undefined,
  };
}
