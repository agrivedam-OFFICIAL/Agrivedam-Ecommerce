const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const uploadDir = path.join(__dirname, '..', 'uploads');
const originalsDir = path.join(uploadDir, 'originals');
const optimizedDir = path.join(uploadDir, 'optimized');

[uploadDir, originalsDir, optimizedDir].forEach((dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

// Product Media Specs & Safe Limits (Module 03)
const PRODUCT_IMAGE_LIMITS = {
  minWidth: 400,
  minHeight: 400,
  maxWidth: 6000,
  maxHeight: 6000,
  recommendedWidth: 1200,
  recommendedHeight: 1200,
  maxBytes: 5 * 1024 * 1024, // 5 MB
  allowedFormats: ['jpg', 'jpeg', 'png', 'webp', 'avif'],
};

const PRODUCT_VIDEO_LIMITS = {
  maxBytes: 25 * 1024 * 1024, // 25 MB
  maxDurationSeconds: 60,
  allowedFormats: ['mp4', 'webm'],
};

const GENERAL_MAX_BYTES = 60 * 1024 * 1024; // 60 MB for non-product uploads (e.g. Hero videos)

function parseImageDimensions(buffer) {
  if (!buffer || buffer.length < 16) return null;

  // PNG
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4E && buffer[3] === 0x47) {
    if (buffer.length >= 24) {
      return {
        format: 'png',
        width: buffer.readUInt32BE(16),
        height: buffer.readUInt32BE(20),
      };
    }
  }

  // GIF
  if (buffer.slice(0, 3).toString('ascii') === 'GIF') {
    return {
      format: 'gif',
      width: buffer.readUInt16LE(6),
      height: buffer.readUInt16LE(8),
    };
  }

  // WebP
  if (
    buffer.slice(0, 4).toString('ascii') === 'RIFF' &&
    buffer.slice(8, 12).toString('ascii') === 'WEBP'
  ) {
    const chunkHeader = buffer.slice(12, 16).toString('ascii');
    if (chunkHeader === 'VP8 ' && buffer.length >= 30) {
      const width = buffer.readUInt16LE(26) & 0x3fff;
      const height = buffer.readUInt16LE(28) & 0x3fff;
      return { format: 'webp', width, height };
    }
    if (chunkHeader === 'VP8L' && buffer.length >= 25) {
      const bits = buffer.readUInt32LE(21);
      const width = (bits & 0x3fff) + 1;
      const height = ((bits >> 14) & 0x3fff) + 1;
      return { format: 'webp', width, height };
    }
    if (chunkHeader === 'VP8X' && buffer.length >= 30) {
      const width = 1 + buffer.readUIntLE(24, 3);
      const height = 1 + buffer.readUIntLE(27, 3);
      return { format: 'webp', width, height };
    }
    return { format: 'webp', width: 0, height: 0 };
  }

  // JPEG
  if (buffer[0] === 0xFF && buffer[1] === 0xD8 && buffer[2] === 0xFF) {
    let offset = 2;
    while (offset < buffer.length - 9) {
      if (buffer[offset] !== 0xFF) {
        offset++;
        continue;
      }
      const marker = buffer[offset + 1];
      if (marker === 0xD8 || marker === 0xD9 || marker === 0x01 || (marker >= 0xD0 && marker <= 0xD7)) {
        offset += 2;
        continue;
      }
      const length = buffer.readUInt16BE(offset + 2);
      // SOF0, SOF1, SOF2, SOF3, SOF5..SOF15 (except DHT/DAC/JPG)
      if (
        (marker >= 0xC0 && marker <= 0xC3) ||
        (marker >= 0xC5 && marker <= 0xC7) ||
        (marker >= 0xC9 && marker <= 0xCB) ||
        (marker >= 0xCD && marker <= 0xCF)
      ) {
        if (offset + 8 < buffer.length) {
          const height = buffer.readUInt16BE(offset + 5);
          const width = buffer.readUInt16BE(offset + 7);
          return { format: 'jpeg', width, height };
        }
      }
      if (length < 2) break;
      offset += 2 + length;
    }
    return { format: 'jpeg', width: 0, height: 0 };
  }

  // AVIF (ISO BMFF ftypavif / ftypavis)
  if (buffer.length >= 12 && buffer.slice(4, 8).toString('ascii') === 'ftyp') {
    const brand = buffer.slice(8, 12).toString('ascii').toLowerCase();
    if (brand === 'avif' || brand === 'avis') {
      // Try finding ispe box for dimensions
      const ispeIdx = buffer.indexOf(Buffer.from('ispe'));
      if (ispeIdx !== -1 && ispeIdx + 16 <= buffer.length) {
        const width = buffer.readUInt32BE(ispeIdx + 8);
        const height = buffer.readUInt32BE(ispeIdx + 12);
        return { format: 'avif', width, height };
      }
      return { format: 'avif', width: 0, height: 0 };
    }
  }

  return null;
}

function detectMagicType(buffer, originalName = '') {
  if (!buffer || buffer.length < 4) return null;

  // Reject HTML / SVG / Script / Executable payloads immediately
  const headStr = buffer.slice(0, 256).toString('utf8').trim().toLowerCase();
  if (
    headStr.startsWith('<!doctype') ||
    headStr.startsWith('<html') ||
    headStr.startsWith('<script') ||
    headStr.includes('<script') ||
    headStr.startsWith('<?php')
  ) {
    return { valid: false, reason: 'Unsafe executable/script content rejected.' };
  }
  // MZ executable or ELF
  if ((buffer[0] === 0x4D && buffer[1] === 0x5A) || (buffer[0] === 0x7F && buffer[1] === 0x45 && buffer[2] === 0x4C && buffer[3] === 0x46)) {
    return { valid: false, reason: 'Executable binary files are strictly prohibited.' };
  }

  // SVG check (only allowed for general non-product uploads without scripts)
  if (headStr.startsWith('<svg') || (headStr.startsWith('<?xml') && headStr.includes('<svg'))) {
    if (headStr.includes('onload=') || headStr.includes('onerror=') || headStr.includes('<script')) {
      return { valid: false, reason: 'Unsafe SVG content containing scripts rejected.' };
    }
    return { valid: true, mediaType: 'image', format: 'svg', width: 0, height: 0 };
  }

  // Standard raster images
  const imgInfo = parseImageDimensions(buffer);
  if (imgInfo) {
    return { valid: true, mediaType: 'image', ...imgInfo };
  }

  // MP4 / M4V / MOV (ftyp box at offset 4)
  if (buffer.length >= 12 && buffer.slice(4, 8).toString('ascii') === 'ftyp') {
    const brand = buffer.slice(8, 12).toString('ascii').toLowerCase();
    if (['isom', 'iso2', 'mp41', 'mp42', 'avc1', 'm4v ', 'qt  ', 'dash'].includes(brand) || /\.mp4|\.mov|\.m4v/i.test(originalName)) {
      return { valid: true, mediaType: 'video', format: brand.trim() === 'qt' ? 'mov' : 'mp4' };
    }
  }

  // WebM / Matroska (EBML header 1A 45 DF A3)
  if (buffer[0] === 0x1A && buffer[1] === 0x45 && buffer[2] === 0xDF && buffer[3] === 0xA3) {
    return { valid: true, mediaType: 'video', format: 'webm' };
  }

  // PDF (%PDF-)
  if (buffer.length >= 5 && buffer.slice(0, 5).toString('ascii') === '%PDF-') {
    return { valid: true, mediaType: 'document', format: 'pdf' };
  }

  return { valid: false, reason: 'Unrecognized or corrupted file signature.' };
}

function formatAspectRatio(w, h) {
  if (!w || !h) return '';
  const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));
  const divisor = gcd(w, h);
  const rw = Math.round(w / divisor);
  const rh = Math.round(h / divisor);
  if (rw > 30 || rh > 30) {
    return `${(w / h).toFixed(2)}:1`;
  }
  return `${rw}:${rh}`;
}

