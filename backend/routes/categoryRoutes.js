const express = require('express');
const router = express.Router();
const Storage = require('../services/storage');
const { protect, adminOnly, requirePermission } = require('../middleware/authMiddleware');

// @route GET /api/categories
router.get('/', async (req, res) => {
  try {
    const categories = await Storage.getCategories();
    return res.json({ success: true, count: categories.length, categories });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route POST /api/categories (Admin only)
router.post('/', protect, adminOnly, requirePermission('products', 'add'), async (req, res) => {
  try {
    const { name } = req.body;
    if (!name) {
      return res.status(400).json({ success: false, message: 'Category name is required' });
    }
    const category = await Storage.createCategory(req.body);
    return res.status(201).json({
      success: true,
      message: 'Category created successfully',
      category
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route PUT /api/categories/:id (Admin only)
router.put('/:id', protect, adminOnly, requirePermission('products', 'edit'), async (req, res) => {
  try {
    const updated = await Storage.updateCategory(req.params.id, req.body);
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }
    return res.json({
      success: true,
      message: 'Category updated successfully',
      category: updated
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route DELETE /api/categories/:id (Admin only)
router.delete('/:id', protect, adminOnly, requirePermission('products', 'delete'), async (req, res) => {
  try {
    const success = await Storage.deleteCategory(req.params.id);
    if (!success) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }
    return res.json({ success: true, message: 'Category deleted successfully' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
