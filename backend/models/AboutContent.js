const mongoose = require('mongoose');

const aboutContentSchema = new mongoose.Schema({
  bannerTag: {
    type: String,
    default: 'OUR ROOTS OF PURITY'
  },
  bannerTitle: {
    type: String,
    default: 'Reviving Ancient Indian Vedic Staples with Sacred Integrity'
  },
  bannerSubtitle: {
    type: String,
    default: 'Food is sacred vital energy. We eliminate industrial shortcuts and chemical adulterants to restore the golden standard of wholesome Indian nutrition.'
  },
  bannerImage: {
    type: String,
    default: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1200&q=80'
  },
  
  // Story Section
  storyTitle: {
    type: String,
    default: 'Handcrafted From Farm to Kitchen'
  },
  storyParagraph1: {
    type: String,
    default: 'Agrivedam was born out of a deep reverence for classical Ayurvedic nutrition. Modern industrial processing strips grains of their germ, extracts essential oils from spices with chemical solvents, and adulterates cooking fats with palm oil.'
  },
  storyParagraph2: {
    type: String,
    default: 'We partner directly with sustainable smallholder organic farmers in Sehore, Gir, and Meghalaya. Our methods respect centuries of Vedic wisdom—curd-churned bilona ghee, cold stone-milling at under 35°C, and sun-dried spice pounding.'
  },
  storyImage: {
    type: String,
    default: 'https://images.unsplash.com/photo-1589923188900-85dae523342b?auto=format&fit=crop&w=1000&q=80'
  },

  // The 3 Core Pillars
  pillar1Title: {
    type: String,
    default: 'A2 Gir Cow Bilona Ghee'
  },
  pillar1Description: {
    type: String,
    default: 'Slow-cooked from cultured A2 curd churned with wooden bilonas. Danedar texture, rich in butyric acid and fat-soluble vitamins.'
  },
  pillar1Image: {
    type: String,
    default: 'https://images.unsplash.com/photo-1628088062854-d1870b4553da?auto=format&fit=crop&w=800&q=80'
  },

  pillar2Title: {
    type: String,
    default: 'Stone-Ground Chakki Aata'
  },
  pillar2Description: {
    type: String,
    default: 'Cold milled on natural emery stones at ultra-low RPM. Preserves 100% of the wheat germ, bran fiber, and vital vitamins.'
  },
  pillar2Image: {
    type: String,
    default: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=800&q=80'
  },

  pillar3Title: {
    type: String,
    default: 'Cold-Pounded Pure Masale'
  },
  pillar3Description: {
    type: String,
    default: 'Sun-dried whole spices gently pounded in traditional mortars. Volatile essential oils and natural medicinal aromas are fully retained.'
  },
  pillar3Image: {
    type: String,
    default: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=800&q=80'
  },

  // Laboratory / Trust Section
  promiseTitle: {
    type: String,
    default: 'Independent NABL Laboratory Verification on Every Batch'
  },
  promiseDescription: {
    type: String,
    default: 'Radical transparency is our founding principle. Scan the QR code on any glass jar or grain pouch to view the third-party NABL chemical and microbiological purity certificate.'
  },
  promiseImage: {
    type: String,
    default: 'https://images.unsplash.com/photo-1582719471384-894fbb16e074?auto=format&fit=crop&w=800&q=80'
  },

  // Home Page: Pure Soil & Native Wisdom / Know Your Farms Overview
  homeFarmOverview: {
    tag: { type: String, default: 'Pure Soil & Native Wisdom' },
    title: { type: String, default: 'Know Your Farms & Vedic Roots' },
    subtitle: { type: String, default: 'Step inside our Gaushalas and traditional milling grounds. See how we care for indigenous Gir cows, harvest stone-ground wheat, and preserve the pristine integrity of every staple before it reaches your family kitchen.' },
    primaryBtnText: { type: String, default: 'Explore Farm Life & Process' },
    primaryBtnLink: { type: String, default: '/farm-life' },
    secondaryBtnText: { type: String, default: 'Our Story' },
    secondaryBtnLink: { type: String, default: '/about' },
    imageUrl: { type: String, default: '/logo.png' }
  }
}, {
  timestamps: true,
  strict: false
});

module.exports = mongoose.model('AboutContent', aboutContentSchema);
