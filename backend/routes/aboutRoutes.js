const express = require('express');
const fs = require('fs');
const path = require('path');
const router = express.Router();
const jwt = require('jsonwebtoken');
const Storage = require('../services/storage');
const { protect, adminOnly, requirePermission, ADMIN_ROLES } = require('../middleware/authMiddleware');

const UPLOADS_ROOT = path.resolve(__dirname, '../uploads');

async function isEditorAuthorized(req) {
  if (req.query.mode === 'editor' && req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      const token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(
        token,
        process.env.JWT_SECRET || 'agrivedam_super_secret_jwt_key_2026_vedic_purity'
      );
      const user = await Storage.getUserById(decoded.id);
      if (user && !user.isBlocked && ADMIN_ROLES.includes(String(user.role || '').toLowerCase())) {
        return true;
      }
    } catch {}
  }
  return false;
}

// @route GET /api/about
// @desc  Get about page content (public gets published only; authenticated admin with ?mode=editor gets draft too)
router.get('/', async (req, res) => {
  try {
    const includeDraft = await isEditorAuthorized(req);

    const content = await Storage.getAboutContent({ includeDraft });
    return res.json({ success: true, content });
  } catch (err) {
    console.error('Error fetching about content:', err);
    return res.status(500).json({ success: false, message: 'Server error fetching about content' });
  }
});

// @route PUT /api/about/corporate-pdf
// @desc  Upload/Update/Remove the Corporate Info PDF from Admin About section
router.put('/corporate-pdf', protect, adminOnly, requirePermission('media_farms', 'edit'), async (req, res) => {
  try {
    const pdfPayload = req.body?.corporateInfoPdf ?? null;
    const saved = await Storage.updateCorporateInfoPdf(pdfPayload, req.user);
    return res.json({
      success: true,
      message: saved
        ? 'Corporate Info PDF updated and published to /corporate!'
        : 'Corporate Info PDF removed from /corporate.',
      corporateInfoPdf: saved,
    });
  } catch (err) {
    console.error('Error updating corporate info PDF:', err);
    return res.status(500).json({ success: false, message: 'Failed to update Corporate Info PDF' });
  }
});

// @route GET /api/about/corporate-pdf/download
// @desc  Download (or inline preview with ?inline=1) the Corporate Info PDF uploaded via Admin About
router.get('/corporate-pdf/download', async (req, res) => {
  try {
    const includeDraft = await isEditorAuthorized(req);
    const content = await Storage.getAboutContent({ includeDraft });
    const draftPdf = includeDraft ? content?.aboutDraft?.corporateInfoPdf : null;
    const pdfInfo = draftPdf || content?.corporateInfoPdf || null;

    if (!pdfInfo || !pdfInfo.url) {
      return res.status(404).json({
        success: false,
        message: 'Corporate Info PDF has not been uploaded yet.',
      });
    }

    const rawUrl = String(pdfInfo.url).trim();
    if (/^https?:\/\//i.test(rawUrl)) {
      return res.redirect(rawUrl);
    }

    if (!rawUrl.startsWith('/uploads/')) {
      return res.status(400).json({
        success: false,
        message: 'Invalid Corporate Info PDF storage path.',
      });
    }

    const relativeSubPath = rawUrl.replace(/^\/uploads\/+/, '');
    const resolvedPath = path.resolve(UPLOADS_ROOT, relativeSubPath);
    if (!resolvedPath.startsWith(UPLOADS_ROOT + path.sep) || !fs.existsSync(resolvedPath)) {
      return res.status(404).json({
        success: false,
        message: 'Corporate Info PDF file was not found on server.',
      });
    }

    const baseName = String(pdfInfo.fileName || 'Agrivedam-Corporate-Info.pdf')
      .replace(/[^\w.\-() ]+/g, '_')
      .trim();
    const safeFileName = baseName.toLowerCase().endsWith('.pdf') ? baseName : `${baseName}.pdf`;
    const isInline = String(req.query.inline || '') === '1';

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `${isInline ? 'inline' : 'attachment'}; filename="${safeFileName}"`);
    return res.sendFile(resolvedPath);
  } catch (err) {
    console.error('Error downloading corporate info PDF:', err);
    return res.status(500).json({ success: false, message: 'Failed to download Corporate Info PDF' });
  }
});

// @route PUT /api/about
// @desc  Save Draft or Publish about page content (Authorized Head / Manager with about permission)
router.put('/', protect, adminOnly, requirePermission('media_farms', 'edit'), async (req, res) => {
  try {
    const updated = await Storage.updateAboutContent(req.body, req.user);
    const isDraft = req.body?.action === 'draft';
    return res.json({
      success: true,
      message: isDraft
        ? 'About Us draft saved! Live page remains unchanged until you click Publish.'
        : 'About Us & Know Your Farms content published successfully!',
      content: updated
    });
  } catch (err) {
    console.error('Error updating about content:', err);
    return res.status(500).json({ success: false, message: 'Failed to update about content' });
  }
});

module.exports = router;
