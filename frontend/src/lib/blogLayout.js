export const BLOG_LAYOUT_STYLES = [
  { id: 'grid2', label: 'Two-column grid', cols: 2 },
  { id: 'grid3', label: 'Three-column grid', cols: 3 },
  { id: 'horizontal', label: 'Horizontal cards', cols: 1 },
  { id: 'image-left', label: 'Image left', cols: 1 },
  { id: 'image-right', label: 'Image right', cols: 1 },
  { id: 'full-editorial', label: 'Full-width banner', cols: 1 },
];

export const IMAGE_RATIO_OPTIONS = [
  { value: '16/10', label: '16:10 (Editorial)' },
  { value: '16/9', label: '16:9 (Widescreen)' },
  { value: '4/3', label: '4:3 (Classic)' },
  { value: '1/1', label: '1:1 (Square)' },
  { value: '21/9', label: '21:9 (Panoramic)' },
];

export const DEFAULT_BLOG_LAYOUT_SECTIONS = [
  {
    id: 'bl_hero',
    key: 'hero',
    kind: 'hero',
    title: 'Hero Banner',
    subtitle: '',
    visible: true,
    order: 0,
    sourceMode: 'auto',
    categorySlug: '',
    manualBlogIds: [],
    maxItems: 1,
    showViewAll: false,
    viewAllLabel: 'View All',
    bgColor: '',
    headingColor: '',
    textColor: '',
    theme: 'light',
    containerWidth: 'full',
    desktop: { layout: 'image-right', columns: 2, imageRatio: '16/10', imagePosition: 'right', minHeight: 360, padTop: 0, padBottom: 0, cardGap: 0, cardRadius: 0, horizontalScroll: false },
    tablet:  { layout: 'image-right', columns: 2, imageRatio: '16/10', imagePosition: 'right', minHeight: 300, padTop: 0, padBottom: 0, cardGap: 0, cardRadius: 0, horizontalScroll: false },
    mobile:  { layout: 'full-editorial', columns: 1, imageRatio: '16/10', imagePosition: 'top', minHeight: 0, padTop: 0, padBottom: 0, cardGap: 0, cardRadius: 0, horizontalScroll: false },
  },
  {
    id: 'bl_search_nav',
    key: 'search_nav',
    kind: 'search_nav',
    title: 'Search & Category Navigation',
    subtitle: '',
    visible: true,
    order: 1,
    sourceMode: 'auto',
    categorySlug: '',
    manualBlogIds: [],
    maxItems: 1,
    showViewAll: false,
    viewAllLabel: '',
    bgColor: '',
    headingColor: '',
    textColor: '',
    theme: 'light',
    containerWidth: 'contained',
    desktop: { layout: 'horizontal', columns: 1, imageRatio: '16/10', imagePosition: 'top', minHeight: 0, padTop: 24, padBottom: 16, cardGap: 10, cardRadius: 12, horizontalScroll: false },
    tablet:  { layout: 'horizontal', columns: 1, imageRatio: '16/10', imagePosition: 'top', minHeight: 0, padTop: 20, padBottom: 14, cardGap: 8, cardRadius: 12, horizontalScroll: true },
    mobile:  { layout: 'horizontal', columns: 1, imageRatio: '16/10', imagePosition: 'top', minHeight: 0, padTop: 16, padBottom: 12, cardGap: 8, cardRadius: 10, horizontalScroll: true },
  },
  {
    id: 'bl_latest',
    key: 'latest',
    kind: 'articles',
    title: 'Latest Articles',
    subtitle: '',
    visible: true,
    order: 2,
    sourceMode: 'auto',
    categorySlug: '',
    manualBlogIds: [],
    maxItems: 2,
    showViewAll: true,
    viewAllLabel: 'View All',
    bgColor: '',
    headingColor: '',
    textColor: '',
    theme: 'light',
    containerWidth: 'contained',
    desktop: { layout: 'horizontal', columns: 1, imageRatio: '16/10', imagePosition: 'left', minHeight: 190, padTop: 28, padBottom: 24, cardGap: 16, cardRadius: 16, horizontalScroll: false },
    tablet:  { layout: 'horizontal', columns: 1, imageRatio: '16/10', imagePosition: 'left', minHeight: 170, padTop: 24, padBottom: 20, cardGap: 14, cardRadius: 14, horizontalScroll: false },
    mobile:  { layout: 'grid2', columns: 1, imageRatio: '16/10', imagePosition: 'top', minHeight: 0, padTop: 18, padBottom: 18, cardGap: 12, cardRadius: 14, horizontalScroll: false },
  },
  {
    id: 'bl_benefits',
    key: 'benefits',
    kind: 'articles',
    title: 'Know the Benefits',
    subtitle: '',
    visible: true,
    order: 3,
    sourceMode: 'auto',
    categorySlug: 'benefits',
    manualBlogIds: [],
    maxItems: 3,
    showViewAll: true,
    viewAllLabel: 'View All',
    bgColor: '',
    headingColor: '',
    textColor: '',
    theme: 'light',
    containerWidth: 'contained',
    desktop: { layout: 'grid3', columns: 3, imageRatio: '16/10', imagePosition: 'top', minHeight: 0, padTop: 24, padBottom: 28, cardGap: 20, cardRadius: 16, horizontalScroll: false },
    tablet:  { layout: 'grid2', columns: 2, imageRatio: '16/10', imagePosition: 'top', minHeight: 0, padTop: 20, padBottom: 24, cardGap: 16, cardRadius: 14, horizontalScroll: false },
    mobile:  { layout: 'grid2', columns: 2, imageRatio: '16/10', imagePosition: 'top', minHeight: 0, padTop: 18, padBottom: 20, cardGap: 12, cardRadius: 12, horizontalScroll: false },
  },
  {
    id: 'bl_myths',
    key: 'myths',
    kind: 'articles',
    title: 'Myths vs Facts',
    subtitle: '',
    visible: true,
    order: 4,
    sourceMode: 'auto',
    categorySlug: 'myths-facts',
    manualBlogIds: [],
    maxItems: 2,
    showViewAll: true,
    viewAllLabel: 'View All',
    bgColor: '#01422E',
    headingColor: '#EEDCCD',
    textColor: '#01422E',
    theme: 'dark',
    containerWidth: 'full',
    desktop: { layout: 'horizontal', columns: 2, imageRatio: '16/10', imagePosition: 'left', minHeight: 150, padTop: 36, padBottom: 36, cardGap: 20, cardRadius: 16, horizontalScroll: false },
    tablet:  { layout: 'horizontal', columns: 2, imageRatio: '16/10', imagePosition: 'left', minHeight: 140, padTop: 28, padBottom: 28, cardGap: 16, cardRadius: 14, horizontalScroll: false },
    mobile:  { layout: 'grid2', columns: 2, imageRatio: '16/10', imagePosition: 'top', minHeight: 0, padTop: 24, padBottom: 24, cardGap: 12, cardRadius: 12, horizontalScroll: true },
  },
  {
    id: 'bl_comparisons',
    key: 'comparisons',
    kind: 'articles',
    title: 'Food Comparisons',
    subtitle: '',
    visible: true,
    order: 5,
    sourceMode: 'auto',
    categorySlug: 'food-comparisons',
    manualBlogIds: [],
    maxItems: 2,
    showViewAll: true,
    viewAllLabel: 'View All',
    bgColor: '',
    headingColor: '',
    textColor: '',
    theme: 'light',
    containerWidth: 'contained',
    desktop: { layout: 'grid2', columns: 2, imageRatio: '16/9', imagePosition: 'top', minHeight: 0, padTop: 28, padBottom: 24, cardGap: 20, cardRadius: 16, horizontalScroll: false },
    tablet:  { layout: 'grid2', columns: 2, imageRatio: '16/9', imagePosition: 'top', minHeight: 0, padTop: 24, padBottom: 20, cardGap: 16, cardRadius: 14, horizontalScroll: false },
    mobile:  { layout: 'grid2', columns: 1, imageRatio: '16/9', imagePosition: 'top', minHeight: 0, padTop: 18, padBottom: 18, cardGap: 12, cardRadius: 12, horizontalScroll: false },
  },
  {
    id: 'bl_traditional',
    key: 'traditional',
    kind: 'articles',
    title: 'Traditional Food Wisdom',
    subtitle: '',
    visible: true,
    order: 6,
    sourceMode: 'auto',
    categorySlug: 'traditional-methods',
    manualBlogIds: [],
    maxItems: 1,
    showViewAll: true,
    viewAllLabel: 'View All',
    bgColor: '',
    headingColor: '',
    textColor: '',
    theme: 'light',
    containerWidth: 'contained',
    desktop: { layout: 'full-editorial', columns: 1, imageRatio: '21/9', imagePosition: 'left', minHeight: 210, padTop: 24, padBottom: 24, cardGap: 16, cardRadius: 16, horizontalScroll: false },
    tablet:  { layout: 'full-editorial', columns: 1, imageRatio: '16/9', imagePosition: 'left', minHeight: 190, padTop: 20, padBottom: 20, cardGap: 14, cardRadius: 14, horizontalScroll: false },
    mobile:  { layout: 'full-editorial', columns: 1, imageRatio: '16/10', imagePosition: 'top', minHeight: 0, padTop: 18, padBottom: 18, cardGap: 12, cardRadius: 14, horizontalScroll: false },
  },
  {
    id: 'bl_recipes',
    key: 'recipes',
    kind: 'articles',
    title: 'From Our Kitchen',
    subtitle: '',
    visible: true,
    order: 7,
    sourceMode: 'auto',
    categorySlug: 'recipes',
    manualBlogIds: [],
    maxItems: 2,
    showViewAll: true,
    viewAllLabel: 'View All',
    bgColor: '',
    headingColor: '',
    textColor: '',
    theme: 'light',
    containerWidth: 'contained',
    desktop: { layout: 'grid2', columns: 2, imageRatio: '16/10', imagePosition: 'top', minHeight: 0, padTop: 24, padBottom: 28, cardGap: 20, cardRadius: 16, horizontalScroll: false },
    tablet:  { layout: 'grid2', columns: 2, imageRatio: '16/10', imagePosition: 'top', minHeight: 0, padTop: 20, padBottom: 24, cardGap: 16, cardRadius: 14, horizontalScroll: false },
    mobile:  { layout: 'grid2', columns: 2, imageRatio: '16/10', imagePosition: 'top', minHeight: 0, padTop: 18, padBottom: 20, cardGap: 12, cardRadius: 12, horizontalScroll: false },
  },
  {
    id: 'bl_farm_stories',
    key: 'farm_stories',
    kind: 'farm_banner',
    title: 'Farm to Kitchen',
    subtitle: '',
    visible: true,
    order: 8,
    sourceMode: 'auto',
    categorySlug: 'farm-stories',
    manualBlogIds: [],
    maxItems: 2,
    showViewAll: false,
    viewAllLabel: 'Learn More',
    bgColor: '',
    headingColor: '',
    textColor: '',
    theme: 'light',
    containerWidth: 'full',
    desktop: { layout: 'image-left', columns: 2, imageRatio: '16/9', imagePosition: 'left', minHeight: 300, padTop: 24, padBottom: 24, cardGap: 0, cardRadius: 0, horizontalScroll: false },
    tablet:  { layout: 'image-left', columns: 2, imageRatio: '16/9', imagePosition: 'left', minHeight: 260, padTop: 20, padBottom: 20, cardGap: 0, cardRadius: 0, horizontalScroll: false },
    mobile:  { layout: 'full-editorial', columns: 1, imageRatio: '16/9', imagePosition: 'top', minHeight: 0, padTop: 16, padBottom: 16, cardGap: 0, cardRadius: 0, horizontalScroll: false },
  },
  {
    id: 'bl_newsletter',
    key: 'newsletter',
    kind: 'newsletter',
    title: 'Newsletter',
    subtitle: '',
    visible: true,
    order: 9,
    sourceMode: 'auto',
    categorySlug: '',
    manualBlogIds: [],
    maxItems: 1,
    showViewAll: false,
    viewAllLabel: '',
    bgColor: '#01422E',
    headingColor: '#EEDCCD',
    textColor: '#EEDCCD',
    theme: 'dark',
    containerWidth: 'full',
    newsletterPlaceholder: 'Enter your email address',
    newsletterButtonText: 'Subscribe',
    desktop: { layout: 'horizontal', columns: 1, imageRatio: '16/10', imagePosition: 'left', minHeight: 0, padTop: 32, padBottom: 32, cardGap: 16, cardRadius: 10, horizontalScroll: false },
    tablet:  { layout: 'horizontal', columns: 1, imageRatio: '16/10', imagePosition: 'left', minHeight: 0, padTop: 28, padBottom: 28, cardGap: 14, cardRadius: 10, horizontalScroll: false },
    mobile:  { layout: 'full-editorial', columns: 1, imageRatio: '16/10', imagePosition: 'top', minHeight: 0, padTop: 24, padBottom: 24, cardGap: 12, cardRadius: 10, horizontalScroll: false },
  },
];

