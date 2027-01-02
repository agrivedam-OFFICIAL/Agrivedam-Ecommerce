import React from 'react';
import Navbar from '../../../components/Navbar';
import Footer from '../../../components/Footer';
import BlogArticleClient from '../../../components/blog/BlogArticleClient';

const BACKEND_API = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:5000/api';
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://agrivedam.com').replace(/\/+$/, '');

export const dynamic = 'force-dynamic';

async function fetchArticleData(idOrSlug) {
  const [blogRes, allBlogsRes, productsRes] = await Promise.allSettled([
    fetch(`${BACKEND_API}/blogs/${encodeURIComponent(idOrSlug)}`, { cache: 'no-store' }),
    fetch(`${BACKEND_API}/blogs`, { cache: 'no-store' }),
    fetch(`${BACKEND_API}/products`, { cache: 'no-store' }),
  ]);

  let blog = null;
  if (blogRes.status === 'fulfilled' && blogRes.value.ok) {
    try {
      const data = await blogRes.value.json();
      if (data?.blog) blog = data.blog;
    } catch {}
  }

  let allBlogs = [];
  if (allBlogsRes.status === 'fulfilled' && allBlogsRes.value.ok) {
    try {
      const data = await allBlogsRes.value.json();
      if (Array.isArray(data?.blogs)) allBlogs = data.blogs;
    } catch {}
  }

  let allProducts = [];
  if (productsRes.status === 'fulfilled' && productsRes.value.ok) {
    try {
      const data = await productsRes.value.json();
      if (Array.isArray(data?.products)) allProducts = data.products;
    } catch {}
  }

  return { blog, allBlogs, allProducts };
}

export async function generateMetadata({ params }) {
  const { blog } = await fetchArticleData(params.id);
  if (!blog) {
    return { title: 'Article Not Found | Agrivedam' };
  }
  const canonical =
    blog.canonicalUrl || `${SITE_URL}/blogs/${encodeURIComponent(blog.slug || blog._id)}`;
  const title = blog.metaTitle || `${blog.title} | Agrivedam`;
  const description = blog.seoDescription || blog.excerpt || '';
  const image = blog.mediaUrl || '';

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      type: 'article',
      publishedTime: blog.publishDate || blog.createdAt,
      authors: [blog.author || 'Agrivedam Team'],
      ...(image ? { images: [{ url: image, alt: blog.imageAlt || blog.title }] } : {}),
    },
  };
}

export default async function SingleBlogPage({ params }) {
  const { blog, allBlogs, allProducts } = await fetchArticleData(params.id);

  let relatedProducts = [];
  let relatedArticles = [];
  const canonicalUrl = blog
    ? blog.canonicalUrl || `${SITE_URL}/blogs/${encodeURIComponent(blog.slug || blog._id)}`
    : `${SITE_URL}/blogs`;

  if (blog) {
    const prodIds = Array.isArray(blog.relatedProductIds)
      ? blog.relatedProductIds.map(String)
      : [];
    if (prodIds.length > 0) {
      relatedProducts = allProducts.filter(
        (p) =>
          prodIds.includes(String(p._id || '')) ||
          prodIds.includes(String(p.id || '')) ||
          prodIds.includes(String(p.slug || ''))
      );
    }

    const myCats = new Set([
      ...(Array.isArray(blog.contentCategories) ? blog.contentCategories : []),
      ...(Array.isArray(blog.productCategories) ? blog.productCategories : []),
      ...(blog.category ? [blog.category] : []),
    ].map((c) => String(c).toLowerCase()));

    relatedArticles = allBlogs
      .filter((b) => String(b._id || b.slug) !== String(blog._id || blog.slug))
      .map((b) => {
        const cats = [
          ...(Array.isArray(b.contentCategories) ? b.contentCategories : []),
          ...(Array.isArray(b.productCategories) ? b.productCategories : []),
          ...(b.category ? [b.category] : []),
        ].map((c) => String(c).toLowerCase());
        const overlap = cats.filter((c) => myCats.has(c)).length;
        return { blog: b, overlap };
      })
      .sort((a, b) => b.overlap - a.overlap)
      .slice(0, 3)
      .map((x) => x.blog);
  }

  const blogPostingLd = blog
    ? {
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: blog.metaTitle || blog.title,
        description: blog.seoDescription || blog.excerpt || '',
        image: blog.mediaUrl ? [blog.mediaUrl] : undefined,
        datePublished: blog.publishDate || blog.createdAt,
        dateModified: blog.updatedAt || blog.publishDate || blog.createdAt,
        author: { '@type': 'Person', name: blog.author || 'Agrivedam Team' },
        publisher: { '@type': 'Organization', name: 'Agrivedam', url: SITE_URL },
        mainEntityOfPage: { '@type': 'WebPage', '@id': canonicalUrl },
      }
    : null;

  const breadcrumbLd = blog
    ? {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
          { '@type': 'ListItem', position: 2, name: 'Blog', item: `${SITE_URL}/blogs` },
          { '@type': 'ListItem', position: 3, name: blog.title, item: canonicalUrl },
        ],
      }
    : null;

  const faqList = Array.isArray(blog?.faqs)
    ? blog.faqs.filter((f) => f && f.question && f.answer)
    : [];

  const faqLd =
    faqList.length > 0
      ? {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: faqList.map((f) => ({
            '@type': 'Question',
            name: f.question,
            acceptedAnswer: { '@type': 'Answer', text: f.answer },
          })),
        }
      : null;

  return (
    <>
      <Navbar />
      {blogPostingLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(blogPostingLd) }}
        />
      )}
      {breadcrumbLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
        />
      )}
      {faqLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }}
        />
      )}
      <main>
        <BlogArticleClient
          blog={blog}
          relatedProducts={relatedProducts}
          relatedArticles={relatedArticles}
          canonicalUrl={canonicalUrl}
        />
      </main>
      <Footer />
    </>
  );
}
