export function createEmptyAboutPageLayout() {
  return {
    seo: {
      metaTitle: '',
      metaDescription: '',
      metaKeywords: '',
      ogImageUrl: '',
      canonicalPath: '/about',
    },
    hero: {
      visible: true,
      eyebrow: '',
      heading: '',
      subtitle: '',
      primaryBtnLabel: '',
      primaryBtnLink: '',
      secondaryBtnLabel: '',
      secondaryBtnLink: '',
      imageUrl: '',
      imageAlt: '',
      cropConfig: { aspect: '16:6', objectPosition: 'center', zoom: 1 },
    },
    story: {
      visible: true,
      eyebrow: '',
      heading: '',
      cardHeading: '',
      body: '',
      image1Url: '',
      image1Alt: '',
      image1Crop: { aspect: '1:1', objectPosition: 'center', zoom: 1 },
      image2Url: '',
      image2Alt: '',
      image2Crop: { aspect: '1:1', objectPosition: 'center', zoom: 1 },
    },
    showcase: {
      visible: true,
      eyebrow: '',
      heading: '',
      cards: [
        {
          id: 'showcase_left',
          title: '',
          description: '',
          imageUrl: '',
          imageAlt: '',
          buttonLabel: '',
          buttonLink: '',
          cropConfig: { aspect: '4:3', objectPosition: 'center', zoom: 1 },
        },
        {
          id: 'showcase_right',
          title: '',
          description: '',
          imageUrl: '',
          imageAlt: '',
          buttonLabel: '',
          buttonLink: '',
          cropConfig: { aspect: '4:3', objectPosition: 'center', zoom: 1 },
        },
      ],
    },
    features: {
      visible: true,
      eyebrow: '',
      heading: '',
      items: [
        { id: 'feature_1', iconImageUrl: '', iconImageAlt: '', title: '', description: '' },
        { id: 'feature_2', iconImageUrl: '', iconImageAlt: '', title: '', description: '' },
        { id: 'feature_3', iconImageUrl: '', iconImageAlt: '', title: '', description: '' },
      ],
    },
    process: {
      visible: true,
      eyebrow: '',
      heading: '',
      steps: [
        { id: 'step_1', step: '01', iconImageUrl: '', iconImageAlt: '', title: '', description: '' },
        { id: 'step_2', step: '02', iconImageUrl: '', iconImageAlt: '', title: '', description: '' },
        { id: 'step_3', step: '03', iconImageUrl: '', iconImageAlt: '', title: '', description: '' },
        { id: 'step_4', step: '04', iconImageUrl: '', iconImageAlt: '', title: '', description: '' },
      ],
    },
    cta: {
      visible: true,
      heading: '',
      subtitle: '',
      buttonLabel: '',
      buttonLink: '',
      backgroundImageUrl: '',
      backgroundImageAlt: '',
    },
  };
}

function mergeCrop(crop, fallback) {
  return {
    aspect: crop?.aspect || fallback.aspect,
    objectPosition: crop?.objectPosition || fallback.objectPosition,
    zoom: Number(crop?.zoom || fallback.zoom || 1),
  };
}

export function mergeAboutPageLayout(raw) {
  const base = createEmptyAboutPageLayout();
  if (!raw || typeof raw !== 'object') return base;
  return {
    seo: { ...base.seo, ...(raw.seo || {}) },
    hero: {
      ...base.hero,
      ...(raw.hero || {}),
      visible: raw.hero?.visible !== false,
      cropConfig: mergeCrop(raw.hero?.cropConfig, base.hero.cropConfig),
    },
    story: {
      ...base.story,
      ...(raw.story || {}),
      visible: raw.story?.visible !== false,
      image1Crop: mergeCrop(raw.story?.image1Crop, base.story.image1Crop),
      image2Crop: mergeCrop(raw.story?.image2Crop, base.story.image2Crop),
    },
    showcase: {
      ...base.showcase,
      ...(raw.showcase || {}),
      visible: raw.showcase?.visible !== false,
      cards:
        Array.isArray(raw.showcase?.cards) && raw.showcase.cards.length > 0
          ? raw.showcase.cards.map((card, i) => ({
              id: card?.id || `showcase_${i + 1}`,
              title: card?.title || '',
              description: card?.description || '',
              imageUrl: card?.imageUrl || '',
              imageAlt: card?.imageAlt || '',
              buttonLabel: card?.buttonLabel || '',
              buttonLink: card?.buttonLink || '',
              cropConfig: mergeCrop(card?.cropConfig, { aspect: '4:3', objectPosition: 'center', zoom: 1 }),
            }))
          : base.showcase.cards,
    },
    features: {
      ...base.features,
      ...(raw.features || {}),
      visible: raw.features?.visible !== false,
      items:
        Array.isArray(raw.features?.items) && raw.features.items.length > 0
          ? raw.features.items.map((item, i) => ({
              id: item?.id || `feature_${i + 1}`,
              iconImageUrl: item?.iconImageUrl || '',
              iconImageAlt: item?.iconImageAlt || '',
              title: item?.title || '',
              description: item?.description || '',
            }))
          : base.features.items,
    },
    process: {
      ...base.process,
      ...(raw.process || {}),
      visible: raw.process?.visible !== false,
      steps:
        Array.isArray(raw.process?.steps) && raw.process.steps.length > 0
          ? raw.process.steps.map((step, i) => ({
              id: step?.id || `step_${i + 1}`,
              step: step?.step || String(i + 1).padStart(2, '0'),
              iconImageUrl: step?.iconImageUrl || '',
              iconImageAlt: step?.iconImageAlt || '',
              title: step?.title || '',
              description: step?.description || '',
            }))
          : base.process.steps,
    },
    cta: {
      ...base.cta,
      ...(raw.cta || {}),
      visible: raw.cta?.visible !== false,
    },
  };
}

export function sanitizeHref(url) {
  const raw = String(url || '').trim();
  if (!raw) return '';
  if (raw.startsWith('/') || raw.startsWith('#')) return raw;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:' || parsed.protocol === 'mailto:' || parsed.protocol === 'tel:') {
      return raw;
    }
  } catch {
    return '';
  }
  return '';
}

export function cropImageStyle(crop) {
  const objectPosition = crop?.objectPosition || 'center';
  const zoom = Math.min(2, Math.max(1, Number(crop?.zoom || 1)));
  return {
    objectPosition,
    transform: zoom > 1 ? `scale(${zoom})` : undefined,
  };
}

export function aspectClassForCrop(aspect, fallback = 'aspect-[4/3]') {
  switch (aspect) {
    case '16:6':
      return 'aspect-[16/7] sm:aspect-[16/6] lg:aspect-[16/5]';
    case '16:9':
      return 'aspect-video';
    case '4:3':
      return 'aspect-[4/3]';
    case '1:1':
      return 'aspect-square';
    default:
      return fallback;
  }
}
