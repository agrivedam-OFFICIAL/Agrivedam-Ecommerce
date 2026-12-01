"use client";

import React, { useState, useEffect } from 'react';
import AdminHeader from '../../../components/AdminHeader';
import FeedbackBanner from '../../../components/FeedbackBanner';
import { api } from '../../../lib/api';
import {
  Info,
  Upload,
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
  Award
} from 'lucide-react';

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
  const [activeTab, setActiveTab] = useState('about_us');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [feedback, setFeedback] = useState({ text: '', type: '' });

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

  // Official Farm Certificates State (Displayed under Section 6 Quality & Transparency)
  const [farmCertificates, setFarmCertificates] = useState(DEFAULT_FARM_CERTIFICATES);
  const [newCertTitle, setNewCertTitle] = useState('');
  const [newCertIssuer, setNewCertIssuer] = useState('');
  const [newCertNumber, setNewCertNumber] = useState('');
  const [newCertDesc, setNewCertDesc] = useState('');
  const [newCertImage, setNewCertImage] = useState('');
  const [uploadingCert, setUploadingCert] = useState(false);

  // Tab 2: Know Your Farms State (PDF Design Specification)
  const [kyfHero, setKyfHero] = useState({
    tag: 'FROM OUR FARMS TO YOUR PLATE',
    title: 'Know Your Farms',
    subtitle: 'Discover the journey behind your everyday food.',
    ctaText: 'Explore our journey',
    ctaLink: '#journey',
    image: 'https://images.unsplash.com/photo-1500595046743-cd271d694d30?auto=format&fit=crop&w=1600&q=80'
  });

  const [rootsResp, setRootsResp] = useState({
    tag: 'WHERE GOODNESS BEGINS',
    title: 'Where Goodness Begins',
    heading: 'Our Roots, Our Responsibility',
    text: 'At Agrivedam, our farms are not commercial factories — they are sacred living sanctuaries. We partner exclusively with certified organic generational farmers who treat the soil as mother earth. From ethical Ahimsa cow care where calves drink their fill first, to heritage seed preservation and chemical-free hand harvesting, every grain and drop of ghee carries pure life energy.',
    image: 'https://images.unsplash.com/photo-1595974482597-4b8da8879bc5?auto=format&fit=crop&w=1000&q=80'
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
    title: 'Meet the People Behind Your Food',
    heading: 'Guardians of Natural Wisdom',
    description: 'Behind every harvest is a dedicated farming family preserving sustainable natural agriculture across Rajasthan, Gujarat, and Madhya Pradesh.',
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

  const [productJourneys, setProductJourneys] = useState([
    {
      category: 'Atta',
      title: 'Grain selection, milling and packing.',
      image: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=800&q=80',
      details: 'Heritage Sharbati and Khapli wheat grains are solar-dried, triple-sieved, and milled on slow emery stones below 35°C to preserve vital bran and wheat germ.'
    },
    {
      category: 'Ghee',
      title: 'Milk sourcing and preparation process.',
      image: 'https://images.unsplash.com/photo-1628088062854-d1870b4553da?auto=format&fit=crop&w=800&q=80',
      details: 'Pure A2 milk is boiled over cow-dung embers, cultured into curd in clay handis, and churned bi-directionally with wooden bilonas at dawn.'
    },
    {
      category: 'Oils',
      title: 'Seed sourcing and extraction process.',
      image: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=800&q=80',
      details: 'Certified organic mustard, groundnut, and sesame seeds are slowly crushed in traditional wooden kohlus (lakdi ghani) without friction heat.'
    },
    {
      category: 'Pulses & Spices',
      title: 'Cleaning, sorting and preparation.',
      image: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=800&q=80',
      details: 'Native lentils and sun-dried spices are graded by hand, unpolished, and stone pounded in gentle mortar cycles to retain natural essential oils.'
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
    heading: 'Good Food Starts at the Source.',
    buttonText: 'Explore Our Products',
    buttonUrl: '/products'
  });

  const loadContent = async () => {
    try {
      setLoading(true);
      const res = await api.getAboutContent();
      if (res.success && res.content) {
        const c = res.content;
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

        // Official Certificates
        if (Array.isArray(c.farmCertificates) && c.farmCertificates.length > 0) {
          setFarmCertificates(c.farmCertificates);
        }

        // Know Your Farms fields
        if (c.knowYourFarmsHero) setKyfHero(prev => ({ ...prev, ...c.knowYourFarmsHero }));
        if (c.rootsAndResponsibility) setRootsResp(prev => ({ ...prev, ...c.rootsAndResponsibility }));
        if (Array.isArray(c.farmToPlateJourney) && c.farmToPlateJourney.length === 6) setJourneySteps(c.farmToPlateJourney);
        if (c.farmersStories) setFarmersStories(prev => ({ ...prev, ...c.farmersStories }));
        if (Array.isArray(c.productJourneys) && c.productJourneys.length > 0) setProductJourneys(c.productJourneys);
        if (Array.isArray(c.qualityTransparency) && c.qualityTransparency.length > 0) setQualityTransparency(c.qualityTransparency);
        if (c.farmCloserLook) setFarmCloserLook(prev => ({ ...prev, ...c.farmCloserLook }));
        if (c.farmConversion) setFarmConversion(prev => ({ ...prev, ...c.farmConversion }));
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

  // Save All Changes to MongoDB / Storage
  const handleSaveAll = async (e) => {
    if (e) e.preventDefault();
    try {
      setSaving(true);
      setFeedback({ text: '', type: '' });

      const valuesArray = aboutValuesText.split(',').map(s => s.trim()).filter(Boolean);

      const payload = {
        aboutTag: aboutTag.trim(),
        aboutTitle: aboutTitle.trim(),
        aboutSubtitle: aboutSubtitle.trim(),
        aboutStory: aboutStory.trim(),
        aboutValues: valuesArray,
        aboutGallery,

        farmCertificates,

        // Know Your Farms (PDF Design Specification)
        knowYourFarmsHero: kyfHero,
        rootsAndResponsibility: rootsResp,
        farmToPlateJourney: journeySteps,
        farmersStories: farmersStories,
        productJourneys: productJourneys,
        qualityTransparency: qualityTransparency,
        farmCloserLook: farmCloserLook,
        farmConversion: farmConversion
      };

      const res = await api.updateAboutContent(payload);
      if (res.success) {
        setFeedback({ text: 'About Us & Know Your Farms content updated successfully!', type: 'success' });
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

  return (
    <div className="min-h-screen bg-[#fcfbf9] pb-24 font-sans">
      <AdminHeader
        title="About Us &amp; Know Your Farms Editor"
        subtitle="Manage the 2 customer-facing pages: About Us (/about) and Know Your Farms (/know-your-farms). All headings, steps, images, and videos are fully editable with live output previews."
      />

      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        
        {/* Top Feedback Banner */}
        <FeedbackBanner
          message={feedback.text}
          type={feedback.type}
          onClose={() => setFeedback({ text: '', type: '' })}
        />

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

            <a
              href={activeTab === 'about_us' ? '/about' : '/know-your-farms'}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] font-bold text-[#01422e] hover:underline flex items-center gap-1 px-3 py-2"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>View Live Page ↗</span>
            </a>
          </div>

          <button
            type="button"
            onClick={handleSaveAll}
            disabled={saving}
            className="px-6 py-2.5 bg-agri-gold hover:bg-agri-gold-dark text-[#01422e] text-xs font-bold rounded-xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Save All Changes</span>
          </button>
        </div>

        {/* =========================================================
            TAB 1: ABOUT US (COMPANY STORY & PHOTO GALLERY)
            ========================================================= */}
        {activeTab === 'about_us' && (
          <div className="space-y-6 animate-fade-in">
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
                <span className="font-bold">Know Your Farms Master Content Control:</span> Every section of the &ldquo;Know Your Farms&rdquo; page (/know-your-farms) specified in the PDF is fully dynamic and editable here. Live output previews are provided for all uploaded images and video files. Click &ldquo;Save All Changes&rdquo; above to persist updates directly to the database.
              </div>
            </div>

            {/* SECTION 1: HERO */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-agri-cream-dark shadow-xs space-y-4">
              <div className="pb-3 border-b border-gray-100 flex items-center justify-between">
                <div>
                  <h3 className="font-serif font-bold text-base text-[#01422e]">
                    Section 1: Hero Banner
                  </h3>
                  <p className="text-xs text-gray-500">From our farms to your plate hero section with background, headline, and CTA.</p>
                </div>
                <span className="px-2.5 py-1 bg-amber-50 text-amber-800 text-[10px] font-bold rounded-lg border border-amber-200">
                  PDF Page 1 &amp; 3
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">CTA Button Text</label>
                  <input
                    type="text"
                    value={kyfHero.ctaText || ''}
                    onChange={(e) => setKyfHero({ ...kyfHero, ctaText: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs"
                    placeholder="Explore our journey"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">CTA Link Target</label>
                  <input
                    type="text"
                    value={kyfHero.ctaLink || ''}
                    onChange={(e) => setKyfHero({ ...kyfHero, ctaLink: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs"
                    placeholder="#journey or /products"
                  />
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

            {/* SECTION 2: WHERE GOODNESS BEGINS (ROOTS & RESPONSIBILITY) */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-agri-cream-dark shadow-xs space-y-4">
              <div className="pb-3 border-b border-gray-100 flex items-center justify-between">
                <div>
                  <h3 className="font-serif font-bold text-base text-[#01422e]">
                    Section 2: Where Goodness Begins
                  </h3>
                  <p className="text-xs text-gray-500">Our roots and responsibility narrative paired with photography.</p>
                </div>
                <span className="px-2.5 py-1 bg-amber-50 text-amber-800 text-[10px] font-bold rounded-lg border border-amber-200">
                  PDF Page 1 &amp; 3
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Tag</label>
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
                  <label className="block text-xs font-bold text-gray-700 mb-1">Heading</label>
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
                  rows="4"
                  value={rootsResp.text || ''}
                  onChange={(e) => setRootsResp({ ...rootsResp, text: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs leading-relaxed"
                  placeholder="Detail the philosophy and care practiced on the farms..."
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Section Photo</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={rootsResp.image || ''}
                    onChange={(e) => setRootsResp({ ...rootsResp, image: e.target.value })}
                    className="flex-1 px-3.5 py-2 rounded-xl border border-gray-300 text-xs"
                    placeholder="Photo URL"
                  />
                  <label className="px-3.5 py-2 bg-stone-100 hover:bg-stone-200 text-gray-700 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition">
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
                
                {/* Roots Photo Output Preview */}
                {rootsResp.image && (
                  <div className="mt-3 relative aspect-[4/3] max-w-xs rounded-2xl overflow-hidden border border-gray-300 shadow-md bg-stone-900 group">
                    <img src={rootsResp.image} alt="Roots Output Preview" className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent pointer-events-none" />
                    <span className="absolute bottom-2 left-2 bg-[#01422e] text-white text-[9px] font-bold px-2 py-0.5 rounded shadow-xs">
                      Photo Live Output Preview
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* SECTION 3: 6 FARM-TO-PLATE JOURNEY STEPS */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-agri-cream-dark shadow-xs space-y-4">
              <div className="pb-3 border-b border-gray-100 flex items-center justify-between">
                <div>
                  <h3 className="font-serif font-bold text-base text-[#01422e]">
                    Section 3: Our Farm-to-Plate Journey (6 Steps)
                  </h3>
                  <p className="text-xs text-gray-500">6 numbered milestone cards representing the journey from farm selection to delivery.</p>
                </div>
                <span className="px-2.5 py-1 bg-amber-50 text-amber-800 text-[10px] font-bold rounded-lg border border-amber-200">
                  PDF Page 1 &amp; 3
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {journeySteps.map((stepItem, idx) => (
                  <div key={idx} className="p-4 bg-stone-50 rounded-2xl border border-stone-200 space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="w-7 h-7 rounded-full bg-[#01422e] text-[#ecac10] text-xs font-bold flex items-center justify-center">
                        {stepItem.step || `0${idx + 1}`}
                      </span>
                      <input
                        type="text"
                        value={stepItem.title || ''}
                        onChange={(e) => {
                          const updated = [...journeySteps];
                          updated[idx] = { ...updated[idx], title: e.target.value };
                          setJourneySteps(updated);
                        }}
                        className="flex-1 px-2.5 py-1.5 rounded-lg border border-gray-300 text-xs font-bold"
                        placeholder={`Step 0${idx + 1} Title`}
                      />
                    </div>
                    <textarea
                      rows="2"
                      value={stepItem.description || ''}
                      onChange={(e) => {
                        const updated = [...journeySteps];
                        updated[idx] = { ...updated[idx], description: e.target.value };
                        setJourneySteps(updated);
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 text-[11px] leading-relaxed"
                      placeholder={`Step 0${idx + 1} Description...`}
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* SECTION 4: MEET THE PEOPLE BEHIND YOUR FOOD */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-agri-cream-dark shadow-xs space-y-4">
              <div className="pb-3 border-b border-gray-100 flex items-center justify-between">
                <div>
                  <h3 className="font-serif font-bold text-base text-[#01422e]">
                    Section 4: Meet the People Behind Your Food
                  </h3>
                  <p className="text-xs text-gray-500">Real farmer stories, locations, and roles bringing wholesome food to customers.</p>
                </div>
                <span className="px-2.5 py-1 bg-amber-50 text-amber-800 text-[10px] font-bold rounded-lg border border-amber-200">
                  PDF Page 1 &amp; 3
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Section Title</label>
                  <input
                    type="text"
                    value={farmersStories.title || ''}
                    onChange={(e) => setFarmersStories({ ...farmersStories, title: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                    placeholder="Meet the People Behind Your Food"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Heading</label>
                  <input
                    type="text"
                    value={farmersStories.heading || ''}
                    onChange={(e) => setFarmersStories({ ...farmersStories, heading: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                    placeholder="Guardians of Natural Wisdom"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Section Description</label>
                <textarea
                  rows="2"
                  value={farmersStories.description || ''}
                  onChange={(e) => setFarmersStories({ ...farmersStories, description: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs"
                  placeholder="Behind every harvest is a dedicated farming family..."
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Farmer / Team Photography</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={farmersStories.image || ''}
                    onChange={(e) => setFarmersStories({ ...farmersStories, image: e.target.value })}
                    className="flex-1 px-3.5 py-2 rounded-xl border border-gray-300 text-xs"
                    placeholder="Photo URL"
                  />
                  <label className="px-3.5 py-2 bg-stone-100 hover:bg-stone-200 text-gray-700 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleUploadGeneric(e.target.files?.[0], (url) => setFarmersStories({ ...farmersStories, image: url }))}
                    />
                  </label>
                </div>

                {/* Farmer Photo Output Preview */}
                {farmersStories.image && (
                  <div className="mt-3 relative aspect-[4/3] max-w-xs rounded-2xl overflow-hidden border border-gray-300 shadow-md bg-stone-900 group">
                    <img src={farmersStories.image} alt="Farmer Output Preview" className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent pointer-events-none" />
                    <span className="absolute bottom-2 left-2 bg-[#01422e] text-white text-[9px] font-bold px-2 py-0.5 rounded shadow-xs">
                      Farmer Photo Output Preview
                    </span>
                  </div>
                )}
              </div>

              {/* Farmer Profile Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                {(farmersStories.farmers || []).map((farmer, fIdx) => (
                  <div key={fIdx} className="p-4 bg-emerald-50/50 rounded-2xl border border-emerald-100 space-y-2">
                    <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider">
                      Farmer Story #{fIdx + 1}
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={farmer.name || ''}
                        onChange={(e) => {
                          const updated = [...(farmersStories.farmers || [])];
                          updated[fIdx] = { ...updated[fIdx], name: e.target.value };
                          setFarmersStories({ ...farmersStories, farmers: updated });
                        }}
                        className="px-2.5 py-1.5 rounded-lg border border-gray-300 text-xs font-bold"
                        placeholder="Farmer Name"
                      />
                      <input
                        type="text"
                        value={farmer.location || ''}
                        onChange={(e) => {
                          const updated = [...(farmersStories.farmers || [])];
                          updated[fIdx] = { ...updated[fIdx], location: e.target.value };
                          setFarmersStories({ ...farmersStories, farmers: updated });
                        }}
                        className="px-2.5 py-1.5 rounded-lg border border-gray-300 text-xs"
                        placeholder="Location"
                      />
                    </div>
                    <input
                      type="text"
                      value={farmer.role || ''}
                      onChange={(e) => {
                        const updated = [...(farmersStories.farmers || [])];
                        updated[fIdx] = { ...updated[fIdx], role: e.target.value };
                        setFarmersStories({ ...farmersStories, farmers: updated });
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 text-xs font-semibold text-emerald-800"
                      placeholder="Farming Role"
                    />
                    <textarea
                      rows="2"
                      value={farmer.story || ''}
                      onChange={(e) => {
                        const updated = [...(farmersStories.farmers || [])];
                        updated[fIdx] = { ...updated[fIdx], story: e.target.value };
                        setFarmersStories({ ...farmersStories, farmers: updated });
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 text-[11px] leading-relaxed"
                      placeholder="Farmer story and personal dedication..."
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* SECTION 5: HOW YOUR FOOD IS MADE (4 PRODUCT PROCESS CARDS) */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-agri-cream-dark shadow-xs space-y-4">
              <div className="pb-3 border-b border-gray-100 flex items-center justify-between">
                <div>
                  <h3 className="font-serif font-bold text-base text-[#01422e]">
                    Section 5: How Your Food Is Made (4 Category Cards)
                  </h3>
                  <p className="text-xs text-gray-500">2x2 grid representing Atta, Ghee, Oils, and Pulses &amp; Spices processing with image previews.</p>
                </div>
                <span className="px-2.5 py-1 bg-amber-50 text-amber-800 text-[10px] font-bold rounded-lg border border-amber-200">
                  PDF Page 2 &amp; 3
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {productJourneys.map((card, pIdx) => (
                  <div key={pIdx} className="p-5 bg-stone-50 rounded-2xl border border-stone-200 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-1 bg-[#01422e] text-white text-[10px] font-bold rounded-lg">
                        {card.category}
                      </span>
                    </div>

                    <input
                      type="text"
                      value={card.title || ''}
                      onChange={(e) => {
                        const updated = [...productJourneys];
                        updated[pIdx] = { ...updated[pIdx], title: e.target.value };
                        setProductJourneys(updated);
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 text-xs font-bold"
                      placeholder="Card Title (e.g. Grain selection, milling and packing.)"
                    />

                    <textarea
                      rows="2"
                      value={card.details || ''}
                      onChange={(e) => {
                        const updated = [...productJourneys];
                        updated[pIdx] = { ...updated[pIdx], details: e.target.value };
                        setProductJourneys(updated);
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 text-[11px] leading-relaxed"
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
                        className="flex-1 px-2.5 py-1.5 rounded-lg border border-gray-300 text-[11px]"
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

                    {/* Card Output Image Preview */}
                    {card.image && (
                      <div className="mt-2.5 relative aspect-video max-w-xs rounded-xl overflow-hidden border border-gray-300 shadow-xs bg-stone-900 group">
                        <img src={card.image} alt={card.category} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />
                        <span className="absolute bottom-1.5 left-1.5 bg-[#01422e] text-white text-[8px] font-bold px-2 py-0.5 rounded">
                          {card.category} Output Preview
                        </span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* SECTION 6: QUALITY & TRANSPARENCY (3 PILLARS & OFFICIAL CERTIFICATES) */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-agri-cream-dark shadow-xs space-y-6">
              <div className="pb-3 border-b border-gray-100 flex items-center justify-between">
                <div>
                  <h3 className="font-serif font-bold text-base text-[#01422e] flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-emerald-600" />
                    <span>Section 6: Quality, Transparency &amp; Official Certifications</span>
                  </h3>
                  <p className="text-xs text-gray-500">Ingredient sourcing, Quality checks, Responsible packaging, and verified government accreditation licenses.</p>
                </div>
                <span className="px-2.5 py-1 bg-amber-50 text-amber-800 text-[10px] font-bold rounded-lg border border-amber-200">
                  PDF Page 2 &amp; 3
                </span>
              </div>

              {/* 3 Pillars Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {qualityTransparency.map((pillar, qIdx) => (
                  <div key={qIdx} className="p-4 bg-stone-50 rounded-2xl border border-stone-200 space-y-2">
                    <span className="text-[10px] font-bold text-agri-gold uppercase tracking-wider">
                      Pillar 0{qIdx + 1}
                    </span>
                    <input
                      type="text"
                      value={pillar.title || ''}
                      onChange={(e) => {
                        const updated = [...qualityTransparency];
                        updated[qIdx] = { ...updated[qIdx], title: e.target.value };
                        setQualityTransparency(updated);
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 text-xs font-bold"
                      placeholder="Pillar Title"
                    />
                    <textarea
                      rows="3"
                      value={pillar.description || ''}
                      onChange={(e) => {
                        const updated = [...qualityTransparency];
                        updated[qIdx] = { ...updated[qIdx], description: e.target.value };
                        setQualityTransparency(updated);
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 text-[11px] leading-relaxed"
                      placeholder="Pillar Description..."
                    />
                  </div>
                ))}
              </div>

              {/* Official Farm Certificates & Lab Reports Manager */}
              <div className="p-5 rounded-2xl bg-[#fcfaf7] border border-[#dfcbba] space-y-4 pt-5 mt-4">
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

              {/* Current Certificates Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
                {farmCertificates.map((cert, idx) => (
                  <div
                    key={cert.id || idx}
                    className="relative bg-white rounded-2xl border border-[#dfcbba] overflow-hidden shadow-xs hover:shadow-md transition flex flex-col group"
                  >
                    <div className="relative aspect-[4/3] bg-stone-100 overflow-hidden border-b border-gray-100">
                      {cert.image ? (
                        <img
                          src={cert.image}
                          alt={cert.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center text-gray-400 p-4 text-center">
                          <ShieldCheck className="w-8 h-8 text-emerald-500 mb-1" />
                          <span className="text-[10px] font-bold">Official Certificate</span>
                        </div>
                      )}

                      <span className="absolute top-2 left-2 bg-[#01422e] text-white text-[9px] font-bold px-2 py-0.5 rounded-full shadow-xs">
                        {cert.certNumber || 'Verified Cert'}
                      </span>

                      <button
                        type="button"
                        onClick={() => handleRemoveCertificate(idx)}
                        className="absolute top-2 right-2 p-1.5 bg-red-600 text-white rounded-full opacity-90 hover:opacity-100 shadow-md cursor-pointer transition hover:scale-110"
                        title="Remove Certificate"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="p-3.5 space-y-1.5 flex-1 flex flex-col justify-between">
                      <div>
                        <h4 className="font-serif font-bold text-xs text-[#01422e] line-clamp-1">
                          {cert.title}
                        </h4>
                        <p className="text-[10px] font-semibold text-emerald-700 truncate">
                          {cert.issuer}
                        </p>
                        <p className="text-[11px] text-gray-500 line-clamp-2 mt-1 leading-relaxed">
                          {cert.description}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* SECTION 7: A CLOSER LOOK AT OUR FARMS (VIDEO & GALLERY) */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-agri-cream-dark shadow-xs space-y-5">
              <div className="pb-3 border-b border-gray-100 flex items-center justify-between">
                <div>
                  <h3 className="font-serif font-bold text-base text-[#01422e]">
                    Section 7: A Closer Look at Our Farms (Video &amp; 3 Photos)
                  </h3>
                  <p className="text-xs text-gray-500">Documentary video player with live playable preview and 3 authentic farm gallery pictures.</p>
                </div>
                <span className="px-2.5 py-1 bg-amber-50 text-amber-800 text-[10px] font-bold rounded-lg border border-amber-200">
                  PDF Page 2 &amp; 3
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {/* Video Stream URL & Live Playable Player Preview */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-gray-700 mb-1">Video Stream/MP4 URL</label>
                  <input
                    type="text"
                    value={farmCloserLook.videoUrl || ''}
                    onChange={(e) => setFarmCloserLook({ ...farmCloserLook, videoUrl: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs"
                    placeholder="https://..."
                  />

                  {/* LIVE PLAYABLE VIDEO PLAYER PREVIEW */}
                  {farmCloserLook.videoUrl && (
                    <div className="mt-3 space-y-1">
                      <div className="text-[10px] font-bold text-gray-500 uppercase tracking-wider flex items-center gap-1">
                        <Video className="w-3 h-3 text-[#01422e]" />
                        <span>Live Video Player Output Preview</span>
                      </div>
                      <div className="relative rounded-2xl overflow-hidden border-2 border-gray-300 bg-black aspect-video max-w-md shadow-md">
                        <video
                          src={farmCloserLook.videoUrl}
                          controls
                          className="w-full h-full object-cover"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Video Cover Poster Image & Preview */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-gray-700 mb-1">Video Cover Poster Image</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={farmCloserLook.coverImage || ''}
                      onChange={(e) => setFarmCloserLook({ ...farmCloserLook, coverImage: e.target.value })}
                      className="flex-1 px-3.5 py-2 rounded-xl border border-gray-300 text-xs"
                      placeholder="Cover Image URL"
                    />
                    <label className="px-3 py-2 bg-stone-100 hover:bg-stone-200 text-gray-700 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer transition">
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

                  {/* Video Poster Live Output Preview */}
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

              {/* 3 Gallery Pictures with Live Previews */}
              <div className="pt-2">
                <label className="block text-xs font-bold text-gray-700 mb-2">3 Farm Gallery Photos</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {(farmCloserLook.gallery || []).map((photo, gIdx) => (
                    <div key={gIdx} className="p-3.5 bg-stone-50 rounded-2xl border border-stone-200 space-y-2">
                      <input
                        type="text"
                        value={photo.title || ''}
                        onChange={(e) => {
                          const updated = [...(farmCloserLook.gallery || [])];
                          updated[gIdx] = { ...updated[gIdx], title: e.target.value };
                          setFarmCloserLook({ ...farmCloserLook, gallery: updated });
                        }}
                        className="w-full px-2 py-1.5 rounded-lg border border-gray-300 text-xs font-semibold"
                        placeholder="Caption / Title"
                      />
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          value={photo.url || ''}
                          onChange={(e) => {
                            const updated = [...(farmCloserLook.gallery || [])];
                            updated[gIdx] = { ...updated[gIdx], url: e.target.value };
                            setFarmCloserLook({ ...farmCloserLook, gallery: updated });
                          }}
                          className="flex-1 px-2 py-1 rounded-lg border border-gray-300 text-[10px]"
                          placeholder="Image URL"
                        />
                        <label className="px-2 py-1 bg-stone-200 hover:bg-stone-300 text-gray-700 rounded-lg text-xs font-bold flex items-center cursor-pointer transition">
                          <Upload className="w-3 h-3" />
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => handleUploadGeneric(e.target.files?.[0], (url) => {
                              const updated = [...(farmCloserLook.gallery || [])];
                              updated[gIdx] = { ...updated[gIdx], url: url };
                              setFarmCloserLook({ ...farmCloserLook, gallery: updated });
                            })}
                          />
                        </label>
                      </div>

                      {/* Photo Live Output Preview */}
                      {photo.url && (
                        <div className="mt-2 relative aspect-[16/10] rounded-xl overflow-hidden border border-gray-300 shadow-xs bg-stone-900 group">
                          <img src={photo.url} alt={photo.title || 'Gallery'} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />
                          <span className="absolute bottom-1 left-1 bg-[#01422e] text-white text-[8px] font-bold px-1.5 py-0.5 rounded">
                            Photo 0{gIdx + 1} Preview
                          </span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* SECTION 8: CONVERSION BANNER */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-agri-cream-dark shadow-xs space-y-4">
              <div className="pb-3 border-b border-gray-100 flex items-center justify-between">
                <div>
                  <h3 className="font-serif font-bold text-base text-[#01422e]">
                    Section 8: Conversion Banner (CTA)
                  </h3>
                  <p className="text-xs text-gray-500">Final call to action banner driving shoppers to view products.</p>
                </div>
                <span className="px-2.5 py-1 bg-amber-50 text-amber-800 text-[10px] font-bold rounded-lg border border-amber-200">
                  PDF Page 2 &amp; 3
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Heading</label>
                  <input
                    type="text"
                    value={farmConversion.heading || ''}
                    onChange={(e) => setFarmConversion({ ...farmConversion, heading: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                    placeholder="Good Food Starts at the Source."
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Button Text</label>
                  <input
                    type="text"
                    value={farmConversion.buttonText || ''}
                    onChange={(e) => setFarmConversion({ ...farmConversion, buttonText: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                    placeholder="Explore Our Products"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Button Link Target</label>
                  <input
                    type="text"
                    value={farmConversion.buttonUrl || ''}
                    onChange={(e) => setFarmConversion({ ...farmConversion, buttonUrl: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs"
                    placeholder="/products"
                  />
                </div>
              </div>
            </div>

          </div>
        )}

      </div>
    </div>
  );
}
