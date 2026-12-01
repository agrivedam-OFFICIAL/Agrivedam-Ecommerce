"use client";

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import HeroSlider from '../components/HeroSlider';
import ProductCard from '../components/ProductCard';
import { useCart } from '../context/CartContext';
import { api } from '../lib/api';
import {
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Truck,
  RefreshCw,
  Award,
  Leaf,
  Layers,
  ChevronRight,
  ChevronLeft,
  ShoppingBag,
  Zap,
  CheckCircle2,
  Flame,
  Star,
  Video,
  Play,
  HeartHandshake
} from 'lucide-react';

// Exact 8 Category Icons from Development Brief with Realistic Food Imagery
const CATEGORY_ICONS = [
  {
    id: 'All Products',
    label: 'All Products',
    iconImage: 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=400&q=85',
    bg: 'border-emerald-300'
  },
  {
    id: 'Atta',
    label: 'Atta',
    iconImage: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=400&q=80',
    bg: 'border-amber-300'
  },
  {
    id: 'Ghee',
    label: 'Ghee',
    iconImage: 'https://images.unsplash.com/photo-1628088062854-d1870b4553da?auto=format&fit=crop&w=400&q=80',
    bg: 'border-yellow-300'
  },
  {
    id: 'Oil',
    label: 'Oils',
    iconImage: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=400&q=80',
    bg: 'border-lime-300'
  },
  {
    id: 'Pulses',
    label: 'Dal',
    iconImage: 'https://images.unsplash.com/photo-1585994112830-4e17ef74ea0a?auto=format&fit=crop&w=400&q=80',
    bg: 'border-orange-300'
  },
  {
    id: 'Spices',
    label: 'Spices',
    iconImage: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=400&q=80',
    bg: 'border-red-300'
  },
  {
    id: 'Combo',
    label: 'Combos',
    iconImage: 'https://images.unsplash.com/photo-1506484381205-f7945653044d?auto=format&fit=crop&w=400&q=80',
    bg: 'border-purple-300'
  },
  {
    id: '50% Deal',
    label: '50% Deals',
    iconImage: 'https://images.unsplash.com/photo-1607344645866-009c320c5ab8?auto=format&fit=crop&w=400&q=80',
    bg: 'border-rose-300'
  }
];

// Authentic Seed Products for instant realistic display matching brief
const INITIAL_REALISTIC_PRODUCTS = [
  {
    _id: 'prod_ghee_01',
    id: 'prod_ghee_01',
    name: 'Agrivedam Pure Desi Ghee (A2 Cow Ghee)',
    slug: 'agrivedam-pure-desi-ghee-a2-cow-ghee-500ml',
    category: 'Pure Bilona Ghee',
    subCategory: 'A2 Gir Cow Bilona Ghee',
    price: 749,
    originalPrice: 899,
    discountPercent: 17,
    unit: '500 ml',
    weight: '500 ml',
    stock: 50,
    inStock: true,
    rating: 4.8,
    reviewsCount: 2154,
    badge: 'BESTSELLER',
    isBestseller: true,
    featured: true,
    isSale: true,
    section: 'both',
    description: 'Bilona churned from cultured curd of grass-fed native Gir cows. Golden granular danedar texture, rich aroma, and natural medicinal purity.',
    image: 'https://images.unsplash.com/photo-1628088062854-d1870b4553da?auto=format&fit=crop&w=600&q=80',
    images: ['https://images.unsplash.com/photo-1628088062854-d1870b4553da?auto=format&fit=crop&w=600&q=80'],
    createdAt: '2026-11-26T10:00:00.000Z'
  },
  {
    _id: 'prod_atta_01',
    id: 'prod_atta_01',
    name: 'Agrivedam Chakki Fresh Aata (Whole Wheat)',
    slug: 'agrivedam-chakki-fresh-aata-whole-wheat-5kg',
    category: 'Atta & Flours',
    subCategory: 'MP Sharbati Chakki Atta',
    price: 299,
    originalPrice: 349,
    discountPercent: 14,
    unit: '5 kg',
    weight: '5 kg',
    stock: 80,
    inStock: true,
    rating: 4.7,
    reviewsCount: 4876,
    badge: 'BESTSELLER',
    isBestseller: true,
    featured: true,
    isSale: true,
    section: 'both',
    description: 'Slow stone-ground on natural emery chakki below 35°C. Retains 100% of wholesome wheat germ and dietary bran for soft, fluffy chapatis.',
    image: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=600&q=80',
    images: ['https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=600&q=80'],
    createdAt: '2026-11-26T10:00:00.000Z'
  },
  {
    _id: 'prod_dal_01',
    id: 'prod_dal_01',
    name: 'Agrivedam Toor Dal (Unpolished)',
    slug: 'agrivedam-toor-dal-unpolished-1kg',
    category: 'Pulses & Spices',
    subCategory: 'Desi Chana & Toor Dal',
    price: 187,
    originalPrice: 219,
    discountPercent: 14,
    unit: '1 kg',
    weight: '1 kg',
    stock: 65,
    inStock: true,
    rating: 4.7,
    reviewsCount: 1195,
    badge: 'BESTSELLER',
    isBestseller: true,
    featured: true,
    section: 'both',
    description: 'Sun-dried unpolished indigenous Toor Dal. Free from synthetic water-oil polishing, chemicals, and coloring agents.',
    image: 'https://images.unsplash.com/photo-1585994112830-4e17ef74ea0a?auto=format&fit=crop&w=600&q=80',
    images: ['https://images.unsplash.com/photo-1585994112830-4e17ef74ea0a?auto=format&fit=crop&w=600&q=80'],
    createdAt: '2026-11-26T10:00:00.000Z'
  },
  {
    _id: 'prod_oil_01',
    id: 'prod_oil_01',
    name: 'Agrivedam Cold Pressed Mustard Oil (Kachi Ghani)',
    slug: 'agrivedam-cold-pressed-mustard-oil-kachi-ghani-1l',
    category: 'Wood Pressed Oils',
    subCategory: 'Mustard (Kachi Ghani)',
    price: 265,
    originalPrice: 320,
    discountPercent: 17,
    unit: '1 L',
    weight: '1 L',
    stock: 45,
    inStock: true,
    rating: 4.8,
    reviewsCount: 1530,
    badge: 'COLD PRESSED',
    isBestseller: true,
    featured: true,
    section: 'bestseller',
    description: 'Extracted in wooden kohlus from prime black mustard seeds without any heat or chemical solvents. Pungent, authentic aroma.',
    image: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=600&q=80',
    images: ['https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=600&q=80'],
    createdAt: '2026-11-26T10:00:00.000Z'
  },
  {
    _id: 'prod_turmeric_01',
    id: 'prod_turmeric_01',
    name: 'Agrivedam Pure Lakadong Turmeric Powder',
    slug: 'agrivedam-pure-lakadong-turmeric-powder-250g',
    category: 'Pulses & Spices',
    subCategory: 'Lakadong Turmeric (High Curcumin)',
    price: 180,
    originalPrice: 220,
    discountPercent: 18,
    unit: '250 g',
    weight: '250 g',
    stock: 90,
    inStock: true,
    rating: 4.9,
    reviewsCount: 840,
    badge: '7%+ CURCUMIN',
    isBestseller: true,
    featured: true,
    section: 'bestseller',
    description: 'Sourced from the pristine Jaintia Hills. Tested to contain over 7% natural curcumin. Cold pounded to preserve essential medicinal oils.',
    image: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=600&q=80',
    images: ['https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=600&q=80'],
    createdAt: '2026-11-26T10:00:00.000Z'
  },
  {
    _id: 'prod_atta_02',
    id: 'prod_atta_02',
    name: 'Agrivedam Khapli (Emmer) Wheat Aata',
    slug: 'agrivedam-khapli-emmer-wheat-aata-5kg',
    category: 'Atta & Flours',
    subCategory: 'Khapli Wheat Atta',
    price: 480,
    originalPrice: 550,
    discountPercent: 13,
    unit: '5 kg',
    weight: '5 kg',
    stock: 40,
    inStock: true,
    rating: 4.9,
    reviewsCount: 920,
    badge: 'LOW GI GRAIN',
    isBestseller: false,
    featured: true,
    section: 'new_arrival',
    description: 'Heritage ancient Emmer wheat flour. Low glycemic index, easy on digestion, and rich in natural minerals.',
    image: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=600&q=80',
    images: ['https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=600&q=80'],
    createdAt: '2026-11-26T10:00:00.000Z'
  },
  {
    _id: 'prod_ghee_02',
    id: 'prod_ghee_02',
    name: 'Agrivedam Cultured Vedic Buffalo Bilona Ghee',
    slug: 'agrivedam-cultured-vedic-buffalo-bilona-ghee-1l',
    category: 'Pure Bilona Ghee',
    subCategory: 'Cultured Wooden Churned',
    price: 1150,
    originalPrice: 1350,
    discountPercent: 15,
    unit: '1 L',
    weight: '1 L',
    stock: 35,
    inStock: true,
    rating: 4.8,
    reviewsCount: 710,
    badge: 'BILONA CHURNED',
    isBestseller: true,
    featured: true,
    section: 'bestseller',
    description: 'Traditional curd-churned white bilona ghee from free-grazing Murrah buffaloes. High smoke point and deeply satisfying rich nutty flavor.',
    image: 'https://images.unsplash.com/photo-1589923188900-85dae523342b?auto=format&fit=crop&w=600&q=80',
    images: ['https://images.unsplash.com/photo-1589923188900-85dae523342b?auto=format&fit=crop&w=600&q=80'],
    createdAt: '2026-11-26T10:00:00.000Z'
  },
  {
    _id: 'prod_oil_02',
    id: 'prod_oil_02',
    name: 'Agrivedam Wood Churned Sesame (Til) Oil',
    slug: 'agrivedam-wood-churned-sesame-til-oil-500ml',
    category: 'Wood Pressed Oils',
    subCategory: 'Wood-Pressed Sesame Oil',
    price: 340,
    originalPrice: 399,
    discountPercent: 15,
    unit: '500 ml',
    weight: '500 ml',
    stock: 50,
    inStock: true,
    rating: 4.7,
    reviewsCount: 460,
    badge: 'WOOD CHURNED',
    isBestseller: false,
    featured: true,
    section: 'new_arrival',
    description: 'Cold wood-pressed from unrefined white sesame seeds. Natural warm nutty flavor, rich in natural antioxidants like sesamol.',
    image: 'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=600&q=80',
    images: ['https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=600&q=80'],
    createdAt: '2026-11-26T10:00:00.000Z'
  },
  {
    _id: 'prod_chilli_01',
    id: 'prod_chilli_01',
    name: 'Agrivedam Stone Pounded Mathania Red Chilli',
    slug: 'agrivedam-stone-pounded-mathania-red-chilli-250g',
    category: 'Pulses & Spices',
    subCategory: 'Cold-Pounded Red Chilli',
    price: 165,
    originalPrice: 195,
    discountPercent: 15,
    unit: '250 g',
    weight: '250 g',
    stock: 75,
    inStock: true,
    rating: 4.8,
    reviewsCount: 680,
    badge: 'GI TAGGED',
    isBestseller: true,
    featured: true,
    section: 'both',
    description: 'Famous Rajasthan Mathania chillies, naturally sun-dried and stone-pounded. Brilliant crimson color with moderate, balanced heat.',
    image: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=600&q=80',
    images: ['https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=600&q=80'],
    createdAt: '2026-11-26T10:00:00.000Z'
  },
  {
    _id: 'prod_combo_01',
    id: 'prod_combo_01',
    name: 'Agrivedam Complete Vedic Pantry Family Combo',
    slug: 'agrivedam-complete-vedic-pantry-family-combo',
    category: 'Combos & 50% Deals',
    subCategory: 'Monthly Household Pantry Saver',
    price: 1299,
    originalPrice: 1699,
    discountPercent: 24,
    unit: 'Pack of 4',
    weight: 'Pack of 4',
    stock: 30,
    inStock: true,
    rating: 5.0,
    reviewsCount: 388,
    badge: 'SAVE ₹400',
    isBestseller: true,
    featured: true,
    isSale: true,
    section: 'both',
    description: 'Our most loved complete family pack: 500ml A2 Gir Cow Ghee, 5kg Sharbati Aata, 1L Cold-Pressed Mustard Oil, and 250g Lakadong Turmeric.',
    image: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=600&q=80',
    images: ['https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=600&q=80'],
    createdAt: '2026-11-26T10:00:00.000Z'
  }
];

