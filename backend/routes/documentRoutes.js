const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const Storage = require('../services/storage');
const { protect, adminOnly, headOnly, requirePermission } = require('../middleware/authMiddleware');

// Dedicated protected directory OUTSIDE /uploads static route so Private/Draft docs are never publicly reachable!
const DOC_STORAGE_DIR = path.join(__dirname, '..', 'storage', 'company-documents');
const DOC_TMP_DIR = path.join(DOC_STORAGE_DIR, '_chunks');

[DOC_STORAGE_DIR, DOC_TMP_DIR].forEach((dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

// Configurable limits based on infrastructure env variables
const MAX_DOC_FILE_MB = Math.max(1, Number(process.env.COMPANY_DOC_MAX_MB || 50));
const MAX_DOC_QUOTA_MB = Math.max(50, Number(process.env.COMPANY_DOC_QUOTA_MB || 1024)); // 1 GB default workspace quota
const MAX_DOC_FILE_BYTES = MAX_DOC_FILE_MB * 1024 * 1024;
const MAX_DOC_QUOTA_BYTES = MAX_DOC_QUOTA_MB * 1024 * 1024;
const MAX_CHUNK_BYTES = 6 * 1024 * 1024; // 6 MB chunk cap

const chunkUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_CHUNK_BYTES },
});

const singlePdfUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_DOC_FILE_BYTES },
});

function computeStorageUsedBytes() {
  let total = 0;
  try {
    const entries = fs.readdirSync(DOC_STORAGE_DIR, { withFileTypes: true });
    for (const ent of entries) {
      if (ent.isFile() && ent.name.endsWith('.pdf')) {
        const st = fs.statSync(path.join(DOC_STORAGE_DIR, ent.name));
        total += st.size;
      }
    }
  } catch {}
  return total;
}

/**
 * Validate uploaded binary buffer:
 * 1) Strict PDF magic-byte header (%PDF-1.x)
 * 2) Reject Windows PE/ELF executables & active HTML/JS/Launch malware markers
 */
function validatePdfAndScan(filePathOrBuffer) {
  let buf;
  if (Buffer.isBuffer(filePathOrBuffer)) {
    buf = filePathOrBuffer;
  } else {
    buf = fs.readFileSync(filePathOrBuffer);
  }

  if (!buf || buf.length < 32) {
    return { valid: false, reason: 'File is empty or corrupted.' };
  }

  // Check %PDF- magic bytes within first 16 bytes
  const headerSlice = buf.subarray(0, 16).toString('latin1');
  if (!headerSlice.includes('%PDF-')) {
    return { valid: false, reason: 'Invalid file type detected: magic bytes do not match PDF (%PDF-).' };
  }

  // Reject executable polyglots (MZ / ELF)
  if (buf[0] === 0x4D && buf[1] === 0x5A) {
    return { valid: false, reason: 'Security scan rejected file: executable signature detected.' };
  }

  // Scan binary/text tokens for embedded dangerous active launch/script markers
  const headAndTail = (
    buf.subarray(0, Math.min(buf.length, 512 * 1024)).toString('latin1') +
    buf.subarray(Math.max(0, buf.length - 512 * 1024)).toString('latin1')
  );
  if (/<script[\s>]/i.test(headAndTail) || /\/Launch\b/i.test(headAndTail) || /\/JavaScript\s*\(/i.test(headAndTail)) {
    return { valid: false, reason: 'Security scan rejected PDF containing active embedded scripts or /Launch actions.' };
  }

  if (!headAndTail.includes('%%EOF')) {
    // Allow lenient warning only if strictly truncated vs partial? Better enforce proper PDF structure
    // Most valid PDFs end with %%EOF; if missing, still check /Root catalog or reject corrupt partial PDF
    if (!headAndTail.includes('/Root') && !headAndTail.includes('endobj')) {
      return { valid: false, reason: 'Corrupted or incomplete PDF structure detected.' };
    }
  }

  const sha256 = crypto.createHash('sha256').update(buf).digest('hex');
  return { valid: true, sha256, sizeBytes: buf.length };
}

function makeSafeStorageKey(originalName = 'document.pdf') {
  const base = path
    .basename(originalName, path.extname(originalName))
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48) || 'company_doc';
  return `${Date.now()}_${crypto.randomBytes(4).toString('hex')}_${base}.pdf`;
}

// ==========================================
// 1. PUBLIC ENDPOINTS (ONLY EXPLICITLY PUBLISHED DOCUMENTS)
// ==========================================

