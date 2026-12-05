const express = require('express');
const router = express.Router();
const Storage = require('../services/storage');
const { protect, adminOnly, requirePermission } = require('../middleware/authMiddleware');

// @route GET /api/navbar
router.get('/', async (req, res) => {
  try {
    const sections = await Storage.getNavbarSections();
    return res.json({ success: true, count: sections.length, sections });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route POST /api/navbar (Admin only - add section)
router.post('/', protect, adminOnly, requirePermission('content', 'add'), async (req, res) => {
  try {
    const { title, url } = req.body;
    if (!title || !url) {
      return res.status(400).json({ success: false, message: 'Section title and url are required.' });
    }
    const section = await Storage.createNavbarSection(req.body);
    return res.status(201).json({
      success: true,
      message: 'Navbar section added successfully!',
      section
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route PUT /api/navbar/:id (Admin only - edit section)
router.put('/:id', protect, adminOnly, requirePermission('content', 'edit'), async (req, res) => {
  try {
    const updated = await Storage.updateNavbarSection(req.params.id, req.body);
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Navbar section not found.' });
    }
    return res.json({
      success: true,
      message: 'Navbar section updated successfully!',
      section: updated
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route DELETE /api/navbar/:id (Admin only - delete section)
router.delete('/:id', protect, adminOnly, requirePermission('content', 'delete'), async (req, res) => {
  try {
    const success = await Storage.deleteNavbarSection(req.params.id);
    if (!success) {
      return res.status(404).json({ success: false, message: 'Navbar section not found.' });
    }
    return res.json({ success: true, message: 'Navbar section removed successfully.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