function safeExtForFormat(format, originalName = '') {
  const map = {
    jpeg: '.jpg',
    jpg: '.jpg',
    png: '.png',
    webp: '.webp',
    avif: '.avif',
    gif: '.gif',
    svg: '.svg',
    mp4: '.mp4',
    webm: '.webm',
    mov: '.mov',
    pdf: '.pdf',
  };
  return map[format] || path.extname(originalName).toLowerCase() || '.bin';
}

const memoryUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: GENERAL_MAX_BYTES },
});

const uploadFieldsMiddleware = memoryUpload.fields([
  { name: 'file', maxCount: 1 },
  { name: 'image', maxCount: 1 },
  { name: 'webpFile', maxCount: 1 },
  { name: 'avifFile', maxCount: 1 },
  { name: 'thumb400', maxCount: 1 },
  { name: 'thumb800', maxCount: 1 },
]);

function handleUpload(req, res) {
  const uploadedFile = (req.files?.file?.[0]) || (req.files?.image?.[0]) || req.file;
  if (!uploadedFile) {
    return res.status(400).json({ success: false, message: 'No file uploaded' });
  }

  const purpose = String(req.body?.purpose || '').trim().toLowerCase();
  const isProductImage = ['product_primary', 'product_hover', 'product_gallery', 'product_video_thumb'].includes(purpose);
  const isProductVideo = purpose === 'product_video';
  const isReviewMedia = purpose === 'review_media' || purpose === 'return_evidence' || purpose === 'return_inspection';
  const isCorporatePdf = purpose === 'corporate_info_pdf' || purpose === 'document_pdf';
  const isCertificateDoc = purpose === 'product_certificate' || purpose === 'lab_report';
  const isHeroBanner = purpose === 'hero_banner';

  // 1. Magic-byte signature inspection (prevents spoofed extensions & unsafe files)
  const detected = detectMagicType(uploadedFile.buffer, uploadedFile.originalname);
  if (!detected || !detected.valid) {
    return res.status(400).json({
      success: false,
      message: detected?.reason || 'Unsupported or unsafe file format rejected by server.',
    });
  }

  // Block PDF unless explicitly uploaded for document/corporate/certificate purposes
  if (detected.format === 'pdf' && !isCorporatePdf && !isCertificateDoc) {
    return res.status(400).json({
      success: false,
      message: 'PDF files are only allowed for document, certificate, or corporate info uploads.',
    });
  }

  // 2. Enforce format & size rules per purpose
  if (isCertificateDoc) {
    if (!['pdf', 'jpg', 'jpeg', 'png'].includes(detected.format)) {
      return res.status(400).json({
        success: false,
        message: 'Only valid PDF, JPG, or PNG documents are allowed for certificates and lab reports.',
      });
    }
    if (uploadedFile.size > 15 * 1024 * 1024) {
      return res.status(400).json({
        success: false,
        message: `Certificate/report exceeds 15 MB limit (${(uploadedFile.size / (1024 * 1024)).toFixed(2)} MB).`,
      });
    }
    if (detected.format === 'pdf') {
      const pdfSample = uploadedFile.buffer.toString('latin1');
      if (/\/(?:JavaScript|JS|Launch)\b/i.test(pdfSample)) {
        return res.status(400).json({
          success: false,
          message: 'Security scan rejected PDF containing embedded scripts or /Launch actions.',
        });
      }
    }
  } else if (isHeroBanner) {
    if (detected.mediaType === 'image') {
      if (!['jpg', 'jpeg', 'png', 'webp', 'avif', 'gif'].includes(detected.format)) {
        return res.status(400).json({
          success: false,
          message: `Invalid hero banner image format (${detected.format}). Allowed: JPG, PNG, WebP, AVIF, GIF.`,
        });
      }
      if (uploadedFile.size > 15 * 1024 * 1024) {
        return res.status(400).json({
          success: false,
          message: `Hero banner image exceeds 15 MB limit (${(uploadedFile.size / (1024 * 1024)).toFixed(2)} MB).`,
        });
      }
    } else if (detected.mediaType === 'video') {
      if (!['mp4', 'webm'].includes(detected.format)) {
        return res.status(400).json({
          success: false,
          message: `Invalid hero banner video format (${detected.format || 'unknown'}). Allowed: MP4, WebM.`,
        });
      }
      if (uploadedFile.size > GENERAL_MAX_BYTES) {
        return res.status(400).json({
          success: false,
          message: `Hero banner video exceeds 60 MB limit (${(uploadedFile.size / (1024 * 1024)).toFixed(2)} MB).`,
        });
      }
    } else {
      return res.status(400).json({
        success: false,
        message: 'Hero banner must be a valid image (JPG/PNG/WebP/AVIF) or video (MP4/WebM).',
      });
    }
  } else if (isCorporatePdf) {
    if (detected.format !== 'pdf') {
      return res.status(400).json({
        success: false,
        message: 'Only valid PDF (.pdf) documents are allowed here.',
      });
    }
    if (uploadedFile.size > 25 * 1024 * 1024) {
      return res.status(400).json({
        success: false,
        message: `PDF exceeds 25 MB limit (${(uploadedFile.size / (1024 * 1024)).toFixed(2)} MB).`,
      });
    }
  } else if (isProductImage) {
    if (detected.mediaType !== 'image' || !PRODUCT_IMAGE_LIMITS.allowedFormats.includes(detected.format)) {
      return res.status(400).json({
        success: false,
        message: `Invalid product image format (${detected.format}). Allowed: JPG, PNG, WebP, AVIF.`,
      });
    }
    if (uploadedFile.size > PRODUCT_IMAGE_LIMITS.maxBytes) {
      return res.status(400).json({
        success: false,
        message: `Image exceeds 5 MB limit (${(uploadedFile.size / (1024 * 1024)).toFixed(2)} MB).`,
      });
    }
    if (
      detected.width > 0 &&
      detected.height > 0 &&
      purpose !== 'product_video_thumb' &&
      (detected.width < PRODUCT_IMAGE_LIMITS.minWidth || detected.height < PRODUCT_IMAGE_LIMITS.minHeight)
    ) {
      return res.status(400).json({
        success: false,
        message: `Image resolution ${detected.width}×${detected.height}px is too small. Minimum required is ${PRODUCT_IMAGE_LIMITS.minWidth}×${PRODUCT_IMAGE_LIMITS.minHeight}px (Recommended: 1200×1200px).`,
      });
    }
    if (detected.width > PRODUCT_IMAGE_LIMITS.maxWidth || detected.height > PRODUCT_IMAGE_LIMITS.maxHeight) {
      return res.status(400).json({
        success: false,
        message: `Image resolution ${detected.width}×${detected.height}px exceeds maximum ${PRODUCT_IMAGE_LIMITS.maxWidth}×${PRODUCT_IMAGE_LIMITS.maxHeight}px.`,
      });
    }
  } else if (isProductVideo) {
    if (detected.mediaType !== 'video' || !PRODUCT_VIDEO_LIMITS.allowedFormats.includes(detected.format)) {
      return res.status(400).json({
        success: false,
        message: `Invalid product video format (${detected.format || 'unknown'}). Allowed: MP4, WebM.`,
      });
    }
    if (uploadedFile.size > PRODUCT_VIDEO_LIMITS.maxBytes) {
      return res.status(400).json({
        success: false,
        message: `Product video exceeds 25 MB limit (${(uploadedFile.size / (1024 * 1024)).toFixed(2)} MB).`,
      });
    }
  } else if (isReviewMedia) {
    if (detected.mediaType === 'image') {
      if (!['jpg', 'jpeg', 'png', 'webp', 'avif'].includes(detected.format)) {
        return res.status(400).json({ success: false, message: 'Review photos must be JPG, PNG, WebP, or AVIF.' });
      }
      if (uploadedFile.size > 5 * 1024 * 1024) {
        return res.status(400).json({ success: false, message: 'Review photo exceeds 5 MB limit.' });
      }
    } else if (detected.mediaType === 'video') {
      if (!['mp4', 'webm'].includes(detected.format)) {
        return res.status(400).json({ success: false, message: 'Review videos must be MP4 or WebM.' });
      }
      if (uploadedFile.size > 20 * 1024 * 1024) {
        return res.status(400).json({ success: false, message: 'Review video exceeds 20 MB limit.' });
      }
    }
  }

  // 3. Preserve original securely in /uploads/originals/ (or /uploads/ for backward compatibility)
  const uniqueBase = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
  const origExt = safeExtForFormat(detected.format, uploadedFile.originalname);
  const origFilename = `orig-${uniqueBase}${origExt}`;
  const mainFilename = `file-${uniqueBase}${origExt}`;

  // Always preserve original file in uploads/originals/ for product media, and write main file
  fs.writeFileSync(path.join(originalsDir, origFilename), uploadedFile.buffer);
  fs.writeFileSync(path.join(uploadDir, mainFilename), uploadedFile.buffer);

  const originalUrl = `/uploads/originals/${origFilename}`;
  let primaryServedUrl = `/uploads/${mainFilename}`;

  // 4. Save optimized WebP / AVIF / responsive variants when provided
  let webpUrl = detected.format === 'webp' ? primaryServedUrl : '';
  let avifUrl = detected.format === 'avif' ? primaryServedUrl : '';
  const responsiveUrls = {};

  const saveVariant = (fieldArr, suffix, expectedFormats) => {
    const f = fieldArr?.[0];
    if (!f || !f.buffer || f.size > PRODUCT_IMAGE_LIMITS.maxBytes) return '';
    const vDet = detectMagicType(f.buffer, f.originalname);
    if (!vDet || !vDet.valid || !expectedFormats.includes(vDet.format)) return '';
    const vName = `opt-${uniqueBase}-${suffix}${safeExtForFormat(vDet.format)}`;
    fs.writeFileSync(path.join(optimizedDir, vName), f.buffer);
    return `/uploads/optimized/${vName}`;
  };

  if (req.files) {
    const savedWebp = saveVariant(req.files.webpFile, 'full', ['webp']);
    if (savedWebp) {
      webpUrl = savedWebp;
      primaryServedUrl = savedWebp; // Serve optimized WebP by default while originalUrl stays preserved
    }
    const savedAvif = saveVariant(req.files.avifFile, 'full', ['avif']);
    if (savedAvif) avifUrl = savedAvif;

    const saved400 = saveVariant(req.files.thumb400, '400w', ['webp', 'avif', 'jpeg', 'png']);
    if (saved400) responsiveUrls.w400 = saved400;

    const saved800 = saveVariant(req.files.thumb800, '800w', ['webp', 'avif', 'jpeg', 'png']);
    if (saved800) responsiveUrls.w800 = saved800;
  }

  const clientWidth = Number(req.body?.width) || detected.width || 0;
  const clientHeight = Number(req.body?.height) || detected.height || 0;

  return res.json({
    success: true,
    message:
      detected.format === 'pdf'
        ? 'PDF uploaded successfully!'
        : detected.mediaType === 'video'
          ? 'Video uploaded successfully!'
          : 'Image uploaded successfully!',
    url: primaryServedUrl,
    originalUrl,
    webpUrl: webpUrl || (detected.format === 'webp' ? primaryServedUrl : ''),
    avifUrl,
    responsiveUrls,
    filename: mainFilename,
    mediaType: detected.mediaType,
    format: detected.format,
    width: clientWidth,
    height: clientHeight,
    sizeBytes: uploadedFile.size,
    aspectRatio: formatAspectRatio(clientWidth, clientHeight),
  });
}

// @route GET /api/upload/specs
router.get('/specs', (req, res) => {
  return res.json({
    success: true,
    imageLimits: PRODUCT_IMAGE_LIMITS,
    videoLimits: PRODUCT_VIDEO_LIMITS,
  });
});

// @route POST /api/upload
router.post('/', uploadFieldsMiddleware, handleUpload);

// Backward compatibility alias for single('image')
router.post('/image', uploadFieldsMiddleware, handleUpload);

// Multer & validation error handler
router.use((err, req, res, next) => {
  if (err) {
    return res.status(400).json({
      success: false,
      message: err.message || 'File upload validation failed.',
    });
  }
  next();
});

module.exports = router;