export function createDefaultBlogLayout() {
  return {
    version: 1,
    sections: DEFAULT_BLOG_LAYOUT_SECTIONS.map((s) => ({
      ...s,
      manualBlogIds: [...(s.manualBlogIds || [])],
      desktop: { ...s.desktop },
      tablet: { ...s.tablet },
      mobile: { ...s.mobile },
    })),
  };
}

export function normalizeBlogLayout(raw) {
  const defaults = createDefaultBlogLayout();
  if (!raw || !Array.isArray(raw.sections) || raw.sections.length === 0) return defaults;

  const defaultByKey = new Map(defaults.sections.map((s) => [s.key, s]));
  const merged = raw.sections
    .filter((s) => s && (s.key || s.id))
    .map((s, idx) => {
      const base = defaultByKey.get(s.key) || defaults.sections[3];
      const mergeDev = (devKey) => ({
        ...base[devKey],
        ...(s[devKey] && typeof s[devKey] === 'object' ? s[devKey] : {}),
      });
      return {
        ...base,
        ...s,
        id: String(s.id || base.id || `bl_${s.key || idx}`),
        key: String(s.key || base.key || `section_${idx}`),
        kind: ['hero', 'search_nav', 'articles', 'farm_banner', 'newsletter'].includes(s.kind)
          ? s.kind
          : base.kind || 'articles',
        visible: s.visible !== false,
        showOnDesktop: s.showOnDesktop !== false,
        showOnTablet: s.showOnTablet !== false,
        showOnMobile: s.showOnMobile !== false,
        showSearch: s.showSearch !== false,
        searchPlaceholder: s.searchPlaceholder !== undefined ? String(s.searchPlaceholder) : 'Search articles, topics, or ingredients...',
        selectedCategorySlugs: Array.isArray(s.selectedCategorySlugs) ? s.selectedCategorySlugs.map(String) : [],
        cardOverrides: s.cardOverrides && typeof s.cardOverrides === 'object' ? s.cardOverrides : {},
        customCards: Array.isArray(s.customCards) ? s.customCards : [],
        order: Number.isFinite(Number(s.order)) ? Number(s.order) : idx,
        sourceMode: s.sourceMode === 'manual' ? 'manual' : 'auto',
        manualBlogIds: Array.isArray(s.manualBlogIds) ? s.manualBlogIds.map(String) : [],
        maxItems: Math.min(24, Math.max(1, Number(s.maxItems) || base.maxItems || 3)),
        showViewAll: s.showViewAll !== undefined ? Boolean(s.showViewAll) : Boolean(base.showViewAll),
        desktop: mergeDev('desktop'),
        tablet: mergeDev('tablet'),
        mobile: mergeDev('mobile'),
      };
    });

  // Ensure any newly introduced default section appears if missing
  for (const def of defaults.sections) {
    if (!merged.some((m) => m.key === def.key)) {
      merged.push({ ...def, order: merged.length });
    }
  }

  merged.sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0));
  return {
    version: 1,
    sections: merged.map((s, i) => ({ ...s, order: i })),
  };
}

