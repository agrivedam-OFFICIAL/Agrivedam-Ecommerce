"use client";

import React, { useState, useEffect } from 'react';
import AdminHeader from '../../../components/AdminHeader';
import FeedbackBanner from '../../../components/FeedbackBanner';
import ModuleAccessDenied from '../../../components/admin/ModuleAccessDenied';
import { api, API_BASE } from '../../../lib/api';
import { useAuth } from '../../../context/AuthContext';
import {
  Info,
  Upload,
  FileText,
  Download,
  CheckCircle2,
  AlertCircle,
  Save,
  Image as ImageIcon,
  Sparkles,
  Video,
  Plus,
  Trash2,
  Eye,
  RefreshCw,
  ShieldCheck,
  Award,
  ArrowUp,
  ArrowDown,
  EyeOff,
  Crop,
  Monitor,
  Smartphone,
  Sun,
  Moon,
  Send
} from 'lucide-react';

const MAX_ABOUT_IMG_BYTES = 5 * 1024 * 1024; // 5 MB

const DEFAULT_ABOUT_SECTIONS = [
  {
    id: 'hero_banner',
    type: 'hero',
    title: 'Hero Banner',
    visible: true,
    order: 0,
    heading: 'Pure Farm-to-Kitchen Vedic Staples',
    subtitle: 'Reviving traditional unadulterated staples, prepared with sacred integrity and delivered fresh to conscious homes.',
    body: 'Rooted in ancient Indian farm wisdom, we partner with certified organic farming families to nourish your household without chemical shortcuts.',
    imageUrl: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1200&q=80',
    imageAlt: 'Agrivedam pure organic farm harvest banner',
    cropConfig: { aspect: '16:9', objectPosition: 'center', zoom: 1 },
    recommendedSpec: 'Recommended: 1600 × 700 px (16:7 Wide Landscape — scales proportionally across Mobile, Tablet & Desktop), JPG/PNG/WebP, max 5 MB',
    buttonLabel: 'Explore Pure Staples',
    buttonLink: '/products',
  },
  {
    id: 'company_story',
    type: 'story',
    title: 'Company Story',
    visible: true,
    order: 1,
    heading: 'Handcrafted Integrity From Soil to Home',
    subtitle: 'ABOUT AGRIVEDAM',
    body: 'Agrivedam was born with a single mission: to eliminate industrial shortcuts, chemical preservatives, and adulterants from everyday Indian kitchens.',
    imageUrl: '',
    imageAlt: '',
    cropConfig: { aspect: '4:3', objectPosition: 'center', zoom: 1 },
    recommendedSpec: 'Optional visual: 1000 × 750 px (4:3) or 1000 × 1000 px (1:1) — keep subject centered for Mobile & Desktop, JPG/PNG/WebP, max 5 MB',
    buttonLabel: 'Explore Know Your Farms',
    buttonLink: '/know-your-farms',
  },
  {
    id: 'story_photograph',
    type: 'story_photo',
    title: 'Story Photograph',
    visible: true,
    order: 2,
    heading: 'Smallholder Organic Partner Sanctuary',
    subtitle: 'Direct Farmers & Ethical Stewardship',
    body: 'Every harvest comes directly from transparent smallholder organic farms in Sehore, Gir, and Meghalaya with soil and seed traceability.',
    imageUrl: 'https://images.unsplash.com/photo-1589923188900-85dae523342b?auto=format&fit=crop&w=1000&q=80',
    imageAlt: 'Organic farm stewards harvesting natural heritage crops',
    cropConfig: { aspect: '4:3', objectPosition: 'center', zoom: 1 },
    recommendedSpec: 'Recommended: 1000 × 750 px (4:3 Landscape — auto-adjusts across Mobile & Desktop), JPG/PNG/WebP, max 5 MB',
    buttonLabel: '',
    buttonLink: '',
  },
  {
    id: 'farm_process_image',
    type: 'farm_process',
    title: 'Farm / Process Image',
    visible: true,
    order: 3,
    heading: 'Slow Traditional Preparation Below 35°C',
    subtitle: 'Wooden Bilona Churning & Cold Stone Chakki Milling',
    body: 'We churn curd bi-directionally in clay pots at dawn and stone-mill heritage grains at slow speeds so heat-sensitive nutrients stay 100% intact.',
    imageUrl: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=1200&q=80',
    imageAlt: 'Traditional cold-milled grains and Vedic farm processing',
    cropConfig: { aspect: '16:9', objectPosition: 'center', zoom: 1 },
    recommendedSpec: 'Recommended: 1280 × 720 px (16:9 Landscape — responsive across Mobile & Desktop), JPG/PNG/WebP, max 5 MB',
    buttonLabel: 'Watch Farm Life Process',
    buttonLink: '/farm-life',
  },
  {
    id: 'sourcing_quality',
    type: 'sourcing_quality',
    title: 'Sourcing and Quality',
    visible: true,
    order: 4,
    heading: 'Batch-Wise Lab Verified Radical Transparency',
    subtitle: 'Zero Preservatives • Zero Heavy Metals • 100% Traceable',
    body: 'Every single production lot undergoes strict NABL-accredited testing for purity, moisture, and zero pesticide residue before aroma-sealed packaging.',
    imageUrl: 'https://images.unsplash.com/photo-1582719471384-894fbb16e074?auto=format&fit=crop&w=1000&q=80',
    imageAlt: 'NABL laboratory testing and certified quality inspection',
    cropConfig: { aspect: '4:3', objectPosition: 'center', zoom: 1 },
    recommendedSpec: 'Recommended: 1000 × 750 px (4:3 — keep subject centered for Mobile & Desktop), JPG/PNG/WebP, max 5 MB',
    buttonLabel: 'Corporate Disclosures',
    buttonLink: '/corporate',
  },
];

const DEFAULT_FARM_CERTIFICATES = [
  {
    id: 'cert_jaivik',
    title: 'Jaivik Bharat & NPOP Organic Certification',
    issuer: 'Ministry of Commerce & Industry, Govt. of India',
    certNumber: 'NPOP/NAB/0014/IND-2024',
    description: 'Official national certification guaranteeing 100% chemical-free organic farming practices without synthetic pesticides or GM seeds.',
    image: 'https://images.unsplash.com/photo-1589365278144-c9e705f843ba?auto=format&fit=crop&w=800&q=80',
    issuedYear: '2026'
  },
  {
    id: 'cert_fssai',
    title: 'FSSAI Central Food Safety & Hygiene License',
    issuer: 'Food Safety and Standards Authority of India',
    certNumber: 'FSSAI Lic. No. 10022011000452',
    description: 'Government certified food standard ensuring hygienic handling, pure processing, and strict adherence to natural food safety standards.',
    image: 'https://images.unsplash.com/photo-1450133064473-71024230f91b?auto=format&fit=crop&w=800&q=80',
    issuedYear: '2026'
  },
  {
    id: 'cert_nabl',
    title: 'NABL Accredited Chemical & Heavy Metal Lab Analysis',
    issuer: 'National Accreditation Board for Testing Laboratories',
    certNumber: 'NABL/TC-7892/LAB-2026',
    description: 'Independent laboratory test report confirming zero synthetic preservatives, no pesticide residue, and zero heavy metal contamination (<0.001 ppm).',
    image: 'https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&w=800&q=80',
    issuedYear: '2026'
  },
  {
    id: 'cert_gir',
    title: 'A2 Gir Cow Indigenous Breed & Ahimsa Dairy Certification',
    issuer: 'National Bureau of Animal Genetic Resources & Vedic Council',
    certNumber: 'NBAGR-A2-DESI-9921',
    description: 'Certified 100% pure indigenous Bos Indicus Gir cow lineage, cruelty-free pasture grazing, and traditional Ahimsa calves-first dairy protocol.',
    image: 'https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=800&q=80',
    issuedYear: '2026'
  }
];

