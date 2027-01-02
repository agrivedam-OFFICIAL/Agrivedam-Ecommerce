const BACKEND_API = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:5000/api';
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/+$/, '');

export const dynamic = 'force-dynamic';

export default async function sitemap() {
  const baseRoutes = [
    { url: `${SITE_URL}/`, lastModified: new Date(), changeFrequency: 'daily', priority: 1.0 },
    { url: `${SITE_URL}/products`, lastModified: new Date(), changeFrequency: 'daily', priority: 0.9 },
    { url: `${SITE_URL}/about`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.7 },
    { url: `${SITE_URL}/farm-life`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.7 },
    { url: `${SITE_URL}/blogs`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.8 },
    { url: `${SITE_URL}/offers`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.7 },
  ];

  const [productsRes, blogsRes] = await Promise.allSettled([
    fetch(`${BACKEND_API}/products`, { cache: 'no-store' }),
    fetch(`${BACKEND_API}/blogs`, { cache: 'no-store' }),
  ]);

  let productRoutes = [];
  if (productsRes.status === 'fulfilled' && productsRes.value.ok) {
    try {
      const data = await productsRes.value.json();
      const products = Array.isArray(data?.products) ? data.products : [];
      productRoutes = products
        .filter((p) => p.status !== 'draft')
        .map((p) => ({
          url: `${SITE_URL}/products/${encodeURIComponent(p.slug || p._id || p.id)}`,
          lastModified: new Date(p.updatedAt || p.createdAt || Date.now()),
          changeFrequency: 'weekly',
          priority: 0.85,
        }));
    } catch {}
  }

  let blogRoutes = [];
  if (blogsRes.status === 'fulfilled' && blogsRes.value.ok) {
    try {
      const data = await blogsRes.value.json();
      const blogs = Array.isArray(data?.blogs) ? data.blogs : [];
      blogRoutes = blogs
        .filter((b) => b.isPublished !== false && b.status !== 'draft' && b.status !== 'unpublished')
        .map((b) => ({
          url: `${SITE_URL}/blogs/${encodeURIComponent(b.slug || b._id || b.id)}`,
          lastModified: new Date(b.updatedAt || b.publishDate || b.createdAt || Date.now()),
          changeFrequency: 'weekly',
          priority: 0.75,
        }));
    } catch {}
  }

  return [...baseRoutes, ...productRoutes, ...blogRoutes];
}
