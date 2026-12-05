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
      const pool = featured.length > 0 ? featured : publishedBlogs;
      homepageBlogs = pool.slice(0, Number(config.maxCards || 3));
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

    const blogs = await Storage.getBlogs({ publishedOnly: !isAuthorizedAdmin });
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
      seoDescription,
      mediaUrl,
      mediaType,
      imageAlt,
      category,
      author,
      readTime,
      publishDate,
      status,
      scheduledAt,
      isPublished,
      isFeatured,
      displayOrder
    } = req.body;

    if (!title || !description || !mediaUrl) {
      return res.status(400).json({
        success: false,
        message: 'Title, media (image or video), and full content are required.'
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

    const newBlog = await Storage.createBlog({
      title: title.trim(),
      ...(slug ? { slug: slug.trim() } : {}),
      headingLine: headingLine ? headingLine.trim() : '',
      excerpt: excerpt ? excerpt.trim() : '',
      description: description.trim(),
      seoDescription: seoDescription ? seoDescription.trim() : '',
      mediaUrl: mediaUrl.trim(),
      mediaType: detectedType,
      imageAlt: imageAlt ? imageAlt.trim() : title.trim(),
      category: category ? category.trim() : 'Organic & Ayurveda',
      author: author ? author.trim() : 'Agrivedam Team',
      readTime: readTime ? readTime.trim() : '3 min read',
      publishDate: publishDate || new Date().toISOString(),
      status: status || (isPublished === false ? 'draft' : 'published'),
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
      seoDescription,
      mediaUrl,
      mediaType,
      imageAlt,
      category,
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
      ...(seoDescription !== undefined && { seoDescription: seoDescription.trim() }),
      ...(mediaUrl !== undefined && { mediaUrl: mediaUrl.trim() }),
      mediaType: detectedType,
      ...(imageAlt !== undefined && { imageAlt: imageAlt.trim() }),
      ...(category !== undefined && { category: category.trim() }),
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
