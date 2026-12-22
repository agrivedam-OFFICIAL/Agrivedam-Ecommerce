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
  bestsellersTitle: { type: String, default: 'Featured Products' },
  bestsellersSubtitle: { type: String, default: 'Hand-picked customer favorites, freshly packed and delivered direct from pure Vedic farms' },

  bestSellingTag: { type: String, default: 'Top Rated by Families' },
  bestSellingTitle: { type: String, default: 'Best Selling Products' },
  bestSellingSubtitle: { type: String, default: 'Our highest-reordered traditional essentials loved for authentic taste and purity.' },

  // USP / Trust Highlights Bar (4 Items Editable by Admin)
  usp1Title: { type: String, default: '100% Traditional Purity' },
  usp1Subtitle: { type: String, default: 'Lab certified & zero chemicals' },
  usp2Title: { type: String, default: 'Express Delivery' },
  usp2Subtitle: { type: String, default: 'Safe tamper-proof packing' },
  usp3Title: { type: String, default: 'Traditional Methods' },
  usp3Subtitle: { type: String, default: 'Bilona Ghee & Stone Chakki' },
  usp4Title: { type: String, default: 'Easy Returns' },
  usp4Subtitle: { type: String, default: 'Hassle-free replacement' },

  videoReviewsTag: { type: String, default: 'Real Video Reviews & Unboxing Reels' },
  videoReviewsTitle: { type: String, default: 'Loved by Families Across India' },
  videoReviewsSubtitle: { type: String, default: 'Watch genuine customer experiences, kitchen recipes & authentic feedback on our farm-pure staples.' },

  newArrivalsTag: { type: String, default: 'Fresh Harvest Batch' },
  newArrivalsTitle: { type: String, default: 'New Arrivals Fresh Harvest' },
  newArrivalsSubtitle: { type: String, default: 'Newly added organic essentials from our trusted farms.' },

  trendingTag: { type: String, default: 'Trending Now' },
  trendingTitle: { type: String, default: 'Trending Products' },
  trendingSubtitle: { type: String, default: 'Popular organic staples currently trending across customer kitchens.' },

  highDemandTag: { type: String, default: 'Most Requested Batch' },
  highDemandTitle: { type: String, default: 'High Demand Products' },
  highDemandSubtitle: { type: String, default: 'Fast-moving organic staples loved and frequently restocked for Indian kitchens.' },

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

  // Shop By Category "All Products" Card (Editable from Admin Category Division)
  allCategoryTitle: { type: String, default: 'All Products' },
  allCategoryImage: { type: String, default: 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=400&q=85' },

  footerBgImage: { type: String, default: '' },
  footerDescription: { type: String, default: 'Rooted in timeless Vedic traditions, Agrivedam brings pure, unprocessed, and ethically sourced organic staples directly from our gaushalas and natural farms to your family table.' },
  footerCopyright: { type: String, default: '© {{year}} Agrivedam. All rights reserved. Pure Organic Living.' },

  // Copyright Details Page Content (Editable by Admin, Auto-Updating Year)
  copyrightBadge: { type: String, default: 'Intellectual Property & Brand Rights' },
  copyrightPageTitle: { type: String, default: 'Copyright & Intellectual Property Notice' },
  copyrightPageSubtitle: { type: String, default: 'Official ownership, trademark, content protection, and brand rights notice for Agrivedam Foods Private Limited.' },
  copyrightOwnerName: { type: String, default: 'AGRIVEDAM FOODS PRIVATE LIMITED' },
  copyrightPageContent: {
    type: String,
    default: `© {{year}} Agrivedam Foods Private Limited. All Rights Reserved.

1. Ownership of Content & Digital Assets
All content published on Agrivedam (https://agrivedam.com), including but not limited to text, product photography, brand stories, graphic designs, icons, packaging artwork, videos, audio clips, source code, and UI layouts, is the exclusive intellectual property of Agrivedam Foods Private Limited and is protected under the Indian Copyright Act, 1957 and international copyright treaties.

2. Trademarks & Brand Identity
The name "AGRIVEDAM", our leaf logo emblem, tagline "FOR BETTER TOMORROW", product titles, and Vedic visual identity are proprietary trademarks of Agrivedam Foods Private Limited. Unauthorized reproduction, imitation, or misleading commercial use is strictly prohibited.

3. Permitted Personal Use vs. Restrictions
You may view, download, or print extracts from this website strictly for personal, non-commercial shopping and informational purposes. You may not copy, republish, mirror, scrape, redistribute, modify, or commercially exploit any product images, batch certificates, descriptions, or branding without prior written consent.

4. Third-Party Credits & Compliance
Certified lab test reports, statutory registration numbers, and partner references remain the property of their respective issuing authorities and Agrivedam Foods Private Limited.

5. Copyright Inquiries & Infringement Reporting
For permissions, licensing requests, or intellectual property concerns, please contact our compliance desk at care.agrivedam@gmail.com.`
  },
  copyrightFooterNote: { type: String, default: 'Protected Digital Property & Registered Brand Assets' },

  // Footer Contact & Social Links (Editable by Admin)
  footerAddress: { type: String, default: 'Agrivedam Natural Organic Farmhouse, Jaipur, Rajasthan - 302001' },
  footerPhoneText: { type: String, default: '+91 9610058300 / WhatsApp Support' },
  footerEmail: { type: String, default: 'care.agrivedam@gmail.com' },
  socialFacebookUrl: { type: String, default: 'https://www.facebook.com/share/1FGGtqfbeE/' },
  socialInstagramUrl: { type: String, default: 'https://www.instagram.com/agrivedam_organic?rpxt=MWVqcXVxZzFjbzI1cw==' },
  socialWhatsappUrl: { type: String, default: 'https://wa.me/919610058300' },

  // Customer Help & Support Desk + FAQs (Editable by Admin)
  supportTitle: { type: String, default: 'Help & Support' },
  supportSubtitle: { type: String, default: 'Reach our dedicated customer care desk anytime' },
  supportPhone: { type: String, default: '+91 98765 43210' },
  supportEmail: { type: String, default: 'care.agrivedam@gmail.com' },
  supportWhatsapp: { type: String, default: '919876543210' },
  supportHours: { type: String, default: 'Mon - Sat: 9:00 AM - 7:00 PM IST' },
  supportFaqs: {
    type: [{
      q: { type: String, default: '' },
      a: { type: String, default: '' }
    }],
    default: [
      {
        q: 'How does the Agrivedam Wallet work?',
        a: 'Store credits from refunds and welcome rewards are stored in your Agrivedam Wallet. They can be applied during checkout to reduce your total payable amount.'
      },
      {
        q: 'What is your cancellation and refund policy?',
        a: 'You can cancel any unfulfilled order directly from the My Orders tab. You can choose instant refund to your Agrivedam Wallet or original payment method.'
      },
      {
        q: 'How are your products tested and certified?',
        a: 'Every batch of A2 Bilona Ghee and Chakki Fresh Atta is certified for purity, zero adulteration, and traditional wood-fired processing below 35°C.'
      }
    ]
  },

  // Corporate Info Page Content & Compliance Details (Editable by Admin)
  corporateBadge: { type: String, default: 'Corporate Governance & Enterprise' },
  corporateTitle: { type: String, default: 'Corporate Information' },
  corporateSubtitle: { type: String, default: 'Agrivedam Foods Private Limited is committed to restoring pure, unadulterated Vedic nourishment across Indian households and institutions through direct farmer partnerships and pristine traditional processing.' },
  corporateMetric1Title: { type: String, default: '100% Native' },
  corporateMetric1Desc: { type: String, default: 'Pure Indian Gir Cow Breeds & Traditional Churning Units' },
  corporateMetric2Title: { type: String, default: 'NABL Tested' },
  corporateMetric2Desc: { type: String, default: 'Zero Pesticides, Preservatives or Synthetic Adulterants' },
  corporateMetric3Title: { type: String, default: '25,000+' },
  corporateMetric3Desc: { type: String, default: 'Families Nourished Across Pan-India Tier 1 & 2 Cities' },
  corporateName: { type: String, default: 'AGRIVEDAM FOODS PRIVATE LIMITED' },
  corporateAddress: { type: String, default: 'Agrivedam Natural Organic Farmhouse, Near Vedic Gram, Jaipur, Rajasthan - 302001, India' },
  corporateCin: { type: String, default: 'U01111RJ2024PTC091244' },
  corporateFssai: { type: String, default: '12224026000318 (Central & State Certified)' },
  corporateGstin: { type: String, default: '08AABCA1234F1Z8' },
  corporateCategory: { type: String, default: 'Agri-tech & Traditional Ayurvedic Nutrition' },
  corporateB2bTag: { type: String, default: 'Bulk & Corporate Gifting' },
  corporateB2bTitle: { type: String, default: 'Partner With Agrivedam for Enterprise Wellness' },
  corporateB2bDesc: { type: String, default: 'We supply authentic Bilona Ghee, cold-pressed oils, and festive gift hampers for corporate gifting, Ayurvedic clinics, and organic retail partners.' },
  corporateB2bBtnText: { type: String, default: 'Contact B2B Team' },

  isActive: {
    type: Boolean,
    default: true
  }
}, { timestamps: true, strict: false });

module.exports = mongoose.models.SpecialOffer || mongoose.model('SpecialOffer', SpecialOfferSchema);
