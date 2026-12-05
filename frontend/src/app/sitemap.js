const BACKEND_API = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:5000/api';
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/+$/, '');

export const dynamic = 'force-dynamic';

export default async function sitemap() {
  const baseRoutes = [
    { url: `${SITE_URL}/`, lastModified: new Date(), changeFrequency: 'daily', priority: 1.0 },
    { url: `${SITE_URL}/products`, lastModified: new Date(), changeFrequency: 'daily', priority: 0.9 },
    { url: `${SITE_URL}/about`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.6 },
    { url: `${SITE_URL}/blogs`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.7 },
    { url: `${SITE_URL}/offers`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.7 },
  ];

  try {
    const res = await fetch(`${BACKEND_API}/products`, { cache: 'no-store' });
    if (!res.ok) return baseRoutes;
    const data = await res.json();
    const products = Array.isArray(data?.products) ? data.products : [];

    const productRoutes = products
      .filter((p) => p.status !== 'draft')
      .map((p) => ({
        url: `${SITE_URL}/products/${encodeURIComponent(p.slug || p._id || p.id)}`,
        lastModified: new Date(p.updatedAt || p.createdAt || Date.now()),
        changeFrequency: 'weekly',
        priority: 0.85,
      }));

    return [...baseRoutes, ...productRoutes];
  } catch (err) {
    return baseRoutes;
  }
}
