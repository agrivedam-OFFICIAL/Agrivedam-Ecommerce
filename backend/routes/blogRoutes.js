const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const Storage = require('../services/storage');
const { protect, adminOnly, requirePermission, ADMIN_ROLES } = require('../middleware/authMiddleware');

async function resolveAdminCaller(req) {
  if (!req.headers.authorization || !req.headers.authorization.startsWith('Bearer')) return null;
  try {
    const token = req.headers.authorization.split(' ')[1];
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || 'agrivedam_super_secret_jwt_key_2026_vedic_purity'
    );
    const user = await Storage.getUserById(decoded.id);
    if (user && !user.isBlocked && ADMIN_ROLES.includes(String(user.role || '').toLowerCase())) {
      return user;
    }
  } catch {}
  return null;
}

// Helper to sanitize blog array fields
const sanitizeStringList = (arr) =>
  Array.isArray(arr)
    ? [...new Set(arr.map((s) => String(s || '').trim().toLowerCase()).filter(Boolean))]
    : [];

const sanitizeIdList = (arr) =>
  Array.isArray(arr)
    ? [...new Set(arr.map((s) => String(s || '').trim()).filter(Boolean))]
    : [];

const sanitizeReferences = (arr) =>
  Array.isArray(arr)
    ? arr
        .filter((r) => r && (String(r.title || '').trim() || String(r.url || '').trim()))
        .map((r) => ({
          title: String(r.title || r.url || '').trim(),
          url: String(r.url || '').trim(),
        }))
    : [];

const sanitizeFaqs = (arr) =>
  Array.isArray(arr)
    ? arr
        .filter((f) => f && String(f.question || '').trim() && String(f.answer || '').trim())
        .map((f) => ({
          question: String(f.question).trim(),
          answer: String(f.answer).trim(),
        }))
    : [];

// @route GET /api/blogs/layout
router.get('/layout', async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    const wantDraft = req.query.mode === 'draft';
    let includeDraft = false;
    if (wantDraft) {
      const adminUser = await resolveAdminCaller(req);
      includeDraft = Boolean(adminUser);
    }
    const data = await Storage.getBlogLayoutConfig({ includeDraft });
    return res.json({ success: true, ...data });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to load blog layout configuration' });
  }
});

// @route PUT /api/blogs/layout/draft
router.put('/layout/draft', protect, adminOnly, requirePermission('content', 'edit'), async (req, res) => {
  try {
    const layout = req.body?.layout || req.body;
    const saved = await Storage.saveBlogLayoutDraft(layout, req.user);
    return res.json({ success: true, message: 'Blog layout draft saved! Live page is unchanged until published.', layoutDraft: saved });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || 'Failed to save blog layout draft' });
  }
});

// @route POST /api/blogs/layout/publish
router.post('/layout/publish', protect, adminOnly, requirePermission('content', 'edit'), async (req, res) => {
  try {
    const layout = req.body?.layout || null;
    const result = await Storage.publishBlogLayout(layout, req.user);
    return res.json({ success: true, message: 'Blog layout published live!', ...result });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message || 'Failed to publish blog layout' });
  }
});

// @route POST /api/blogs/layout/reset
router.post('/layout/reset', protect, adminOnly, requirePermission('content', 'edit'), async (req, res) => {
  try {
    await Storage.resetBlogLayoutDraft(req.user);
    return res.json({ success: true, message: 'Blog layout draft reset to default structure.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || 'Failed to reset blog layout draft' });
  }
});

// @route GET /api/blogs/page-config
router.get('/page-config', async (req, res) => {
  try {
    const config = await Storage.getBlogPageConfig();
    return res.json({ success: true, config });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to load blog page configuration' });
  }
});

// @route PUT /api/blogs/page-config
router.put('/page-config', protect, adminOnly, requirePermission('content', 'edit'), async (req, res) => {
  try {
    const config = await Storage.updateBlogPageConfig(req.body || {}, req.user);
    return res.json({ success: true, message: 'Blog page configuration saved!', config });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || 'Failed to save blog page configuration' });
  }
});

