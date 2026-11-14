const mongoose = require('mongoose');
const dotenv = require('dotenv');
const fs = require('fs');
const path = require('path');
dotenv.config();

const User = require('../models/User');
const Category = require('../models/Category');
const Product = require('../models/Product');
const NavbarSection = require('../models/NavbarSection');
const Order = require('../models/Order');

async function clean() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/agrivedam');
    console.log('MongoDB connected for cleaning...');

    await User.deleteMany({});
    await Category.deleteMany({});
    await Product.deleteMany({});
    await Order.deleteMany({});
    await NavbarSection.deleteMany({});

    // Keep basic clean navbar sections
    const navItems = [
      { title: 'Home', url: '/', badge: '', order: 1, isActive: true, highlight: false },
      { title: 'All Products', url: '/products', badge: '', order: 2, isActive: true, highlight: false },
      { title: 'Track Order', url: '/track', badge: 'Live', order: 3, isActive: true, highlight: false },
      { title: 'About Agrivedam', url: '/about', badge: '', order: 4, isActive: true, highlight: false },
    ];

    const insertedNavs = [];
    for (const n of navItems) {
      const created = await NavbarSection.create(n);
      insertedNavs.push(created.toObject());
    }

    // Also update db_store.json with clean empty collections
    const dbFile = path.join(__dirname, 'db_store.json');
    const freshData = {
      users: [],
      categories: [],
      products: [],
      orders: [],
      navbarSections: insertedNavs,
    };
    fs.writeFileSync(dbFile, JSON.stringify(freshData, null, 2), 'utf-8');

    console.log('Successfully wiped all dummy data! Store is completely clean and ready for real Admin setup.');
    process.exit(0);
  } catch (err) {
    console.error('Error cleaning database:', err);
    process.exit(1);
  }
}

clean();
