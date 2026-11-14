function initialSeedData() {
  // Empty clean start as requested: all dummy data removed
  const users = [];
  const categories = [];
  const products = [];
  const orders = [];

  const navbarSections = [
    {
      _id: 'nav_01',
      title: 'Home',
      url: '/',
      badge: '',
      order: 1,
      isActive: true,
      highlight: false
    },
    {
      _id: 'nav_02',
      title: 'All Products',
      url: '/products',
      badge: '',
      order: 2,
      isActive: true,
      highlight: false
    },
    {
      _id: 'nav_03',
      title: 'About Agrivedam',
      url: '/about',
      badge: '',
      order: 3,
      isActive: true,
      highlight: false
    },
    {
      _id: 'nav_04',
      title: 'Track Order',
      url: '/track',
      badge: 'Live',
      order: 4,
      isActive: true,
      highlight: false
    }
  ];

  return {
    users,
    categories,
    products,
    navbarSections,
    orders,
    heroSlides: [],
    aboutContent: {
      bannerTag: 'OUR ROOTS OF PURITY',
      bannerTitle: 'Reviving Ancient Indian Vedic Staples with Sacred Integrity',
      bannerSubtitle: 'Food is sacred vital energy. We eliminate industrial shortcuts and chemical adulterants to restore the golden standard of wholesome Indian nutrition.',
      bannerImage: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1200&q=80',
      storyTitle: 'Handcrafted From Farm to Kitchen',
      storyParagraph1: 'Agrivedam was born out of a deep reverence for classical Ayurvedic nutrition. Modern industrial processing strips grains of their germ, extracts essential oils from spices with chemical solvents, and adulterates cooking fats with palm oil.',
      storyParagraph2: 'We partner directly with sustainable smallholder organic farmers in Sehore, Gir, and Meghalaya. Our methods respect centuries of Vedic wisdom—curd-churned bilona ghee, cold stone-milling at under 35°C, and sun-dried spice pounding.',
      storyImage: 'https://images.unsplash.com/photo-1589923188900-85dae523342b?auto=format&fit=crop&w=1000&q=80',
      pillar1Title: 'A2 Gir Cow Bilona Ghee',
      pillar1Description: 'Slow-cooked from cultured A2 curd churned with wooden bilonas. Danedar texture, rich in butyric acid and fat-soluble vitamins.',
      pillar1Image: 'https://images.unsplash.com/photo-1628088062854-d1870b4553da?auto=format&fit=crop&w=800&q=80',
      pillar2Title: 'Stone-Ground Chakki Aata',
      pillar2Description: 'Cold milled on natural emery stones at ultra-low RPM. Preserves 100% of the wheat germ, bran fiber, and vital vitamins.',
      pillar2Image: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=800&q=80',
      pillar3Title: 'Cold-Pounded Pure Masale',
      pillar3Description: 'Sun-dried whole spices gently pounded in traditional mortars. Volatile essential oils and natural medicinal aromas are fully retained.',
      pillar3Image: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=800&q=80',
      promiseTitle: 'Independent NABL Laboratory Verification on Every Batch',
      promiseDescription: 'Radical transparency is our founding principle. Scan the QR code on any glass jar or grain pouch to view the third-party NABL chemical and microbiological purity certificate.',
      promiseImage: 'https://images.unsplash.com/photo-1582719471384-894fbb16e074?auto=format&fit=crop&w=800&q=80'
    }
  };
}

module.exports = initialSeedData;
