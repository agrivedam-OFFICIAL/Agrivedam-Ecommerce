const express = require('express');
const router = express.Router();
const Storage = require('../services/storage');
const { protect, adminOnly, requirePermission } = require('../middleware/authMiddleware');

// @route GET /api/only-for-you
// @desc  Get all Only For You items
router.get('/', async (req, res) => {
  try {
    const items = await Storage.getOnlyForYouItems();
    return res.json({ success: true, items });
  } catch (err) {
    console.error('Error fetching only-for-you items:', err);
    return res.status(500).json({ success: false, message: 'Server error fetching Only For You items' });
  }
});

// @route POST /api/only-for-you
// @desc  Create a new Only For You showcase item (Admin only)
router.post('/', protect, adminOnly, requirePermission('media_farms', 'add'), async (req, res) => {
  try {
    const {
      title,
      category,
      description,
      image,
      price,
      originalPrice,
      discountPercent,
      weight,
      badge,
      features,
      buttonText,
      buttonLink,
      isActive,
      order
    } = req.body;

    if (!title || !description || !image) {
      return res.status(400).json({ success: false, message: 'Title, description, and image are required' });
    }

    const newItem = await Storage.createOnlyForYouItem({
      title,
      category: category || '',
      description,
      image,
      price: Number(price) || 0,
      originalPrice: Number(originalPrice) || 0,
      discountPercent: Number(discountPercent) || 0,
      weight: weight || '',
      badge: badge || '',
      features: Array.isArray(features) ? features : (features ? features.split(',').map(f => f.trim()) : undefined),
      buttonText: buttonText || 'Buy Now',
      buttonLink: buttonLink || '/products',
      isActive: isActive !== false,
      order: Number(order) || 0
    });

    return res.status(201).json({
      success: true,
      message: 'Only For You item created successfully!',
      item: newItem
    });
  } catch (err) {
    console.error('Error creating only-for-you item:', err);
    return res.status(500).json({ success: false, message: 'Failed to create Only For You item' });
  }
});

// @route PUT /api/only-for-you/:id
// @desc  Update an Only For You showcase item (Admin only)
router.put('/:id', protect, adminOnly, requirePermission('media_farms', 'edit'), async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const updated = await Storage.updateOnlyForYouItem(id, updateData);
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Item not found' });
    }

    return res.json({
      success: true,
      message: 'Only For You item updated successfully!',
      item: updated
    });
  } catch (err) {
    console.error('Error updating only-for-you item:', err);
    return res.status(500).json({ success: false, message: 'Failed to update item' });
  }
});

// @route DELETE /api/only-for-you/:id
// @desc  Delete an Only For You showcase item (Admin only)
router.delete('/:id', protect, adminOnly, requirePermission('media_farms', 'delete'), async (req, res) => {
  try {
    const { id } = req.params;
    await Storage.deleteOnlyForYouItem(id);
    return res.json({
      success: true,
      message: 'Only For You item deleted successfully!'
    });
  } catch (err) {
    console.error('Error deleting only-for-you item:', err);
    return res.status(500).json({ success: false, message: 'Failed to delete item' });
  }
});

module.exports = router;