// @route GET /api/blogs/homepage-config
router.get('/homepage-config', async (req, res) => {
  try {
    const [config, publishedBlogs] = await Promise.all([
      Storage.getBlogHomepageConfig(),
      Storage.getBlogs({ publishedOnly: true }),
    ]);

    let homepageBlogs = [];
    if (config.showOnHomepage) {
      const featured = publishedBlogs.filter((b) => Boolean(b.isFeatured));
      homepageBlogs = featured.slice(0, Number(config.maxCards || 3));
    }

    return res.json({
      success: true,
      config,
      blogs: homepageBlogs,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to load homepage blog settings' });
  }
});

// @route PUT /api/blogs/homepage-config
router.put('/homepage-config', protect, adminOnly, requirePermission('content', 'edit'), async (req, res) => {
  try {
    const config = await Storage.updateBlogHomepageConfig(req.body, req.user);
    return res.json({ success: true, message: 'Homepage blog display settings saved!', config });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route GET /api/blogs
// @desc Get all blogs (Public: published only; Authenticated Admin with ?all=true: all statuses)
router.get('/', async (req, res) => {
  try {
    const wantAll = req.query.all === 'true';
    let isAuthorizedAdmin = false;
    if (wantAll) {
      const adminUser = await resolveAdminCaller(req);
      isAuthorizedAdmin = Boolean(adminUser);
    }

    let blogs = await Storage.getBlogs({ publishedOnly: !isAuthorizedAdmin });

    const qContentCat = String(req.query.contentCategory || '').trim().toLowerCase();
    const qProductCat = String(req.query.productCategory || '').trim().toLowerCase();
    const qSearch = String(req.query.q || '').trim().toLowerCase();

    if (qContentCat && qContentCat !== 'all-posts' && qContentCat !== 'all') {
      blogs = blogs.filter((b) => {
        const list = Array.isArray(b.contentCategories) ? b.contentCategories.map((c) => String(c).toLowerCase()) : [];
        const legacy = String(b.category || '').toLowerCase();
        return list.includes(qContentCat) || legacy.includes(qContentCat.replace(/-/g, ' '));
      });
    }
    if (qProductCat && qProductCat !== 'all-products' && qProductCat !== 'all') {
      blogs = blogs.filter((b) => {
        const list = Array.isArray(b.productCategories) ? b.productCategories.map((c) => String(c).toLowerCase()) : [];
        return list.includes(qProductCat);
      });
    }
    if (qSearch) {
      blogs = blogs.filter((b) => {
        const hay = `${b.title || ''} ${b.headingLine || ''} ${b.excerpt || ''} ${b.description || ''} ${b.category || ''} ${(b.contentCategories || []).join(' ')} ${(b.productCategories || []).join(' ')}`.toLowerCase();
        return hay.includes(qSearch);
      });
    }

    return res.json({
      success: true,
      count: blogs.length,
      blogs
    });
  } catch (error) {
    console.error('Error fetching blogs:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch blogs' });
  }
});

// @route PUT /api/blogs/reorder
router.put('/reorder', protect, adminOnly, requirePermission('content', 'edit'), async (req, res) => {
  try {
    const blogs = await Storage.reorderBlogs(req.body?.orderedIds, req.user);
    return res.json({ success: true, blogs });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route GET /api/blogs/:id
// @desc Get single blog by ID or slug (Public: published only; Admin can preview unpublished)
router.get('/:id', async (req, res) => {
  try {
    const adminUser = await resolveAdminCaller(req);
    const blog = await Storage.getBlogById(req.params.id, { includeUnpublished: Boolean(adminUser) });
    if (!blog) {
      return res.status(404).json({ success: false, message: 'Blog article not found or unpublished' });
    }
    return res.json({
      success: true,
      blog
    });
  } catch (error) {
    console.error('Error fetching single blog:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch blog article' });
  }
});

// @route POST /api/blogs
// @desc Create a new blog (Admin with blogs module access)
router.post('/', protect, adminOnly, requirePermission('content', 'add'), async (req, res) => {
  try {
    const {
      title,
      slug,
      headingLine,
      excerpt,
      description,
      metaTitle,
      seoDescription,
      canonicalUrl,
      mediaUrl,
      mobileMediaUrl,
      mediaType,
      imageAlt,
      category,
      contentCategories,
      productCategories,
      sectionKeys,
      references,
      faqs,
      relatedProductIds,
      author,
      readTime,
      publishDate,
      status,
      scheduledAt,
      isPublished,
      isFeatured,
      displayOrder
    } = req.body;

    const effectiveStatus = status || (isPublished === false ? 'draft' : 'published');
    if (!title || !description) {
      return res.status(400).json({
        success: false,
        message: 'Title and article content are required.'
      });
    }
    if (effectiveStatus === 'published' && !mediaUrl) {
      return res.status(400).json({
        success: false,
        message: 'Featured image or video is required to publish an article.'
      });
    }
    if (status === 'scheduled' && !scheduledAt) {
      return res.status(400).json({
        success: false,
        message: 'Please select a scheduled date and time for Scheduled Publish.'
      });
    }

    let detectedType = mediaType || 'image';
    if (!mediaType && typeof mediaUrl === 'string') {
      if (/\.(mp4|webm|mov|m4v)($|\?)/i.test(mediaUrl)) {
        detectedType = 'video';
      }
    }

    const cleanContentCats = sanitizeStringList(contentCategories);
    const cleanProductCats = sanitizeStringList(productCategories);

    const newBlog = await Storage.createBlog({
      title: title.trim(),
      ...(slug ? { slug: slug.trim() } : {}),
      headingLine: headingLine ? headingLine.trim() : '',
      excerpt: excerpt ? excerpt.trim() : '',
      description: description.trim(),
      metaTitle: metaTitle ? String(metaTitle).trim() : '',
      seoDescription: seoDescription ? seoDescription.trim() : '',
      canonicalUrl: canonicalUrl ? String(canonicalUrl).trim() : '',
      mediaUrl: mediaUrl ? mediaUrl.trim() : '',
      mobileMediaUrl: mobileMediaUrl ? String(mobileMediaUrl).trim() : '',
      mediaType: detectedType,
      imageAlt: imageAlt ? imageAlt.trim() : title.trim(),
      category: category ? category.trim() : (cleanContentCats[0] || cleanProductCats[0] || ''),
      contentCategories: cleanContentCats,
      productCategories: cleanProductCats,
      sectionKeys: sanitizeStringList(sectionKeys),
      references: sanitizeReferences(references),
      faqs: sanitizeFaqs(faqs),
      relatedProductIds: sanitizeIdList(relatedProductIds),
      author: author ? author.trim() : 'Agrivedam Team',
      readTime: readTime ? readTime.trim() : '3 min read',
      publishDate: publishDate || new Date().toISOString(),
      status: effectiveStatus,
      scheduledAt: scheduledAt || null,
      isPublished: status ? status === 'published' : isPublished !== false,
      isFeatured: Boolean(isFeatured),
      displayOrder: Number(displayOrder ?? 0),
    }, req.user);

    return res.status(201).json({
      success: true,
      message: newBlog.status === 'draft'
        ? 'Blog article saved as Draft!'
        : newBlog.status === 'scheduled'
        ? 'Blog article scheduled for publishing!'
        : 'Blog article published successfully!',
      blog: newBlog
    });
  } catch (error) {
    console.error('Error creating blog:', error);
    return res.status(500).json({ success: false, message: error.message || 'Failed to create blog' });
  }
});

// @route PUT /api/blogs/:id
// @desc Update an existing blog (Admin with blogs module access)
router.put('/:id', protect, adminOnly, requirePermission('content', 'edit'), async (req, res) => {
  try {
    const existing = await Storage.getBlogById(req.params.id, { includeUnpublished: true });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Blog article not found' });
    }

    const {
      title,
      slug,
      headingLine,
      excerpt,
      description,
      metaTitle,
      seoDescription,
      canonicalUrl,
      mediaUrl,
      mobileMediaUrl,
      mediaType,
      imageAlt,
      category,
      contentCategories,
      productCategories,
      sectionKeys,
      references,
      faqs,
      relatedProductIds,
      author,
      readTime,
      publishDate,
      status,
      scheduledAt,
      isPublished,
      isFeatured,
      displayOrder
    } = req.body;

    if (status === 'scheduled' && !scheduledAt && !existing.scheduledAt) {
      return res.status(400).json({
        success: false,
        message: 'Please provide scheduled publish date & time.'
      });
    }

    let detectedType = mediaType || existing.mediaType || 'image';
    if (!mediaType && typeof mediaUrl === 'string') {
      if (/\.(mp4|webm|mov|m4v)($|\?)/i.test(mediaUrl)) {
        detectedType = 'video';
      }
    }

    const updateData = {
      ...(title !== undefined && { title: title.trim() }),
      ...(slug !== undefined && { slug: slug.trim() }),
      ...(headingLine !== undefined && { headingLine: headingLine.trim() }),
      ...(excerpt !== undefined && { excerpt: excerpt.trim() }),
      ...(description !== undefined && { description: description.trim() }),
      ...(metaTitle !== undefined && { metaTitle: String(metaTitle).trim() }),
      ...(seoDescription !== undefined && { seoDescription: seoDescription.trim() }),
      ...(canonicalUrl !== undefined && { canonicalUrl: String(canonicalUrl).trim() }),
      ...(mediaUrl !== undefined && { mediaUrl: mediaUrl.trim() }),
      ...(mobileMediaUrl !== undefined && { mobileMediaUrl: String(mobileMediaUrl).trim() }),
      mediaType: detectedType,
      ...(imageAlt !== undefined && { imageAlt: imageAlt.trim() }),
      ...(category !== undefined && { category: category.trim() }),
      ...(contentCategories !== undefined && { contentCategories: sanitizeStringList(contentCategories) }),
      ...(productCategories !== undefined && { productCategories: sanitizeStringList(productCategories) }),
      ...(sectionKeys !== undefined && { sectionKeys: sanitizeStringList(sectionKeys) }),
      ...(references !== undefined && { references: sanitizeReferences(references) }),
      ...(faqs !== undefined && { faqs: sanitizeFaqs(faqs) }),
      ...(relatedProductIds !== undefined && { relatedProductIds: sanitizeIdList(relatedProductIds) }),
      ...(author !== undefined && { author: author.trim() }),
      ...(readTime !== undefined && { readTime: readTime.trim() }),
      ...(publishDate !== undefined && { publishDate }),
      ...(status !== undefined && { status }),
      ...(scheduledAt !== undefined && { scheduledAt }),
      ...(isPublished !== undefined && { isPublished: Boolean(isPublished) }),
      ...(isFeatured !== undefined && { isFeatured: Boolean(isFeatured) }),
      ...(displayOrder !== undefined && { displayOrder: Number(displayOrder) }),
    };

    const updatedBlog = await Storage.updateBlog(existing._id || req.params.id, updateData, req.user);

    return res.json({
      success: true,
      message: 'Blog article updated successfully!',
      blog: updatedBlog
    });
  } catch (error) {
    console.error('Error updating blog:', error);
    return res.status(500).json({ success: false, message: error.message || 'Failed to update blog' });
  }
});

// @route DELETE /api/blogs/:id
router.delete('/:id', protect, adminOnly, requirePermission('content', 'delete'), async (req, res) => {
  try {
    const existing = await Storage.getBlogById(req.params.id, { includeUnpublished: true });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Blog article not found' });
    }

    const deleted = await Storage.deleteBlog(existing._id || req.params.id, req.user);
    if (!deleted) {
      return res.status(400).json({ success: false, message: 'Failed to delete blog article' });
    }

    return res.json({
      success: true,
      message: 'Blog article deleted successfully!'
    });
  } catch (error) {
    console.error('Error deleting blog:', error);
    return res.status(500).json({ success: false, message: error.message || 'Failed to delete blog' });
  }
});

module.exports = router;
