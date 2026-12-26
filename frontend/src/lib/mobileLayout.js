export const DEFAULT_MOBILE_SECTION_ORDER = ['hero', 'welcome', 'categories', 'products'];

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

export function createEmptyMobileLayout() {
  return {
    sectionOrder: [...DEFAULT_MOBILE_SECTION_ORDER],
    visibility: {
      announcement: true,
      navbar: true,
      search: true,
      hero: true,
      welcome: true,
      categories: true,
      products: true,
    },
    theme: {
      pageBg: '#FDFBF9',
      surfaceBg: '#FFFFFF',
      accentColor: '#01422E',
      ctaBg: '#ECAC10',
      ctaText: '#01422E',
      headingColor: '#01422E',
      bodyColor: '#374151',
      headingFont: 'Merriweather',
      bodyFont: 'Source Sans 3',
      sectionSpacing: 18,
      cardRadius: 14,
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
    search: {
      placeholder: '',
    },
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
      cropConfig: {
        posX: 50,
        posY: 50,
        zoom: 1,
      },
    },
    welcome: {
      subtitle: '',
      heading: '',
      description: '',
      badgeBg: '#EEDCCD',
    },
    categories: {
      heading: '',
      itemsPerRow: 5,
      customItems: [],
    },
    products: {
      heading: '',
      viewAllText: '',
      viewAllLink: '/products',
      selectedProductIds: [],
      maxItems: 6,
    },
  };
}

export function mergeMobileLayout(raw) {
  const base = createEmptyMobileLayout();
  if (!raw || typeof raw !== 'object') return base;

  const incomingOrder = Array.isArray(raw.sectionOrder) ? raw.sectionOrder : [];
  const validOrder = [];
  for (const key of incomingOrder) {
    if (DEFAULT_MOBILE_SECTION_ORDER.includes(key) && !validOrder.includes(key)) {
      validOrder.push(key);
    }
  }
  for (const key of DEFAULT_MOBILE_SECTION_ORDER) {
    if (!validOrder.includes(key)) validOrder.push(key);
  }

  const rawCrop = raw.hero?.cropConfig || {};
  const clampNum = (v, min, max, fb) => {
    const n = Number(v);
    if (!Number.isFinite(n)) return fb;
    return Math.min(max, Math.max(min, n));
  };

  return {
    sectionOrder: validOrder,
    visibility: {
      announcement: raw.visibility?.announcement !== false,
      navbar: raw.visibility?.navbar !== false,
      search: raw.visibility?.search !== false,
      hero: raw.visibility?.hero !== false,
      welcome: raw.visibility?.welcome !== false,
      categories: raw.visibility?.categories !== false,
      products: raw.visibility?.products !== false,
    },
    theme: {
      ...base.theme,
      ...(raw.theme || {}),
      sectionSpacing: clampNum(raw.theme?.sectionSpacing, 0, 48, base.theme.sectionSpacing),
      cardRadius: clampNum(raw.theme?.cardRadius, 0, 28, base.theme.cardRadius),
    },
    announcement: {
      ...base.announcement,
      ...(raw.announcement || {}),
    },
    navbar: {
      ...base.navbar,
      ...(raw.navbar || {}),
      useCustomMenu: Boolean(raw.navbar?.useCustomMenu),
      menuItems: Array.isArray(raw.navbar?.menuItems)
        ? raw.navbar.menuItems.map((item, idx) => ({
            id: item?.id || `menu_${idx + 1}`,
            title: item?.title || '',
            url: item?.url || '',
            visible: item?.visible !== false,
          }))
        : [],
    },
    search: {
      ...base.search,
      ...(raw.search || {}),
    },
    hero: {
      ...base.hero,
      ...(raw.hero || {}),
      overlayOpacity: clampNum(raw.hero?.overlayOpacity, 0, 0.85, base.hero.overlayOpacity),
      cropConfig: {
        posX: clampNum(rawCrop.posX, 0, 100, 50),
        posY: clampNum(rawCrop.posY, 0, 100, 50),
        zoom: clampNum(rawCrop.zoom, 1, 2, 1),
      },
    },
    welcome: {
      ...base.welcome,
      ...(raw.welcome || {}),
    },
    categories: {
      ...base.categories,
      ...(raw.categories || {}),
      itemsPerRow: clampNum(raw.categories?.itemsPerRow, 3, 6, 5),
      customItems: Array.isArray(raw.categories?.customItems)
        ? raw.categories.customItems.map((c, idx) => ({
            id: c?.id || `mcat_${idx + 1}`,
            categoryId: c?.categoryId || '',
            name: c?.name || '',
            imageUrl: c?.imageUrl || '',
            link: c?.link || '',
            order: Number.isFinite(Number(c?.order)) ? Number(c.order) : idx,
            visible: c?.visible !== false,
          }))
        : [],
    },
    products: {
      ...base.products,
      ...(raw.products || {}),
      selectedProductIds: Array.isArray(raw.products?.selectedProductIds)
        ? raw.products.selectedProductIds.map((id) => String(id)).filter(Boolean)
        : [],
      maxItems: clampNum(raw.products?.maxItems, 2, 24, 6),
    },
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
  const posX = Number.isFinite(Number(cropConfig?.posX)) ? Number(cropConfig.posX) : 50;
  const posY = Number.isFinite(Number(cropConfig?.posY)) ? Number(cropConfig.posY) : 50;
  const zoom = Number.isFinite(Number(cropConfig?.zoom)) ? Math.min(2, Math.max(1, Number(cropConfig.zoom))) : 1;
  return {
    objectPosition: `${posX}% ${posY}%`,
    transform: zoom > 1 ? `scale(${zoom})` : undefined,
  };
}
