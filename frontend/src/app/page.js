import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import HomePageClient from './HomePageClient';
import { createEmptyHomeLayout, mergeHomeLayout, sortProductsByPriority } from '../lib/homeLayout';
import { createEmptyMobileLayout, mergeMobileLayout } from '../lib/mobileLayout';

export const dynamic = 'force-dynamic';

const BACKEND_API = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:5000/api';
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/+$/, '');

async function fetchJsonSafe(path) {
  try {
    const res = await fetch(`${BACKEND_API}${path}`, { cache: 'no-store' });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

async function fetchHomepageData() {
  const [offerData, catData, prodData, revData, heroData] = await Promise.all([
    fetchJsonSafe('/offers'),
    fetchJsonSafe('/categories'),
    fetchJsonSafe('/products'),
    fetchJsonSafe('/feedback/home'),
    fetchJsonSafe('/hero'),
  ]);

  const layout = offerData?.settings?.homeLayout
    ? mergeHomeLayout(offerData.settings.homeLayout)
    : createEmptyHomeLayout();
  const mobileLayout = offerData?.settings?.mobileLayout
    ? mergeMobileLayout(offerData.settings.mobileLayout)
    : createEmptyMobileLayout();

  return {
    layout,
    mobileLayout,
    categories: Array.isArray(catData?.categories) ? catData.categories : [],
    products: Array.isArray(prodData?.products)
      ? prodData.products.filter((p) => p.status !== 'draft')
      : [],
    reviews: Array.isArray(revData?.reviews) ? revData.reviews : [],
    videoReviews: Array.isArray(revData?.videoReviews) ? revData.videoReviews : [],
    heroSlides: Array.isArray(heroData?.slides)
      ? heroData.slides.filter((s) => s.isActive !== false)
      : [],
  };
}

export async function generateMetadata() {
  const offerData = await fetchJsonSafe('/offers');
  const layout = offerData?.settings?.homeLayout
    ? mergeHomeLayout(offerData.settings.homeLayout)
    : createEmptyHomeLayout();
  const seo = layout.seo || {};

  const title =
    seo.metaTitle?.trim() ||
    layout.hero?.slides?.[0]?.heading?.trim() ||
    'Agrivedam';
  const description =
    seo.metaDescription?.trim() ||
    layout.hero?.slides?.[0]?.description?.trim() ||
    undefined;
  const keywords = seo.metaKeywords?.trim()
    ? seo.metaKeywords
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean)
    : undefined;

  const canonicalRaw = seo.canonicalUrl?.trim() || '/';
  const canonicalUrl = canonicalRaw.startsWith('http')
    ? canonicalRaw
    : `${SITE_URL}${canonicalRaw.startsWith('/') ? '' : '/'}${canonicalRaw}`;

  const rawOg =
    seo.ogImageUrl?.trim() ||
    layout.hero?.slides?.[0]?.desktopImageUrl?.trim() ||
    '';
  const ogImageUrl = rawOg
    ? rawOg.startsWith('http')
      ? rawOg
      : `${SITE_URL}${rawOg.startsWith('/') ? '' : '/'}${rawOg}`
    : undefined;

  const ogTitle = seo.ogTitle?.trim() || title;
  const ogDescription = seo.ogDescription?.trim() || description;

  return {
    title,
    description,
    keywords,
    alternates: { canonical: canonicalUrl },
    robots: { index: true, follow: true },
    openGraph: {
      type: 'website',
      title: ogTitle,
      description: ogDescription,
      url: canonicalUrl,
      siteName: 'Agrivedam',
      ...(ogImageUrl ? { images: [{ url: ogImageUrl, alt: ogTitle }] } : {}),
    },
    twitter: {
      card: ogImageUrl ? 'summary_large_image' : 'summary',
      title: ogTitle,
      description: ogDescription,
      ...(ogImageUrl ? { images: [ogImageUrl] } : {}),
    },
  };
}

function buildStructuredData(layout, products = []) {
  const canonicalRaw = layout.seo?.canonicalUrl?.trim() || '/';
  const homeUrl = canonicalRaw.startsWith('http')
    ? canonicalRaw
    : `${SITE_URL}${canonicalRaw.startsWith('/') ? '' : '/'}${canonicalRaw}`;

  const schemas = [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: 'Agrivedam',
      url: SITE_URL,
      ...(layout.seo?.ogImageUrl ? { logo: layout.seo.ogImageUrl } : {}),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'Agrivedam',
      url: homeUrl,
      potentialAction: {
        '@type': 'SearchAction',
        target: `${SITE_URL}/products?search={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    },
  ];

  const prioritized = sortProductsByPriority(
    products,
    layout.allProducts?.priorityProductIds || [],
    layout.allProducts?.priorityKeywords || []
  ).slice(0, 12);
  if (prioritized.length > 0) {
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      itemListElement: prioritized.map((p, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        url: `${SITE_URL}/products/${encodeURIComponent(p.slug || p._id || p.id)}`,
        name: p.name,
      })),
    });
  }

  const faqItems = (layout.faq?.items || []).filter(
    (it) => String(it.question || '').trim() && String(it.answer || '').trim()
  );
  if (layout.faq?.visible !== false && faqItems.length > 0) {
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqItems.map((it) => ({
        '@type': 'Question',
        name: it.question.trim(),
        acceptedAnswer: {
          '@type': 'Answer',
          text: it.answer.trim(),
        },
      })),
    });
  }

  return schemas;
}

export default async function HomePage() {
  const data = await fetchHomepageData();
  const structuredData = buildStructuredData(data.layout, data.products);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, '\\u003c'),
        }}
      />
      <Navbar />
      <HomePageClient
        initialLayout={data.layout}
        initialMobileLayout={data.mobileLayout}
        initialCategories={data.categories}
        initialProducts={data.products}
        initialReviews={data.reviews}
        initialVideoReviews={data.videoReviews}
        initialHeroSlides={data.heroSlides}
      />
      <Footer />
    </>
  );
}
