const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const Storage = require('../services/storage');
const { protect, adminOnly, requirePermission, ADMIN_ROLES } = require('../middleware/authMiddleware');

async function getOptionalAdminUser(req) {
  try {
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      const token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'agrivedam_super_secret_jwt_key_2026_vedic_purity');
      const user = await Storage.getUserById(decoded.id);
      if (user && !user.isBlocked && ADMIN_ROLES.includes(String(user.role || '').toLowerCase())) {
        return user;
      }
    }
  } catch (e) {}
  return null;
}

function validatePublishPayload(body) {
  const errors = [];
  if (!String(body.name || '').trim()) errors.push('Product name is required.');
  if (!String(body.category || '').trim()) errors.push('Category is required.');
  if (!String(body.description || '').trim()) errors.push('Product description is required.');
  const orig = Number(body.originalPrice);
  if (isNaN(orig) || orig <= 0) errors.push('Valid MRP (Original Price > 0) is required.');
  const primaryUrl = String(body.primaryImage?.url || (Array.isArray(body.images) ? body.images[0] : '') || body.image || '').trim();
  if (!primaryUrl || primaryUrl === '/logo.png') {
    errors.push('Primary product image is required before publishing.');
  }
  return errors;
}

// @route GET /api/products
router.get('/', async (req, res) => {
  try {
    const query = { ...req.query };
    if (query.includeDrafts === 'true' || query.includeDrafts === true) {
      const adminUser = await getOptionalAdminUser(req);
      if (!adminUser) {
        query.includeDrafts = false;
      }
    }
    const products = await Storage.getProducts(query);
    return res.json({ success: true, count: products.length, products });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route GET /api/products/check-slug (Admin only)
router.get('/check-slug', protect, adminOnly, requirePermission('products', 'view'), async (req, res) => {
  try {
    const { slug, excludeId } = req.query;
    const result = await Storage.checkSlugAvailability(slug, excludeId || null);
    return res.json({ success: true, ...result });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route GET /api/products/:id/activity (Admin only)
router.get('/:id/activity', protect, adminOnly, requirePermission('products', 'view'), async (req, res) => {
  try {
    const logs = await Storage.getProductActivityLogs(req.params.id, req.query.limit || 50);
    return res.json({ success: true, count: logs.length, logs });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route GET /api/products/:id
router.get('/:id', async (req, res) => {
  try {
    const adminUser = await getOptionalAdminUser(req);
    const includeDrafts = Boolean(adminUser && (req.query.preview === 'true' || req.query.includeDrafts === 'true'));
    const product = await Storage.getProductById(req.params.id, { includeDrafts });
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    const redirectToSlug = product._redirectToSlug || null;
    if (redirectToSlug) {
      delete product._redirectToSlug;
    }
    return res.json({
      success: true,
      product,
      ...(redirectToSlug ? { redirectToSlug } : {}),
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route POST /api/products (Admin / Head / Manager with 'products' permission)
router.post('/', protect, adminOnly, requirePermission('products', 'add'), async (req, res) => {
  try {
    const status = req.body.status === 'draft' ? 'draft' : 'published';
    if (status === 'draft') {
      if (!String(req.body.name || '').trim()) {
        return res.status(400).json({ success: false, message: 'Product name is required even to save a draft.' });
      }
    } else {
      const errors = validatePublishPayload(req.body);
      if (errors.length > 0) {
        return res.status(400).json({ success: false, message: errors[0], validationErrors: errors });
      }
    }

    const newProduct = await Storage.createProduct(req.body, req.user);
    return res.status(201).json({
      success: true,
      message: status === 'draft' ? 'Product draft saved successfully!' : 'Product published successfully!',
      product: newProduct,
    });
  } catch (error) {
    const code = error.statusCode || 500;
    return res.status(code).json({ success: false, message: error.message });
  }
});

// @route PUT /api/products/:id (Admin / Head / Manager with 'products' permission)
router.put('/:id', protect, adminOnly, requirePermission('products', 'edit'), async (req, res) => {
  try {
    const existing = await Storage.getProductById(req.params.id, { includeDrafts: true });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Product not found for update' });
    }
    const nextStatus = req.body.status || existing.status || 'published';
    if (nextStatus === 'published') {
      const merged = { ...existing, ...req.body };
      const errors = validatePublishPayload(merged);
      if (errors.length > 0) {
        return res.status(400).json({ success: false, message: errors[0], validationErrors: errors });
      }
    }

    const updated = await Storage.updateProduct(req.params.id, req.body, req.user);
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Product not found for update' });
    }
    return res.json({
      success: true,
      message: nextStatus === 'draft' ? 'Product draft updated!' : 'Product updated successfully!',
      product: updated,
    });
  } catch (error) {
    const code = error.statusCode || 500;
    return res.status(code).json({ success: false, message: error.message });
  }
});

// @route DELETE /api/products/:id (Admin / Head / Manager with 'products' permission)
router.delete('/:id', protect, adminOnly, requirePermission('products', 'delete'), async (req, res) => {
  try {
    const success = await Storage.deleteProduct(req.params.id, req.user);
    if (!success) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    return res.json({ success: true, message: 'Product deleted successfully.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
