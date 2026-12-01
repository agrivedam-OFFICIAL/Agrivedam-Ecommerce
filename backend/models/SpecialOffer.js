const mongoose = require('mongoose');

const SpecialOfferSchema = new mongoose.Schema({
  topStripText: {
    type: String,
    default: '100% Traditional Vedic Bilona Ghee, Stone-ground Flour & Spices'
  },
  freeDeliveryText: {
    type: String,
    default: 'Free Delivery over ₹999'
  },
  freeDeliveryThreshold: {
    type: Number,
    default: 999
  },
  promoBadge: {
    type: String,
    default: 'SPECIAL VEDIC OFFER'
  },
  feedbackSectionVisible: {
    type: Boolean,
    default: true
  },
  feedbackMode: {
    type: String,
    enum: ['auto', 'fixed'],
    default: 'auto'
  },
  // Homepage Section Headings & Lines (Editable by Admin)
  homeIntroTag: { type: String, default: 'Welcome to Agrivedam' },
  homeIntroTitle: { type: String, default: 'Explore the Goodness of Agrivedam' },
  homeIntroSubtitle: { type: String, default: 'Pure Gir cow Bilona Ghee, freshly stone-milled flours, and organic spices cultivated with traditional Ahimsa wisdom.' },

  categoriesTag: { type: String, default: 'Organic Staples' },
  categoriesTitle: { type: String, default: 'Shop by Category' },
  categoriesSubtitle: { type: String, default: 'Explore our range of pure & organic essentials' },

  bestsellersTag: { type: String, default: 'Farm-Fresh Essentials' },
  bestsellersTitle: { type: String, default: 'Featured Bestsellers' },
  bestsellersSubtitle: { type: String, default: 'Hand-picked customer favorites, freshly packed and delivered direct from pure Vedic farms' },

  bestSellingTag: { type: String, default: 'Top Rated by Families' },
  bestSellingTitle: { type: String, default: 'Best Selling Products' },
  bestSellingSubtitle: { type: String, default: 'Our highest-reordered traditional essentials loved for authentic taste and purity.' },

  // USP / Trust Highlights Bar (4 Items Editable by Admin)
  usp1Title: { type: String, default: 'Bilona Churned' },
  usp1Subtitle: { type: String, default: 'Wooden-bilora method' },
  usp2Title: { type: String, default: 'Cold Stone-Milled' },
  usp2Subtitle: { type: String, default: 'Retains bran & fibers' },
  usp3Title: { type: String, default: 'Ahimsa Sourced' },
  usp3Subtitle: { type: String, default: 'Cruelty-free native cows' },
  usp4Title: { type: String, default: 'NABL Certified' },
  usp4Subtitle: { type: String, default: 'Zero synthetic chemicals' },

  videoReviewsTag: { type: String, default: 'Real Video Reviews & Unboxing Reels' },
  videoReviewsTitle: { type: String, default: 'Loved by Families Across India' },
  videoReviewsSubtitle: { type: String, default: 'Watch genuine customer experiences, kitchen recipes & authentic feedback on our farm-pure staples.' },

  newArrivalsTag: { type: String, default: 'Fresh Harvest Batch' },
  newArrivalsTitle: { type: String, default: 'New Arrivals Fresh Harvest' },
  newArrivalsSubtitle: { type: String, default: 'Newly added organic essentials from our trusted farms.' },

  comboOffersTag: { type: String, default: 'Seasonal Savings & Bundles' },
  comboOffersTitle: { type: String, default: 'Discounts & Vedic Combo Offers' },
  comboOffersSubtitle: { type: String, default: 'Handcrafted pure farm hampers, value family packs, and limited-harvest pantry discounts.' },

  onlyForYouTag: { type: String, default: 'Curated Selection' },
  onlyForYouTitle: { type: String, default: 'Only For You' },
  onlyForYouSubtitle: { type: String, default: 'Hand-selected standout pure staples — special curated picks from our organic farms.' },

  knowYourFarmsTag: { type: String, default: 'Pure Soil & Native Wisdom' },
  knowYourFarmsTitle: { type: String, default: 'Know Your Farms & Vedic Roots' },
  knowYourFarmsSubtitle: { type: String, default: 'Step inside our Gaushalas and traditional milling grounds. See how we care for indigenous Gir cows, harvest stone-ground wheat, and preserve the pristine integrity of every staple before it reaches your family kitchen.' },

  customerReviewsTag: { type: String, default: 'Patron Blessings & Experiences' },
  customerReviewsTitle: { type: String, default: 'What Families Say About Agrivedam' },
  customerReviewsSubtitle: { type: String, default: 'Genuine words of trust from households relishing pure wooden-churned A2 Bilona Ghee, stone-ground flours, and indigenous spices.' },

  productsPageTag: { type: String, default: 'All Natural Certified' },
  productsPageTitle: { type: String, default: 'Our Pure Ayurvedic Pantry' },
  categoriesPageTag: { type: String, default: 'Organic Heritage Categories' },
  categoriesPageTitle: { type: String, default: 'All Product Categories' },

  footerBgImage: { type: String, default: '' },
  footerDescription: { type: String, default: 'Rooted in timeless Vedic traditions, Agrivedam brings pure, unprocessed, and ethically sourced organic staples directly from our gaushalas and natural farms to your family table.' },
  footerCopyright: { type: String, default: '© 2026 Agrivedam. All rights reserved. Pure Organic Living.' },

  isActive: {
    type: Boolean,
    default: true
  }
}, { timestamps: true, strict: false });

module.exports = mongoose.models.SpecialOffer || mongoose.model('SpecialOffer', SpecialOfferSchema);
