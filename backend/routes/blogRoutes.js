const express = require('express');
const router = express.Router();
const Storage = require('../services/storage');
const { protect, adminOnly } = require('../middleware/authMiddleware');

// @route GET /api/blogs
// @desc Get all blogs (Public: published only; Admin with ?all=true: all blogs)
router.get('/', async (req, res) => {
  try {
    const isAll = req.query.all === 'true';
    const blogs = await Storage.getBlogs({ publishedOnly: !isAll });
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

// @route GET /api/blogs/:id
// @desc Get single blog by ID or slug
router.get('/:id', async (req, res) => {
  try {
    const blog = await Storage.getBlogById(req.params.id);
    if (!blog) {
      return res.status(404).json({ success: false, message: 'Blog article not found' });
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
// @desc Create a new blog (Admin only)
router.post('/', protect, adminOnly, async (req, res) => {
  try {
    const {
      title,
      headingLine,
      description,
      mediaUrl,
      mediaType,
      category,
      author,
      readTime,
      isPublished
    } = req.body;

    if (!title || !description || !mediaUrl) {
      return res.status(400).json({
        success: false,
        message: 'Title, media (image or video), and description are required.'
      });
    }

    // Auto-detect mediaType from URL if not specified
    let detectedType = mediaType || 'image';
    if (!mediaType && typeof mediaUrl === 'string') {
      if (/\.(mp4|webm|mov|m4v)($|\?)/i.test(mediaUrl)) {
        detectedType = 'video';
      }
    }

    const newBlog = await Storage.createBlog({
      title: title.trim(),
      headingLine: headingLine ? headingLine.trim() : '',
      description: description.trim(),
      mediaUrl: mediaUrl.trim(),
      mediaType: detectedType,
      category: category ? category.trim() : 'Organic & Ayurveda',
      author: author ? author.trim() : 'Agrivedam Team',
      readTime: readTime ? readTime.trim() : '3 min read',
      isPublished: isPublished !== false
    });

    return res.status(201).json({
      success: true,
      message: 'Blog article published successfully!',
      blog: newBlog
    });
  } catch (error) {
    console.error('Error creating blog:', error);
    return res.status(500).json({ success: false, message: error.message || 'Failed to create blog' });
  }
});

// @route PUT /api/blogs/:id
// @desc Update an existing blog (Admin only)
router.put('/:id', protect, adminOnly, async (req, res) => {
  try {
    const existing = await Storage.getBlogById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Blog article not found' });
    }

    const {
      title,
      headingLine,
      description,
      mediaUrl,
      mediaType,
      category,
      author,
      readTime,
      isPublished
    } = req.body;

    let detectedType = mediaType || existing.mediaType || 'image';
    if (!mediaType && typeof mediaUrl === 'string') {
      if (/\.(mp4|webm|mov|m4v)($|\?)/i.test(mediaUrl)) {
        detectedType = 'video';
      }
    }

    const updateData = {
      ...(title !== undefined && { title: title.trim() }),
      ...(headingLine !== undefined && { headingLine: headingLine.trim() }),
      ...(description !== undefined && { description: description.trim() }),
      ...(mediaUrl !== undefined && { mediaUrl: mediaUrl.trim() }),
      mediaType: detectedType,
      ...(category !== undefined && { category: category.trim() }),
      ...(author !== undefined && { author: author.trim() }),
      ...(readTime !== undefined && { readTime: readTime.trim() }),
      ...(isPublished !== undefined && { isPublished: Boolean(isPublished) })
    };

    const updatedBlog = await Storage.updateBlog(existing._id || req.params.id, updateData);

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
// @desc Delete a blog (Admin only)
router.delete('/:id', protect, adminOnly, async (req, res) => {
  try {
    const existing = await Storage.getBlogById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Blog article not found' });
    }

    const deleted = await Storage.deleteBlog(existing._id || req.params.id);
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