export function getBlogMediaRecommendation({ section, device = 'desktop', acceptVideo = false } = {}) {
  const safeDevice = device === 'mobile' || device === 'tablet' ? device : 'desktop';
  const deviceLabel = safeDevice === 'mobile' ? 'Mobile' : safeDevice === 'tablet' ? 'Tablet' : 'Desktop';
  const sec = section || {};
  const devCfg = sec[safeDevice] || sec.desktop || {};
  const layoutId = devCfg.layout || (sec.kind === 'hero' ? 'image-right' : 'grid3');
  const styleMeta = BLOG_LAYOUT_STYLES.find((s) => s.id === layoutId);
  const layoutLabel = styleMeta ? styleMeta.label : layoutId;
  const imagePos = devCfg.imagePosition || (layoutId === 'image-right' ? 'right' : layoutId === 'image-left' || layoutId === 'horizontal' ? 'left' : 'top');
  const cols = Math.min(4, Math.max(1, Number(devCfg.columns) || (layoutId === 'grid3' ? 3 : layoutId === 'grid2' ? 2 : 1)));

  const ratioRaw = String(devCfg.imageRatio || (sec.kind === 'farm_banner' ? '16/9' : '16/10')).trim();
  const [rwRaw, rhRaw] = ratioRaw.split('/').map((n) => Number(n));
  const rw = Number.isFinite(rwRaw) && rwRaw > 0 ? rwRaw : 16;
  const rh = Number.isFinite(rhRaw) && rhRaw > 0 ? rhRaw : 10;

  const isStacked = layoutId === 'full-editorial' || imagePos === 'top';
  const isSideBySide =
    layoutId === 'horizontal' ||
    layoutId === 'image-left' ||
    layoutId === 'image-right' ||
    (layoutId === 'full-editorial' && (imagePos === 'left' || imagePos === 'right'));

  let width = 800;
  if (sec.kind === 'hero' || sec.kind === 'farm_banner') {
    if (safeDevice === 'desktop') width = isStacked ? 1600 : 1200;
    else if (safeDevice === 'tablet') width = isStacked ? 1200 : 900;
    else width = 800;
  } else if (isSideBySide && layoutId !== 'full-editorial') {
    if (safeDevice === 'desktop') width = cols >= 2 ? 640 : 800;
    else if (safeDevice === 'tablet') width = cols >= 2 ? 520 : 640;
    else width = 640;
  } else if (layoutId === 'full-editorial') {
    if (safeDevice === 'desktop') width = isSideBySide ? 1000 : 1440;
    else if (safeDevice === 'tablet') width = isSideBySide ? 720 : 1024;
    else width = 800;
  } else {
    if (safeDevice === 'desktop') width = cols >= 4 ? 600 : cols === 3 ? 800 : cols === 2 ? 960 : 1280;
    else if (safeDevice === 'tablet') width = cols >= 3 ? 640 : cols === 2 ? 720 : 960;
    else width = cols >= 2 ? 540 : 760;
  }

  const height = Math.max(200, Math.round(((width * rh) / rw) / 2) * 2);

  return {
    device: safeDevice,
    deviceLabel,
    layoutId,
    layoutLabel,
    width,
    height,
    dimensions: `${width} × ${height} px`,
    aspectRatio: `${rw}:${rh}`,
    imageFormats: 'JPG, PNG, WebP, AVIF',
    imageMaxSize: '5 MB',
    acceptVideo: Boolean(acceptVideo),
    videoFormats: acceptVideo ? 'MP4, WebM' : null,
    videoMaxSize: acceptVideo ? '60 MB' : null,
  };
}
