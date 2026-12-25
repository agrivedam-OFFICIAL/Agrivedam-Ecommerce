import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import AboutPageClient from './AboutPageClient';
import { createEmptyAboutPageLayout, mergeAboutPageLayout } from '../../lib/aboutLayout';

export const dynamic = 'force-dynamic';

const BACKEND_API = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:5000/api';
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/+$/, '');

async function fetchAboutLayoutServer() {
  try {
    const res = await fetch(`${BACKEND_API}/about`, { cache: 'no-store' });
    if (!res.ok) return createEmptyAboutPageLayout();
    const data = await res.json();
    if (data?.success && data?.content?.aboutPageLayout) {
      return mergeAboutPageLayout(data.content.aboutPageLayout);
    }
    return createEmptyAboutPageLayout();
  } catch {
    return createEmptyAboutPageLayout();
  }
}

export async function generateMetadata() {
  const layout = await fetchAboutLayoutServer();
  const seo = layout.seo || {};

  const title = seo.metaTitle?.trim() || layout.hero?.heading?.trim() || 'About Us | Agrivedam';
  const description = seo.metaDescription?.trim() || layout.hero?.subtitle?.trim() || undefined;
  const keywords = seo.metaKeywords?.trim()
    ? seo.metaKeywords
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean)
    : undefined;

  const canonicalPath = seo.canonicalPath?.trim() || '/about';
  const canonicalUrl = canonicalPath.startsWith('http')
    ? canonicalPath
    : `${SITE_URL}${canonicalPath.startsWith('/') ? '' : '/'}${canonicalPath}`;

  const rawOg = seo.ogImageUrl?.trim() || layout.hero?.imageUrl?.trim() || '';
  const ogImageUrl = rawOg
    ? rawOg.startsWith('http')
      ? rawOg
      : `${SITE_URL}${rawOg.startsWith('/') ? '' : '/'}${rawOg}`
    : undefined;

  return {
    title,
    description,
    keywords,
    alternates: {
      canonical: canonicalUrl,
    },
    robots: {
      index: true,
      follow: true,
    },
    openGraph: {
      type: 'website',
      title,
      description,
      url: canonicalUrl,
      siteName: 'Agrivedam',
      ...(ogImageUrl ? { images: [{ url: ogImageUrl, alt: layout.hero?.imageAlt || title }] } : {}),
    },
    twitter: {
      card: ogImageUrl ? 'summary_large_image' : 'summary',
      title,
      description,
      ...(ogImageUrl ? { images: [ogImageUrl] } : {}),
    },
  };
}

function buildStructuredData(layout) {
  const canonicalPath = layout.seo?.canonicalPath?.trim() || '/about';
  const pageUrl = canonicalPath.startsWith('http')
    ? canonicalPath
    : `${SITE_URL}${canonicalPath.startsWith('/') ? '' : '/'}${canonicalPath}`;

  const aboutSchema = {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    url: pageUrl,
    ...(layout.seo?.metaTitle || layout.hero?.heading
      ? { name: layout.seo?.metaTitle || layout.hero?.heading }
      : {}),
    ...(layout.seo?.metaDescription || layout.hero?.subtitle
      ? { description: layout.seo?.metaDescription || layout.hero?.subtitle }
      : {}),
    mainEntity: {
      '@type': 'Organization',
      name: 'Agrivedam',
      url: SITE_URL,
      ...(layout.hero?.imageUrl ? { image: layout.hero.imageUrl } : {}),
    },
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: `${SITE_URL}/`,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'About Us',
        item: pageUrl,
      },
    ],
  };

  return [aboutSchema, breadcrumbSchema];
}

export default async function AboutPage() {
  const layout = await fetchAboutLayoutServer();
  const structuredData = buildStructuredData(layout);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, '\\u003c'),
        }}
      />
      <Navbar />
      <AboutPageClient initialLayout={layout} />
      <Footer />
    </>
  );
}
