const express = require('express');
const router = express.Router();
const Storage = require('../services/storage');
const { protect, adminOnly } = require('../middleware/authMiddleware');

// @route GET /api/products
router.get('/', async (req, res) => {
  try {
    const products = await Storage.getProducts(req.query);
    return res.json({ success: true, count: products.length, products });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route GET /api/products/:id
router.get('/:id', async (req, res) => {
  try {
    const product = await Storage.getProductById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    return res.json({ success: true, product });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route POST /api/products (Admin only)
router.post('/', protect, adminOnly, async (req, res) => {
  try {
    const { name, category, originalPrice, discountPercent, description, stock } = req.body;
    if (!name || !category || originalPrice === undefined || !description) {
      return res.status(400).json({ success: false, message: 'Name, Category, Original Price and Description are required.' });
    }

    const newProduct = await Storage.createProduct(req.body);
    return res.status(201).json({
      success: true,
      message: 'Product created successfully!',
      product: newProduct
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route PUT /api/products/:id (Admin only)
router.put('/:id', protect, adminOnly, async (req, res) => {
  try {
    const updated = await Storage.updateProduct(req.params.id, req.body);
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Product not found for update' });
    }
    return res.json({
      success: true,
      message: 'Product updated successfully!',
      product: updated
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route DELETE /api/products/:id (Admin only)
router.delete('/:id', protect, adminOnly, async (req, res) => {
  try {
    const success = await Storage.deleteProduct(req.params.id);
    if (!success) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    return res.json({ success: true, message: 'Product deleted successfully.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
