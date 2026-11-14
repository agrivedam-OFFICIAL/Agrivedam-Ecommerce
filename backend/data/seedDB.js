const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();

const User = require('../models/User');
const Category = require('../models/Category');
const Product = require('../models/Product');
const NavbarSection = require('../models/NavbarSection');
const Order = require('../models/Order');
const initialSeedData = require('./seedData');

async function seed() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/agrivedam');
    console.log('MongoDB connected for seeding...');

    const data = initialSeedData();

    // Check if products exist
    const prodCount = await Product.countDocuments();
    if (prodCount === 0) {
      console.log('Seeding initial data into MongoDB...');
      await User.deleteMany({});
      await Category.deleteMany({});
      await Product.deleteMany({});
      await NavbarSection.deleteMany({});
      await Order.deleteMany({});

      // Insert users
      for (const u of data.users) {
        // preserve already hashed password
        await User.collection.insertOne({
          _id: new mongoose.Types.ObjectId(),
          name: u.name,
          email: u.email,
          password: u.password,
          phone: u.phone,
          role: u.role,
          address: u.address,
          createdAt: new Date(u.createdAt)
        });
      }

      // Insert categories
      const catMap = {};
      for (const c of data.categories) {
        const cat = await Category.create({
          name: c.name,
          slug: c.slug,
          description: c.description,
          image: c.image,
          isActive: c.isActive,
          order: c.order,
        });
        catMap[c.name] = cat._id;
      }

      // Insert products
      for (const p of data.products) {
        await Product.create({
          name: p.name,
          slug: p.slug,
          category: p.category,
          categoryId: catMap[p.category],
          description: p.description,
          benefits: p.benefits,
          origin: p.origin,
          ingredients: p.ingredients,
          originalPrice: p.originalPrice,
          discountPercent: p.discountPercent,
          price: p.price,
          unit: p.unit,
          stock: p.stock,
          inStock: p.inStock,
          images: p.images,
          featured: p.featured,
          badge: p.badge,
          rating: p.rating,
          numReviews: p.numReviews,
          createdAt: new Date(p.createdAt)
        });
      }

      // Insert navbar sections
      for (const n of data.navbarSections) {
        await NavbarSection.create({
          title: n.title,
          url: n.url,
          badge: n.badge,
          order: n.order,
          isActive: n.isActive,
          highlight: n.highlight,
        });
      }

      // Insert orders
      for (const o of data.orders) {
        await Order.create({
          orderNumber: o.orderNumber,
          trackingNumber: o.trackingNumber,
          customerDetails: o.customerDetails,
          items: o.items,
          subtotal: o.subtotal,
          deliveryCharge: o.deliveryCharge,
          discountAmount: o.discountAmount,
          totalAmount: o.totalAmount,
          paymentMethod: o.paymentMethod,
          paymentStatus: o.paymentStatus,
          currentStatus: o.currentStatus,
          courierPartner: o.courierPartner,
          estimatedDelivery: o.estimatedDelivery,
          trackingHistory: o.trackingHistory,
          createdAt: new Date(o.createdAt)
        });
      }

      console.log('MongoDB successfully seeded with Agrivedam data!');
    } else {
      console.log(`Database already has ${prodCount} products. Skipping initial seed.`);
    }

    process.exit(0);
  } catch (err) {
    console.error('Seeding error:', err);
    process.exit(1);
  }
}

seed();