// @route GET /api/documents/public
router.get('/public', async (req, res) => {
  try {
    const { category, financialYear, search } = req.query;
    const docs = await Storage.getCompanyDocuments({
      publicOnly: true,
      category: category || 'all',
      financialYear: financialYear || 'all',
      search: search || '',
    });

    // Never expose internal editHistory, versions, or storage paths publicly
    const sanitized = docs.map((d) => ({
      _id: d._id,
      title: d.title,
      description: d.description,
      category: d.category,
      financialYear: d.financialYear,
      documentDate: d.documentDate,
      fileName: d.fileName,
      fileSizeBytes: d.fileSizeBytes,
      currentVersion: d.currentVersion || 1,
      updatedAt: d.updatedAt,
      createdAt: d.createdAt,
    }));

    return res.json({ success: true, count: sanitized.length, documents: sanitized });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route GET /api/documents/public/:id/file
router.get('/public/:id/file', async (req, res) => {
  try {
    const doc = await Storage.getCompanyDocumentById(req.params.id);
    if (!doc || String(doc.status || '').toLowerCase() !== 'published') {
      return res.status(404).json({ success: false, message: 'Published document not found or access restricted.' });
    }
    const safeKey = path.basename(String(doc.storageKey || ''));
    const fullPath = path.join(DOC_STORAGE_DIR, safeKey);
    if (!safeKey || !fs.existsSync(fullPath)) {
      return res.status(404).json({ success: false, message: 'Document binary file is missing from storage.' });
    }
    const isDownload = req.query.download === '1' || req.query.download === 'true';
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader(
      'Content-Disposition',
      `${isDownload ? 'attachment' : 'inline'}; filename="${(doc.fileName || 'document.pdf').replace(/"/g, '')}"`
    );
    return fs.createReadStream(fullPath).pipe(res);
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// ==========================================
// 2. ADMIN ENDPOINTS (RBAC + QUOTA + CHUNKED RESUMABLE UPLOAD)
// ==========================================

// @route GET /api/documents/config
router.get('/config', protect, adminOnly, requirePermission('content', 'view'), async (req, res) => {
  const usedBytes = computeStorageUsedBytes();
  return res.json({
    success: true,
    config: {
      maxFileSizeMB: MAX_DOC_FILE_MB,
      maxFileSizeBytes: MAX_DOC_FILE_BYTES,
      storageQuotaMB: MAX_DOC_QUOTA_MB,
      storageQuotaBytes: MAX_DOC_QUOTA_BYTES,
      usedBytes,
      remainingBytes: Math.max(0, MAX_DOC_QUOTA_BYTES - usedBytes),
      chunkSizeBytes: 2 * 1024 * 1024, // 2 MB recommended client chunk
      allowedExtensions: ['.pdf'],
      allowedMimeTypes: ['application/pdf'],
    },
  });
});

// @route GET /api/documents
router.get('/', protect, adminOnly, requirePermission('content', 'view'), async (req, res) => {
  try {
    const { search, category, financialYear, status } = req.query;
    const documents = await Storage.getCompanyDocuments({
      publicOnly: false,
      search: search || '',
      category: category || 'all',
      financialYear: financialYear || 'all',
      status: status || 'all',
    });
    const usedBytes = computeStorageUsedBytes();
    return res.json({
      success: true,
      count: documents.length,
      documents,
      quota: {
        maxFileSizeMB: MAX_DOC_FILE_MB,
        maxFileSizeBytes: MAX_DOC_FILE_BYTES,
        storageQuotaMB: MAX_DOC_QUOTA_MB,
        storageQuotaBytes: MAX_DOC_QUOTA_BYTES,
        usedBytes,
        remainingBytes: Math.max(0, MAX_DOC_QUOTA_BYTES - usedBytes),
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route GET /api/documents/:id/file (Admin preview/download for Draft, Private, Published, Archived, or specific version ?versionKey=)
router.get('/:id/file', protect, adminOnly, requirePermission('content', 'view'), async (req, res) => {
  try {
    const doc = await Storage.getCompanyDocumentById(req.params.id);
    if (!doc) {
      return res.status(404).json({ success: false, message: 'Document not found.' });
    }
    const requestedKey = req.query.versionKey ? path.basename(String(req.query.versionKey)) : path.basename(String(doc.storageKey || ''));
    const fullPath = path.join(DOC_STORAGE_DIR, requestedKey);
    if (!requestedKey || !fs.existsSync(fullPath)) {
      return res.status(404).json({ success: false, message: 'Stored PDF binary not found.' });
    }
    const isDownload = req.query.download === '1' || req.query.download === 'true';
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader(
      'Content-Disposition',
      `${isDownload ? 'attachment' : 'inline'}; filename="${(doc.fileName || 'document.pdf').replace(/"/g, '')}"`
    );
    return fs.createReadStream(fullPath).pipe(res);
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route POST /api/documents/upload-init (Validate quota + limits before chunked transfer)
router.post('/upload-init', protect, adminOnly, requirePermission('content', 'add'), async (req, res) => {
  try {
    const { fileName, fileSize, mimeType } = req.body || {};
    const sizeNum = Number(fileSize || 0);
    if (!fileName || !sizeNum) {
      return res.status(400).json({ success: false, message: 'File name and byte size are required.' });
    }
    if (!String(fileName).toLowerCase().endsWith('.pdf') && mimeType !== 'application/pdf') {
      return res.status(400).json({ success: false, message: 'Only PDF files (.pdf) are allowed.' });
    }
    if (sizeNum > MAX_DOC_FILE_BYTES) {
      return res.status(400).json({
        success: false,
        message: `File exceeds the configured maximum size limit of ${MAX_DOC_FILE_MB} MB.`,
      });
    }
    const usedBytes = computeStorageUsedBytes();
    if (usedBytes + sizeNum > MAX_DOC_QUOTA_BYTES) {
      return res.status(400).json({
        success: false,
        message: `Insufficient document storage quota (${MAX_DOC_QUOTA_MB} MB max). Please delete/clean old files first.`,
      });
    }

    const uploadId = `upl_${Date.now()}_${crypto.randomBytes(6).toString('hex')}`;
    const sessionDir = path.join(DOC_TMP_DIR, uploadId);
    fs.mkdirSync(sessionDir, { recursive: true });
    fs.writeFileSync(
      path.join(sessionDir, 'meta.json'),
      JSON.stringify({ fileName, fileSize: sizeNum, mimeType: mimeType || 'application/pdf', createdAt: new Date().toISOString() })
    );

    return res.json({ success: true, uploadId });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route POST /api/documents/upload-chunk (Resumable per-chunk upload)
router.post('/upload-chunk', protect, adminOnly, requirePermission('content', 'add'), chunkUpload.single('chunk'), async (req, res) => {
  try {
    const { uploadId, chunkIndex } = req.body || {};
    if (!uploadId || chunkIndex === undefined || !req.file) {
      return res.status(400).json({ success: false, message: 'Missing uploadId, chunkIndex, or binary chunk.' });
    }
    const safeUploadId = path.basename(String(uploadId));
    const sessionDir = path.join(DOC_TMP_DIR, safeUploadId);
    if (!fs.existsSync(sessionDir)) {
      return res.status(404).json({ success: false, message: 'Upload session expired or not found.' });
    }
    const idx = Number(chunkIndex);
    if (!Number.isInteger(idx) || idx < 0) {
      return res.status(400).json({ success: false, message: 'Invalid chunkIndex.' });
    }
    fs.writeFileSync(path.join(sessionDir, `chunk_${String(idx).padStart(6, '0')}`), req.file.buffer);
    return res.json({ success: true, chunkIndex: idx });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route POST /api/documents/upload-complete (Assemble chunks -> Magic byte & malware scan -> Create OR Replace doc)
router.post('/upload-complete', protect, adminOnly, requirePermission('content', 'add'), async (req, res) => {
  let targetPath = '';
  let sessionDir = '';
  try {
    const {
      uploadId,
      totalChunks,
      replaceDocId,
      title,
      description,
      category,
      financialYear,
      documentDate,
      status,
      versionNote,
    } = req.body || {};

    if (!uploadId || !totalChunks) {
      return res.status(400).json({ success: false, message: 'uploadId and totalChunks are required.' });
    }
    const safeUploadId = path.basename(String(uploadId));
    sessionDir = path.join(DOC_TMP_DIR, safeUploadId);
    if (!fs.existsSync(sessionDir)) {
      return res.status(404).json({ success: false, message: 'Upload session not found.' });
    }

    const meta = JSON.parse(fs.readFileSync(path.join(sessionDir, 'meta.json'), 'utf8'));
    const count = Number(totalChunks);
    const chunkBuffers = [];
    for (let i = 0; i < count; i++) {
      const cPath = path.join(sessionDir, `chunk_${String(i).padStart(6, '0')}`);
      if (!fs.existsSync(cPath)) {
        return res.status(400).json({
          success: false,
          message: `Missing chunk #${i}. Please retry upload.`,
          missingChunk: i,
        });
      }
      chunkBuffers.push(fs.readFileSync(cPath));
    }

    const combined = Buffer.concat(chunkBuffers);
    if (combined.length > MAX_DOC_FILE_BYTES) {
      fs.rmSync(sessionDir, { recursive: true, force: true });
      return res.status(400).json({ success: false, message: `Assembled file exceeds ${MAX_DOC_FILE_MB} MB limit.` });
    }

    const scan = validatePdfAndScan(combined);
    if (!scan.valid) {
      fs.rmSync(sessionDir, { recursive: true, force: true });
      return res.status(400).json({ success: false, message: scan.reason });
    }

    const storageKey = makeSafeStorageKey(meta.fileName);
    targetPath = path.join(DOC_STORAGE_DIR, storageKey);
    fs.writeFileSync(targetPath, combined);
    fs.rmSync(sessionDir, { recursive: true, force: true });
    sessionDir = '';

    let savedDoc;
    if (replaceDocId) {
      savedDoc = await Storage.updateCompanyDocument(
        replaceDocId,
        {
          newFile: {
            fileName: meta.fileName,
            fileSizeBytes: scan.sizeBytes,
            storageKey,
            sha256: scan.sha256,
          },
          versionNote: versionNote || 'Replaced via chunked upload',
        },
        req.user
      );
      if (!savedDoc) {
        fs.unlinkSync(targetPath);
        return res.status(404).json({ success: false, message: 'Document to replace not found.' });
      }
    } else {
      savedDoc = await Storage.createCompanyDocument(
        {
          title: title || path.basename(meta.fileName, path.extname(meta.fileName)),
          description: description || '',
          category: category || 'Corporate',
          financialYear: financialYear || '',
          documentDate: documentDate || new Date().toISOString(),
          status: status || 'draft',
          fileName: meta.fileName,
          mimeType: 'application/pdf',
          fileSizeBytes: scan.sizeBytes,
          storageKey,
          sha256: scan.sha256,
        },
        req.user
      );
    }

    return res.status(replaceDocId ? 200 : 201).json({
      success: true,
      message: replaceDocId
        ? `Document replaced (v${savedDoc.currentVersion}) and previous version archived!`
        : 'Company PDF uploaded & validated successfully!',
      document: savedDoc,
    });
  } catch (error) {
    if (sessionDir && fs.existsSync(sessionDir)) fs.rmSync(sessionDir, { recursive: true, force: true });
    if (targetPath && fs.existsSync(targetPath)) fs.unlinkSync(targetPath);
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route PUT /api/documents/reorder
router.put('/reorder', protect, adminOnly, requirePermission('content', 'edit'), async (req, res) => {
  try {
    const { orderedIds } = req.body || {};
    const list = await Storage.reorderCompanyDocuments(orderedIds, req.user);
    return res.json({ success: true, documents: list });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route PUT /api/documents/:id
router.put('/:id', protect, adminOnly, requirePermission('content', 'edit'), async (req, res) => {
  try {
    const updated = await Storage.updateCompanyDocument(req.params.id, req.body, req.user);
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Company document not found.' });
    }
    return res.json({ success: true, message: 'Document updated successfully.', document: updated });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route DELETE /api/documents/:id (Head only permanent delete)
router.delete('/:id', protect, headOnly, async (req, res) => {
  try {
    const removed = await Storage.deleteCompanyDocument(req.params.id, req.user);
    if (!removed) {
      return res.status(404).json({ success: false, message: 'Company document not found.' });
    }
    // Remove stored PDF files cleanly from protected folder
    const keysToDelete = new Set([removed.storageKey]);
    if (Array.isArray(removed.versions)) {
      removed.versions.forEach((v) => keysToDelete.add(v.storageKey));
    }
    keysToDelete.forEach((k) => {
      if (k) {
        const p = path.join(DOC_STORAGE_DIR, path.basename(k));
        if (fs.existsSync(p)) fs.unlinkSync(p);
      }
    });
    return res.json({ success: true, message: 'Document and all stored PDF versions permanently deleted.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