export default function HomePage() {
  const router = useRouter();
  const { addToCart } = useCart();

  const [customerReviews, setCustomerReviews] = useState([]);
  const [videoReviews, setVideoReviews] = useState([]);
  const [feedbackVisible, setFeedbackVisible] = useState(true);
  const [categories, setCategories] = useState([]);
  const [allProducts, setAllProducts] = useState(INITIAL_REALISTIC_PRODUCTS);
  const [adminOnlyForYou, setAdminOnlyForYou] = useState([]);
  const [popularIndex, setPopularIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selectedCategoryIcon, setSelectedCategoryIcon] = useState('All Products');
  const categoryScrollRef = useRef(null);

  const scrollCategories = (direction) => {
    if (categoryScrollRef.current) {
      const scrollAmount = direction === 'left' ? -380 : 380;
      categoryScrollRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  // Dynamic Categories from Database / Admin Panel
  const displayCategories = useMemo(() => {
    const allCat = {
      _id: 'all_products',
      id: 'All Products',
      name: 'All Products',
      label: 'All Products',
      image: 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=400&q=85',
      bg: 'border-emerald-300'
    };

    if (categories && categories.length > 0) {
      const sorted = [...categories].sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
      const formatted = sorted.filter(c => c.isActive !== false).map(c => ({
        _id: c._id || c.id || c.name,
        id: c.name,
        name: c.name,
        label: c.name,
        image: c.image || 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=400&q=80',
        bg: 'border-amber-200'
      }));
      return [allCat, ...formatted];
    }

    return CATEGORY_ICONS.map(c => ({
      _id: c.id,
      id: c.id,
      name: c.label,
      label: c.label,
      image: c.iconImage,
      bg: c.bg
    }));
  }, [categories]);

  const [sectionHeadings, setSectionHeadings] = useState({
    homeIntroTag: 'Welcome to Agrivedam',
    homeIntroTitle: 'Explore the Goodness of Agrivedam',
    homeIntroSubtitle: 'Pure Gir cow Bilona Ghee, freshly stone-milled flours, and organic spices cultivated with traditional Ahimsa wisdom.',
    categoriesTag: 'Organic Staples',
    categoriesTitle: 'Shop by Category',
    categoriesSubtitle: 'Explore our range of pure & organic essentials',
    bestsellersTag: 'Farm-Fresh Essentials',
    bestsellersTitle: 'Featured Bestsellers',
    bestsellersSubtitle: 'Hand-picked customer favorites, freshly packed and delivered direct from pure Vedic farms',
    bestSellingTag: 'Top Rated by Families',
    bestSellingTitle: 'Best Selling Products',
    bestSellingSubtitle: 'Our highest-reordered traditional essentials loved for authentic taste and purity.',
    usp1Title: 'Bilona Churned',
    usp1Subtitle: 'Wooden-bilora method',
    usp2Title: 'Cold Stone-Milled',
    usp2Subtitle: 'Retains bran & fibers',
    usp3Title: 'Ahimsa Sourced',
    usp3Subtitle: 'Cruelty-free native cows',
    usp4Title: 'NABL Certified',
    usp4Subtitle: 'Zero synthetic chemicals',
    videoReviewsTag: 'Real Video Reviews & Unboxing Reels',
    videoReviewsTitle: 'Loved by Families Across India',
    videoReviewsSubtitle: 'Watch genuine customer experiences, kitchen recipes & authentic feedback on our farm-pure staples.',
    newArrivalsTag: 'Fresh Harvest Batch',
    newArrivalsTitle: 'New Arrivals Fresh Harvest',
    newArrivalsSubtitle: 'Newly added organic essentials from our trusted farms.',
    comboOffersTag: 'Seasonal Savings & Bundles',
    comboOffersTitle: 'Discounts & Vedic Combo Offers',
    comboOffersSubtitle: 'Handcrafted pure farm hampers, value family packs, and limited-harvest pantry discounts.',
    onlyForYouTag: 'Curated Selection',
    onlyForYouTitle: 'Only For You',
    onlyForYouSubtitle: 'Hand-selected standout pure staples — special curated picks from our organic farms.',
    knowYourFarmsTag: 'Pure Soil & Native Wisdom',
    knowYourFarmsTitle: 'Know Your Farms & Vedic Roots',
    knowYourFarmsSubtitle: 'Step inside our Gaushalas and traditional milling grounds. See how we care for indigenous Gir cows, harvest stone-ground wheat, and preserve the pristine integrity of every staple before it reaches your family kitchen.',
    customerReviewsTag: 'Patron Blessings & Experiences',
    customerReviewsTitle: 'What Families Say About Agrivedam',
    customerReviewsSubtitle: 'Genuine words of trust from households relishing pure wooden-churned A2 Bilona Ghee, stone-ground flours, and indigenous spices.'
  });

  useEffect(() => {
    // 1. Fetch Reviews
    api.getHomeReviews().then((res) => {
      if (res && res.success) {
        setFeedbackVisible(res.visible !== false);
        setCustomerReviews(res.reviews || []);
        if (Array.isArray(res.videoReviews) && res.videoReviews.length > 0) {
          setVideoReviews(res.videoReviews);
        } else {
          setVideoReviews([
            {
              _id: 'vid-1',
              userName: 'Pooja Agarwal',
              customerCity: 'Jaipur, Rajasthan',
              productName: 'A2 Gir Cow Bilona Ghee',
              rating: 5,
              comment: 'Pure golden grain texture and aroma! Making sweets for family with this has been such a delightful experience.',
              videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-pouring-fresh-milk-into-a-glass-42994-large.mp4',
              thumbnailUrl: ''
            },
            {
              _id: 'vid-2',
              userName: 'Vikramjit Singh',
              customerCity: 'Chandigarh, Punjab',
              productName: 'Stone Ground Sharbati Aata',
              rating: 5,
              comment: 'Chapatis puff up like balloons and stay soft till dinner! You can immediately taste the natural sweetness.',
              videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-hands-of-a-baker-kneading-dough-42993-large.mp4',
              thumbnailUrl: ''
            },
            {
              _id: 'vid-3',
              userName: 'Meenakshi Iyer',
              customerCity: 'Bengaluru, Karnataka',
              productName: 'Cold Pounded Haldi Powder',
              rating: 5,
              comment: 'Never seen such rich natural curcumin colour. Zero additives, pure organic aroma fills the kitchen!',
              videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-close-up-of-spices-in-bowls-41551-large.mp4',
              thumbnailUrl: ''
            },
            {
              _id: 'vid-4',
              userName: 'Rameshwar Patel',
              customerCity: 'Ahmedabad, Gujarat',
              productName: 'Raw Wild Forest Honey',
              rating: 5,
              comment: 'Unfiltered, unpasteurized honey with natural pollen. Pure health benefits in every single spoon.',
              videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-dripping-honey-from-a-wooden-spoon-42995-large.mp4',
              thumbnailUrl: ''
            }
          ]);
        }
      }
    }).catch((err) => console.error('Failed to load reviews:', err));

    // 2. Fetch Categories, Products & Headings Settings
    const safetyTimer = setTimeout(() => setLoading(false), 1500);

    async function loadData() {
      try {
        const [catRes, prodRes, ofyRes, offerRes] = await Promise.all([
          api.getCategories(),
          api.getProducts(),
          api.getOnlyForYou().catch(() => ({ items: [] })),
          api.getOfferSettings().catch(() => ({ settings: null }))
        ]);

        if (catRes.success && catRes.categories && catRes.categories.length > 0) setCategories(catRes.categories);
        if (prodRes.success && prodRes.products && prodRes.products.length > 0) {
          setAllProducts(prodRes.products);
        }
        if (ofyRes && ofyRes.success && Array.isArray(ofyRes.items) && ofyRes.items.length > 0) {
          setAdminOnlyForYou(ofyRes.items.filter(i => i.isActive !== false));
        }

        if (offerRes && offerRes.success && offerRes.settings) {
          const s = offerRes.settings;
          setSectionHeadings(prev => ({
            ...prev,
            homeIntroTag: s.homeIntroTag || prev.homeIntroTag,
            homeIntroTitle: s.homeIntroTitle || prev.homeIntroTitle,
            homeIntroSubtitle: s.homeIntroSubtitle || prev.homeIntroSubtitle,
            categoriesTag: s.categoriesTag || prev.categoriesTag,
            categoriesTitle: s.categoriesTitle || prev.categoriesTitle,
            categoriesSubtitle: s.categoriesSubtitle || prev.categoriesSubtitle,
            bestsellersTag: s.bestsellersTag || prev.bestsellersTag,
            bestsellersTitle: s.bestsellersTitle || prev.bestsellersTitle,
            bestsellersSubtitle: s.bestsellersSubtitle || prev.bestsellersSubtitle,
            bestSellingTag: s.bestSellingTag || prev.bestSellingTag,
            bestSellingTitle: s.bestSellingTitle || prev.bestSellingTitle,
            bestSellingSubtitle: s.bestSellingSubtitle || prev.bestSellingSubtitle,
            usp1Title: s.usp1Title || prev.usp1Title,
            usp1Subtitle: s.usp1Subtitle || prev.usp1Subtitle,
            usp2Title: s.usp2Title || prev.usp2Title,
            usp2Subtitle: s.usp2Subtitle || prev.usp2Subtitle,
            usp3Title: s.usp3Title || prev.usp3Title,
            usp3Subtitle: s.usp3Subtitle || prev.usp3Subtitle,
            usp4Title: s.usp4Title || prev.usp4Title,
            usp4Subtitle: s.usp4Subtitle || prev.usp4Subtitle,
            videoReviewsTag: s.videoReviewsTag || prev.videoReviewsTag,
            videoReviewsTitle: s.videoReviewsTitle || prev.videoReviewsTitle,
            videoReviewsSubtitle: s.videoReviewsSubtitle || prev.videoReviewsSubtitle,
            newArrivalsTag: s.newArrivalsTag || prev.newArrivalsTag,
            newArrivalsTitle: s.newArrivalsTitle || prev.newArrivalsTitle,
            newArrivalsSubtitle: s.newArrivalsSubtitle || prev.newArrivalsSubtitle,
            comboOffersTag: s.comboOffersTag || prev.comboOffersTag,
            comboOffersTitle: s.comboOffersTitle || prev.comboOffersTitle,
            comboOffersSubtitle: s.comboOffersSubtitle || prev.comboOffersSubtitle,
            onlyForYouTag: s.onlyForYouTag || prev.onlyForYouTag,
            onlyForYouTitle: s.onlyForYouTitle || prev.onlyForYouTitle,
            onlyForYouSubtitle: s.onlyForYouSubtitle || prev.onlyForYouSubtitle,
            knowYourFarmsTag: s.knowYourFarmsTag || prev.knowYourFarmsTag,
            knowYourFarmsTitle: s.knowYourFarmsTitle || prev.knowYourFarmsTitle,
            knowYourFarmsSubtitle: s.knowYourFarmsSubtitle || prev.knowYourFarmsSubtitle,
            customerReviewsTag: s.customerReviewsTag || prev.customerReviewsTag,
            customerReviewsTitle: s.customerReviewsTitle || prev.customerReviewsTitle,
            customerReviewsSubtitle: s.customerReviewsSubtitle || prev.customerReviewsSubtitle
          }));
        }
      } catch (err) {
        console.error('Home load error:', err);
      } finally {
        clearTimeout(safetyTimer);
        setLoading(false);
      }
    }

    loadData();
    return () => clearTimeout(safetyTimer);
  }, []);

  // Filter 10 products for the interactive category grid (2 rows of 5 on desktop)
  const categoryGridProducts = useMemo(() => {
    if (!allProducts.length) return [];

    const cat = (selectedCategoryIcon || '').toLowerCase().trim();
    if (!cat || cat === 'all products') {
      return allProducts.slice(0, 10);
    }

    const filtered = allProducts.filter(p => {
      const pCat = (p.category || '').toLowerCase();
      const pSub = (p.subcategory || p.subCategory || '').toLowerCase();
      const pName = (p.name || '').toLowerCase();
      const pBadge = (p.badge || '').toLowerCase();

      if (cat === 'atta' || cat.includes('aata') || cat.includes('flour')) {
        return pCat.includes('atta') || pCat.includes('flour') || pSub.includes('atta') || pName.includes('aata') || pName.includes('atta') || pName.includes('wheat');
      }
      if (cat === 'ghee') {
        return pCat.includes('ghee') || pSub.includes('ghee') || pName.includes('ghee') || pName.includes('bilona');
      }
      if (cat === 'oils' || cat === 'oil') {
        return pCat.includes('oil') || pSub.includes('oil') || pName.includes('oil') || pName.includes('mustard') || pName.includes('sesame');
      }
      if (cat === 'dal' || cat === 'pulses') {
        return pCat.includes('dal') || pCat.includes('pulse') || pSub.includes('dal') || pName.includes('dal') || pName.includes('moong') || pName.includes('chana');
      }
      if (cat === 'spices' || cat === 'spice') {
        return pCat.includes('spice') || pSub.includes('spice') || pName.includes('turmeric') || pName.includes('chilli') || pName.includes('masala') || pName.includes('coriander');
      }
      if (cat === 'combos' || cat === 'combo') {
        return pCat.includes('combo') || pName.includes('combo') || pBadge.includes('saver') || pBadge.includes('combo');
      }
      if (cat.includes('50%') || cat.includes('deal')) {
        const disc = Number(p.discountPercent) || 0;
        return disc >= 20 || p.isSale || pBadge.includes('sale') || pBadge.includes('deal');
      }

      // Generic matching for any dynamic category from admin panel
      return pCat.includes(cat) || pSub.includes(cat) || pName.includes(cat);
    });

    const list = filtered.length > 0 ? filtered : allProducts.filter(p => (p.category || '').toLowerCase().includes(cat));
    return (list.length > 0 ? list : allProducts).slice(0, 10);
  }, [allProducts, selectedCategoryIcon]);

  // Section 4: Featured / Best Seller products (5 cards on desktop)
  const featuredBestsellers = useMemo(() => {
    const list = allProducts.filter(p => p.featured || p.isBestseller || p.section === 'bestseller' || p.section === 'both');
    const sorted = [...(list.length > 0 ? list : allProducts)].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    return sorted.slice(0, 5);
  }, [allProducts]);

  // Section 6: Best Selling Products (Screen-responsive count after USP bar)
  const bestSellingProducts = useMemo(() => {
    const list = allProducts.filter(p => p.isBestseller || p.isTopRated || p.salesCount > 0 || p.section === 'bestseller' || p.section === 'both' || (p.badge && p.badge.toUpperCase().includes('BESTSELLER')));
    const sorted = [...(list.length > 0 ? list : allProducts.slice().reverse())];
    return sorted.slice(0, 5);
  }, [allProducts]);

  // Curated Showcase ("Only For You") - Uses Admin configured items, or curated top products as fallback
  const showcaseList = useMemo(() => {
    if (adminOnlyForYou && adminOnlyForYou.length > 0) {
      return adminOnlyForYou.map((item) => ({
        category: item.category || 'Curated Selection',
        product: {
          _id: item._id,
          id: item._id,
          name: item.title,
          description: item.description,
          image: item.image,
          images: [item.image],
          price: item.price,
          originalPrice: item.originalPrice,
          discountPercent: item.discountPercent,
          badge: item.badge,
          weight: item.weight,
          features: Array.isArray(item.features) && item.features.length > 0
            ? item.features
            : (typeof item.features === 'string' && item.features.length > 0
                ? item.features.split(',').map(s => s.trim()).filter(Boolean)
                : []),
          buttonText: item.buttonText || 'Buy Now',
          buttonLink: item.buttonLink || '/products'
        }
      }));
    }

    const fallbackList = (allProducts || []).filter(p => p.featured || p.isBestseller).slice(0, 3);
    const items = fallbackList.length > 0 ? fallbackList : (allProducts || []).slice(0, 3);
    return items.map((p) => ({
      category: p.category || 'Curated Selection',
      product: {
        ...p,
        features: Array.isArray(p.benefits) && p.benefits.length > 0
          ? p.benefits
          : [
              '100% Purity Certified',
              'Zero Chemical Preservatives',
              'Fresh Direct Farm Batch',
              'Lab Tested Quality'
            ],
        buttonText: 'Buy Now',
        buttonLink: `/products/${p._id || p.id || p.slug}`
      }
    }));
  }, [adminOnlyForYou, allProducts]);

  const handlePrevPopular = () => {
    if (showcaseList.length <= 1) return;
    setPopularIndex((prev) => (prev - 1 + showcaseList.length) % showcaseList.length);
  };

  const handleNextPopular = () => {
    if (showcaseList.length <= 1) return;
    setPopularIndex((prev) => (prev + 1) % showcaseList.length);
  };

  const handleBuyNow = (product) => {
    if (!product) return;
    const added = addToCart(product, 1);
    if (added) {
      router.push('/cart');
    }
  };

  const safePopularIndex = showcaseList.length > 0 ? (popularIndex % showcaseList.length) : 0;
  const currentPopularItem = showcaseList[safePopularIndex] || null;

  return (
    <>
      <Navbar />

      <main className="flex-1 bg-[#fdfbf9]">
        {/* ================= MOBILE ONLY: SHOP BY CATEGORY ABOVE HERO (Image top, Text bottom) ================= */}
        <section className="block sm:hidden bg-[#fdfbf9] px-3 pt-2.5 pb-2 border-b border-[#ecd9c6]/60">
          <div
            className="flex items-start gap-2.5 overflow-x-auto scrollbar-none py-1 scroll-smooth"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            {displayCategories.map((cat) => {
              const categoryUrl = cat.id === 'All Products'
                ? '/products'
                : `/products?category=${encodeURIComponent(cat.name || cat.label || cat.id)}`;
              return (
                <Link
                  key={`mobile-cat-${cat._id || cat.id}`}
                  href={categoryUrl}
                  className="group flex-shrink-0 flex flex-col items-center min-w-[72px] px-1"
                >
                  <div className="relative w-[68px] h-[54px] rounded-xl overflow-hidden bg-white border border-[#ecd9c6] shadow-xs flex items-center justify-center">
                    <Image
                      src={cat.image}
                      alt={cat.name || cat.label}
                      fill
                      sizes="80px"
                      quality={90}
                      className="object-cover object-center group-active:scale-105 transition-transform duration-200"
                    />
                  </div>
                  <span className="mt-1.5 text-[11px] font-bold text-gray-900 leading-tight text-center flex items-center justify-center gap-0.5 whitespace-nowrap">
                    <span>{cat.name || cat.label}</span>
                    <ChevronRight className="w-3 h-3 text-gray-500 flex-shrink-0" />
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* ================= 1. HERO SLIDER ================= */}
        <HeroSlider />

        {/* ================= MOBILE ONLY: USP / TRUST BAR JUST BELOW HERO ================= */}
        <section className="block sm:hidden border-b border-[#dfcbba]/70 py-2.5 bg-[#f7f4ec] px-3">
          <div className="flex items-center gap-2 overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
            <div className="flex items-center gap-2 bg-white border border-[#e3dccb] rounded-xl px-2.5 py-1.5 flex-shrink-0 shadow-2xs">
              <div className="w-7 h-7 rounded-full bg-agri-gold/25 flex items-center justify-center flex-shrink-0 text-[#01422e]">
                <ShieldCheck className="w-3.5 h-3.5" />
              </div>
              <div className="leading-tight">
                <h4 className="text-[10.5px] font-bold text-[#01422e] whitespace-nowrap">{sectionHeadings.usp1Title || 'Bilona Churned'}</h4>
                <p className="text-[9.5px] text-gray-600 whitespace-nowrap">{sectionHeadings.usp1Subtitle || 'Wooden-bilora method'}</p>
              </div>
            </div>

            <div className="flex items-center gap-2 bg-white border border-[#e3dccb] rounded-xl px-2.5 py-1.5 flex-shrink-0 shadow-2xs">
              <div className="w-7 h-7 rounded-full bg-agri-gold/25 flex items-center justify-center flex-shrink-0 text-[#01422e]">
                <Leaf className="w-3.5 h-3.5 text-emerald-700" />
              </div>
              <div className="leading-tight">
                <h4 className="text-[10.5px] font-bold text-[#01422e] whitespace-nowrap">{sectionHeadings.usp2Title || 'Cold Stone-Milled'}</h4>
                <p className="text-[9.5px] text-gray-600 whitespace-nowrap">{sectionHeadings.usp2Subtitle || 'Retains bran & fibers'}</p>
              </div>
            </div>

            <div className="flex items-center gap-2 bg-white border border-[#e3dccb] rounded-xl px-2.5 py-1.5 flex-shrink-0 shadow-2xs">
              <div className="w-7 h-7 rounded-full bg-agri-gold/25 flex items-center justify-center flex-shrink-0 text-[#01422e]">
                <HeartHandshake className="w-3.5 h-3.5 text-agri-gold-dark" />
              </div>
              <div className="leading-tight">
                <h4 className="text-[10.5px] font-bold text-[#01422e] whitespace-nowrap">{sectionHeadings.usp3Title || 'Ahimsa Sourced'}</h4>
                <p className="text-[9.5px] text-gray-600 whitespace-nowrap">{sectionHeadings.usp3Subtitle || 'Cruelty-free native cows'}</p>
              </div>
            </div>

            <div className="flex items-center gap-2 bg-white border border-[#e3dccb] rounded-xl px-2.5 py-1.5 flex-shrink-0 shadow-2xs">
              <div className="w-7 h-7 rounded-full bg-agri-gold/25 flex items-center justify-center flex-shrink-0 text-[#01422e]">
                <Award className="w-3.5 h-3.5" />
              </div>
              <div className="leading-tight">
                <h4 className="text-[10.5px] font-bold text-[#01422e] whitespace-nowrap">{sectionHeadings.usp4Title || 'NABL Certified'}</h4>
                <p className="text-[9.5px] text-gray-600 whitespace-nowrap">{sectionHeadings.usp4Subtitle || 'Zero synthetic chemicals'}</p>
              </div>
            </div>
          </div>
        </section>

        {/* ================= 2. HOMEPAGE INTRODUCTION (Hidden on mobile so New Arrivals shows directly) ================= */}
        <section className="hidden sm:block pt-8 sm:pt-12 pb-4 max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 text-center">
          <div className="max-w-3xl mx-auto space-y-2.5">
            <span className="inline-block text-xs sm:text-sm font-bold text-[#01422e] dark:text-emerald-300 uppercase tracking-widest bg-agri-gold/25 dark:bg-emerald-950/60 px-5 py-1.5 rounded-full border border-agri-gold/40 dark:border-emerald-800 shadow-2xs">
              {sectionHeadings.homeIntroTag || 'Welcome to Agrivedam'}
            </span>
            <h1 className="font-serif text-2xl sm:text-4xl lg:text-5xl font-bold text-[#01422e]">
              {sectionHeadings.homeIntroTitle || 'Explore the Goodness of Agrivedam'}
            </h1>
            <p className="text-sm sm:text-base md:text-lg text-gray-700 dark:text-gray-200 max-w-3xl mx-auto leading-relaxed font-medium mt-1">
              {sectionHeadings.homeIntroSubtitle || 'Pure Gir cow Bilona Ghee, freshly stone-milled flours, and organic spices cultivated with traditional Ahimsa wisdom.'}
            </p>
          </div>
        </section>

        {/* ================= 3. SHOP BY CATEGORY SECTION (Desktop / Tablet below Hero; Mobile above Hero) ================= */}
        <section className="py-2 sm:py-8 max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
          
          <div className="hidden sm:block bg-[#fcfaf7] dark:bg-[#121c17] rounded-3xl p-4 sm:p-6 sm:p-8 border border-[#ecd9c6] dark:border-emerald-950 shadow-xs mb-8 space-y-4 sm:space-y-5">
            
            {/* Top Heading (Shop by Category) */}
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#ecd9c6]/60 dark:border-emerald-950/60">
              <div className="flex items-start gap-3">
                <span className="w-1.5 h-7 sm:h-8 bg-[#01422e] dark:bg-emerald-500 rounded-full inline-block flex-shrink-0 mt-0.5" />
                <div>
                  <h2 className="font-serif text-xl sm:text-2xl md:text-3xl font-bold text-[#01422e] dark:text-emerald-300 leading-tight">
                    {sectionHeadings.categoriesTitle || 'Shop by Category'}
                  </h2>
                  <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1">
                    {sectionHeadings.categoriesSubtitle || 'Explore our range of pure & organic essentials'}
                  </p>
                </div>
              </div>

              {/* Top Navigation Arrows for Scroller (Desktop/Tablet) */}
              <div className="hidden sm:flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => scrollCategories('left')}
                  aria-label="Scroll Categories Left"
                  className="w-9 h-9 rounded-full bg-white dark:bg-[#0c1410] hover:bg-[#f5efe6] text-[#01422e] dark:text-emerald-300 border border-[#dfcbba] dark:border-emerald-950 shadow-xs flex items-center justify-center transition hover:scale-105 active:scale-95 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollCategories('right')}
                  aria-label="Scroll Categories Right"
                  className="w-9 h-9 rounded-full bg-white dark:bg-[#0c1410] hover:bg-[#f5efe6] text-[#01422e] dark:text-emerald-300 border border-[#dfcbba] dark:border-emerald-950 shadow-xs flex items-center justify-center transition hover:scale-105 active:scale-95 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Category Scroller Track Below the Heading */}
            <div className="relative group/scroller">
              <div
                ref={categoryScrollRef}
                className="flex items-center gap-3 sm:gap-4 overflow-x-auto scrollbar-none px-3 sm:px-4 py-2.5 scroll-smooth"
                style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
              >
                {displayCategories.map((cat) => {
                  const isSelected = selectedCategoryIcon.toLowerCase() === (cat.name || cat.label).toLowerCase() || selectedCategoryIcon.toLowerCase() === cat.id.toLowerCase();
                  const categoryUrl = cat.id === 'All Products'
                    ? '/products'
                    : `/products?category=${encodeURIComponent(cat.name || cat.label || cat.id)}`;

                  return (
                    <Link
                      key={cat._id || cat.id}
                      href={categoryUrl}
                      className={`group flex-shrink-0 flex items-center gap-3 p-2 sm:p-2.5 pr-4 sm:pr-5 rounded-2xl transition-all duration-200 cursor-pointer border-2 ${
                        isSelected
                          ? 'bg-[#fdfaf3] dark:bg-[#0c1410] border-[#01422e] dark:border-emerald-500 shadow-sm'
                          : 'bg-white dark:bg-[#0c1410] border-[#ecd9c6] dark:border-emerald-950/80 hover:border-[#01422e] hover:shadow-2xs'
                      }`}
                    >
                      {/* Image on Left (Sharp, Crisp, Food Bowl / Product) */}
                      <div className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-xl overflow-hidden flex-shrink-0 bg-[#fbf8f3] dark:bg-[#18261f] border border-[#ecd9c6]/80 dark:border-emerald-950 flex items-center justify-center shadow-xs">
                        <Image
                          src={cat.image}
                          alt={cat.name || cat.label}
                          fill
                          sizes="120px"
                          quality={90}
                          className="object-cover object-center group-hover:scale-108 transition-transform duration-300"
                        />
                      </div>

                      {/* Name & Arrow on Right */}
                      <span className={`text-xs sm:text-sm font-bold whitespace-nowrap flex items-center gap-1.5 transition-colors ${
                        isSelected ? 'text-[#01422e] dark:text-emerald-300 font-black' : 'text-gray-900 dark:text-gray-100 group-hover:text-[#01422e] dark:group-hover:text-emerald-400'
                      }`}>
                        <span>{cat.name || cat.label}</span>
                        <ChevronRight className="w-3.5 h-3.5 text-gray-400 group-hover:text-[#01422e] dark:group-hover:text-emerald-400 group-hover:translate-x-0.5 transition-all" />
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>

          </div>

          {/* Products Grid with New Arrivals Header */}
          <div className="mt-2 sm:mt-10">
            {/* New Arrivals Heading Section (Mobile has short non-cut heading aligned with View All Products pill) */}
            <div className="mb-5 sm:mb-8 pb-3 border-b border-[#dfcbba]/50">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-5 sm:h-7 bg-[#01422e] rounded-full inline-block flex-shrink-0" />
                  <h2 className="font-serif text-lg sm:text-2xl md:text-3xl font-bold text-[#01422e] tracking-tight whitespace-nowrap">
                    <span className="sm:hidden">New Arrival</span>
                    <span className="hidden sm:inline">{sectionHeadings.newArrivalsTitle || 'New Arrivals Fresh Harvest'}</span>
                  </h2>
                </div>
                <Link
                  href="/products"
                  className="sm:hidden inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white border border-[#dfcbba] text-[#01422e] text-[10.5px] font-bold whitespace-nowrap flex-shrink-0 shadow-2xs active:scale-95 transition"
                >
                  <span>View All Products</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
              <p className="text-[11px] sm:text-sm text-gray-600 pl-3.5 sm:pl-4 mt-1">
                {sectionHeadings.newArrivalsSubtitle || 'Newly added organic essentials from our trusted farms.'}
              </p>
            </div>
            {loading ? (
              <div className="py-20 text-center flex flex-col items-center justify-center">
                <div className="w-12 h-12 rounded-full border-4 border-agri-gold border-t-[#01422e] animate-spin mb-4" />
                <p className="font-serif font-bold text-[#01422e] text-sm">Loading Natural Staples...</p>
              </div>
            ) : categoryGridProducts.length === 0 ? (
              <div className="bg-white rounded-3xl border border-[#dfcbba] p-8 text-center max-w-md mx-auto">
                <span className="text-3xl block mb-2">🌿</span>
                <h3 className="font-serif font-bold text-gray-900 text-sm">No items in this category yet</h3>
                <p className="text-xs text-gray-500 mt-1">Check back shortly for fresh farm arrivals.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-6 md:gap-7 lg:gap-8">
                {categoryGridProducts.map((product) => (
                  <div key={`cat-grid-${product._id || product.id}`}>
                    <ProductCard product={product} />
                  </div>
                ))}
              </div>
            )}

            {/* See All Products Button beneath category grid (Desktop/Tablet) */}
            <div className="hidden sm:block mt-8 sm:mt-10 text-center">
              <Link
                href="/products"
                className="relative inline-flex items-center justify-center gap-2.5 w-full max-w-[300px] sm:w-[300px] px-5 py-3.5 rounded-none bg-[#eef5f1] border-2 border-[#01422e] text-[#01422e] text-xs sm:text-sm font-bold whitespace-nowrap overflow-hidden group shadow-sm transition-colors duration-500 cursor-pointer"
              >
                <span className="absolute inset-0 w-0 bg-[#01422e] transition-all duration-500 ease-out group-hover:w-full" />
                <span className="relative z-10 transition-colors duration-500 group-hover:text-white">
                  See All Products
                </span>
                <ChevronRight className="relative z-10 w-4 h-4 transition-transform duration-500 group-hover:translate-x-1 group-hover:text-white" />
              </Link>
            </div>
          </div>
        </section>

        {/* ================= 4. FEATURED / BEST SELLER PRODUCTS (5 CARDS ON DESKTOP) ================= */}
        <section className="py-8 sm:py-12 bg-white border-t border-agri-cream-dark">
          <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
            <div className="mb-5 sm:mb-8 text-left">
              <span className="inline-block text-[10px] sm:text-xs font-bold text-[#01422e] uppercase tracking-widest bg-agri-gold/25 px-3 sm:px-4 py-0.5 sm:py-1 rounded-full border border-agri-gold/30">
                {sectionHeadings.bestsellersTag || 'Farm-Fresh Essentials'}
              </span>
              <div className="flex items-center justify-between gap-2 mt-2 sm:mt-2.5">
                <div className="flex items-center gap-2">
                  <span className="sm:hidden w-1.5 h-5 bg-[#01422e] rounded-full inline-block flex-shrink-0" />
                  <h2 className="font-serif text-lg sm:text-4xl font-bold text-[#01422e] whitespace-nowrap">
                    <span className="sm:hidden">Best Seller</span>
                    <span className="hidden sm:inline">{sectionHeadings.bestsellersTitle || 'Featured Bestsellers'}</span>
                  </h2>
                </div>
                <Link
                  href="/products"
                  className="sm:hidden inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white border border-[#dfcbba] text-[#01422e] text-[10.5px] font-bold whitespace-nowrap flex-shrink-0 shadow-2xs active:scale-95 transition"
                >
                  <span>View All Products</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
              <p className="text-[11px] sm:text-sm text-gray-600 mt-1 pl-3.5 sm:pl-0">
                {sectionHeadings.bestsellersSubtitle || 'Hand-picked customer favorites, freshly packed and delivered direct from pure Vedic farms'}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-6">
              {featuredBestsellers.map((product, idx) => (
                <div
                  key={`feat-${product._id || product.id}`}
                  className={idx === 4 ? 'hidden lg:block' : idx === 3 ? 'block sm:hidden md:block' : 'block'}
                >
                  <ProductCard product={product} />
                </div>
              ))}
            </div>

            <div className="hidden sm:block mt-8 sm:mt-10 text-center">
              <Link
                href="/products"
                className="relative inline-flex items-center justify-center gap-2.5 w-full max-w-[300px] sm:w-[300px] px-5 py-3.5 rounded-none bg-[#eef5f1] border-2 border-[#01422e] text-[#01422e] text-xs sm:text-sm font-bold whitespace-nowrap overflow-hidden group shadow-sm transition-colors duration-500 cursor-pointer"
              >
                <span className="absolute inset-0 w-0 bg-[#01422e] transition-all duration-500 ease-out group-hover:w-full" />
                <span className="relative z-10 transition-colors duration-500 group-hover:text-white">
                  Browse All Featured Staples
                </span>
                <ChevronRight className="relative z-10 w-4 h-4 transition-transform duration-500 group-hover:translate-x-1 group-hover:text-white" />
              </Link>
            </div>
          </div>
        </section>

        {/* ================= 5. USP / TRUST BAR (Desktop/Tablet below Featured; Mobile above directly under Hero) ================= */}
        <section className="hidden sm:block border-y border-[#dfcbba] py-6 sm:py-8 bg-[#ece3d4]/70">
          <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
              
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-agri-gold/25 flex items-center justify-center flex-shrink-0 text-[#01422e] shadow-2xs">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-[#01422e]">{sectionHeadings.usp1Title || 'Bilona Churned'}</h4>
                  <p className="text-[10px] sm:text-xs text-gray-600">{sectionHeadings.usp1Subtitle || 'Wooden-bilora method'}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-agri-gold/25 flex items-center justify-center flex-shrink-0 text-[#01422e] shadow-2xs">
                  <Leaf className="w-5 h-5 text-emerald-700" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-[#01422e]">{sectionHeadings.usp2Title || 'Cold Stone-Milled'}</h4>
                  <p className="text-[10px] sm:text-xs text-gray-600">{sectionHeadings.usp2Subtitle || 'Retains bran & fibers'}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-agri-gold/25 flex items-center justify-center flex-shrink-0 text-[#01422e] shadow-2xs">
                  <HeartHandshake className="w-5 h-5 text-agri-gold-dark" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-[#01422e]">{sectionHeadings.usp3Title || 'Ahimsa Sourced'}</h4>
                  <p className="text-[10px] sm:text-xs text-gray-600">{sectionHeadings.usp3Subtitle || 'Cruelty-free native cows'}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-agri-gold/25 flex items-center justify-center flex-shrink-0 text-[#01422e] shadow-2xs">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-[#01422e]">{sectionHeadings.usp4Title || 'NABL Certified'}</h4>
                  <p className="text-[10px] sm:text-xs text-gray-600">{sectionHeadings.usp4Subtitle || 'Zero synthetic chemicals'}</p>
                </div>
              </div>

            </div>
          </div>
        </section>

        {/* ================= 6. BEST SELLING PRODUCTS (SEPARATE SECTION IMMEDIATELY AFTER TRUST BAR) ================= */}
        <section className="py-8 sm:py-12 bg-[#fdfbf9] border-b border-agri-cream-dark">
          <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
            <div className="mb-5 sm:mb-8 text-left">
              <span className="inline-block text-[10px] sm:text-xs font-bold text-[#01422e] uppercase tracking-widest bg-agri-gold/25 px-3 sm:px-4 py-0.5 sm:py-1 rounded-full border border-agri-gold/30">
                {sectionHeadings.bestSellingTag || 'Top Rated by Families'}
              </span>
              <div className="flex items-center justify-between gap-2 mt-2 sm:mt-2.5">
                <div className="flex items-center gap-2">
                  <span className="sm:hidden w-1.5 h-5 bg-[#01422e] rounded-full inline-block flex-shrink-0" />
                  <h2 className="font-serif text-lg sm:text-4xl font-bold text-[#01422e] whitespace-nowrap">
                    <span className="sm:hidden">Best Selling</span>
                    <span className="hidden sm:inline">{sectionHeadings.bestSellingTitle || 'Best Selling Products'}</span>
                  </h2>
                </div>
                <Link
                  href="/products?bestseller=true"
                  className="sm:hidden inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white border border-[#dfcbba] text-[#01422e] text-[10.5px] font-bold whitespace-nowrap flex-shrink-0 shadow-2xs active:scale-95 transition"
                >
                  <span>View All Products</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
              <p className="text-[11px] sm:text-sm text-gray-600 mt-1 pl-3.5 sm:pl-0">
                {sectionHeadings.bestSellingSubtitle || 'Our highest-reordered traditional essentials loved for authentic taste and purity.'}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-6">
              {bestSellingProducts.map((product, idx) => (
                <div
                  key={`bestsell-after-trust-${product._id || product.id}`}
                  className={idx === 4 ? 'hidden lg:block' : idx === 3 ? 'block sm:hidden md:block' : 'block'}
                >
                  <ProductCard product={product} />
                </div>
              ))}
            </div>

            <div className="hidden sm:block mt-8 sm:mt-10 text-center">
              <Link
                href="/products?bestseller=true"
                className="relative inline-flex items-center justify-center gap-2.5 w-full max-w-[300px] sm:w-[300px] px-5 py-3.5 rounded-none bg-[#eef5f1] border-2 border-[#01422e] text-[#01422e] text-xs sm:text-sm font-bold whitespace-nowrap overflow-hidden group shadow-sm transition-colors duration-500 cursor-pointer"
              >
                <span className="absolute inset-0 w-0 bg-[#01422e] transition-all duration-500 ease-out group-hover:w-full" />
                <span className="relative z-10 transition-colors duration-500 group-hover:text-white">
                  View All Best Sellers
                </span>
                <ChevronRight className="relative z-10 w-4 h-4 transition-transform duration-500 group-hover:translate-x-1 group-hover:text-white" />
              </Link>
            </div>
          </div>
        </section>

        {/* ================= 7. VIDEO REVIEWS / CUSTOMER STORIES (PLAYABLE REELS) ================= */}
        {feedbackVisible && videoReviews.length > 0 && (
          <section className="py-8 sm:py-12 bg-[#fcf8f2] border-b border-[#dfcbba]">
            <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-6 sm:mb-8 gap-3">
                <div>
                  <span className="text-[10px] sm:text-xs font-bold text-amber-900 uppercase tracking-widest bg-amber-100/80 px-3.5 py-1 rounded-full border border-amber-300 flex items-center gap-1.5 w-fit">
                    <Video className="w-3.5 h-3.5 text-amber-800" />
                    <span>{sectionHeadings.videoReviewsTag || 'Real Video Reviews & Unboxing Reels'}</span>
                  </span>
                  <h2 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-bold text-[#01422e] mt-2.5">
                    {sectionHeadings.videoReviewsTitle || 'Loved by Families Across India'}
                  </h2>
                  <p className="text-xs sm:text-sm text-gray-600 mt-1">
                    {sectionHeadings.videoReviewsSubtitle || 'Watch genuine customer experiences, kitchen recipes & authentic feedback on our farm-pure staples.'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="hidden sm:flex items-center gap-2 text-xs font-bold text-emerald-800 bg-emerald-50 px-3 py-1.5 rounded-full border border-emerald-200">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>100% Verified Buyer Testimonials</span>
                  </div>
                  <span className="sm:hidden text-[10px] font-bold text-amber-900 bg-amber-100 px-3 py-1 rounded-full border border-amber-300 flex items-center gap-1 self-start shadow-2xs">
                    <span>Swipe reels ({videoReviews.length})</span>
                    <ArrowRight className="w-3 h-3 text-amber-800" />
                  </span>
                </div>
              </div>

              {/* Video Cards Grid with Horizontal Peeking Layout on Mobile */}
              <div className="flex sm:grid sm:grid-cols-2 lg:grid-cols-4 overflow-x-auto sm:overflow-visible snap-x snap-mandatory gap-3.5 sm:gap-6 pb-4 sm:pb-0 -mx-4 px-4 sm:mx-0 sm:px-0 scrollbar-none scroll-smooth">
                {videoReviews.slice(0, 8).map((vid, idx) => (
                  <div
                    key={vid._id || idx}
                    className="w-[74vw] max-w-[285px] min-w-[240px] sm:w-auto sm:max-w-none sm:min-w-0 flex-shrink-0 snap-center bg-white dark:bg-[#121c17] rounded-3xl border border-[#dfcbba] dark:border-emerald-950 overflow-hidden shadow-xs hover:shadow-md transition-all duration-300 flex flex-col group relative"
                  >
                    <div className="relative aspect-[9/12] bg-slate-900 overflow-hidden flex items-center justify-center">
                      {vid.videoUrl ? (
                        <video
                          src={vid.videoUrl}
                          poster={vid.thumbnailUrl || ''}
                          controls
                          playsInline
                          preload="metadata"
                          className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center text-white/70 p-4 text-center">
                          <Play className="w-10 h-10 text-agri-gold mb-2 opacity-80" />
                          <span className="text-xs font-semibold">Video Reel</span>
                        </div>
                      )}

                      <div className="absolute top-3 left-3 z-10 pointer-events-none">
                        <span className="bg-black/60 backdrop-blur-xs text-white text-[10px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1 border border-white/20">
                          <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                          <span>Verified Purchase</span>
                        </span>
                      </div>

                      <div className="absolute top-3 right-3 z-10 pointer-events-none bg-black/60 backdrop-blur-xs px-2 py-0.5 rounded-full flex items-center gap-0.5 border border-white/20">
                        {[...Array(vid.rating || 5)].map((_, i) => (
                          <Star key={i} className="w-3 h-3 fill-amber-400 text-amber-400" />
                        ))}
                      </div>
                    </div>

                    <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between bg-white">
                      <div className="space-y-2">
                        {vid.productName && (
                          <span className="inline-block bg-[#f5efe6] text-[#01422e] text-[10px] font-extrabold px-2.5 py-0.5 rounded-md border border-[#dfcbba] truncate max-w-full">
                            🌾 {vid.productName}
                          </span>
                        )}
                        {vid.comment && (
                          <p className="text-xs text-gray-700 leading-relaxed font-sans italic line-clamp-3">
                            "{vid.comment}"
                          </p>
                        )}
                      </div>

                      <div className="pt-3 mt-3 border-t border-gray-100 flex items-center justify-between">
                        <div>
                          <h4 className="text-xs font-bold text-gray-900">
                            {vid.userName || 'Happy Customer'}
                          </h4>
                          {vid.customerCity && (
                            <span className="text-[10px] text-gray-500 block">
                              📍 {vid.customerCity}
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100">
                          5.0 ★
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ================= 8. DISCOUNTS & COMBO OFFERS (5 PROMOTIONAL BOXES WITH LINKS) ================= */}
        <section className="py-10 sm:py-14 bg-white border-b border-[#dfcbba]">
          <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-4 sm:mb-8 gap-2">
              <div>
                <span className="inline-block text-[11px] sm:text-xs font-bold text-purple-900 uppercase tracking-widest bg-purple-100 px-4 py-1 rounded-full border border-purple-200">
                  {sectionHeadings.comboOffersTag || 'Seasonal Savings & Bundles'}
                </span>
                <h2 className="font-serif text-2xl sm:text-4xl font-bold text-[#01422e] mt-2.5">
                  {sectionHeadings.comboOffersTitle || 'Discounts & Vedic Combo Offers'}
                </h2>
                <p className="text-xs sm:text-sm text-gray-600 mt-1">
                  {sectionHeadings.comboOffersSubtitle || 'Handcrafted pure farm hampers, value family packs, and limited-harvest pantry discounts.'}
                </p>
              </div>
              <div className="sm:hidden flex items-center gap-1.5 text-[11px] font-bold text-purple-900 bg-purple-100/90 px-3 py-1 rounded-full border border-purple-200 w-fit self-start mt-1">
                <span>Swipe offers →</span>
              </div>
            </div>

            {/* 5 Promotional Boxes: Horizontal Side Scroller on Mobile (<sm), Responsive Grid on Tablet/Desktop (sm+) */}
            <div className="flex sm:grid sm:grid-cols-2 lg:grid-cols-5 gap-3.5 sm:gap-6 overflow-x-auto sm:overflow-x-visible pb-4 sm:pb-0 scrollbar-none snap-x snap-mandatory -mx-4 px-4 sm:mx-0 sm:px-0 scroll-smooth">
              
              {/* Box 1: Bilona Ghee */}
              <Link
                href="/products?category=Pure%20Desi%20Ghee"
                className="vedic-combo-card group relative bg-[#fdf8f0] rounded-3xl border border-[#ecd9c6] p-5 sm:p-6 hover:shadow-xl hover:border-agri-gold transition-all duration-300 flex flex-col justify-between overflow-hidden dark:!text-black w-[80vw] max-w-[310px] min-w-[270px] sm:w-auto sm:max-w-none sm:min-w-0 flex-shrink-0 snap-center shadow-xs hover:shadow-xl"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="relative w-14 h-14 rounded-2xl overflow-hidden border border-amber-300 shadow-xs bg-white">
                      <Image
                        src="https://images.unsplash.com/photo-1628088062854-d1870b4553da?auto=format&fit=crop&w=300&q=80"
                        alt="Pure Gir Cow Bilona Ghee"
                        fill
                        sizes="60px"
                        className="object-cover group-hover:scale-110 transition-transform duration-500"
                      />
                    </div>
                    <span className="inline-block bg-amber-100 text-amber-900 text-[10px] font-bold px-2.5 py-0.5 rounded-full border border-amber-300 dark:!text-black">
                      FLAT 15% OFF
                    </span>
                  </div>
                  <h3 className="font-serif text-lg font-bold text-[#01422e] dark:!text-black group-hover:text-agri-gold-dark transition-colors">
                    Gir Cow Bilona Ghee
                  </h3>
                  <p className="text-xs text-gray-600 dark:!text-black leading-relaxed">
                    Churned in clay pots with indigenous curds. Pure medicinal Vedic golden grains.
                  </p>
                </div>
                <div className="mt-5 pt-3 border-t border-[#dfcbba]/60 flex items-center justify-between text-xs font-bold text-[#01422e] dark:!text-black">
                  <span>Claim Offer</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </div>
              </Link>

              {/* Box 2: Stone Milled Atta */}
              <Link
                href="/products?category=Chakki%20Fresh%20Aata"
                className="vedic-combo-card group relative bg-[#faf6ee] rounded-3xl border border-[#ecd9c6] p-5 sm:p-6 hover:shadow-xl hover:border-agri-gold transition-all duration-300 flex flex-col justify-between overflow-hidden dark:!text-black w-[80vw] max-w-[310px] min-w-[270px] sm:w-auto sm:max-w-none sm:min-w-0 flex-shrink-0 snap-center shadow-xs hover:shadow-xl"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="relative w-14 h-14 rounded-2xl overflow-hidden border border-emerald-300 shadow-xs bg-white">
                      <Image
                        src="https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=300&q=80"
                        alt="Stone Milled Chakki Atta"
                        fill
                        sizes="60px"
                        className="object-cover group-hover:scale-110 transition-transform duration-500"
                      />
                    </div>
                    <span className="inline-block bg-emerald-100 text-emerald-900 text-[10px] font-bold px-2.5 py-0.5 rounded-full border border-emerald-300 dark:!text-black">
                      BUY 2 GET ₹100 OFF
                    </span>
                  </div>
                  <h3 className="font-serif text-lg font-bold text-[#01422e] dark:!text-black group-hover:text-agri-gold-dark transition-colors">
                    Stone Milled Atta
                  </h3>
                  <p className="text-xs text-gray-600 dark:!text-black leading-relaxed">
                    Freshly cold stone chakki ground without chemical bleach or removing wholesome bran.
                  </p>
                </div>
                <div className="mt-5 pt-3 border-t border-[#dfcbba]/60 flex items-center justify-between text-xs font-bold text-[#01422e] dark:!text-black">
                  <span>Claim Offer</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </div>
              </Link>

              {/* Box 3: Cold-Pressed Oils */}
              <Link
                href="/products?category=Cold-Pressed%20Oils"
                className="vedic-combo-card group relative bg-[#f7f9f4] rounded-3xl border border-[#d5e4cf] p-5 sm:p-6 hover:shadow-xl hover:border-agri-gold transition-all duration-300 flex flex-col justify-between overflow-hidden dark:!text-black w-[80vw] max-w-[310px] min-w-[270px] sm:w-auto sm:max-w-none sm:min-w-0 flex-shrink-0 snap-center shadow-xs hover:shadow-xl"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="relative w-14 h-14 rounded-2xl overflow-hidden border border-lime-300 shadow-xs bg-white">
                      <Image
                        src="https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=300&q=80"
                        alt="Cold Pressed Pure Oils"
                        fill
                        sizes="60px"
                        className="object-cover group-hover:scale-110 transition-transform duration-500"
                      />
                    </div>
                    <span className="inline-block bg-lime-100 text-lime-900 text-[10px] font-bold px-2.5 py-0.5 rounded-full border border-lime-300 dark:!text-black">
                      WOOD CHURNED
                    </span>
                  </div>
                  <h3 className="font-serif text-lg font-bold text-[#01422e] dark:!text-black group-hover:text-agri-gold-dark transition-colors">
                    Cold Pressed Oils
                  </h3>
                  <p className="text-xs text-gray-600 dark:!text-black leading-relaxed">
                    Wood-pressed kachi ghani mustard, sesame & groundnut oils packed with natural aroma.
                  </p>
                </div>
                <div className="mt-5 pt-3 border-t border-[#dfcbba]/60 flex items-center justify-between text-xs font-bold text-[#01422e] dark:!text-black">
                  <span>Claim Offer</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </div>
              </Link>

              {/* Box 4: Pantry Combo */}
              <Link
                href="/products"
                className="vedic-combo-card group relative bg-[#fcf5fa] rounded-3xl border border-[#edd7ea] p-5 sm:p-6 hover:shadow-xl hover:border-agri-gold transition-all duration-300 flex flex-col justify-between overflow-hidden dark:!text-black w-[80vw] max-w-[310px] min-w-[270px] sm:w-auto sm:max-w-none sm:min-w-0 flex-shrink-0 snap-center shadow-xs hover:shadow-xl"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="relative w-14 h-14 rounded-2xl overflow-hidden border border-purple-300 shadow-xs bg-white">
                      <Image
                        src="https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=300&q=80"
                        alt="Pantry Mega Combo"
                        fill
                        sizes="60px"
                        className="object-cover group-hover:scale-110 transition-transform duration-500"
                      />
                    </div>
                    <span className="inline-block bg-purple-100 text-purple-900 text-[10px] font-bold px-2.5 py-0.5 rounded-full border border-purple-300 dark:!text-black">
                      VALUE BUNDLE
                    </span>
                  </div>
                  <h3 className="font-serif text-lg font-bold text-[#01422e] dark:!text-black group-hover:text-agri-gold-dark transition-colors">
                    Pantry Mega Combo
                  </h3>
                  <p className="text-xs text-gray-600 dark:!text-black leading-relaxed">
                    Curated family package of Ghee, Aata, Dal & Whole Spices at unmatched festive savings.
                  </p>
                </div>
                <div className="mt-5 pt-3 border-t border-[#dfcbba]/60 flex items-center justify-between text-xs font-bold text-[#01422e] dark:!text-black">
                  <span>Claim Offer</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </div>
              </Link>

              {/* Box 5: Flash Harvest Deal */}
              <Link
                href="/products"
                className="vedic-combo-card group relative bg-[#fff4f4] rounded-3xl border border-[#fed7d7] p-5 sm:p-6 hover:shadow-xl hover:border-agri-gold transition-all duration-300 flex flex-col justify-between overflow-hidden dark:!text-black w-[80vw] max-w-[310px] min-w-[270px] sm:w-auto sm:max-w-none sm:min-w-0 flex-shrink-0 snap-center shadow-xs hover:shadow-xl"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="relative w-14 h-14 rounded-2xl overflow-hidden border border-rose-300 shadow-xs bg-white">
                      <Image
                        src="https://images.unsplash.com/photo-1506484381205-f7945653044d?auto=format&fit=crop&w=300&q=80"
                        alt="Flash Harvest Deal"
                        fill
                        sizes="60px"
                        className="object-cover group-hover:scale-110 transition-transform duration-500"
                      />
                    </div>
                    <span className="inline-block bg-rose-100 text-rose-900 text-[10px] font-bold px-2.5 py-0.5 rounded-full border border-rose-300 dark:!text-black">
                      UP TO 50% DEAL
                    </span>
                  </div>
                  <h3 className="font-serif text-lg font-bold text-[#01422e] dark:!text-black group-hover:text-agri-gold-dark transition-colors">
                    Flash Harvest Deal
                  </h3>
                  <p className="text-xs text-gray-600 dark:!text-black leading-relaxed">
                    Limited-harvest seasonal staples directly from farm partners at steep promotional rates.
                  </p>
                </div>
                <div className="mt-5 pt-3 border-t border-[#dfcbba]/60 flex items-center justify-between text-xs font-bold text-[#01422e] dark:!text-black">
                  <span>Claim Offer</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </div>
              </Link>

            </div>
          </div>
        </section>

        {/* ================= SECTION: ONLY FOR YOU (EXPANSIVE LUXURY SHOWCASE) ================= */}
        {currentPopularItem && (
          <section className="py-14 sm:py-20 bg-white dark:bg-[#0c1410] border-b border-[#dfcbba] dark:border-emerald-950">
            <div className="max-w-[1540px] mx-auto px-4 sm:px-6 lg:px-8">

              {/* Header with Title */}
              <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 sm:mb-10 gap-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold text-[#01422e] uppercase tracking-widest bg-agri-gold/25 px-4 py-1 rounded-full border border-agri-gold/30">
                    <Sparkles className="w-3.5 h-3.5 text-agri-gold-dark" />
                    <span>{sectionHeadings.onlyForYouTag || 'Curated Selection'}</span>
                  </span>
                  <h2 className="font-serif text-2xl sm:text-4xl font-bold text-[#01422e] mt-3">
                    {sectionHeadings.onlyForYouTitle || 'Only For You'}
                  </h2>
                  <p className="text-xs sm:text-sm text-gray-600 mt-1 max-w-xl">
                    {sectionHeadings.onlyForYouSubtitle || 'Hand-selected standout pure staples — special curated picks from our organic farms.'}
                  </p>
                </div>

                {/* Dot Indicators on Top for Multi-Items */}
                {showcaseList.length > 1 && (
                  <div className="hidden sm:flex items-center gap-2 bg-[#f5efe6] dark:bg-[#121c17] px-4 py-2 rounded-full border border-[#dfcbba] dark:border-emerald-950">
                    <span className="text-[11px] font-bold text-gray-600 dark:text-gray-300 mr-1">
                      Selection {safePopularIndex + 1} of {showcaseList.length}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {showcaseList.map((_, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setPopularIndex(idx)}
                          className={`h-2 transition-all rounded-full cursor-pointer ${
                            idx === safePopularIndex ? 'w-5 bg-[#01422e] dark:bg-emerald-400' : 'w-2 bg-gray-300 dark:bg-emerald-900 hover:bg-gray-400'
                          }`}
                          aria-label={`Go to item ${idx + 1}`}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* EXPANDED SHOWCASE CARD WITH DESKTOP SIDE BUTTONS */}
              <div className="relative">
                {/* Desktop Left Scroll Button */}
                {showcaseList.length > 1 && (
                  <button
                    type="button"
                    onClick={handlePrevPopular}
                    className="hidden md:flex absolute -left-4 lg:-left-6 top-1/2 -translate-y-1/2 z-20 w-12 h-12 lg:w-14 lg:h-14 rounded-full bg-amber-50 dark:bg-[#121c17] hover:bg-agri-gold text-[#01422e] dark:text-emerald-300 border-2 border-[#dfcbba] dark:border-emerald-900 hover:border-agri-gold shadow-xl items-center justify-center transition active:scale-90 cursor-pointer group"
                    title="Previous Selection"
                    aria-label="Previous Item"
                  >
                    <ChevronLeft className="w-6 h-6 group-hover:-translate-x-0.5 transition-transform" />
                  </button>
                )}

                {/* Desktop Right Scroll Button */}
                {showcaseList.length > 1 && (
                  <button
                    type="button"
                    onClick={handleNextPopular}
                    className="hidden md:flex absolute -right-4 lg:-right-6 top-1/2 -translate-y-1/2 z-20 w-12 h-12 lg:w-14 lg:h-14 rounded-full bg-amber-50 dark:bg-[#121c17] hover:bg-agri-gold text-[#01422e] dark:text-emerald-300 border-2 border-[#dfcbba] dark:border-emerald-900 hover:border-agri-gold shadow-xl items-center justify-center transition active:scale-90 cursor-pointer group"
                    title="Next Selection"
                    aria-label="Next Item"
                  >
                    <ChevronRight className="w-6 h-6 group-hover:translate-x-0.5 transition-transform" />
                  </button>
                )}

                {/* Main Wide Card */}
                <div className="bg-gradient-to-br from-[#fcfbf9] via-white to-[#f7f2ea] dark:from-[#121c17] dark:via-[#0c1410] dark:to-[#121c17] rounded-3xl sm:rounded-[36px] border border-[#dfcbba] dark:border-emerald-950 p-5 sm:p-8 lg:p-12 shadow-sm">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center">

                    {/* Image Column */}
                    <div className="lg:col-span-5 relative">
                      <Link
                        href={currentPopularItem.product.buttonLink || `/products/${currentPopularItem.product._id || currentPopularItem.product.id || currentPopularItem.product.slug}`}
                        className="block relative w-full aspect-[4/3] sm:aspect-square rounded-2xl sm:rounded-3xl overflow-hidden bg-[#f7f2ea] dark:bg-[#18261f] border border-[#dfcbba] dark:border-emerald-950 group shadow-sm hover:shadow-md transition"
                      >
                        <Image
                          src={
                            currentPopularItem.product.images && currentPopularItem.product.images.length > 0
                              ? currentPopularItem.product.images[0]
                              : currentPopularItem.product.image || '/logo.png'
                          }
                          alt={currentPopularItem.product.name}
                          fill
                          sizes="(max-width: 1024px) 100vw, 40vw"
                          className="object-cover group-hover:scale-105 transition-transform duration-700"
                        />
                        {currentPopularItem.product.discountPercent > 0 && (
                          <div className="absolute top-3.5 left-3.5 sm:top-4 sm:left-4 bg-emerald-600 text-white px-3 sm:px-3.5 py-1 rounded-full text-[10px] sm:text-xs font-black uppercase tracking-wider shadow-md border border-white/30 z-10">
                            {currentPopularItem.product.discountPercent}% OFF
                          </div>
                        )}
                      </Link>
                    </div>

                    {/* Details Column */}
                    <div className="lg:col-span-7 space-y-4 text-left">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-black uppercase tracking-wider px-3.5 py-1 bg-agri-gold text-[#01422e] dark:!text-black rounded-full shadow-2xs">
                          Category: {currentPopularItem.category}
                        </span>
                        {(currentPopularItem.product.isSale || (currentPopularItem.product.badge && currentPopularItem.product.badge.toUpperCase().includes('SALE'))) && (
                          <span className="text-xs font-black uppercase tracking-wider px-3 py-1 bg-yellow-400 text-slate-950 rounded-full shadow-2xs border border-yellow-500/50">
                            ⚡ SALE
                          </span>
                        )}
                        {currentPopularItem.product.badge && !currentPopularItem.product.badge.toUpperCase().includes('SALE') && (
                          <span className="text-xs font-bold uppercase tracking-wider px-3 py-1 bg-[#01422e] text-agri-gold rounded-full shadow-2xs">
                            {currentPopularItem.product.badge}
                          </span>
                        )}
                      </div>

                      <h3 className="font-serif text-2xl sm:text-4xl font-bold text-[#01422e] leading-snug">
                        {currentPopularItem.product.name}
                      </h3>

                      <p className="text-xs sm:text-sm text-gray-700 dark:text-gray-300 leading-relaxed max-w-2xl">
                        {currentPopularItem.product.description ||
                          'Handcrafted with pristine traditional methods, cold processed without chemical solvents or synthetic preservatives.'}
                      </p>

                      {/* Bullets */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-xs text-gray-800 dark:text-gray-200 font-semibold max-w-lg">
                        {(currentPopularItem.product.features && currentPopularItem.product.features.length > 0
                          ? currentPopularItem.product.features
                          : [
                              '100% Purity Certified',
                              'Zero Chemical Preservatives',
                              'Fresh Direct Farm Batch',
                              'Lab Tested Quality'
                            ]
                        ).map((feat, fIdx) => (
                          <div key={fIdx} className="flex items-center gap-2">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                            <span>{feat}</span>
                          </div>
                        ))}
                      </div>

                      {/* Pricing & Customer Savings Highlight */}
                      {(() => {
                        const orig = Number(currentPopularItem.product.originalPrice) || 0;
                        const curr = Number(currentPopularItem.product.price) || orig;
                        const disc = Number(currentPopularItem.product.discountPercent) || (orig > curr ? Math.round(((orig - curr) / orig) * 100) : 0);
                        const saves = orig > curr ? orig - curr : 0;

                        return (
                          <div className="pt-2 flex items-center gap-3 flex-wrap">
                            <span className="font-serif text-3xl sm:text-4xl font-black text-[#01422e] dark:text-emerald-300">
                              ₹{curr}
                            </span>
                            {orig > curr && (
                              <span className="text-base sm:text-xl text-gray-400 line-through font-semibold">
                                ₹{orig}
                              </span>
                            )}
                            {saves > 0 && (
                              <span className="bg-emerald-100 text-emerald-800 text-xs sm:text-sm font-black px-3.5 py-1 rounded-full border border-emerald-300 shadow-2xs flex items-center gap-1">
                                <span>🎉</span> Save ₹{saves} ({disc}% OFF)
                              </span>
                            )}
                            {currentPopularItem.product.weight && (
                              <span className="text-xs font-semibold text-gray-700 dark:text-gray-200 bg-white dark:bg-[#18261f] px-3 py-1 rounded-full border border-[#dfcbba] dark:border-emerald-900">
                                {currentPopularItem.product.weight}
                              </span>
                            )}
                          </div>
                        );
                      })()}

                      {/* Actions */}
                      <div className="pt-3 flex items-center gap-3 flex-wrap">
                        <button
                          type="button"
                          onClick={() => handleBuyNow(currentPopularItem.product)}
                          className="relative overflow-hidden group w-full sm:w-auto px-8 py-3.5 bg-agri-gold md:bg-amber-50 dark:bg-amber-400 active:bg-agri-gold border-2 border-agri-gold text-[#01422e] dark:!text-black text-xs sm:text-sm font-bold rounded-xl md:rounded-none shadow-sm transition-colors duration-300 flex items-center justify-center gap-2 cursor-pointer active:scale-95"
                        >
                          <span className="hidden md:block absolute inset-0 w-0 bg-agri-gold transition-all duration-300 ease-out group-hover:w-full" />
                          <Zap className="relative z-10 w-4 h-4 fill-[#01422e] dark:fill-black text-[#01422e] dark:text-black transition-colors" />
                          <span className="relative z-10 font-bold text-[#01422e] dark:!text-black transition-colors">
                            {currentPopularItem.product.buttonText || 'Buy Now'}
                          </span>
                        </button>

                        <Link
                          href={currentPopularItem.product.buttonLink || `/products/${currentPopularItem.product._id || currentPopularItem.product.id || currentPopularItem.product.slug}`}
                          className="relative overflow-hidden group w-full sm:w-auto px-6 py-3.5 bg-[#01422e] md:bg-[#eef5f1] border-2 border-[#01422e] text-white md:text-[#01422e] text-xs sm:text-sm font-bold rounded-xl md:rounded-none shadow-xs transition-colors duration-300 flex items-center justify-center gap-2 active:scale-95"
                        >
                          <span className="hidden md:block absolute inset-0 w-0 bg-[#01422e] transition-all duration-300 ease-out group-hover:w-full" />
                          <ShoppingBag className="relative z-10 w-4 h-4 text-white md:text-[#01422e] md:group-hover:text-white transition-colors" />
                          <span className="relative z-10 transition-colors md:group-hover:text-white">
                            View Full Details
                          </span>
                        </Link>
                      </div>

                      {/* Mobile App Style Bottom Slider Navigation (md:hidden) */}
                      {showcaseList.length > 1 && (
                        <div className="flex md:hidden items-center justify-between pt-4 border-t border-[#dfcbba]/60 dark:border-emerald-950 mt-4">
                          <button
                            type="button"
                            onClick={handlePrevPopular}
                            className="px-3.5 py-2 rounded-full bg-white dark:bg-[#18261f] border border-[#dfcbba] dark:border-emerald-900 text-[#01422e] dark:text-emerald-300 font-bold text-xs flex items-center gap-1 shadow-2xs active:scale-95"
                          >
                            <ChevronLeft className="w-4 h-4" />
                            <span>Prev</span>
                          </button>
                          <div className="flex items-center gap-1.5">
                            {showcaseList.map((_, idx) => (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => setPopularIndex(idx)}
                                className={`h-2 rounded-full transition-all ${
                                  idx === safePopularIndex ? 'w-5 bg-[#01422e] dark:bg-emerald-400' : 'w-2 bg-gray-300 dark:bg-emerald-900'
                                }`}
                                aria-label={`Slide ${idx + 1}`}
                              />
                            ))}
                          </div>
                          <button
                            type="button"
                            onClick={handleNextPopular}
                            className="px-3.5 py-2 rounded-full bg-white dark:bg-[#18261f] border border-[#dfcbba] dark:border-emerald-900 text-[#01422e] dark:text-emerald-300 font-bold text-xs flex items-center gap-1 shadow-2xs active:scale-95"
                          >
                            <span>Next</span>
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>
                      )}

                    </div>

                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ================= 9. KNOW YOUR FARMS & TEXT REVIEWS ================= */}
        
        {/* Part A: Know Your Farms Image-Led Section with Button Linking to /farm-life */}
        <section className="py-12 sm:py-16 bg-[#fbf8f3] border-b border-[#dfcbba]">
          <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
            <div className="bg-gradient-to-br from-[#01422e] to-[#032d20] rounded-3xl sm:rounded-[36px] overflow-hidden text-white shadow-xl">
              <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
                
                {/* Left Text & CTA */}
                <div className="lg:col-span-7 p-8 sm:p-12 lg:p-16 space-y-5">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-agri-gold uppercase tracking-widest bg-white/10 px-4 py-1.5 rounded-full border border-agri-gold/30">
                    <Leaf className="w-3.5 h-3.5 text-agri-gold" />
                    <span>{sectionHeadings.knowYourFarmsTag || 'Pure Soil & Native Wisdom'}</span>
                  </span>
                  <h2 className="font-serif text-3xl sm:text-5xl font-bold leading-tight">
                    {sectionHeadings.knowYourFarmsTitle || 'Know Your Farms & Vedic Roots'}
                  </h2>
                  <p className="text-xs sm:text-sm text-gray-200 leading-relaxed max-w-xl">
                    {sectionHeadings.knowYourFarmsSubtitle || 'Step inside our Gaushalas and traditional milling grounds. See how we care for indigenous Gir cows, harvest stone-ground wheat, and preserve the pristine integrity of every staple before it reaches your family kitchen.'}
                  </p>

                  <div className="pt-2 flex flex-wrap gap-4">
                    <Link
                      href="/farm-life"
                      className="px-8 py-3.5 bg-agri-gold hover:bg-agri-gold-dark text-[#01422e] text-xs sm:text-sm font-bold rounded-xl transition flex items-center gap-2 cursor-pointer shadow-md"
                    >
                      <span>Explore Farm Life & Process</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                    <Link
                      href="/about"
                      className="px-6 py-3.5 bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-bold rounded-xl border border-white/20 transition flex items-center gap-2"
                    >
                      <span>Our Story</span>
                    </Link>
                  </div>
                </div>

                {/* Right Visual Image (Hidden on mobile as requested, shown on lg screens) */}
                <div className="hidden lg:block lg:col-span-5 relative lg:h-full min-h-[300px] bg-black/20">
                  <Image
                    src="/logo.png"
                    alt="Agrivedam Sacred Farm Life"
                    fill
                    sizes="(max-width: 1024px) 100vw, 40vw"
                    className="object-contain p-8 opacity-85"
                  />
                </div>

              </div>
            </div>
          </div>
        </section>

        {/* Part B: Text-Based Customer Reviews */}
        {feedbackVisible && customerReviews && customerReviews.length > 0 && (
          <section className="py-10 sm:py-16 bg-[#fdfbf9] border-b border-[#dfcbba]">
            <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
              <div className="text-center max-w-2xl mx-auto mb-6 sm:mb-12">
                <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold text-[#01422e] uppercase tracking-widest bg-agri-gold/25 px-4 py-1 rounded-full border border-agri-gold/30">
                  <Star className="w-3.5 h-3.5 text-agri-gold-dark fill-agri-gold" />
                  <span>{sectionHeadings.customerReviewsTag || 'Patron Blessings & Experiences'}</span>
                </span>
                <h2 className="font-serif text-2xl sm:text-4xl font-bold text-[#01422e] mt-3">
                  {sectionHeadings.customerReviewsTitle || 'What Families Say About Agrivedam'}
                </h2>
                <p className="text-xs sm:text-sm text-gray-600 mt-2 leading-relaxed">
                  {sectionHeadings.customerReviewsSubtitle || 'Genuine words of trust from households relishing pure wooden-churned A2 Bilona Ghee, stone-ground flours, and indigenous spices.'}
                </p>
              </div>

              {/* Horizontal Side Scroller on Mobile, 3-Column Grid on Tablet/Desktop */}
              <div className="flex md:grid md:grid-cols-3 gap-4 sm:gap-8 overflow-x-auto md:overflow-visible snap-x snap-mandatory pb-2 md:pb-0 -mx-4 px-4 md:mx-0 md:px-0 scrollbar-none [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] scroll-smooth">
                {customerReviews.slice(0, 6).map((review, rIdx) => (
                  <div
                    key={review._id || rIdx}
                    className={`w-[82vw] max-w-[320px] min-w-[260px] md:w-auto md:max-w-none md:min-w-0 flex-shrink-0 snap-center overflow-hidden bg-white rounded-3xl p-5 sm:p-7 border border-[#dfcbba] shadow-xs hover:shadow-md transition flex flex-col justify-between space-y-4 ${
                      rIdx >= 3 ? 'md:hidden' : ''
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center gap-1">
                        {[...Array(5)].map((_, s) => (
                          <Star
                            key={s}
                            className={`w-4 h-4 ${s < (review.rating || 5) ? 'text-amber-400 fill-amber-400' : 'text-gray-200'}`}
                          />
                        ))}
                      </div>

                      <p className="text-xs sm:text-sm text-gray-700 leading-relaxed italic">
                        "{review.comment}"
                      </p>
                    </div>

                    <div className="pt-4 border-t border-gray-100 flex items-center justify-between gap-2 min-w-0">
                      <div className="min-w-0 flex-1">
                        <h4 className="font-serif font-bold text-sm text-gray-900 truncate">
                          {review.userName}
                        </h4>
                        {review.productName && (
                          <span className="text-[11px] text-gray-500 block truncate">
                            {review.productName}
                          </span>
                        )}
                      </div>

                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 flex-shrink-0 whitespace-nowrap">
                        <ShieldCheck className="w-3 h-3 text-emerald-600" />
                        <span>Verified Buyer</span>
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

      </main>

      <Footer />
    </>
  );
}
