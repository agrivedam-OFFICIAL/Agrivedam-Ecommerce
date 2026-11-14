const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const uploadDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination(req, file, cb) {
    cb(null, uploadDir);
  },
  filename(req, file, cb) {
    const ext = path.extname(file.originalname);
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e6);
    cb(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
  }
});

function checkFileType(file, cb) {
  const filetypes = /jpg|jpeg|png|webp|svg|gif|mp4|webm|mov|m4v/;
  const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = /image\/(jpg|jpeg|png|webp|svg\+xml|gif)|video\/(mp4|webm|quicktime|x-m4v)/.test(file.mimetype) || extname;

  if (extname && mimetype) {
    return cb(null, true);
  } else {
    cb(new Error('Only images (jpg, png, webp, svg) and videos (mp4, webm) are allowed!'));
  }
}

const upload = multer({
  storage,
  limits: { fileSize: 60 * 1024 * 1024 }, // 60MB for images & short videos
  fileFilter: function(req, file, cb) {
    checkFileType(file, cb);
  }
});

// @route POST /api/upload
router.post('/', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'No file uploaded' });
  }
  const fileUrl = `/uploads/${req.file.filename}`;
  const isVideo = /mp4|webm|mov|m4v/i.test(path.extname(req.file.filename));
  return res.json({
    success: true,
    message: isVideo ? 'Video uploaded successfully!' : 'Image uploaded successfully!',
    url: fileUrl,
    filename: req.file.filename,
    mediaType: isVideo ? 'video' : 'image'
  });
});

// Backward compatibility alias for single('image')
router.post('/image', upload.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'No file uploaded' });
  }
  const fileUrl = `/uploads/${req.file.filename}`;
  return res.json({
    success: true,
    message: 'Uploaded successfully!',
    url: fileUrl,
    filename: req.file.filename
  });
});

module.exports = router;