export default function AdminAboutPage() {
  const { isHead, canAccessModule, canPerformAction } = useAuth();
  const canViewAbout = isHead || canAccessModule('media_farms');
  const canEditAbout = isHead || canPerformAction('media_farms', 'edit');

  const [activeTab, setActiveTab] = useState('about_us');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [feedback, setFeedback] = useState({ text: '', type: '' });

  useEffect(() => {
    if (!feedback?.text) return;
    const t = setTimeout(() => setFeedback({ text: '', type: '' }), 5000);
    return () => clearTimeout(t);
  }, [feedback]);

  // Tab 1: About Us (Company Information & Gallery)
  const [aboutTag, setAboutTag] = useState('ABOUT AGRIVEDAM');
  const [aboutTitle, setAboutTitle] = useState('Pure Farm-to-Kitchen Vedic Staples');
  const [aboutSubtitle, setAboutSubtitle] = useState('Reviving traditional unadulterated staples, prepared with sacred integrity and delivered fresh to conscious homes.');
  const [aboutStory, setAboutStory] = useState('Agrivedam was born with a single mission: to eliminate industrial shortcuts, chemical preservatives, and adulterants from everyday Indian kitchens. We bring back authentic single-origin Vedic Bilona Ghee, natural stone-ground chakki flours, and cold-pounded aromatic spices, directly connecting conscious families with certified organic farms.');
  const [aboutValuesText, setAboutValuesText] = useState('100% Unadulterated & Natural Purity, Direct Sourcing from Organic Farms, Zero Synthetic Additives & Preservatives, Traditional Vedic Preparation Methods');
  const [aboutGallery, setAboutGallery] = useState([
    {
      url: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80',
      caption: 'Farm-Fresh Harvest'
    },
    {
      url: 'https://images.unsplash.com/photo-1589923188900-85dae523342b?auto=format&fit=crop&w=800&q=80',
      caption: 'Pure Organic Farming'
    },
    {
      url: 'https://images.unsplash.com/photo-1628088062854-d1870b4553da?auto=format&fit=crop&w=800&q=80',
      caption: 'Handcrafted Packaging'
    },
    {
      url: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=800&q=80',
      caption: 'Natural Indian Spices'
    }
  ]);
  const [newGalleryUrl, setNewGalleryUrl] = useState('');
  const [newGalleryCaption, setNewGalleryCaption] = useState('');
  const [aboutSections, setAboutSections] = useState(DEFAULT_ABOUT_SECTIONS);
  const [aboutStatus, setAboutStatus] = useState('published');
  const [hasPendingDraft, setHasPendingDraft] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewDevice, setPreviewDevice] = useState('desktop'); // 'desktop' | 'mobile'
  const [previewTheme, setPreviewTheme] = useState('light'); // 'light' | 'dark'

  // Official Farm Certificates State (Displayed under Section 6 Quality & Transparency)
  const [farmCertificates, setFarmCertificates] = useState(DEFAULT_FARM_CERTIFICATES);
  const [newCertTitle, setNewCertTitle] = useState('');
  const [newCertIssuer, setNewCertIssuer] = useState('');
  const [newCertNumber, setNewCertNumber] = useState('');
  const [newCertDesc, setNewCertDesc] = useState('');
  const [newCertImage, setNewCertImage] = useState('');
  const [uploadingCert, setUploadingCert] = useState(false);

  // Corporate Info PDF State (Downloaded on /corporate via "Download Info" button)
  const [corporateInfoPdf, setCorporateInfoPdf] = useState(null);
  const [uploadingCorporatePdf, setUploadingCorporatePdf] = useState(false);

  // Tab 2: Know Your Farms State (5 Clean Sections)
  const [kyfHero, setKyfHero] = useState({
    tag: 'FROM OUR FARMS TO YOUR PLATE',
    title: 'Know Your Farms',
    subtitle: 'Discover the journey behind your everyday food.',
    ctaText: 'Explore our journey',
    ctaLink: '#journey',
    videoBtnText: 'Watch Farm Video',
    image: 'https://images.unsplash.com/photo-1500595046743-cd271d694d30?auto=format&fit=crop&w=1600&q=80',
    trustPills: [
      '100% Chemical-Free',
      'Ahimsa Desi Cow Grazing',
      'NABL Batch Certified',
      'Cold Hand Milled (<35°C)'
    ]
  });

  const [rootsResp, setRootsResp] = useState({
    tag: 'WHERE GOODNESS BEGINS',
    title: 'Where Goodness Begins',
    eyebrow: 'SACRED STEWARDSHIP',
    heading: 'Our Roots, Our Responsibility',
    text: 'At Agrivedam, our farms are not commercial factories — they are sacred living sanctuaries. We partner exclusively with certified organic generational farmers who treat the soil as mother earth. From ethical Ahimsa cow care where calves drink their fill first, to heritage seed preservation and chemical-free hand harvesting, every grain and drop of ghee carries pure life energy.',
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-pouring-fresh-milk-into-a-glass-42994-large.mp4',
    image: 'https://images.unsplash.com/photo-1595974482597-4b8da8879bc5?auto=format&fit=crop&w=1000&q=80',
    videoBadge: 'FARM / FIELD VIDEO',
    videoCluster: 'Sehore & Shekhawati Clusters',
    quote: 'We treat our farm not as an industrial asset, but as mother earth herself. Food grown with love, patience, and solar blessing carries healing energy into your home.',
    quoteAuthor: '— The Agrivedam Farmer Charter',
    highlights: [
      'Non-GMO Heritage Seeds',
      'Ahimsa Dairy Calves Fed First',
      'Organic Rain-Fed Compost Soil',
      'Zero Heavy Metals or Preservatives'
    ]
  });

  const [farmJourneyHeader, setFarmJourneyHeader] = useState({
    tag: 'STEP-BY-STEP PROVENANCE',
    title: 'Our Farm-to-Plate Journey',
    subtitle: 'Every grain, pulse, and jar of ghee follows an unbroken sacred 6-stage protocol of organic integrity.',
    verifiedBadge: 'Verified Standard'
  });

  const [journeySteps, setJourneySteps] = useState([
    { step: '01', title: 'Farm selection', description: 'Fertile chemical-free soil tested for zero pesticide residue and pure groundwater.' },
    { step: '02', title: 'Cultivation', description: 'Indigenous non-GMO heritage seeds nurtured with organic compost and solar warmth.' },
    { step: '03', title: 'Harvesting', description: 'Hand-picked at peak natural maturity with sacred Vedic rituals and care.' },
    { step: '04', title: 'Processing', description: 'Cold stone-milling below 35°C and wooden bilona churning in earthen clay pots.' },
    { step: '05', title: 'Quality checks', description: 'Strict batch-wise NABL accredited laboratory testing for 100% chemical-free purity.' },
    { step: '06', title: 'Packaging & delivery', description: 'Aroma-sealed food-grade packaging delivered fresh direct to conscious families.' }
  ]);

  const [farmersStories, setFarmersStories] = useState({
    tag: 'REAL FARMER STORIES',
    title: 'Meet the People Behind Your Food',
    heading: 'Guardians of Natural Wisdom',
    description: 'Behind every harvest is a dedicated farming family preserving sustainable natural agriculture across Rajasthan, Gujarat, and Madhya Pradesh.',
    spotlightTitle: 'Spotlight: Organic Master Farmers',
    spotlightBadge: 'Generational Artisans',
    image: 'https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=1000&q=80',
    farmers: [
      {
        name: 'Ramkishan Ji & Family',
        location: 'Shekhawati, Rajasthan',
        role: 'Desi Gir Cow Ahimsa Gaushala & Bilona Ghee',
        story: 'Caring for 80+ indigenous Gir cows in free-grazing natural pastures, practicing traditional sunrise clay pot bilona churning.'
      },
      {
        name: 'Devendra Patel',
        location: 'Sehore, Madhya Pradesh',
        role: 'Certified Sharbati & Khapli Wheat Cultivator',
        story: '3rd generation organic farmer cultivating unpolished ancient grains with zero synthetic chemical fertilizers or pesticides.'
      }
    ]
  });

  const [howFoodMadeHeader, setHowFoodMadeHeader] = useState({
    tag: 'ARTISANAL VEDIC CRAFT',
    title: 'How Your Food Is Made',
    subtitle: 'Traditional craft, slow processes, and zero chemical shortcuts across all product lines.'
  });

  const [qualitySectionHeader, setQualitySectionHeader] = useState({
    tag: 'ZERO ADULTERATION PLEDGE',
    title: 'Quality & Transparency',
    subtitle: 'Radical transparency from soil to seal. No hidden fillers, preservatives, or chemical solvents.',
    certTag: 'GOVERNMENT & LAB VERIFIED',
    certTitle: 'Official Certifications & NABL Reports',
    certSubtitle: 'Verified National Accreditations & Chemical Test Certificates',
    certHint: 'Click any certificate to inspect full document'
  });

  const [uploadingCategoryCertIdx, setUploadingCategoryCertIdx] = useState(null);
  const [certTitleInputs, setCertTitleInputs] = useState({});

  const [productJourneys, setProductJourneys] = useState([
    {
      category: 'Atta',
      title: 'Grain selection, milling and packing.',
      image: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=800&q=80',
      details: 'Heritage Sharbati and Khapli wheat grains are solar-dried, triple-sieved, and milled on slow emery stones below 35°C to preserve vital bran and wheat germ.',
      certificates: []
    },
    {
      category: 'Ghee',
      title: 'Milk sourcing and preparation process.',
      image: 'https://images.unsplash.com/photo-1628088062854-d1870b4553da?auto=format&fit=crop&w=800&q=80',
      details: 'Pure A2 milk is boiled over cow-dung embers, cultured into curd in clay handis, and churned bi-directionally with wooden bilonas at dawn.',
      certificates: []
    },
    {
      category: 'Oils',
      title: 'Seed sourcing and extraction process.',
      image: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=800&q=80',
      details: 'Certified organic mustard, groundnut, and sesame seeds are slowly crushed in traditional wooden kohlus (lakdi ghani) without friction heat.',
      certificates: []
    },
    {
      category: 'Pulses & Spices',
      title: 'Cleaning, sorting and preparation.',
      image: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=800&q=80',
      details: 'Native lentils and sun-dried spices are graded by hand, unpolished, and stone pounded in gentle mortar cycles to retain natural essential oils.',
      certificates: []
    }
  ]);

  const [qualityTransparency, setQualityTransparency] = useState([
    {
      title: 'Ingredient sourcing',
      description: 'Direct procurement from certified organic farmer clusters with complete soil and seed traceability.'
    },
    {
      title: 'Quality checks',
      description: 'Every consignment undergoes multi-parameter NABL lab analysis testing for zero pesticide residue.'
    },
    {
      title: 'Responsible packaging',
      description: 'Aroma-lock airtight glass jars and eco-friendly moisture-proof kraft liners.'
    }
  ]);

  const [farmCloserLook, setFarmCloserLook] = useState({
    tag: 'AGRIVEDAM FARM CINEMA',
    title: 'A Closer Look at Our Farms',
    subtitle: 'Experience the daily rhythm of our organic Gaushalas and sun-drenched harvest fields.',
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-pouring-fresh-milk-into-a-glass-42994-large.mp4',
    coverImage: 'https://images.unsplash.com/photo-1500595046743-cd271d694d30?auto=format&fit=crop&w=1200&q=80',
    gallery: [
      {
        url: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80',
        title: 'Farm Harvest'
      },
      {
        url: 'https://images.unsplash.com/photo-1589923188900-85dae523342b?auto=format&fit=crop&w=800&q=80',
        title: 'Natural Fields'
      },
      {
        url: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=800&q=80',
        title: 'Organic Purity'
      }
    ]
  });

  const [farmConversion, setFarmConversion] = useState({
    tag: 'EXPERIENCE VEDIC PURITY AT HOME',
    heading: 'Good Food Starts at the Source.',
    subtitle: 'Order fresh stone-ground flour, curd-churned bilona ghee, and cold-pressed oils harvested directly from our generational farms.',
    buttonText: 'Explore Our Products',
    buttonUrl: '/products'
  });

  // Tab 3: Farm Overview (Home Page — "Pure Soil & Native Wisdom" section)
  const [homeFarmOverview, setHomeFarmOverview] = useState({
    tag: 'Pure Soil & Native Wisdom',
    title: 'Know Your Farms & Vedic Roots',
    subtitle: 'Step inside our Gaushalas and traditional milling grounds. See how we care for indigenous Gir cows, harvest stone-ground wheat, and preserve the pristine integrity of every staple before it reaches your family kitchen.',
    primaryBtnText: 'Explore Farm Life & Process',
    primaryBtnLink: '/farm-life',
    secondaryBtnText: 'Our Story',
    secondaryBtnLink: '/about',
    imageUrl: '/logo.png'
  });

  const loadContent = async () => {
    try {
      setLoading(true);
      const res = await api.getAboutContent('editor');
      if (res.success && res.content) {
        const raw = res.content;
        const draftObj = raw.aboutDraft || null;
        setHasPendingDraft(Boolean(draftObj));
        setAboutStatus(raw.aboutStatus || 'published');
        const c = draftObj ? { ...raw, ...draftObj } : raw;

        if (c.aboutTag) setAboutTag(c.aboutTag);
        if (c.aboutTitle) setAboutTitle(c.aboutTitle);
        if (c.aboutSubtitle) setAboutSubtitle(c.aboutSubtitle);
        if (c.aboutStory) setAboutStory(c.aboutStory);
        if (c.aboutValues) {
          setAboutValuesText(Array.isArray(c.aboutValues) ? c.aboutValues.join(', ') : c.aboutValues);
        }
        if (Array.isArray(c.aboutGallery) && c.aboutGallery.length > 0) {
          setAboutGallery(c.aboutGallery);
        }
        if (Array.isArray(c.aboutSections) && c.aboutSections.length > 0) {
          setAboutSections(c.aboutSections.slice().sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0)));
        }
        setCorporateInfoPdf(c.corporateInfoPdf?.url ? c.corporateInfoPdf : null);

        // Official Certificates
        if (Array.isArray(c.farmCertificates) && c.farmCertificates.length > 0) {
          setFarmCertificates(c.farmCertificates);
        }

        // Know Your Farms fields
        if (c.knowYourFarmsHero) setKyfHero(prev => ({
          ...prev,
          ...c.knowYourFarmsHero,
          trustPills: Array.isArray(c.knowYourFarmsHero.trustPills) && c.knowYourFarmsHero.trustPills.length > 0
            ? c.knowYourFarmsHero.trustPills
            : prev.trustPills
        }));
        if (c.rootsAndResponsibility) setRootsResp(prev => ({
          ...prev,
          ...c.rootsAndResponsibility,
          highlights: Array.isArray(c.rootsAndResponsibility.highlights) && c.rootsAndResponsibility.highlights.length > 0
            ? c.rootsAndResponsibility.highlights
            : prev.highlights
        }));
        if (Array.isArray(c.farmToPlateJourney) && c.farmToPlateJourney.length > 0) setJourneySteps(c.farmToPlateJourney);
        if (c.farmJourneyHeader) setFarmJourneyHeader(prev => ({ ...prev, ...c.farmJourneyHeader }));
        if (c.farmersStories) setFarmersStories(prev => ({ ...prev, ...c.farmersStories }));
        if (c.howFoodMadeHeader) setHowFoodMadeHeader(prev => ({ ...prev, ...c.howFoodMadeHeader }));
        if (Array.isArray(c.productJourneys) && c.productJourneys.length > 0) {
          setProductJourneys(c.productJourneys.map(pj => ({
            ...pj,
            certificates: Array.isArray(pj.certificates) ? pj.certificates : [],
          })));
        }
        if (c.qualitySectionHeader) setQualitySectionHeader(prev => ({ ...prev, ...c.qualitySectionHeader }));
        if (Array.isArray(c.qualityTransparency) && c.qualityTransparency.length > 0) setQualityTransparency(c.qualityTransparency);
        if (c.farmCloserLook) setFarmCloserLook(prev => ({ ...prev, ...c.farmCloserLook }));
        if (c.farmConversion) setFarmConversion(prev => ({ ...prev, ...c.farmConversion }));
        if (c.homeFarmOverview) setHomeFarmOverview(prev => ({ ...prev, ...c.homeFarmOverview }));
      }
    } catch (err) {
      console.error('Error loading about content:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadContent();
  }, []);

  const updateSectionField = (idx, patch) => {
    setAboutSections((prev) =>
      prev.map((sec, i) => (i === idx ? { ...sec, ...patch } : sec))
    );
  };

  const moveSection = (idx, direction) => {
    const target = idx + direction;
    if (target < 0 || target >= aboutSections.length) return;
    const copy = [...aboutSections];
    const tmp = copy[idx];
    copy[idx] = copy[target];
    copy[target] = tmp;
    setAboutSections(copy.map((s, i) => ({ ...s, order: i })));
  };

  const handleUploadSectionImage = async (idx, file) => {
    if (!file) return;
    if (file.size > MAX_ABOUT_IMG_BYTES) {
      setFeedback({ text: `File "${file.name}" exceeds the 5 MB About image limit (${(file.size / (1024 * 1024)).toFixed(2)} MB).`, type: 'error' });
      return;
    }
    if (!/^image\/(jpeg|jpg|png|webp|avif)$/i.test(file.type)) {
      setFeedback({ text: 'Unsupported image format. Please use JPG, PNG, WebP, or AVIF.', type: 'error' });
      return;
    }
    await handleUploadGeneric(file, (url) => {
      updateSectionField(idx, { imageUrl: url });
    });
  };

  // Generic Media Upload Handler (Images & Videos)
  const handleUploadGeneric = async (file, onDone) => {
    if (!file) return;
    try {
      setSaving(true);
      const res = await api.uploadFile(file);
      if (res.success && res.url) {
        onDone(res.url);
        setFeedback({ text: 'File uploaded successfully! Live preview updated.', type: 'success' });
      } else {
        setFeedback({ text: res.message || 'Upload failed.', type: 'error' });
      }
    } catch (err) {
      setFeedback({ text: 'Upload failed: ' + err.message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  // Company Gallery Handlers
  const handleUploadGalleryImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingImage(true);
      const res = await api.uploadFile(file);
      if (res.success && res.url) {
        setNewGalleryUrl(res.url);
        setFeedback({ text: 'Photo uploaded! Click "Add" to save to company gallery.', type: 'success' });
      } else {
        setFeedback({ text: 'Failed to upload photo.', type: 'error' });
      }
    } catch (err) {
      setFeedback({ text: 'Upload failed: ' + err.message, type: 'error' });
    } finally {
      setUploadingImage(false);
    }
  };

  const handleAddGalleryItem = () => {
    if (!newGalleryUrl.trim()) {
      setFeedback({ text: 'Please enter image URL or upload a photo first.', type: 'error' });
      return;
    }
    setAboutGallery(prev => [
      ...prev,
      {
        url: newGalleryUrl.trim(),
        caption: newGalleryCaption.trim() || 'Agrivedam Harvest'
      }
    ]);
    setNewGalleryUrl('');
    setNewGalleryCaption('');
    setFeedback({ text: 'Photo added to company gallery!', type: 'success' });
  };

  const handleRemoveGalleryItem = (index) => {
    setAboutGallery(prev => prev.filter((_, i) => i !== index));
  };

  // Official Certificate Handlers
  const handleUploadCertImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingCert(true);
      const res = await api.uploadFile(file);
      if (res.success && res.url) {
        setNewCertImage(res.url);
        setFeedback({ text: 'Certificate image uploaded successfully! Preview ready.', type: 'success' });
      } else {
        setFeedback({ text: res.message || 'Certificate upload failed.', type: 'error' });
      }
    } catch (err) {
      setFeedback({ text: 'Upload failed: ' + err.message, type: 'error' });
    } finally {
      setUploadingCert(false);
    }
  };

  // Corporate Info PDF Upload / Remove Handlers (/corporate Download Info button)
  const handleUploadCorporatePdf = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const lowerName = String(file.name || '').toLowerCase();
    if (!lowerName.endsWith('.pdf') && file.type !== 'application/pdf') {
      setFeedback({ text: 'Please select a valid PDF (.pdf) file for Corporate Information.', type: 'error' });
      e.target.value = '';
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      setFeedback({
        text: `PDF "${file.name}" exceeds the 25 MB limit (${(file.size / (1024 * 1024)).toFixed(2)} MB).`,
        type: 'error',
      });
      e.target.value = '';
      return;
    }
    try {
      setUploadingCorporatePdf(true);
      const uploadRes = await api.uploadFile(file, { purpose: 'corporate_info_pdf' });
      if (!uploadRes?.success || !uploadRes?.url) {
        setFeedback({ text: uploadRes?.message || 'Corporate Info PDF upload failed.', type: 'error' });
        return;
      }
      const nextPdf = {
        url: uploadRes.url,
        fileName: file.name,
        sizeBytes: uploadRes.sizeBytes || file.size,
        uploadedAt: new Date().toISOString(),
      };
      const saveRes = await api.updateCorporateInfoPdf(nextPdf);
      if (saveRes?.success) {
        setCorporateInfoPdf(saveRes.corporateInfoPdf || nextPdf);
        setFeedback({
          text: 'Corporate Info PDF uploaded! Users can now download it via "Download Info" on /corporate.',
          type: 'success',
        });
      } else {
        setFeedback({ text: saveRes?.message || 'Failed to save Corporate Info PDF.', type: 'error' });
      }
    } catch (err) {
      setFeedback({ text: 'Corporate Info PDF upload failed: ' + err.message, type: 'error' });
    } finally {
      setUploadingCorporatePdf(false);
      e.target.value = '';
    }
  };

  const handleRemoveCorporatePdf = async () => {
    try {
      setUploadingCorporatePdf(true);
      const res = await api.updateCorporateInfoPdf(null);
      if (res?.success) {
        setCorporateInfoPdf(null);
        setFeedback({ text: 'Corporate Info PDF removed from /corporate.', type: 'success' });
      } else {
        setFeedback({ text: res?.message || 'Failed to remove Corporate Info PDF.', type: 'error' });
      }
    } catch (err) {
      setFeedback({ text: 'Failed to remove Corporate Info PDF: ' + err.message, type: 'error' });
    } finally {
      setUploadingCorporatePdf(false);
    }
  };

  const handleAddCertificate = () => {
    if (!newCertTitle.trim()) {
      setFeedback({ text: 'Please enter certificate title.', type: 'error' });
      return;
    }
    if (!newCertImage.trim()) {
      setFeedback({ text: 'Please upload certificate document or enter image URL.', type: 'error' });
      return;
    }

    const newCert = {
      id: 'cert_' + Date.now(),
      title: newCertTitle.trim(),
      issuer: newCertIssuer.trim() || 'Accredited Authority',
      certNumber: newCertNumber.trim() || 'CERT-' + Math.floor(100000 + Math.random() * 900000),
      description: newCertDesc.trim() || 'Verified authentic farm certification and purity standard.',
      image: newCertImage.trim(),
      issuedYear: new Date().getFullYear().toString()
    };

    setFarmCertificates(prev => [...prev, newCert]);
    setNewCertTitle('');
    setNewCertIssuer('');
    setNewCertNumber('');
    setNewCertDesc('');
    setNewCertImage('');
    setFeedback({ text: 'Certificate added! Click "Save All Changes" to persist.', type: 'success' });
  };

  const handleRemoveCertificate = (index) => {
    setFarmCertificates(prev => prev.filter((_, i) => i !== index));
    setFeedback({ text: 'Certificate removed. Click "Save All Changes" to persist.', type: 'success' });
  };

  // Per-Category PDF Certificates Upload & Delete (How Your Food Is Made - 4 Categories)
  const handleUploadCategoryCertPdfs = async (catIndex, e) => {
    const fileList = Array.from(e.target.files || []);
    e.target.value = '';
    if (!fileList.length) return;

    const customName = String(certTitleInputs[catIndex] || '').trim();
    const validPdfs = [];
    for (const file of fileList) {
      const lower = String(file.name || '').toLowerCase();
      if (!lower.endsWith('.pdf') && file.type !== 'application/pdf') {
        setFeedback({ text: `"${file.name}" skipped — only PDF (.pdf) files are allowed for category certificates.`, type: 'error' });
        continue;
      }
      if (file.size > 25 * 1024 * 1024) {
        setFeedback({ text: `"${file.name}" exceeds 25 MB PDF limit.`, type: 'error' });
        continue;
      }
      validPdfs.push(file);
    }

    if (!validPdfs.length) return;

    setUploadingCategoryCertIdx(catIndex);
    try {
      const uploadedItems = [];
      for (let idx = 0; idx < validPdfs.length; idx++) {
        const file = validPdfs[idx];
        const upRes = await api.uploadFile(file, { purpose: 'document_pdf' });
        if (upRes?.success && upRes?.url) {
          const fallbackTitle = String(file.name || 'Certificate').replace(/\.pdf$/i, '').trim() || 'Certificate PDF';
          const title = customName
            ? (validPdfs.length > 1 ? `${customName} (${idx + 1})` : customName)
            : fallbackTitle;
          uploadedItems.push({
            id: `catcert_${catIndex}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            title,
            url: upRes.url,
            fileName: file.name,
            sizeBytes: upRes.sizeBytes || file.size,
            uploadedAt: new Date().toISOString(),
          });
        } else {
          setFeedback({ text: upRes?.message || `Failed to upload "${file.name}".`, type: 'error' });
        }
      }

      if (uploadedItems.length > 0) {
        setProductJourneys((prev) =>
          prev.map((card, i) =>
            i === catIndex
              ? { ...card, certificates: [...(Array.isArray(card.certificates) ? card.certificates : []), ...uploadedItems] }
              : card
          )
        );
        setCertTitleInputs((prev) => ({ ...prev, [catIndex]: '' }));
        setFeedback({
          text: `${uploadedItems.length} PDF certificate(s) uploaded to "${productJourneys[catIndex]?.category || 'Category'}". Click Publish Changes to make live!`,
          type: 'success',
        });
      }
    } catch (err) {
      setFeedback({ text: 'Error uploading category certificate PDF: ' + err.message, type: 'error' });
    } finally {
      setUploadingCategoryCertIdx(null);
    }
  };

  const handleDeleteCategoryCertPdf = (catIndex, certIndex) => {
    setProductJourneys((prev) =>
      prev.map((card, i) => {
        if (i !== catIndex) return card;
        const nextCerts = (Array.isArray(card.certificates) ? card.certificates : []).filter((_, cIdx) => cIdx !== certIndex);
        return { ...card, certificates: nextCerts };
      })
    );
    setFeedback({ text: 'Certificate removed from category. Click Publish Changes to save.', type: 'success' });
  };

  const handleAddProductJourneyCard = () => {
    setProductJourneys((prev) => [
      ...prev,
      {
        category: `New Category ${prev.length + 1}`,
        title: 'Sourcing, craft and traditional packing.',
        image: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80',
        details: 'Describe how this product category is ethically sourced, crafted, and tested for purity.',
        certificates: []
      }
    ]);
    setFeedback({ text: 'New category card added! Edit its details, upload PDFs, and click Publish Changes.', type: 'success' });
  };

  const handleDeleteProductJourneyCard = (cardIndex) => {
    if (productJourneys.length <= 1) {
      setFeedback({ text: 'At least one card is required in How Your Food Is Made.', type: 'error' });
      return;
    }
    setProductJourneys((prev) => prev.filter((_, idx) => idx !== cardIndex));
    setCertTitleInputs({});
    setFeedback({ text: 'Category card removed. Click Publish Changes to save.', type: 'success' });
  };

  const handleAddJourneyStep = () => {
    setJourneySteps((prev) => {
      const nextNum = String(prev.length + 1).padStart(2, '0');
      return [
        ...prev,
        {
          step: nextNum,
          title: `Stage ${nextNum}`,
          description: 'Describe this quality & provenance milestone.'
        }
      ];
    });
    setFeedback({ text: 'New journey stage added! Click Publish Changes to save.', type: 'success' });
  };

  const handleDeleteJourneyStep = (stepIndex) => {
    if (journeySteps.length <= 1) {
      setFeedback({ text: 'At least one stage is required in Our Farm-to-Plate Journey.', type: 'error' });
      return;
    }
    setJourneySteps((prev) =>
      prev
        .filter((_, idx) => idx !== stepIndex)
        .map((s, idx) => ({ ...s, step: s.step || String(idx + 1).padStart(2, '0') }))
    );
    setFeedback({ text: 'Journey stage removed. Click Publish Changes to save.', type: 'success' });
  };

  // Save Draft or Publish Changes to MongoDB / Storage
  const handleSaveAll = async (e, saveAction = 'publish') => {
    if (e && e.preventDefault) e.preventDefault();
    try {
      setSaving(true);
      setFeedback({ text: '', type: '' });

      const valuesArray = aboutValuesText.split(',').map(s => s.trim()).filter(Boolean);
      const normalizedSections = aboutSections.map((s, idx) => ({ ...s, order: idx }));

      const payload = {
        action: saveAction,
        aboutTag: aboutTag.trim(),
        aboutTitle: aboutTitle.trim(),
        aboutSubtitle: aboutSubtitle.trim(),
        aboutStory: aboutStory.trim(),
        aboutValues: valuesArray,
        aboutGallery,
        aboutSections: normalizedSections,
        corporateInfoPdf: corporateInfoPdf || null,

        farmCertificates,

        // Know Your Farms (PDF Design Specification)
        knowYourFarmsHero: kyfHero,
        rootsAndResponsibility: rootsResp,
        farmToPlateJourney: journeySteps,
        farmJourneyHeader: farmJourneyHeader,
        farmersStories: farmersStories,
        howFoodMadeHeader: howFoodMadeHeader,
        productJourneys: productJourneys,
        qualitySectionHeader: qualitySectionHeader,
        qualityTransparency: qualityTransparency,
        farmCloserLook: farmCloserLook,
        farmConversion: farmConversion,
        homeFarmOverview: homeFarmOverview
      };

      const res = await api.updateAboutContent(payload);
      if (res.success) {
        if (saveAction === 'draft') {
          setHasPendingDraft(true);
          setAboutStatus('draft_pending');
          setFeedback({ text: 'About Us Draft saved! Use Preview or click Publish to push changes live.', type: 'success' });
        } else {
          setHasPendingDraft(false);
          setAboutStatus('published');
          setFeedback({ text: 'About Us & Know Your Farms content published live successfully!', type: 'success' });
        }
      } else {
        setFeedback({ text: res.message || 'Failed to save changes.', type: 'error' });
      }
    } catch (err) {
      console.error('Error saving content:', err);
      setFeedback({ text: 'Failed to save: ' + err.message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  if (!canViewAbout) {
    return <ModuleAccessDenied moduleTitle="About Us & Know Your Farms Editor" />;
  }

  return (
    <div className="min-h-screen bg-[#fcfbf9] pb-24 font-sans">
      <AdminHeader
        title="About Us &amp; Know Your Farms Editor"
        subtitle="Manage the 2 customer-facing pages: About Us (/about) and Know Your Farms (/know-your-farms). All headings, steps, images, and videos are fully editable with live output previews."
      />

      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        
        {/* Top Feedback Banner + Sticky 5s Confirmation Toast */}
        <FeedbackBanner
          feedback={feedback}
          onClose={() => setFeedback({ text: '', type: '' })}
        />
        {feedback?.text && (
          <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 w-fit max-w-[92vw] pointer-events-auto">
            <div
              className={`inline-flex items-center gap-3 px-5 py-3 rounded-2xl text-xs sm:text-sm font-bold shadow-xl border ${
                feedback.type === 'success'
                  ? 'bg-emerald-600 text-white border-emerald-700'
                  : 'bg-red-600 text-white border-red-700'
              }`}
            >
              <span>{feedback.text}</span>
              <button
                type="button"
                onClick={() => setFeedback({ text: '', type: '' })}
                className="hover:opacity-80 cursor-pointer"
                aria-label="Close notification"
              >
                ✕
              </button>
            </div>
          </div>
        )}

        {/* Tab Switcher & Save Button Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-agri-cream-dark shadow-xs">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setActiveTab('about_us')}
              className={`px-5 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-2 ${
                activeTab === 'about_us'
                  ? 'bg-[#01422e] text-white shadow-md'
                  : 'bg-[#f5efe6] text-gray-700 hover:bg-[#eedccd]'
              }`}
            >
              <Info className="w-3.5 h-3.5" />
              <span>Page 1: About Us (/about)</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('know_your_farms')}
              className={`px-5 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-2 ${
                activeTab === 'know_your_farms'
                  ? 'bg-[#01422e] text-white shadow-md'
                  : 'bg-[#f5efe6] text-gray-700 hover:bg-[#eedccd]'
              }`}
            >
              <Award className="w-3.5 h-3.5 text-agri-gold" />
              <span>Page 2: Know Your Farms (/know-your-farms)</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('home_farm_overview')}
              className={`px-5 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-2 ${
                activeTab === 'home_farm_overview'
                  ? 'bg-[#01422e] text-white shadow-md'
                  : 'bg-[#f5efe6] text-gray-700 hover:bg-[#eedccd]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-agri-gold" />
              <span>Farm Overview (Home Page)</span>
            </button>

            <a
              href={activeTab === 'about_us' ? '/about' : activeTab === 'know_your_farms' ? '/know-your-farms' : '/'}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] font-bold text-[#01422e] hover:underline flex items-center gap-1 px-3 py-2"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>View Live Page ↗</span>
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {hasPendingDraft && (
              <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-bold">
                Draft Saved
              </span>
            )}
            {canEditAbout && (
              <button
                type="button"
                onClick={() => handleSaveAll(null, 'draft')}
                disabled={saving}
                className="px-4 py-2.5 bg-[#f5efe6] hover:bg-[#ebdecb] text-[#01422e] border border-[#dfcbba] text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Draft</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              className="px-4 py-2.5 bg-white hover:bg-gray-50 text-[#01422e] border border-gray-300 text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Preview</span>
            </button>

            {canEditAbout && (
              <button
                type="button"
                onClick={(e) => handleSaveAll(e, 'publish')}
                disabled={saving}
                className="px-5 py-2.5 bg-agri-gold hover:bg-agri-gold-dark text-[#01422e] text-xs font-bold rounded-xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                <span>Publish</span>
              </button>
            )}
          </div>
        </div>

        {/* =========================================================
            TAB 1: ABOUT US (COMPANY STORY & PHOTO GALLERY)
            ========================================================= */}
        {activeTab === 'about_us' && (
          <div className="space-y-6 animate-fade-in">
            {/* Editable Storytelling Sections (Reordering, Visibility, Crop Preview, CTA) */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-agri-cream-dark shadow-xs space-y-5">
              <div className="pb-3 border-b border-gray-100 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-serif font-bold text-base text-[#01422e]">
                    Editable Storytelling Layout ({aboutSections.length} Sections)
                  </h3>
                  <p className="text-xs text-gray-500">
                    Reorder sections, toggle visibility, configure alt text &amp; CTA links, and crop images with recommended dimensions (Max 5 MB per image).
                  </p>
                </div>
                <div className="flex items-center gap-2 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setPreviewOpen(true)}
                    className="px-3 py-1.5 rounded-lg bg-[#01422e]/10 text-[#01422e] hover:bg-[#01422e]/20 cursor-pointer flex items-center gap-1"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Open Live Preview</span>
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                {aboutSections.map((sec, idx) => {
                  const crop = sec.cropConfig || { aspect: '16:9', objectPosition: 'center', zoom: 1 };
                  const aspectClass =
                    crop.aspect === '1:1'
                      ? 'aspect-square max-w-[200px]'
                      : crop.aspect === '4:3'
                      ? 'aspect-[4/3] max-w-[260px]'
                      : 'aspect-video max-w-[300px]';
                  return (
                    <div
                      key={sec.id || idx}
                      className={`p-4 sm:p-5 rounded-2xl border transition space-y-4 ${
                        sec.visible !== false
                          ? 'bg-[#fcfbf9] border-[#dfcbba]'
                          : 'bg-gray-50 border-gray-200 opacity-75'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-gray-200/70">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded-md bg-[#01422e] text-agri-gold text-[10px] font-bold">
                            #{idx + 1}
                          </span>
                          <span className="font-serif font-bold text-sm text-[#01422e]">{sec.title}</span>
                          {sec.visible === false && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-gray-200 text-gray-600">Hidden</span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => moveSection(idx, -1)}
                            disabled={idx === 0}
                            className="p-1.5 rounded-lg border border-gray-300 bg-white text-gray-700 hover:bg-gray-100 disabled:opacity-40 cursor-pointer"
                            title="Move Section Up"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveSection(idx, 1)}
                            disabled={idx === aboutSections.length - 1}
                            className="p-1.5 rounded-lg border border-gray-300 bg-white text-gray-700 hover:bg-gray-100 disabled:opacity-40 cursor-pointer"
                            title="Move Section Down"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => updateSectionField(idx, { visible: sec.visible === false })}
                            className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                              sec.visible !== false
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                : 'bg-white border-gray-300 text-gray-600'
                            }`}
                          >
                            {sec.visible !== false ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                            <span>{sec.visible !== false ? 'Visible' : 'Hidden'}</span>
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                        <div>
                          <label className="block font-bold text-gray-700 mb-1">Heading</label>
                          <input
                            type="text"
                            value={sec.heading || ''}
                            onChange={(e) => updateSectionField(idx, { heading: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white"
                          />
                        </div>
                        <div>
                          <label className="block font-bold text-gray-700 mb-1">Subtitle / Tagline</label>
                          <input
                            type="text"
                            value={sec.subtitle || ''}
                            onChange={(e) => updateSectionField(idx, { subtitle: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white"
                          />
                        </div>
                        <div className="md:col-span-2">
                          <label className="block font-bold text-gray-700 mb-1">Body Content</label>
                          <textarea
                            rows={2}
                            value={sec.body || ''}
                            onChange={(e) => updateSectionField(idx, { body: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white"
                          />
                        </div>
                        <div>
                          <label className="block font-bold text-gray-700 mb-1">Optional Button Label</label>
                          <input
                            type="text"
                            value={sec.buttonLabel || ''}
                            onChange={(e) => updateSectionField(idx, { buttonLabel: e.target.value })}
                            placeholder="e.g. Explore Pure Staples (leave blank to hide)"
                            className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white"
                          />
                        </div>
                        <div>
                          <label className="block font-bold text-gray-700 mb-1">Optional Button Link</label>
                          <input
                            type="text"
                            value={sec.buttonLink || ''}
                            onChange={(e) => updateSectionField(idx, { buttonLink: e.target.value })}
                            placeholder="e.g. /products or /know-your-farms"
                            className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white"
                          />
                        </div>
                      </div>

                      {/* Image Upload, Limits, Alt Text & Crop Preview */}
                      <div className="p-3.5 rounded-xl bg-white border border-gray-200 space-y-3 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-[#01422e] flex items-center gap-1.5">
                            <Crop className="w-3.5 h-3.5 text-agri-gold-dark" />
                            <span>Image &amp; Crop Settings</span>
                          </span>
                          <span className="text-[10px] font-semibold text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                            {sec.recommendedSpec || 'Recommended: 1280 × 720 px (16:9 — auto-scales on Mobile & Desktop), JPG/PNG/WebP, max 5 MB'}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                          <div className="md:col-span-5">
                            <label className="block font-bold text-gray-600 mb-1">Image URL</label>
                            <input
                              type="text"
                              value={sec.imageUrl || ''}
                              onChange={(e) => updateSectionField(idx, { imageUrl: e.target.value })}
                              placeholder="https://... or upload"
                              className="w-full px-3 py-1.5 rounded-lg border border-gray-300"
                            />
                          </div>
                          <div className="md:col-span-4">
                            <label className="block font-bold text-gray-600 mb-1">Image Alt Text</label>
                            <input
                              type="text"
                              value={sec.imageAlt || ''}
                              onChange={(e) => updateSectionField(idx, { imageAlt: e.target.value })}
                              placeholder="Descriptive alt text for accessibility"
                              className="w-full px-3 py-1.5 rounded-lg border border-gray-300"
                            />
                          </div>
                          <div className="md:col-span-3">
                            <label className="block w-full py-2 px-3 rounded-lg border border-dashed border-[#01422e] bg-[#fcfbf9] text-[#01422e] font-bold text-center cursor-pointer hover:bg-gray-50">
                              <span>📁 Upload / Replace</span>
                              <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp,image/avif"
                                onChange={(e) => handleUploadSectionImage(idx, e.target.files?.[0])}
                                className="hidden"
                              />
                            </label>
                            <p className="text-[10px] text-amber-800 mt-1 font-medium">
                              <strong>Note:</strong> 1200×675 (16:9), 1000×750 (4:3), or 1000×1000 px (1:1), JPG/PNG/WebP/AVIF, max 5 MB.
                            </p>
                          </div>
                        </div>

                        {sec.imageUrl && (
                          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center pt-2 border-t border-gray-100">
                            <div className="sm:col-span-5">
                              <div className={`w-full ${aspectClass} rounded-xl overflow-hidden border border-gray-300 bg-gray-100 relative`}>
                                <img
                                  src={sec.imageUrl}
                                  alt={sec.imageAlt || sec.title}
                                  style={{
                                    objectPosition: crop.objectPosition || 'center',
                                    transform: `scale(${Number(crop.zoom || 1)})`,
                                  }}
                                  className="w-full h-full object-cover transition-transform"
                                />
                              </div>
                            </div>
                            <div className="sm:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                              <div>
                                <label className="block text-[10px] font-bold text-gray-600 mb-1">Crop Aspect</label>
                                <select
                                  value={crop.aspect || '16:9'}
                                  onChange={(e) => updateSectionField(idx, { cropConfig: { ...crop, aspect: e.target.value } })}
                                  className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white"
                                >
                                  <option value="16:9">16:9 Wide</option>
                                  <option value="4:3">4:3 Standard</option>
                                  <option value="1:1">1:1 Square</option>
                                </select>
                              </div>
                              <div>
                                <label className="block text-[10px] font-bold text-gray-600 mb-1">Focal Position</label>
                                <select
                                  value={crop.objectPosition || 'center'}
                                  onChange={(e) => updateSectionField(idx, { cropConfig: { ...crop, objectPosition: e.target.value } })}
                                  className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white"
                                >
                                  <option value="center">Center</option>
                                  <option value="top">Top</option>
                                  <option value="bottom">Bottom</option>
                                  <option value="left">Left</option>
                                  <option value="right">Right</option>
                                </select>
                              </div>
                              <div>
                                <label className="block text-[10px] font-bold text-gray-600 mb-1">Zoom ({Number(crop.zoom || 1).toFixed(2)}x)</label>
                                <input
                                  type="range"
                                  min="1"
                                  max="1.5"
                                  step="0.05"
                                  value={crop.zoom || 1}
                                  onChange={(e) => updateSectionField(idx, { cropConfig: { ...crop, zoom: Number(e.target.value) } })}
                                  className="w-full accent-[#01422e]"
                                />
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            {/* Story & Headings Card */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-agri-cream-dark shadow-xs space-y-5">
              <div className="pb-3 border-b border-gray-100 flex items-center justify-between">
                <div>
                  <h3 className="font-serif font-bold text-base text-[#01422e]">
                    Company Information &amp; Story
                  </h3>
                  <p className="text-xs text-gray-500">Only the company story, ethos, and core values shown on /about.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Section Tag / Badge</label>
                  <input
                    type="text"
                    value={aboutTag}
                    onChange={(e) => setAboutTag(e.target.value)}
                    placeholder="e.g. ABOUT AGRIVEDAM"
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Main Heading / Title</label>
                  <input
                    type="text"
                    value={aboutTitle}
                    onChange={(e) => setAboutTitle(e.target.value)}
                    placeholder="e.g. Pure Farm-to-Kitchen Vedic Staples"
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Subtitle / Tagline Line</label>
                <input
                  type="text"
                  value={aboutSubtitle}
                  onChange={(e) => setAboutSubtitle(e.target.value)}
                  placeholder="Short tagline shown below the title"
                  className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Company Story &amp; Ethos</label>
                <textarea
                  rows="4"
                  value={aboutStory}
                  onChange={(e) => setAboutStory(e.target.value)}
                  placeholder="Tell customers about the company, why it was founded, and why purity matters..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs leading-relaxed"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Core Principles / Highlights (Comma-Separated)
                </label>
                <input
                  type="text"
                  value={aboutValuesText}
                  onChange={(e) => setAboutValuesText(e.target.value)}
                  placeholder="e.g. 100% Pure &amp; Natural, Zero Chemicals, Direct Farm Sourcing"
                  className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs"
                />
              </div>
            </div>

            {/* Corporate Info PDF Manager Card (/corporate Download Info Button) */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-agri-cream-dark shadow-xs space-y-5">
              <div className="pb-3 border-b border-gray-100 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-serif font-bold text-base text-[#01422e] flex items-center gap-2">
                    <FileText className="w-4 h-4 text-agri-gold-dark" />
                    <span>Corporate Info PDF (`/corporate` — Download Info Button)</span>
                  </h3>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Upload the complete corporate information brochure/PDF (max 25 MB). Clicking &ldquo;Download Info&rdquo; on the public Corporate Info page downloads this exact PDF.
                  </p>
                </div>
                <a
                  href="/corporate"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-bold text-[#01422e] hover:underline flex items-center gap-1"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Open /corporate ↗</span>
                </a>
              </div>

              {corporateInfoPdf?.url ? (
                <div className="p-4 rounded-2xl bg-[#f5efe6]/70 border border-[#dfcbba] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-[#01422e] text-agri-gold flex items-center justify-center flex-shrink-0">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-xs sm:text-sm font-bold text-[#01422e] truncate">
                        {corporateInfoPdf.fileName || 'Agrivedam-Corporate-Info.pdf'}
                      </p>
                      <p className="text-[11px] text-gray-600 flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Live on /corporate
                        </span>
                        {corporateInfoPdf.sizeBytes ? (
                          <span>• {(Number(corporateInfoPdf.sizeBytes) / (1024 * 1024) >= 1
                            ? `${(Number(corporateInfoPdf.sizeBytes) / (1024 * 1024)).toFixed(2)} MB`
                            : `${(Number(corporateInfoPdf.sizeBytes) / 1024).toFixed(1)} KB`)}</span>
                        ) : null}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                    <a
                      href={`${API_BASE}/about/corporate-pdf/download?inline=1`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-2 rounded-xl bg-white border border-[#dfcbba] text-[#01422e] text-xs font-bold hover:bg-gray-50 transition flex items-center gap-1.5"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Preview</span>
                    </a>
                    <a
                      href={`${API_BASE}/about/corporate-pdf/download`}
                      className="px-3 py-2 rounded-xl bg-[#01422e] text-agri-gold text-xs font-bold hover:bg-[#025a3f] transition flex items-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download</span>
                    </a>
                    {canEditAbout && (
                      <label className="px-3 py-2 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-bold hover:bg-amber-100 transition flex items-center gap-1.5 cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{uploadingCorporatePdf ? 'Uploading...' : 'Replace PDF'}</span>
                        <input
                          type="file"
                          accept="application/pdf,.pdf"
                          onChange={handleUploadCorporatePdf}
                          disabled={uploadingCorporatePdf}
                          className="hidden"
                        />
                      </label>
                    )}
                    {canEditAbout && (
                      <button
                        type="button"
                        onClick={handleRemoveCorporatePdf}
                        disabled={uploadingCorporatePdf}
                        className="p-2 rounded-xl bg-red-50 text-red-600 border border-red-200 hover:bg-red-100 transition cursor-pointer disabled:opacity-50"
                        title="Remove Corporate Info PDF"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                    <span className="w-full text-[10.5px] text-amber-800 font-medium text-right">
                      <strong>Note:</strong> PDF (.pdf) format only, max 25 MB.
                    </span>
                  </div>
                </div>
              ) : (
                <div className="p-5 rounded-2xl border-2 border-dashed border-[#dfcbba] bg-[#fcfaf7] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-[#01422e]">No Corporate Info PDF uploaded yet</p>
                    <p className="text-[11px] text-gray-500">
                      Upload a `.pdf` document (max 25 MB) with corporate details for the public Download Info button.
                    </p>
                  </div>
                  {canEditAbout && (
                    <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#01422e] hover:bg-[#025a3f] text-agri-gold text-xs font-bold cursor-pointer transition flex-shrink-0">
                      <Upload className="w-4 h-4" />
                      <span>{uploadingCorporatePdf ? 'Uploading PDF...' : 'Upload Corporate PDF'}</span>
                      <input
                        type="file"
                        accept="application/pdf,.pdf"
                        onChange={handleUploadCorporatePdf}
                        disabled={uploadingCorporatePdf}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>
              )}
            </div>

            {/* Photo Gallery Manager Card with Live Previews */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-agri-cream-dark shadow-xs space-y-6">
              <div className="pb-3 border-b border-gray-100 flex items-center justify-between">
                <div>
                  <h3 className="font-serif font-bold text-base text-[#01422e]">
                    Company Image Gallery ({aboutGallery.length} Photos)
                  </h3>
                  <p className="text-xs text-gray-500">Upload or add photos showcasing the farm, packaging, and store.</p>
                </div>
              </div>

              {/* Add New Photo Form with Instant Preview */}
              <div className="p-4 rounded-2xl bg-[#fcfaf7] border border-[#dfcbba] space-y-3">
                <span className="text-xs font-bold text-[#01422e] block">Add New Gallery Photo:</span>
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                  <div className="sm:col-span-5">
                    <label className="block text-[11px] font-bold text-gray-600 mb-1">Image URL or Upload File</label>
                    <input
                      type="text"
                      value={newGalleryUrl}
                      onChange={(e) => setNewGalleryUrl(e.target.value)}
                      placeholder="https://... or upload below"
                      className="w-full px-3 py-1.5 rounded-lg border border-gray-300 text-xs"
                    />
                  </div>

                  <div className="sm:col-span-4">
                    <label className="block text-[11px] font-bold text-gray-600 mb-1">Caption / Label</label>
                    <input
                      type="text"
                      value={newGalleryCaption}
                      onChange={(e) => setNewGalleryCaption(e.target.value)}
                      placeholder="e.g. Organic Farm Harvest"
                      className="w-full px-3 py-1.5 rounded-lg border border-gray-300 text-xs"
                    />
                  </div>

                  <div className="sm:col-span-3 flex items-center gap-2">
                    <label className="flex-1 py-2 px-3 rounded-lg border border-dashed border-[#01422e] bg-white text-[#01422e] text-xs font-bold text-center cursor-pointer hover:bg-gray-50 transition truncate">
                      <span>{uploadingImage ? 'Uploading...' : '📁 Upload'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleUploadGalleryImage}
                        disabled={uploadingImage}
                        className="hidden"
                      />
                    </label>

                    <button
                      type="button"
                      onClick={handleAddGalleryItem}
                      className="py-2 px-4 bg-[#01422e] text-white rounded-lg text-xs font-bold hover:bg-[#025a3f] transition cursor-pointer flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add</span>
                    </button>
                  </div>
                </div>
                <p className="text-[10.5px] text-amber-800 font-medium">
                  <strong>Note:</strong> Recommended Gallery Image Size: <strong>800 × 800 px</strong> (1:1 Square — uniform auto-fit grid on Mobile, Tablet &amp; Desktop), JPG / PNG / WebP, max 5 MB.
                </p>

                {/* Live Preview Before Adding */}
                {newGalleryUrl && (
                  <div className="mt-3 flex items-center gap-3 p-2 bg-white rounded-xl border border-gray-200 shadow-xs">
                    <div className="w-20 h-14 rounded-lg overflow-hidden border border-gray-300 shrink-0 bg-stone-100">
                      <img src={newGalleryUrl} alt="Preview" className="w-full h-full object-cover" />
                    </div>
                    <div>
                      <span className="text-[11px] text-gray-700 font-bold block">
                        Live Preview: {newGalleryCaption || 'Ready to add to gallery'}
                      </span>
                      <span className="text-[10px] text-emerald-700">Click &quot;Add&quot; to append this image</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Photos List Grid with Output Previews */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {aboutGallery.map((img, idx) => (
                  <div key={idx} className="relative aspect-square rounded-2xl overflow-hidden bg-gray-100 border border-gray-200 group shadow-xs">
                    <img src={img.url} alt={img.caption || 'Gallery Photo'} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                    <div className="absolute inset-x-0 bottom-0 bg-black/70 p-2 text-white text-[10px] font-semibold truncate">
                      {img.caption || 'No caption'}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveGalleryItem(idx)}
                      className="absolute top-2 right-2 p-1.5 bg-red-600 text-white rounded-full opacity-90 hover:opacity-100 shadow-md cursor-pointer transition hover:scale-110"
                      title="Remove Photo"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* =========================================================
            TAB 2: KNOW YOUR FARMS (PDF SPECIFICATION & MASTER CONTROL)
            ========================================================= */}
        {activeTab === 'know_your_farms' && (
          <div className="space-y-6 animate-fade-in">
            {/* Quick Header Notice */}
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-start gap-3">
              <Award className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
              <div className="text-xs text-emerald-900 leading-relaxed">
                <span className="font-bold">Know Your Farms Master Content Control:</span> Every section on <code className="bg-white/70 px-1.5 py-0.5 rounded font-mono">/know-your-farms</code> (1. Hero, 2. Where Goodness Begins Video, 3. How Your Food Is Made, 4. Our Farm-to-Plate Journey, 5. Official Certifications &amp; NABL Reports) is fully dynamic and editable here. Click &ldquo;Publish Changes&rdquo; above to save updates directly to the database.
              </div>
            </div>

            {/* SECTION 1: HERO */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-agri-cream-dark shadow-xs space-y-4">
              <div className="pb-3 border-b border-gray-100 flex items-center justify-between">
                <div>
                  <h3 className="font-serif font-bold text-base text-[#01422e]">
                    Section 1: Hero Banner
                  </h3>
                  <p className="text-xs text-gray-500">Top hero section with background image, badge, headline, buttons, and 4 trust highlights.</p>
                </div>
                <span className="px-2.5 py-1 bg-emerald-50 text-emerald-800 text-[10px] font-bold rounded-lg border border-emerald-200">
                  Section 1 of 5
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Badge / Tag</label>
                  <input
                    type="text"
                    value={kyfHero.tag || ''}
                    onChange={(e) => setKyfHero({ ...kyfHero, tag: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                    placeholder="FROM OUR FARMS TO YOUR PLATE"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Main Heading</label>
                  <input
                    type="text"
                    value={kyfHero.title || ''}
                    onChange={(e) => setKyfHero({ ...kyfHero, title: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                    placeholder="Know Your Farms"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Subtitle</label>
                <input
                  type="text"
                  value={kyfHero.subtitle || ''}
                  onChange={(e) => setKyfHero({ ...kyfHero, subtitle: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs"
                  placeholder="Discover the journey behind your everyday food."
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Primary CTA Button Text</label>
                  <input
                    type="text"
                    value={kyfHero.ctaText || ''}
                    onChange={(e) => setKyfHero({ ...kyfHero, ctaText: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs"
                    placeholder="Explore our journey"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Primary CTA Link Target</label>
                  <input
                    type="text"
                    value={kyfHero.ctaLink || ''}
                    onChange={(e) => setKyfHero({ ...kyfHero, ctaLink: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs"
                    placeholder="#journey or /products"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Secondary Video Button Text</label>
                  <input
                    type="text"
                    value={kyfHero.videoBtnText || ''}
                    onChange={(e) => setKyfHero({ ...kyfHero, videoBtnText: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs"
                    placeholder="Watch Farm Video"
                  />
                </div>
              </div>

              {/* Hero Bottom 4 Trust Highlights */}
              <div className="pt-1">
                <label className="block text-xs font-bold text-gray-700 mb-2">Hero Bottom Trust Highlights (4 Pills)</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {[0, 1, 2, 3].map((tIdx) => (
                    <input
                      key={tIdx}
                      type="text"
                      value={(kyfHero.trustPills || [])[tIdx] || ''}
                      onChange={(e) => {
                        const base = Array.isArray(kyfHero.trustPills) && kyfHero.trustPills.length === 4
                          ? [...kyfHero.trustPills]
                          : ['100% Chemical-Free', 'Ahimsa Desi Cow Grazing', 'NABL Batch Certified', 'Cold Hand Milled (<35°C)'];
                        base[tIdx] = e.target.value;
                        setKyfHero({ ...kyfHero, trustPills: base });
                      }}
                      className="px-3 py-2 rounded-xl border border-gray-300 text-xs font-medium bg-stone-50"
                      placeholder={`Highlight #${tIdx + 1}`}
                    />
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Hero Background Image</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={kyfHero.image || ''}
                    onChange={(e) => setKyfHero({ ...kyfHero, image: e.target.value })}
                    className="flex-1 px-3.5 py-2 rounded-xl border border-gray-300 text-xs"
                    placeholder="Image URL"
                  />
                  <label className="px-3.5 py-2 bg-stone-100 hover:bg-stone-200 text-gray-700 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleUploadGeneric(e.target.files?.[0], (url) => setKyfHero({ ...kyfHero, image: url }))}
                    />
                  </label>
                </div>
                <p className="text-[10.5px] text-amber-800 mt-1 font-medium">
                  <strong>Note:</strong> Recommended Hero Banner Size: <strong>1600 × 900 px</strong> (16:9 Wide Landscape — ambient farm background scales cleanly on Mobile &amp; Desktop; keep main subject centered), JPG / PNG / WebP, max 5 MB.
                </p>
                
                {/* Hero Background Output Preview */}
                {kyfHero.image && (
                  <div className="mt-3 relative aspect-[16/9] max-w-sm rounded-2xl overflow-hidden border border-gray-300 shadow-md bg-stone-900 group">
                    <img src={kyfHero.image} alt="Hero Banner Output Preview" className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent pointer-events-none" />
                    <span className="absolute bottom-2 left-2 bg-[#01422e] text-white text-[9px] font-bold px-2 py-0.5 rounded shadow-xs">
                      Hero Banner Live Output Preview
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* SECTION 2: WHERE GOODNESS BEGINS (WIDE VIDEO & NARRATIVE SECTION) */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-agri-cream-dark shadow-xs space-y-5">
              <div className="pb-3 border-b border-gray-100 flex items-center justify-between">
                <div>
                  <h3 className="font-serif font-bold text-base text-[#01422e]">
                    Section 2: {rootsResp.title || 'Where Goodness Begins'} (Video + Narrative)
                  </h3>
                  <p className="text-xs text-gray-500">Wide showcase section with playable farm video, story, quote, and 4 purity highlights.</p>
                </div>
                <span className="px-2.5 py-1 bg-emerald-50 text-emerald-800 text-[10px] font-bold rounded-lg border border-emerald-200">
                  Section 2 of 5
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Top Badge Tag</label>
                  <input
                    type="text"
                    value={rootsResp.tag || ''}
                    onChange={(e) => setRootsResp({ ...rootsResp, tag: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                    placeholder="WHERE GOODNESS BEGINS"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Section Title</label>
                  <input
                    type="text"
                    value={rootsResp.title || ''}
                    onChange={(e) => setRootsResp({ ...rootsResp, title: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                    placeholder="Where Goodness Begins"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Right Column Eyebrow</label>
                  <input
                    type="text"
                    value={rootsResp.eyebrow || ''}
                    onChange={(e) => setRootsResp({ ...rootsResp, eyebrow: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                    placeholder="SACRED STEWARDSHIP"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Story Heading</label>
                  <input
                    type="text"
                    value={rootsResp.heading || ''}
                    onChange={(e) => setRootsResp({ ...rootsResp, heading: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                    placeholder="Our Roots, Our Responsibility"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Story Text</label>
                <textarea
                  rows="3"
                  value={rootsResp.text || ''}
                  onChange={(e) => setRootsResp({ ...rootsResp, text: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs leading-relaxed"
                  placeholder="Detail the philosophy and care practiced on the farms..."
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 p-4 rounded-2xl bg-[#fcfaf7] border border-[#dfcbba]">
                {/* Video URL + Upload + Preview */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-[#01422e]">Farm Video (MP4 / WebM)</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={rootsResp.videoUrl || ''}
                      onChange={(e) => setRootsResp({ ...rootsResp, videoUrl: e.target.value })}
                      className="flex-1 px-3.5 py-2 rounded-xl border border-gray-300 text-xs bg-white"
                      placeholder="https://... (.mp4 or .webm)"
                    />
                    <label className="px-3.5 py-2 bg-[#01422e] hover:bg-[#025a3f] text-[#ecac10] rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition shrink-0">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Video</span>
                      <input
                        type="file"
                        accept="video/mp4,video/webm,.mp4,.webm"
                        className="hidden"
                        onChange={(e) => handleUploadGeneric(e.target.files?.[0], (url) => setRootsResp({ ...rootsResp, videoUrl: url }))}
                      />
                    </label>
                  </div>
                  <p className="text-[10.5px] text-amber-800 font-medium">
                    <strong>Note:</strong> Recommended Video: <strong>1280 × 720 px</strong> or <strong>1920 × 1080 px</strong> (16:9 Landscape), MP4 / WebM, max 60 MB.
                  </p>
                  {rootsResp.videoUrl && (
                    <div className="mt-2 relative aspect-video rounded-2xl overflow-hidden border border-gray-300 shadow-md bg-black">
                      <video
                        src={rootsResp.videoUrl}
                        poster={rootsResp.image || undefined}
                        controls
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                </div>

                {/* Video Cover Poster & Labels */}
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-[#01422e] mb-1">Video Cover Poster Thumbnail (Optional)</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={rootsResp.image || ''}
                        onChange={(e) => setRootsResp({ ...rootsResp, image: e.target.value })}
                        className="flex-1 px-3.5 py-2 rounded-xl border border-gray-300 text-xs bg-white"
                        placeholder="Poster Image URL"
                      />
                      <label className="px-3 py-2 bg-stone-200 hover:bg-stone-300 text-gray-700 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer transition shrink-0">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleUploadGeneric(e.target.files?.[0], (url) => setRootsResp({ ...rootsResp, image: url }))}
                        />
                      </label>
                    </div>
                    <p className="text-[10.5px] text-amber-800 mt-1 font-medium">
                      <strong>Note:</strong> Cover Poster: <strong>1280 × 720 px</strong> (16:9), JPG / PNG / WebP, max 5 MB.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="block text-[11px] font-bold text-gray-700 mb-1">Video Overlay Badge</label>
                      <input
                        type="text"
                        value={rootsResp.videoBadge || ''}
                        onChange={(e) => setRootsResp({ ...rootsResp, videoBadge: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs bg-white font-semibold"
                        placeholder="FARM / FIELD VIDEO"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-gray-700 mb-1">Farm Cluster Subtitle</label>
                      <input
                        type="text"
                        value={rootsResp.videoCluster || ''}
                        onChange={(e) => setRootsResp({ ...rootsResp, videoCluster: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs bg-white font-semibold"
                        placeholder="Sehore & Shekhawati Clusters"
                      />
                    </div>
                  </div>

                  {rootsResp.image && (
                    <div className="mt-1 relative aspect-video max-w-[220px] rounded-xl overflow-hidden border border-gray-300 bg-stone-900">
                      <img src={rootsResp.image} alt="Poster Preview" className="w-full h-full object-cover" />
                      <span className="absolute bottom-1.5 left-1.5 bg-[#01422e] text-white text-[8px] font-bold px-2 py-0.5 rounded">
                        Video Poster Preview
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Editable Quote & 4 Highlights */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-gray-700 mb-1">Editorial Quote</label>
                  <input
                    type="text"
                    value={rootsResp.quote || ''}
                    onChange={(e) => setRootsResp({ ...rootsResp, quote: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs bg-stone-50"
                    placeholder="We treat our farm not as an industrial asset..."
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Quote Attribution</label>
                  <input
                    type="text"
                    value={rootsResp.quoteAuthor || ''}
                    onChange={(e) => setRootsResp({ ...rootsResp, quoteAuthor: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs bg-stone-50 font-semibold"
                    placeholder="— The Agrivedam Farmer Charter"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-2">4 Purity Highlights</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {[0, 1, 2, 3].map((hIdx) => (
                    <input
                      key={hIdx}
                      type="text"
                      value={(rootsResp.highlights || [])[hIdx] || ''}
                      onChange={(e) => {
                        const base = Array.isArray(rootsResp.highlights) && rootsResp.highlights.length === 4
                          ? [...rootsResp.highlights]
                          : ['Non-GMO Heritage Seeds', 'Ahimsa Dairy Calves Fed First', 'Organic Rain-Fed Compost Soil', 'Zero Heavy Metals or Preservatives'];
                        base[hIdx] = e.target.value;
                        setRootsResp({ ...rootsResp, highlights: base });
                      }}
                      className="px-3 py-2 rounded-xl border border-gray-300 text-xs font-medium bg-stone-50"
                      placeholder={`Purity Highlight #${hIdx + 1}`}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* SECTION 3: HOW YOUR FOOD IS MADE (PRIMARY 4 + ADDABLE CATEGORY CARDS + PER-CATEGORY PDF CERTIFICATES) */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-agri-cream-dark shadow-xs space-y-5">
              <div className="pb-3 border-b border-gray-100 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-serif font-bold text-base text-[#01422e]">
                    Section 3: {howFoodMadeHeader.title || 'How Your Food Is Made'} ({productJourneys.length} Category Cards)
                  </h3>
                  <p className="text-xs text-gray-500">Edit headings, add or customize compact category cards, and upload multiple PDF certificates per card.</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleAddProductJourneyCard}
                    className="px-3.5 py-2 bg-[#01422e] hover:bg-[#025a3f] text-[#ecac10] rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Category Card</span>
                  </button>
                  <span className="px-2.5 py-1 bg-emerald-50 text-emerald-800 text-[10px] font-bold rounded-lg border border-emerald-200">
                    Section 3 of 5
                  </span>
                </div>
              </div>

              {/* Editable Heading, Tag & Subtitle for How Your Food Is Made */}
              <div className="p-4 rounded-2xl bg-[#fcfaf7] border border-[#dfcbba] space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">Section Tag / Badge Line</label>
                    <input
                      type="text"
                      value={howFoodMadeHeader.tag || ''}
                      onChange={(e) => setHowFoodMadeHeader({ ...howFoodMadeHeader, tag: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs font-semibold bg-white"
                      placeholder="ARTISANAL VEDIC CRAFT"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">Section Main Heading</label>
                    <input
                      type="text"
                      value={howFoodMadeHeader.title || ''}
                      onChange={(e) => setHowFoodMadeHeader({ ...howFoodMadeHeader, title: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs font-semibold bg-white"
                      placeholder="How Your Food Is Made"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">Section Subheading / Description</label>
                  <input
                    type="text"
                    value={howFoodMadeHeader.subtitle || ''}
                    onChange={(e) => setHowFoodMadeHeader({ ...howFoodMadeHeader, subtitle: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs bg-white"
                    placeholder="Traditional craft, slow processes, and zero chemical shortcuts across all product lines."
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {productJourneys.map((card, pIdx) => {
                  const categoryCerts = Array.isArray(card.certificates) ? card.certificates : [];
                  return (
                  <div key={pIdx} className="p-5 bg-stone-50 rounded-2xl border border-stone-200 space-y-3 flex flex-col justify-between">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2.5 py-1 bg-[#01422e] text-white text-[10px] font-bold rounded-lg shrink-0">
                          Card #{pIdx + 1}: {card.category || 'Category'}
                        </span>
                        <div className="flex items-center gap-1.5 flex-1 justify-end">
                          <input
                            type="text"
                            value={card.category || ''}
                            onChange={(e) => {
                              const updated = [...productJourneys];
                              updated[pIdx] = { ...updated[pIdx], category: e.target.value };
                              setProductJourneys(updated);
                            }}
                            className="flex-1 max-w-[180px] px-2.5 py-1 rounded-lg border border-gray-300 text-xs font-bold bg-white"
                            placeholder="Category Name"
                          />
                          {productJourneys.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleDeleteProductJourneyCard(pIdx)}
                              className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 transition cursor-pointer shrink-0"
                              title="Delete Category Card"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <input
                        type="text"
                        value={card.title || ''}
                        onChange={(e) => {
                          const updated = [...productJourneys];
                          updated[pIdx] = { ...updated[pIdx], title: e.target.value };
                          setProductJourneys(updated);
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 text-xs font-bold bg-white"
                        placeholder="Card Subtitle (e.g. Grain selection, milling and packing.)"
                      />

                      <textarea
                        rows="2"
                        value={card.details || ''}
                        onChange={(e) => {
                          const updated = [...productJourneys];
                          updated[pIdx] = { ...updated[pIdx], details: e.target.value };
                          setProductJourneys(updated);
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 text-[11px] leading-relaxed bg-white"
                        placeholder="Detailed preparation and processing steps..."
                      />

                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={card.image || ''}
                          onChange={(e) => {
                            const updated = [...productJourneys];
                            updated[pIdx] = { ...updated[pIdx], image: e.target.value };
                            setProductJourneys(updated);
                          }}
                          className="flex-1 px-2.5 py-1.5 rounded-lg border border-gray-300 text-[11px] bg-white"
                          placeholder="Image URL"
                        />
                        <label className="px-2.5 py-1.5 bg-stone-200 hover:bg-stone-300 text-gray-700 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition">
                          <Upload className="w-3 h-3" />
                          <span>Upload</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => handleUploadGeneric(e.target.files?.[0], (url) => {
                              const updated = [...productJourneys];
                              updated[pIdx] = { ...updated[pIdx], image: url };
                              setProductJourneys(updated);
                            })}
                          />
                        </label>
                      </div>
                      <p className="text-[10px] text-amber-800 font-medium">
                        <strong>Note:</strong> 800 × 500 px (16:10 compact card), JPG/PNG/WebP, max 5 MB.
                      </p>

                      {/* Card Output Image Preview */}
                      {card.image && (
                        <div className="mt-2 relative aspect-[16/10] max-w-[240px] rounded-xl overflow-hidden border border-gray-300 shadow-xs bg-stone-900 group">
                          <img src={card.image} alt={card.category} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />
                          <span className="absolute bottom-1.5 left-1.5 bg-[#01422e] text-white text-[8px] font-bold px-2 py-0.5 rounded">
                            {card.category} Preview
                          </span>
                        </div>
                      )}
                    </div>

                    {/* PDF Certificates Manager for this Category */}
                    <div className="mt-4 pt-4 border-t border-stone-200 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-extrabold text-[#01422e] uppercase tracking-wider flex items-center gap-1.5">
                          <FileText className="w-3.5 h-3.5 text-agri-gold-dark" />
                          <span>{card.category} PDF Certificates ({categoryCerts.length})</span>
                        </span>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          value={certTitleInputs[pIdx] || ''}
                          onChange={(e) => setCertTitleInputs((prev) => ({ ...prev, [pIdx]: e.target.value }))}
                          placeholder="Optional Certificate Name before uploading..."
                          className="flex-1 px-2.5 py-1.5 rounded-lg border border-gray-300 text-[11px] bg-white"
                        />
                        <label
                          className={`px-3 py-1.5 rounded-lg bg-[#01422e] hover:bg-[#025a3f] text-[#ecac10] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition shrink-0 ${
                            uploadingCategoryCertIdx === pIdx ? 'opacity-50 pointer-events-none' : ''
                          }`}
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>{uploadingCategoryCertIdx === pIdx ? 'Uploading PDF...' : '+ Upload PDF'}</span>
                          <input
                            type="file"
                            accept="application/pdf,.pdf"
                            multiple
                            onChange={(e) => handleUploadCategoryCertPdfs(pIdx, e)}
                            disabled={uploadingCategoryCertIdx === pIdx}
                            className="hidden"
                          />
                        </label>
                      </div>

                      <p className="text-[10px] text-amber-800 font-medium">
                        <strong>Note:</strong> PDF (.pdf) format only, max 25 MB each. Upload multiple PDFs per category.
                      </p>

                      {categoryCerts.length > 0 ? (
                        <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1 border border-stone-200 rounded-xl p-2 bg-white">
                          {categoryCerts.map((cert, cIdx) => (
                            <div
                              key={cert.id || `${pIdx}-${cIdx}`}
                              className="flex items-center gap-2 p-2 rounded-lg bg-[#fcfaf7] border border-[#dfcbba]/70 text-xs"
                            >
                              <span className="font-mono text-[10px] font-bold text-[#01422e] bg-white px-1.5 py-0.5 rounded border border-[#dfcbba] shrink-0">
                                #{cIdx + 1}
                              </span>
                              <input
                                type="text"
                                value={cert.title || ''}
                                onChange={(e) => {
                                  const nextVal = e.target.value;
                                  setProductJourneys((prev) =>
                                    prev.map((pj, idxPj) => {
                                      if (idxPj !== pIdx) return pj;
                                      const nextList = (pj.certificates || []).map((itemC, idxC) =>
                                        idxC === cIdx ? { ...itemC, title: nextVal } : itemC
                                      );
                                      return { ...pj, certificates: nextList };
                                    })
                                  );
                                }}
                                className="flex-1 min-w-0 px-2 py-1 rounded border border-gray-200 text-[11px] font-semibold bg-white"
                                placeholder="Certificate Title"
                              />
                              <a
                                href={cert.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-2 py-1 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10.5px] font-bold inline-flex items-center gap-1 shrink-0"
                                title="View Uploaded PDF"
                              >
                                <Eye className="w-3 h-3" />
                                <span>View</span>
                              </a>
                              <button
                                type="button"
                                onClick={() => handleDeleteCategoryCertPdf(pIdx, cIdx)}
                                className="p-1.5 rounded bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 cursor-pointer shrink-0 transition"
                                title="Delete Certificate"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="p-2.5 rounded-xl bg-white border border-dashed border-gray-300 text-[10.5px] text-gray-500 text-center">
                          No PDF certificates uploaded for {card.category} yet.
                        </div>
                      )}
                    </div>
                  </div>
                  );
                })}
              </div>
            </div>

            {/* SECTION 4: OUR FARM-TO-PLATE JOURNEY */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-agri-cream-dark shadow-xs space-y-4">
              <div className="pb-3 border-b border-gray-100 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-serif font-bold text-base text-[#01422e]">
                    Section 4: {farmJourneyHeader.title || 'Our Farm-to-Plate Journey'} ({journeySteps.length} Stages)
                  </h3>
                  <p className="text-xs text-gray-500">Edit the section heading/subtitle, verified label, and numbered journey milestone cards.</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleAddJourneyStep}
                    className="px-3.5 py-2 bg-[#01422e] hover:bg-[#025a3f] text-[#ecac10] rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Stage</span>
                  </button>
                  <span className="px-2.5 py-1 bg-emerald-50 text-emerald-800 text-[10px] font-bold rounded-lg border border-emerald-200">
                    Section 4 of 5
                  </span>
                </div>
              </div>

              {/* Editable Heading, Tag, Subtitle & Footer Badge */}
              <div className="p-4 rounded-2xl bg-[#fcfaf7] border border-[#dfcbba] space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">Section Tag / Badge Line</label>
                    <input
                      type="text"
                      value={farmJourneyHeader.tag || ''}
                      onChange={(e) => setFarmJourneyHeader({ ...farmJourneyHeader, tag: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs font-semibold bg-white"
                      placeholder="STEP-BY-STEP PROVENANCE"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">Section Main Heading</label>
                    <input
                      type="text"
                      value={farmJourneyHeader.title || ''}
                      onChange={(e) => setFarmJourneyHeader({ ...farmJourneyHeader, title: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs font-semibold bg-white"
                      placeholder="Our Farm-to-Plate Journey"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">Card Footer Assurance Label</label>
                    <input
                      type="text"
                      value={farmJourneyHeader.verifiedBadge || ''}
                      onChange={(e) => setFarmJourneyHeader({ ...farmJourneyHeader, verifiedBadge: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs font-semibold bg-white"
                      placeholder="Verified Standard"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">Section Subheading / Description</label>
                  <input
                    type="text"
                    value={farmJourneyHeader.subtitle || ''}
                    onChange={(e) => setFarmJourneyHeader({ ...farmJourneyHeader, subtitle: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs bg-white"
                    placeholder="Every grain, pulse, and jar of ghee follows an unbroken sacred 6-stage protocol of organic integrity."
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {journeySteps.map((stepItem, idx) => (
                  <div key={idx} className="p-4 bg-stone-50 rounded-2xl border border-stone-200 space-y-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={stepItem.step || `0${idx + 1}`}
                        onChange={(e) => {
                          const updated = [...journeySteps];
                          updated[idx] = { ...updated[idx], step: e.target.value };
                          setJourneySteps(updated);
                        }}
                        className="w-10 h-8 rounded-lg bg-[#01422e] text-[#ecac10] text-xs font-bold text-center border border-[#01422e] shrink-0"
                        title="Stage Number"
                      />
                      <input
                        type="text"
                        value={stepItem.title || ''}
                        onChange={(e) => {
                          const updated = [...journeySteps];
                          updated[idx] = { ...updated[idx], title: e.target.value };
                          setJourneySteps(updated);
                        }}
                        className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-gray-300 text-xs font-bold bg-white"
                        placeholder={`Stage 0${idx + 1} Title`}
                      />
                      {journeySteps.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleDeleteJourneyStep(idx)}
                          className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 transition cursor-pointer shrink-0"
                          title="Delete Stage"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <textarea
                      rows="2"
                      value={stepItem.description || ''}
                      onChange={(e) => {
                        const updated = [...journeySteps];
                        updated[idx] = { ...updated[idx], description: e.target.value };
                        setJourneySteps(updated);
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 text-[11px] leading-relaxed bg-white"
                      placeholder={`Stage 0${idx + 1} Description...`}
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* SECTION 5: OFFICIAL CERTIFICATIONS & NABL REPORTS */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-agri-cream-dark shadow-xs space-y-6">
              <div className="pb-3 border-b border-gray-100 flex items-center justify-between">
                <div>
                  <h3 className="font-serif font-bold text-base text-[#01422e] flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-emerald-600" />
                    <span>Section 5: {qualitySectionHeader.certTitle || 'Official Certifications & NABL Reports'}</span>
                  </h3>
                  <p className="text-xs text-gray-500">Edit the certifications section heading, subtitle, inspect hint, and manage / edit all accreditation certificates.</p>
                </div>
                <span className="px-2.5 py-1 bg-emerald-50 text-emerald-800 text-[10px] font-bold rounded-lg border border-emerald-200">
                  Section 5 of 5
                </span>
              </div>

              {/* Editable Heading, Tag & Subtitle for Official Certifications & NABL Reports */}
              <div className="p-4 rounded-2xl bg-[#fcfaf7] border border-[#dfcbba] space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">Top Badge Tag (Optional)</label>
                    <input
                      type="text"
                      value={qualitySectionHeader.certTag || ''}
                      onChange={(e) => setQualitySectionHeader({ ...qualitySectionHeader, certTag: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs font-semibold bg-white"
                      placeholder="GOVERNMENT & LAB VERIFIED"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">Certificates Showcase Heading</label>
                    <input
                      type="text"
                      value={qualitySectionHeader.certTitle || ''}
                      onChange={(e) => setQualitySectionHeader({ ...qualitySectionHeader, certTitle: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs font-semibold bg-white"
                      placeholder="Official Certifications & NABL Reports"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">Certificates Showcase Subheading</label>
                    <input
                      type="text"
                      value={qualitySectionHeader.certSubtitle || ''}
                      onChange={(e) => setQualitySectionHeader({ ...qualitySectionHeader, certSubtitle: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs bg-white"
                      placeholder="Verified National Accreditations & Chemical Test Certificates"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">Right-side Inspect Hint Label</label>
                    <input
                      type="text"
                      value={qualitySectionHeader.certHint || ''}
                      onChange={(e) => setQualitySectionHeader({ ...qualitySectionHeader, certHint: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs bg-white"
                      placeholder="Click any certificate to inspect full document"
                    />
                  </div>
                </div>
              </div>

              {/* Add Official Farm Certificate / Lab Report */}
              <div className="p-5 rounded-2xl bg-[#fcfaf7] border border-[#dfcbba] space-y-4">
                <span className="text-xs font-bold text-[#01422e] block">
                  Add Official Certificate / Lab Accreditation ({farmCertificates.length} Active Certificates):
                </span>
                
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">Certificate Title *</label>
                    <input
                      type="text"
                      value={newCertTitle}
                      onChange={(e) => setNewCertTitle(e.target.value)}
                      placeholder="e.g. Jaivik Bharat NPOP Organic Certificate"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs bg-white font-medium"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">Issuing Authority / Agency</label>
                    <input
                      type="text"
                      value={newCertIssuer}
                      onChange={(e) => setNewCertIssuer(e.target.value)}
                      placeholder="e.g. Ministry of Commerce & Industry"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs bg-white font-medium"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">Registration / License No.</label>
                    <input
                      type="text"
                      value={newCertNumber}
                      onChange={(e) => setNewCertNumber(e.target.value)}
                      placeholder="e.g. NPOP/NAB/0014/IND-2024"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs bg-white font-medium"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                  <div className="sm:col-span-7">
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">Purity Details &amp; Verification Description</label>
                    <input
                      type="text"
                      value={newCertDesc}
                      onChange={(e) => setNewCertDesc(e.target.value)}
                      placeholder="e.g. Certified 100% chemical-free organic farming practices without synthetic pesticides."
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs bg-white"
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">Certificate Document / Scan</label>
                    <input
                      type="text"
                      value={newCertImage}
                      onChange={(e) => setNewCertImage(e.target.value)}
                      placeholder="https://... or upload"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs bg-white"
                    />
                  </div>

                  <div className="sm:col-span-2 flex items-center gap-2">
                    <label className="flex-1 py-2 px-3 rounded-xl border border-dashed border-[#01422e] bg-white text-[#01422e] text-xs font-bold text-center cursor-pointer hover:bg-gray-50 transition truncate">
                      <span>{uploadingCert ? 'Uploading...' : '📁 Upload'}</span>
                      <input
                        type="file"
                        accept="image/*,.pdf"
                        onChange={handleUploadCertImage}
                        disabled={uploadingCert}
                        className="hidden"
                      />
                    </label>

                    <button
                      type="button"
                      onClick={handleAddCertificate}
                      className="py-2 px-4 bg-[#01422e] text-white rounded-xl text-xs font-bold hover:bg-[#025a3f] transition cursor-pointer flex items-center gap-1 shadow-xs"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add</span>
                    </button>
                  </div>
                </div>
                <p className="text-[10.5px] text-amber-800 font-medium">
                  <strong>Note:</strong> Recommended Scan/Image Size: <strong>1000 × 750 px</strong> (4:3 Landscape — auto-fits Mobile &amp; Desktop) or PDF document, max 5 MB.
                </p>

                {/* New Certificate Image Preview */}
                {newCertImage && (
                  <div className="mt-2.5 flex items-center gap-3 p-2 bg-white rounded-xl border border-gray-200 shadow-xs">
                    <div className="w-20 h-14 rounded-lg overflow-hidden border border-gray-300 shrink-0 bg-stone-100">
                      <img src={newCertImage} alt="Certificate Preview" className="w-full h-full object-cover" />
                    </div>
                    <span className="text-[11px] text-gray-700 font-bold">
                      Certificate document preview ready to add
                    </span>
                  </div>
                )}
              </div>

              {/* Editable Current Certificates Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                {farmCertificates.map((cert, idx) => (
                  <div
                    key={cert.id || idx}
                    className="relative bg-stone-50 rounded-2xl border border-[#dfcbba] p-4 shadow-xs space-y-3"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-24 aspect-[4/3] rounded-xl bg-stone-200 overflow-hidden border border-gray-300 shrink-0">
                        {cert.image ? (
                          <img src={cert.image} alt={cert.title} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-gray-400">
                            <ShieldCheck className="w-6 h-6 text-emerald-500" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <input
                            type="text"
                            value={cert.certNumber || ''}
                            onChange={(e) => {
                              const next = [...farmCertificates];
                              next[idx] = { ...next[idx], certNumber: e.target.value };
                              setFarmCertificates(next);
                            }}
                            placeholder="Registration / License No."
                            className="flex-1 px-2.5 py-1 rounded-lg border border-gray-300 text-[11px] font-bold bg-white"
                          />
                          <button
                            type="button"
                            onClick={() => handleRemoveCertificate(idx)}
                            className="p-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg border border-red-200 cursor-pointer transition shrink-0"
                            title="Remove Certificate"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <input
                          type="text"
                          value={cert.title || ''}
                          onChange={(e) => {
                            const next = [...farmCertificates];
                            next[idx] = { ...next[idx], title: e.target.value };
                            setFarmCertificates(next);
                          }}
                          placeholder="Certificate Title"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 text-xs font-bold bg-white"
                        />
                        <input
                          type="text"
                          value={cert.issuer || ''}
                          onChange={(e) => {
                            const next = [...farmCertificates];
                            next[idx] = { ...next[idx], issuer: e.target.value };
                            setFarmCertificates(next);
                          }}
                          placeholder="Issuing Authority"
                          className="w-full px-2.5 py-1 rounded-lg border border-gray-300 text-[11px] font-semibold bg-white text-emerald-800"
                        />
                      </div>
                    </div>

                    <textarea
                      rows="2"
                      value={cert.description || ''}
                      onChange={(e) => {
                        const next = [...farmCertificates];
                        next[idx] = { ...next[idx], description: e.target.value };
                        setFarmCertificates(next);
                      }}
                      placeholder="Verification description..."
                      className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 text-[11px] bg-white leading-relaxed"
                    />

                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={cert.image || ''}
                        onChange={(e) => {
                          const next = [...farmCertificates];
                          next[idx] = { ...next[idx], image: e.target.value };
                          setFarmCertificates(next);
                        }}
                        placeholder="Image / Document URL"
                        className="flex-1 px-2.5 py-1.5 rounded-lg border border-gray-300 text-[11px] bg-white"
                      />
                      <label className="px-2.5 py-1.5 bg-stone-200 hover:bg-stone-300 text-gray-700 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition shrink-0">
                        <Upload className="w-3 h-3" />
                        <span>Upload</span>
                        <input
                          type="file"
                          accept="image/*,.pdf"
                          className="hidden"
                          onChange={(e) => handleUploadGeneric(e.target.files?.[0], (url) => {
                            const next = [...farmCertificates];
                            next[idx] = { ...next[idx], image: url };
                            setFarmCertificates(next);
                          })}
                        />
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* SECTION 6: BOTTOM FARM VIDEO SHOWCASE */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-agri-cream-dark shadow-xs space-y-5">
              <div className="pb-3 border-b border-gray-100 flex items-center justify-between">
                <div>
                  <h3 className="font-serif font-bold text-base text-[#01422e] flex items-center gap-2">
                    <Video className="w-5 h-5 text-[#01422e]" />
                    <span>Section 6: {farmCloserLook.title || 'A Closer Look at Our Farms'} (Bottom Video Section)</span>
                  </h3>
                  <p className="text-xs text-gray-500">Upload any MP4/WebM video or paste a video link, customize headings, cover poster, and play labels.</p>
                </div>
                <span className="px-2.5 py-1 bg-emerald-50 text-emerald-800 text-[10px] font-bold rounded-lg border border-emerald-200">
                  Bottom Video Section
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Tag / Badge Line</label>
                  <input
                    type="text"
                    value={farmCloserLook.tag || ''}
                    onChange={(e) => setFarmCloserLook({ ...farmCloserLook, tag: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                    placeholder="AGRIVEDAM FARM CINEMA"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Section Title</label>
                  <input
                    type="text"
                    value={farmCloserLook.title || ''}
                    onChange={(e) => setFarmCloserLook({ ...farmCloserLook, title: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                    placeholder="A Closer Look at Our Farms"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Subtitle</label>
                  <input
                    type="text"
                    value={farmCloserLook.subtitle || ''}
                    onChange={(e) => setFarmCloserLook({ ...farmCloserLook, subtitle: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs"
                    placeholder="Experience the daily rhythm of our organic Gaushalas..."
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Play Overlay Title</label>
                  <input
                    type="text"
                    value={farmCloserLook.playLabel || ''}
                    onChange={(e) => setFarmCloserLook({ ...farmCloserLook, playLabel: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                    placeholder="PLAY DOCUMENTARY FILM"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Play Overlay Subtext</label>
                  <input
                    type="text"
                    value={farmCloserLook.playSubtext || ''}
                    onChange={(e) => setFarmCloserLook({ ...farmCloserLook, playSubtext: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs"
                    placeholder="Experience the daily rhythm of our Gaushalas & harvest fields"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 p-4 rounded-2xl bg-[#fcfaf7] border border-[#dfcbba]">
                {/* Video Upload / URL + Live Playable Preview */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-[#01422e]">Upload Any Video / Stream URL (MP4 / WebM)</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={farmCloserLook.videoUrl || ''}
                      onChange={(e) => setFarmCloserLook({ ...farmCloserLook, videoUrl: e.target.value })}
                      className="flex-1 px-3.5 py-2 rounded-xl border border-gray-300 text-xs bg-white"
                      placeholder="https://... (.mp4 or .webm)"
                    />
                    <label className="px-3.5 py-2 bg-[#01422e] hover:bg-[#025a3f] text-[#ecac10] rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition shrink-0">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Video</span>
                      <input
                        type="file"
                        accept="video/mp4,video/webm,.mp4,.webm"
                        className="hidden"
                        onChange={(e) => handleUploadGeneric(e.target.files?.[0], (url) => setFarmCloserLook({ ...farmCloserLook, videoUrl: url }))}
                      />
                    </label>
                  </div>
                  <p className="text-[10.5px] text-amber-800 font-medium">
                    <strong>Note:</strong> Recommended Video: <strong>1280 × 720 px</strong> or <strong>1920 × 1080 px</strong> (16:9 Landscape), MP4 / WebM, max 60 MB.
                  </p>

                  {farmCloserLook.videoUrl && (
                    <div className="mt-3 space-y-1">
                      <div className="text-[10px] font-bold text-gray-500 uppercase tracking-wider flex items-center gap-1">
                        <Video className="w-3 h-3 text-[#01422e]" />
                        <span>Live Video Player Output Preview</span>
                      </div>
                      <div className="relative rounded-2xl overflow-hidden border-2 border-gray-300 bg-black aspect-video shadow-md">
                        <video
                          src={farmCloserLook.videoUrl}
                          poster={farmCloserLook.coverImage || undefined}
                          controls
                          className="w-full h-full object-cover"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Video Cover Poster Image & Preview */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-[#01422e]">Video Cover Poster Image</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={farmCloserLook.coverImage || ''}
                      onChange={(e) => setFarmCloserLook({ ...farmCloserLook, coverImage: e.target.value })}
                      className="flex-1 px-3.5 py-2 rounded-xl border border-gray-300 text-xs bg-white"
                      placeholder="Cover Image URL"
                    />
                    <label className="px-3 py-2 bg-stone-200 hover:bg-stone-300 text-gray-700 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer transition shrink-0">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleUploadGeneric(e.target.files?.[0], (url) => setFarmCloserLook({ ...farmCloserLook, coverImage: url }))}
                      />
                    </label>
                  </div>
                  <p className="text-[10.5px] text-amber-800 font-medium">
                    <strong>Note:</strong> Cover Image: <strong>1200 × 675 px</strong> (16:9 Landscape), JPG/PNG/WebP, max 5 MB.
                  </p>

                  {farmCloserLook.coverImage && (
                    <div className="mt-3 space-y-1">
                      <div className="text-[10px] font-bold text-gray-500 uppercase tracking-wider flex items-center gap-1">
                        <ImageIcon className="w-3 h-3 text-[#01422e]" />
                        <span>Video Cover Poster Output Preview</span>
                      </div>
                      <div className="relative aspect-video max-w-xs rounded-2xl overflow-hidden border border-gray-300 shadow-md bg-stone-900 group">
                        <img src={farmCloserLook.coverImage} alt="Video Cover Preview" className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />
                        <span className="absolute bottom-1.5 left-1.5 bg-[#01422e] text-white text-[8px] font-bold px-2 py-0.5 rounded">
                          Cover Poster Preview
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

          </div>
        )}

        {/* =========================================================
            TAB 3: FARM OVERVIEW (HOME PAGE SECTION)
            ========================================================= */}
        {activeTab === 'home_farm_overview' && (
          <div className="space-y-6 animate-fade-in">
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-start gap-3">
              <Sparkles className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
              <div className="text-xs text-emerald-900 leading-relaxed">
                <span className="font-bold">Farm Overview (Home Page):</span> Edit the &ldquo;Pure Soil &amp; Native Wisdom / Know Your Farms &amp; Vedic Roots&rdquo; banner section shown directly on the Website Home Page, including its badge, heading, story paragraph, buttons, and right-side visual image. Click <strong>Publish</strong> above to push changes live.
              </div>
            </div>

            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-agri-cream-dark shadow-xs space-y-5">
              <div className="pb-3 border-b border-gray-100 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-serif font-bold text-base text-[#01422e]">
                    Home Page — Farm Overview Content &amp; Image
                  </h3>
                  <p className="text-xs text-gray-500">
                    Controls the green heritage farm card on the Home Page (`/`).
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Badge / Tag Line</label>
                  <input
                    type="text"
                    value={homeFarmOverview.tag || ''}
                    onChange={(e) => setHomeFarmOverview((p) => ({ ...p, tag: e.target.value }))}
                    placeholder="Pure Soil & Native Wisdom"
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Main Section Heading</label>
                  <input
                    type="text"
                    value={homeFarmOverview.title || ''}
                    onChange={(e) => setHomeFarmOverview((p) => ({ ...p, title: e.target.value }))}
                    placeholder="Know Your Farms & Vedic Roots"
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Overview Description / Story</label>
                <textarea
                  rows="3"
                  value={homeFarmOverview.subtitle || ''}
                  onChange={(e) => setHomeFarmOverview((p) => ({ ...p, subtitle: e.target.value }))}
                  placeholder="Step inside our Gaushalas and traditional milling grounds..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs leading-relaxed"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Primary Button Text</label>
                  <input
                    type="text"
                    value={homeFarmOverview.primaryBtnText || ''}
                    onChange={(e) => setHomeFarmOverview((p) => ({ ...p, primaryBtnText: e.target.value }))}
                    placeholder="Explore Farm Life & Process"
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Primary Button Link</label>
                  <input
                    type="text"
                    value={homeFarmOverview.primaryBtnLink || ''}
                    onChange={(e) => setHomeFarmOverview((p) => ({ ...p, primaryBtnLink: e.target.value }))}
                    placeholder="/farm-life"
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Secondary Button Text</label>
                  <input
                    type="text"
                    value={homeFarmOverview.secondaryBtnText || ''}
                    onChange={(e) => setHomeFarmOverview((p) => ({ ...p, secondaryBtnText: e.target.value }))}
                    placeholder="Our Story"
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Secondary Button Link</label>
                  <input
                    type="text"
                    value={homeFarmOverview.secondaryBtnLink || ''}
                    onChange={(e) => setHomeFarmOverview((p) => ({ ...p, secondaryBtnLink: e.target.value }))}
                    placeholder="/about"
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-gray-100 space-y-2.5">
                <label className="block text-xs font-bold text-gray-700">Section Right-Side Image (URL or Upload)</label>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={homeFarmOverview.imageUrl || ''}
                    onChange={(e) => setHomeFarmOverview((p) => ({ ...p, imageUrl: e.target.value }))}
                    placeholder="/logo.png or https://..."
                    className="flex-1 min-w-[200px] px-3.5 py-2 rounded-xl border border-gray-300 text-xs"
                  />
                  <label className="px-4 py-2 bg-[#01422e] hover:bg-[#025a3f] text-agri-gold rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Image</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleUploadGeneric(e.target.files?.[0], (url) => setHomeFarmOverview((p) => ({ ...p, imageUrl: url })))}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => setHomeFarmOverview((p) => ({ ...p, imageUrl: '/logo.png' }))}
                    className="px-3 py-2 bg-stone-100 hover:bg-stone-200 text-gray-700 rounded-xl text-xs font-semibold cursor-pointer transition"
                  >
                    Reset Default
                  </button>
                </div>
                <p className="text-[10.5px] text-amber-800 font-medium">
                  <strong>Note:</strong> Recommended Farm Overview Image Size: <strong>1000 × 750 px</strong> (4:3 Landscape — auto-adjusts on Mobile stacked &amp; Desktop split views; keep subject centered), JPG / PNG / WebP, max 5 MB.
                </p>

                {homeFarmOverview.imageUrl && (
                  <div className="mt-2 bg-gradient-to-br from-[#01422e] to-[#032d20] rounded-2xl p-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-center text-white border border-[#dfcbba]">
                    <div className="md:col-span-7 space-y-2">
                      <span className="inline-block text-[10px] font-bold text-agri-gold uppercase tracking-widest bg-white/10 px-3 py-1 rounded-full">
                        {homeFarmOverview.tag || 'Pure Soil & Native Wisdom'}
                      </span>
                      <h4 className="font-serif text-lg sm:text-xl font-bold leading-snug">
                        {homeFarmOverview.title || 'Know Your Farms & Vedic Roots'}
                      </h4>
                      <p className="text-[11px] text-gray-200 leading-relaxed line-clamp-3">
                        {homeFarmOverview.subtitle}
                      </p>
                    </div>
                    <div className="md:col-span-5 relative h-40 rounded-xl overflow-hidden bg-black/25 border border-white/15">
                      <img
                        src={homeFarmOverview.imageUrl}
                        alt={homeFarmOverview.title || 'Farm Overview Preview'}
                        className={`w-full h-full ${homeFarmOverview.imageUrl === '/logo.png' ? 'object-contain p-4' : 'object-cover'}`}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Interactive About Us Live Preview Modal (Desktop/Mobile + Light/Dark Theme) */}
        {previewOpen && (
          <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
            <div className="bg-white rounded-3xl max-w-5xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl border border-[#dfcbba]">
              <div className="bg-[#01422e] text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-serif font-bold text-base">About Us Interactive Preview</h3>
                  <p className="text-[11px] text-white/80">Preview draft &amp; section ordering across Desktop/Mobile and Light/Dark themes</p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="inline-flex rounded-xl bg-white/10 p-1 text-xs">
                    <button
                      type="button"
                      onClick={() => setPreviewDevice('desktop')}
                      className={`px-2.5 py-1 rounded-lg flex items-center gap-1 cursor-pointer ${previewDevice === 'desktop' ? 'bg-agri-gold text-[#01422e] font-bold' : 'text-white'}`}
                    >
                      <Monitor className="w-3.5 h-3.5" />
                      <span>Desktop</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewDevice('mobile')}
                      className={`px-2.5 py-1 rounded-lg flex items-center gap-1 cursor-pointer ${previewDevice === 'mobile' ? 'bg-agri-gold text-[#01422e] font-bold' : 'text-white'}`}
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      <span>Mobile</span>
                    </button>
                  </div>
                  <div className="inline-flex rounded-xl bg-white/10 p-1 text-xs">
                    <button
                      type="button"
                      onClick={() => setPreviewTheme('light')}
                      className={`px-2.5 py-1 rounded-lg flex items-center gap-1 cursor-pointer ${previewTheme === 'light' ? 'bg-white text-[#01422e] font-bold' : 'text-white'}`}
                    >
                      <Sun className="w-3.5 h-3.5" />
                      <span>Light</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewTheme('dark')}
                      className={`px-2.5 py-1 rounded-lg flex items-center gap-1 cursor-pointer ${previewTheme === 'dark' ? 'bg-gray-900 text-agri-gold font-bold' : 'text-white'}`}
                    >
                      <Moon className="w-3.5 h-3.5" />
                      <span>Dark</span>
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPreviewOpen(false)}
                    className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-stone-200 flex justify-center">
                <div
                  className={`transition-all rounded-2xl border shadow-xl overflow-hidden ${
                    previewDevice === 'mobile' ? 'w-[375px] max-w-full' : 'w-full'
                  } ${
                    previewTheme === 'dark'
                      ? 'bg-[#0b130f] text-stone-100 border-emerald-950'
                      : 'bg-[#fcfbf9] text-gray-900 border-[#dfcbba]'
                  }`}
                >
                  <div className="p-5 sm:p-8 space-y-6">
                    {aboutSections.filter((s) => s.visible !== false).map((sec, sIdx) => {
                      const crop = sec.cropConfig || { aspect: '16:9', objectPosition: 'center', zoom: 1 };
                      const aspectCls = crop.aspect === '1:1' ? 'aspect-square' : crop.aspect === '4:3' ? 'aspect-[4/3]' : 'aspect-video';
                      return (
                        <div
                          key={sec.id || sIdx}
                          className={`rounded-2xl p-5 border space-y-3 ${
                            previewTheme === 'dark'
                              ? 'bg-[#121d17] border-emerald-900'
                              : 'bg-white border-[#dfcbba]'
                          }`}
                        >
                          {sec.subtitle && (
                            <span className="inline-block text-[10px] font-bold uppercase tracking-widest px-3 py-0.5 rounded-full bg-agri-gold/25 text-agri-gold-dark">
                              {sec.subtitle}
                            </span>
                          )}
                          {sec.heading && (
                            <h4 className={`font-serif font-bold text-lg sm:text-2xl ${previewTheme === 'dark' ? 'text-emerald-300' : 'text-[#01422e]'}`}>
                              {sec.heading}
                            </h4>
                          )}
                          {sec.imageUrl && (
                            <div className={`w-full ${aspectCls} rounded-xl overflow-hidden border border-black/10`}>
                              <img
                                src={sec.imageUrl}
                                alt={sec.imageAlt || sec.heading || ''}
                                style={{
                                  objectPosition: crop.objectPosition || 'center',
                                  transform: `scale(${Number(crop.zoom || 1)})`,
                                }}
                                className="w-full h-full object-cover"
                              />
                            </div>
                          )}
                          {sec.body && (
                            <p className={`text-xs sm:text-sm leading-relaxed ${previewTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                              {sec.body}
                            </p>
                          )}
                          {sec.buttonLabel && (
                            <span className="inline-block px-4 py-2 rounded-xl bg-[#01422e] text-agri-gold text-xs font-bold">
                              {sec.buttonLabel} →
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
