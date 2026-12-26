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
      bannerImage: '',
      storyTitle: 'Handcrafted From Farm to Kitchen',
      storyParagraph1: 'Agrivedam was born out of a deep reverence for classical Ayurvedic nutrition. Modern industrial processing strips grains of their germ, extracts essential oils from spices with chemical solvents, and adulterates cooking fats with palm oil.',
      storyParagraph2: 'We partner directly with sustainable smallholder organic farmers in Sehore, Gir, and Meghalaya. Our methods respect centuries of Vedic wisdom—curd-churned bilona ghee, cold stone-milling at under 35°C, and sun-dried spice pounding.',
      storyImage: '',
      pillar1Title: 'A2 Gir Cow Bilona Ghee',
      pillar1Description: 'Slow-cooked from cultured A2 curd churned with wooden bilonas. Danedar texture, rich in butyric acid and fat-soluble vitamins.',
      pillar1Image: '',
      pillar2Title: 'Stone-Ground Chakki Aata',
      pillar2Description: 'Cold milled on natural emery stones at ultra-low RPM. Preserves 100% of the wheat germ, bran fiber, and vital vitamins.',
      pillar2Image: '',
      pillar3Title: 'Cold-Pounded Pure Masale',
      pillar3Description: 'Sun-dried whole spices gently pounded in traditional mortars. Volatile essential oils and natural medicinal aromas are fully retained.',
      pillar3Image: '',
      promiseTitle: 'Independent NABL Laboratory Verification on Every Batch',
      promiseDescription: 'Radical transparency is our founding principle. Scan the QR code on any glass jar or grain pouch to view the third-party NABL chemical and microbiological purity certificate.',
      promiseImage: ''
    }
  };
}

module.exports = initialSeedData;
