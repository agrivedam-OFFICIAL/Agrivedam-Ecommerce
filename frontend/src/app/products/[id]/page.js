import React from 'react';
import { permanentRedirect } from 'next/navigation';
import ProductDetailClient from './ProductDetailClient';

export const dynamic = 'force-dynamic';

const BACKEND_API = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:5000/api';
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/+$/, '');

function toAbsoluteUrl(url) {
  if (!url) return `${SITE_URL}/logo.png`;
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  return `${SITE_URL}${url.startsWith('/') ? '' : '/'}${url}`;
}

async function fetchProductServer(idOrSlug) {
  try {
    const res = await fetch(`${BACKEND_API}/products/${encodeURIComponent(idOrSlug)}`, {
      cache: 'no-store',
    });
    if (!res.ok) return null;
    return await res.json();
  } catch (err) {
    return null;
  }
}

async function fetchProductReviewsServer(productIdOrSlug) {
  try {
    const res = await fetch(`${BACKEND_API}/feedback/product/${encodeURIComponent(productIdOrSlug)}`, {
      cache: 'no-store',
    });
    if (!res.ok) return null;
    return await res.json();
  } catch (err) {
    return null;
  }
}

export async function generateMetadata({ params }) {
  const resolvedParams = await Promise.resolve(params);
  const idOrSlug = resolvedParams?.id || '';
  const data = await fetchProductServer(idOrSlug);
  const product = data?.product;

  if (!product) {
    return {
      title: 'Product Not Found | Agrivedam',
      description: 'Explore pure certified organic staples from Agrivedam.',
    };
  }

  const canonicalSlug = product.slug || product._id || product.id || idOrSlug;
  const canonicalUrl = product.seo?.canonicalUrl
    ? toAbsoluteUrl(product.seo.canonicalUrl)
    : `${SITE_URL}/products/${canonicalSlug}`;

  const title = (product.seo?.title || `${product.name} | Shop Pure Organic at Agrivedam`).trim();
  const description = (
    product.seo?.metaDescription ||
    (product.description ? product.description.slice(0, 160) : `Shop ${product.name} online at Agrivedam.`)
  ).trim();

  const socialTitle = (product.seo?.socialTitle || title).trim();
  const socialDesc = (product.seo?.socialDescription || description).trim();
  const mainImage = toAbsoluteUrl(
    product.seo?.socialImage ||
    product.primaryImage?.url ||
    product.images?.[0] ||
    product.image ||
    '/logo.png'
  );
  const imgAlt = product.seo?.imageAlt || product.primaryImage?.alt || product.name;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: socialTitle,
      description: socialDesc,
      url: canonicalUrl,
      type: 'website',
      images: [{ url: mainImage, alt: imgAlt }],
    },
    twitter: {
      card: 'summary_large_image',
      title: socialTitle,
      description: socialDesc,
      images: [mainImage],
    },
  };
}

export default async function ProductDetailPage({ params }) {
  const resolvedParams = await Promise.resolve(params);
  const idOrSlug = resolvedParams?.id || '';
  const data = await fetchProductServer(idOrSlug);

  if (data?.redirectToSlug && data.redirectToSlug !== idOrSlug) {
    permanentRedirect(`/products/${data.redirectToSlug}`);
  }

  const product = data?.product || null;
  const reviewData = product
    ? await fetchProductReviewsServer(product._id || product.id || product.slug || idOrSlug)
    : null;

  let jsonLd = null;
  if (product) {
    const canonicalSlug = product.slug || product._id || product.id || idOrSlug;
    const productUrl = `${SITE_URL}/products/${canonicalSlug}`;
    const imgUrl = toAbsoluteUrl(product.primaryImage?.url || product.images?.[0] || product.image || '/logo.png');
    const inStock = product.inStock !== false && Number(product.stock || 0) > 0 && product.stockStatus !== 'Out of Stock';

    jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.name,
      description: product.seo?.metaDescription || product.description || product.name,
      image: [imgUrl],
      sku: product.sku || undefined,
      brand: {
        '@type': 'Brand',
        name: product.brand || 'Agrivedam',
      },
      offers: {
        '@type': 'Offer',
        url: productUrl,
        priceCurrency: 'INR',
        price: Number(product.price || 0),
        availability: inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      },
    };

    const ratingCount = Number(reviewData?.count ?? product.numReviews ?? 0);
    const avgVal = Number(reviewData?.averageRating ?? product.rating ?? 0);
    if (ratingCount > 0 && avgVal > 0) {
      jsonLd.aggregateRating = {
        '@type': 'AggregateRating',
        ratingValue: avgVal,
        reviewCount: ratingCount,
        bestRating: 5,
        worstRating: 1,
      };
    }
  }

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}
      <ProductDetailClient initialProduct={product} initialReviews={reviewData} />
    </>
  );
}
