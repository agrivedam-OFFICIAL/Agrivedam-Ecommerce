import React from 'react';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import BlogJournalClient from '../../components/blog/BlogJournalClient';

const BACKEND_API = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:5000/api';
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://agrivedam.com').replace(/\/+$/, '');

export const dynamic = 'force-dynamic';

async function fetchBlogPageData() {
  const [blogsRes, configRes, layoutRes] = await Promise.allSettled([
    fetch(`${BACKEND_API}/blogs`, { cache: 'no-store' }),
    fetch(`${BACKEND_API}/blogs/page-config`, { cache: 'no-store' }),
    fetch(`${BACKEND_API}/blogs/layout`, { cache: 'no-store' }),
  ]);

  let blogs = [];
  if (blogsRes.status === 'fulfilled' && blogsRes.value.ok) {
    try {
      const data = await blogsRes.value.json();
      if (Array.isArray(data?.blogs)) blogs = data.blogs;
    } catch {}
  }

  let config = null;
  if (configRes.status === 'fulfilled' && configRes.value.ok) {
    try {
      const data = await configRes.value.json();
      if (data?.config) config = data.config;
    } catch {}
  }

  let layoutPublished = null;
  if (layoutRes.status === 'fulfilled' && layoutRes.value.ok) {
    try {
      const data = await layoutRes.value.json();
      if (data?.layoutPublished) layoutPublished = data.layoutPublished;
    } catch {}
  }

  return { blogs, config, layoutPublished };
}

export async function generateMetadata() {
  const { config } = await fetchBlogPageData();
  const seo = config?.seo || {};
  const hero = config?.hero || {};
  const title = seo.metaTitle || hero.heading || 'Blog | Agrivedam';
  const description = seo.metaDescription || hero.description || 'Explore articles, recipes, and guides from Agrivedam.';
  const canonical = seo.canonicalUrl || `${SITE_URL}/blogs`;
  const ogImage = seo.ogImageUrl || hero.desktopImageUrl || '';

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      type: 'website',
      ...(ogImage ? { images: [{ url: ogImage }] } : {}),
    },
  };
}

export default async function BlogsPage() {
  const { blogs, config, layoutPublished } = await fetchBlogPageData();

  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
      { '@type': 'ListItem', position: 2, name: config?.hero?.heading || 'Blog', item: `${SITE_URL}/blogs` },
    ],
  };

  const collectionLd = {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: config?.seo?.metaTitle || config?.hero?.heading || 'Agrivedam Blog',
    description: config?.seo?.metaDescription || config?.hero?.description || '',
    url: `${SITE_URL}/blogs`,
    blogPost: blogs.slice(0, 20).map((b) => ({
      '@type': 'BlogPosting',
      headline: b.title,
      url: `${SITE_URL}/blogs/${encodeURIComponent(b.slug || b._id)}`,
      datePublished: b.publishDate || b.createdAt,
      author: { '@type': 'Person', name: b.author || 'Agrivedam Team' },
    })),
  };

  return (
    <>
      <Navbar />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionLd) }}
      />
      <main>
        <BlogJournalClient
          initialBlogs={blogs}
          initialConfig={config}
          initialLayout={layoutPublished}
        />
      </main>
      <Footer />
    </>
  );
}
