const express = require('express');
const cors = require('cors');
const path = require('path');
const dotenv = require('dotenv');
const morgan = require('morgan');
const { connectDB } = require('./config/db');

// Load environment variables explicitly from backend/.env
dotenv.config({ path: path.join(__dirname, '.env') });

// Connect to Database
connectDB();

const app = express();

// Middleware
app.use(cors({
  origin: '*',
  credentials: true
}));
app.use(express.json({
  limit: '10mb',
  verify: (req, res, buf) => {
    req.rawBody = buf.toString('utf8');
  }
}));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(morgan('dev'));

// Static files for uploads (images, logo)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

const { protect } = require('./middleware/authMiddleware');
const { createRazorpayOrder, verifyRazorpaySignature } = require('./services/razorpayService');

// Standard Razorpay Checkout aliases (/api/create-order & /api/verify-payment)
app.post('/api/create-order', protect, async (req, res) => {
  const result = await createRazorpayOrder(req.body);
  return res.status(result.status).json(result.body);
});
app.post('/api/verify-payment', protect, (req, res) => {
  const result = verifyRazorpaySignature(req.body);
  return res.status(result.status).json(result.body);
});

// Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/products', require('./routes/productRoutes'));
app.use('/api/categories', require('./routes/categoryRoutes'));
app.use('/api/navbar', require('./routes/navbarRoutes'));
app.use('/api/orders', require('./routes/orderRoutes'));
app.use('/api/upload', require('./routes/uploadRoutes'));
app.use('/api/admin/access', require('./routes/accessControlRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/hero', require('./routes/heroRoutes'));
app.use('/api/about', require('./routes/aboutRoutes'));
app.use('/api/only-for-you', require('./routes/onlyForYouRoutes'));
app.use('/api/policies', require('./routes/policyRoutes'));
app.use('/api/coupons', require('./routes/couponRoutes'));
app.use('/api/combo-offers', require('./routes/comboOfferRoutes'));
app.use('/api/feedback', require('./routes/feedbackRoutes'));
app.use('/api/offers', require('./routes/offerRoutes'));
app.use('/api/sales', require('./routes/salesRoutes'));
app.use('/api/blogs', require('./routes/blogRoutes'));
app.use('/api/returns', require('./routes/returnRoutes'));
app.use('/api/documents', require('./routes/documentRoutes'));
app.use('/api/subscribers', require('./routes/subscriberRoutes'));
app.use('/api/whatsapp', require('./routes/whatsappRoutes'));

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    brand: 'Agrivedam',
    timestamp: new Date().toISOString()
  });
});

// 404 Handler
app.use((req, res, next) => {
  res.status(404).json({ success: false, message: `Route not found: ${req.originalUrl}` });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Server Error:', err.stack);
  res.status(500).json({
    success: false,
    message: err.message || 'Internal Server Error'
  });
});

const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, () => {
  console.log(`[Agrivedam Backend] Server running on http://localhost:${PORT}`);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`[Error] Port ${PORT} is already in use by another process.`);
    process.exit(1);
  } else {
    console.error('Server error:', err);
  }
});
