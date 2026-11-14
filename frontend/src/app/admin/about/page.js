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
  Compass,
  Sun,
  ShieldCheck,
  Award,
  Layers,
  Clock
} from 'lucide-react';

export default function AdminAboutPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState(null);
  const [feedback, setFeedback] = useState({ text: '', type: '' });

  const [formData, setFormData] = useState({
    bannerTag: 'OUR ROOTS OF PURITY',
    bannerTitle: 'Reviving Ancient Indian Pure Staples with Sacred Integrity',
    bannerSubtitle: 'Food is sacred vital energy. We eliminate industrial shortcuts and chemical adulterants to restore the golden standard of wholesome Indian nutrition.',
    bannerImage: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1200&q=80',

    // Mission & Vision
    missionTitle: 'Our Sacred Mission',
    missionText: 'To revive the uncompromised purity of traditional Indian agriculture, ensuring every home receives genuine traditional nourishment free from modern industrial contaminants.',
    visionTitle: 'Our Vision for Tomorrow',
    visionText: 'A world where ancient food wisdom and organic farming empower local agricultural families and nourish generations with vibrant, natural health.',

    // Stats Grid
    stat1Value: '100%',
    stat1Label: 'Unadulterated & Natural',
    stat2Value: '0%',
    stat2Label: 'Synthetic Preservatives',
    stat3Value: '1,400+',
    stat3Label: 'Organic Farming Families',
    stat4Value: 'NABL Certified',
    stat4Label: 'Batch-Wise Lab Verified',

    // Story Section
    storyTitle: 'Handcrafted From Sacred Farms to Your Kitchen',
    storyParagraph1: 'Agrivedam was born out of a deep reverence for classical Ayurvedic nutrition. Modern industrial processing strips grains of their germ, extracts essential oils from spices with chemical solvents, and adulterates cooking fats with palm oil.',
    storyParagraph2: 'We partner directly with sustainable smallholder organic farmers in Sehore, Gir, and Meghalaya. Our methods respect centuries of traditional wisdom—curd-churned bilona ghee, cold stone-milling at under 35°C, and sun-dried spice pounding.',
    storyImage: 'https://images.unsplash.com/photo-1589923188900-85dae523342b?auto=format&fit=crop&w=1000&q=80',

    // 4-Step Cycle
    process1Title: 'Free-Range Indigenous Grazing',
    process1Desc: 'Native Gir cows graze freely on open pastures rich in indigenous herbs, with calves nourished first.',
    process2Title: 'Earthen Pot Curd Culturing',
    process2Desc: 'Fresh milk is boiled gently over wood fire and naturally cultured into dahi using traditional starter cultures.',
    process3Title: 'Bi-Directional Wooden Bilona',
    process3Desc: 'Cultured curd is churned at sunrise with hand-carved wooden bilonas to separate pure butter without friction heat.',
    process4Title: 'Slow Wood-Fire Clarification',
    process4Desc: 'Makkhan is slowly clarified in brass vessels on mild fire, producing golden, aromatic danedar ghee.',

    // Pillars
    pillar1Title: 'A2 Gir Cow Bilona Ghee',
    pillar1Description: 'Slow-cooked from cultured A2 curd churned with wooden bilonas. Danedar texture, rich in butyric acid.',
    pillar1Image: 'https://images.unsplash.com/photo-1628088062854-d1870b4553da?auto=format&fit=crop&w=800&q=80',
    pillar2Title: 'Stone-Ground Chakki Aata',
    pillar2Description: 'Cold milled on natural emery stones at ultra-low RPM. Preserves 100% of the wheat germ and bran fiber.',
    pillar2Image: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=800&q=80',
    pillar3Title: 'Cold-Pounded Pure Masale',
    pillar3Description: 'Sun-dried whole spices gently pounded in traditional mortars. Volatile essential oils fully retained.',
    pillar3Image: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=800&q=80',

    // Lab & Transparency
    promiseTitle: 'Independent NABL Laboratory Verification on Every Batch',
    promiseDescription: 'Radical transparency is our founding principle. Scan the QR code on any glass jar or grain pouch to view the third-party NABL chemical and microbiological purity certificate.',
    promiseImage: 'https://images.unsplash.com/photo-1582719471384-894fbb16e074?auto=format&fit=crop&w=800&q=80',

    // Founder Pledge
    founderNoteTitle: 'Our Solemn Pledge of Uncompromising Purity',
    founderNoteText: 'When you bring Agrivedam into your home, you are receiving food prepared exactly as our ancestors intended—untouched by shortcuts, chemicals, or greed. What we offer your family is what we proudly feed our own.',
    founderName: 'Agrivedam Custodians',
    founderRole: 'Guardians of Traditional Nutrition'
  });

  const loadContent = async () => {
    try {
      setLoading(true);
      const res = await api.getAboutContent();
      if (res.success && res.content) {
        setFormData(prev => ({ ...prev, ...res.content }));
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

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleImageUpload = async (fieldName, e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingField(fieldName);
    setFeedback({ text: '', type: '' });

    try {
      const res = await api.uploadFile(file);
      if (res.success && res.url) {
        setFormData(prev => ({ ...prev, [fieldName]: res.url }));
        setFeedback({ text: 'Image uploaded successfully!', type: 'success' });
      } else {
        setFeedback({ text: res.message || 'Image upload failed', type: 'error' });
      }
    } catch (err) {
      setFeedback({ text: 'Error uploading image', type: 'error' });
    } finally {
      setUploadingField(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback({ text: '', type: '' });

    try {
      const res = await api.updateAboutContent(formData);
      if (res.success) {
        setFeedback({
          text: 'About Page content and imagery updated successfully!',
          type: 'success'
        });
      } else {
        setFeedback({ text: res.message || 'Failed to update about content', type: 'error' });
      }
    } catch (err) {
      setFeedback({ text: 'Error connecting to server', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-10 text-center text-xs text-gray-500">
        Loading About Page Editor...
      </div>
    );
  }

  return (
    <>
      <AdminHeader
        title="About Page Content & Heritage Editor"
        subtitle="Manage story, mission, purity metrics, Vedic process steps, and imagery for /about"
      />

      <main className="p-4 sm:p-6 lg:p-8 max-w-5xl space-y-8">
        <FeedbackBanner
          feedback={feedback}
          onClose={() => setFeedback({ text: '', type: '' })}
        />

        <form onSubmit={handleSubmit} className="space-y-8">
          
          {/* SECTION 1: HERO BANNER */}
          <div className="bg-white rounded-3xl border border-[#dfcbba] p-6 sm:p-8 shadow-xs space-y-5">
            <h3 className="font-serif font-bold text-lg text-[#01422e] flex items-center gap-2 pb-3 border-b border-gray-100">
              <Sparkles className="w-5 h-5 text-agri-gold-dark" />
              <span>1. Main Hero Headline & Tagline</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Banner Tag</label>
                <input
                  type="text"
                  name="bannerTag"
                  value={formData.bannerTag || ''}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Banner Title</label>
                <input
                  type="text"
                  name="bannerTitle"
                  value={formData.bannerTitle || ''}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-xs font-bold"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Banner Subtitle / Description</label>
              <textarea
                rows={3}
                name="bannerSubtitle"
                value={formData.bannerSubtitle || ''}
                onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-xs"
              />
            </div>
          </div>

          {/* SECTION 2: 4 PURITY STATS */}
          <div className="bg-white rounded-3xl border border-[#dfcbba] p-6 sm:p-8 shadow-xs space-y-5">
            <h3 className="font-serif font-bold text-lg text-[#01422e] flex items-center gap-2 pb-3 border-b border-gray-100">
              <Award className="w-5 h-5 text-agri-gold-dark" />
              <span>2. Key Purity Metrics Strip (4 Counters)</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-3.5 bg-[#fcfaf7] rounded-xl border border-[#dfcbba]/70 space-y-2">
                <label className="block text-[11px] font-bold text-gray-700 uppercase">Stat 1</label>
                <input
                  type="text"
                  name="stat1Value"
                  value={formData.stat1Value || ''}
                  onChange={handleChange}
                  placeholder="100%"
                  className="w-full px-3 py-1.5 rounded-lg border text-xs font-bold text-[#01422e]"
                />
                <input
                  type="text"
                  name="stat1Label"
                  value={formData.stat1Label || ''}
                  onChange={handleChange}
                  placeholder="Unadulterated & Natural"
                  className="w-full px-3 py-1.5 rounded-lg border text-[11px] text-gray-600"
                />
              </div>

              <div className="p-3.5 bg-[#fcfaf7] rounded-xl border border-[#dfcbba]/70 space-y-2">
                <label className="block text-[11px] font-bold text-gray-700 uppercase">Stat 2</label>
                <input
                  type="text"
                  name="stat2Value"
                  value={formData.stat2Value || ''}
                  onChange={handleChange}
                  placeholder="0%"
                  className="w-full px-3 py-1.5 rounded-lg border text-xs font-bold text-emerald-800"
                />
                <input
                  type="text"
                  name="stat2Label"
                  value={formData.stat2Label || ''}
                  onChange={handleChange}
                  placeholder="Synthetic Preservatives"
                  className="w-full px-3 py-1.5 rounded-lg border text-[11px] text-gray-600"
                />
              </div>

              <div className="p-3.5 bg-[#fcfaf7] rounded-xl border border-[#dfcbba]/70 space-y-2">
                <label className="block text-[11px] font-bold text-gray-700 uppercase">Stat 3</label>
                <input
                  type="text"
                  name="stat3Value"
                  value={formData.stat3Value || ''}
                  onChange={handleChange}
                  placeholder="1,400+"
                  className="w-full px-3 py-1.5 rounded-lg border text-xs font-bold text-[#01422e]"
                />
                <input
                  type="text"
                  name="stat3Label"
                  value={formData.stat3Label || ''}
                  onChange={handleChange}
                  placeholder="Organic Farming Families"
                  className="w-full px-3 py-1.5 rounded-lg border text-[11px] text-gray-600"
                />
              </div>

              <div className="p-3.5 bg-[#fcfaf7] rounded-xl border border-[#dfcbba]/70 space-y-2">
                <label className="block text-[11px] font-bold text-gray-700 uppercase">Stat 4</label>
                <input
                  type="text"
                  name="stat4Value"
                  value={formData.stat4Value || ''}
                  onChange={handleChange}
                  placeholder="NABL"
                  className="w-full px-3 py-1.5 rounded-lg border text-xs font-bold text-agri-gold-dark"
                />
                <input
                  type="text"
                  name="stat4Label"
                  value={formData.stat4Label || ''}
                  onChange={handleChange}
                  placeholder="Batch-Wise Lab Verified"
                  className="w-full px-3 py-1.5 rounded-lg border text-[11px] text-gray-600"
                />
              </div>
            </div>
          </div>

          {/* SECTION 3: MISSION & VISION */}
          <div className="bg-white rounded-3xl border border-[#dfcbba] p-6 sm:p-8 shadow-xs space-y-5">
            <h3 className="font-serif font-bold text-lg text-[#01422e] flex items-center gap-2 pb-3 border-b border-gray-100">
              <Compass className="w-5 h-5 text-agri-gold-dark" />
              <span>3. Mission & Vision Statements</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-4 bg-[#fcfaf7] rounded-2xl border border-[#dfcbba]/60 space-y-3">
                <label className="block text-xs font-bold text-[#01422e]">Mission Title</label>
                <input
                  type="text"
                  name="missionTitle"
                  value={formData.missionTitle || ''}
                  onChange={handleChange}
                  className="w-full px-3 py-2 rounded-xl border text-xs font-bold"
                />
                <label className="block text-xs font-bold text-gray-700">Mission Description</label>
                <textarea
                  rows={3}
                  name="missionText"
                  value={formData.missionText || ''}
                  onChange={handleChange}
                  className="w-full px-3 py-2 rounded-xl border text-xs"
                />
              </div>

              <div className="p-4 bg-[#fcfaf7] rounded-2xl border border-[#dfcbba]/60 space-y-3">
                <label className="block text-xs font-bold text-[#01422e]">Vision Title</label>
                <input
                  type="text"
                  name="visionTitle"
                  value={formData.visionTitle || ''}
                  onChange={handleChange}
                  className="w-full px-3 py-2 rounded-xl border text-xs font-bold"
                />
                <label className="block text-xs font-bold text-gray-700">Vision Description</label>
                <textarea
                  rows={3}
                  name="visionText"
                  value={formData.visionText || ''}
                  onChange={handleChange}
                  className="w-full px-3 py-2 rounded-xl border text-xs"
                />
              </div>
            </div>
          </div>

          {/* SECTION 4: STORY & FARMERS */}
          <div className="bg-white rounded-3xl border border-[#dfcbba] p-6 sm:p-8 shadow-xs space-y-5">
            <h3 className="font-serif font-bold text-lg text-[#01422e] flex items-center gap-2 pb-3 border-b border-gray-100">
              <Leaf className="w-5 h-5 text-emerald-600" />
              <span>4. Farm-to-Kitchen Story & Farmers Network</span>
            </h3>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Story Headline</label>
              <input
                type="text"
                name="storyTitle"
                value={formData.storyTitle || ''}
                onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-xs font-bold"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Story Paragraph 1</label>
                <textarea
                  rows={4}
                  name="storyParagraph1"
                  value={formData.storyParagraph1 || ''}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Story Paragraph 2</label>
                <textarea
                  rows={4}
                  name="storyParagraph2"
                  value={formData.storyParagraph2 || ''}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-xs"
                />
              </div>
            </div>

            {/* Story Image Upload */}
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Story Photo</label>
              <div className="flex items-center gap-4">
                {formData.storyImage && (
                  <div className="w-20 h-16 rounded-xl overflow-hidden border border-[#dfcbba] relative shrink-0">
                    <img src={formData.storyImage} alt="Story Preview" className="w-full h-full object-cover" />
                  </div>
                )}
                <div className="flex-1">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleImageUpload('storyImage', e)}
                    className="text-xs file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-[#f5efe6] file:text-[#01422e] hover:file:bg-agri-gold cursor-pointer"
                  />
                  {uploadingField === 'storyImage' && (
                    <span className="text-[11px] text-gray-500 ml-2">Uploading image...</span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 5: 4-STEP VEDIC PREPARATION PROCESS */}
          <div className="bg-white rounded-3xl border border-[#dfcbba] p-6 sm:p-8 shadow-xs space-y-5">
            <h3 className="font-serif font-bold text-lg text-[#01422e] flex items-center gap-2 pb-3 border-b border-gray-100">
              <Clock className="w-5 h-5 text-agri-gold-dark" />
              <span>5. Traditional 4-Step Preparation Cycle</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 bg-[#fcfaf7] rounded-xl border border-[#dfcbba]/70 space-y-2">
                <span className="text-[10px] font-bold text-[#01422e] uppercase block">Step 01</span>
                <input
                  type="text"
                  name="process1Title"
                  value={formData.process1Title || ''}
                  onChange={handleChange}
                  placeholder="Step 1 Title"
                  className="w-full px-3 py-1.5 rounded-lg border text-xs font-bold"
                />
                <textarea
                  rows={2}
                  name="process1Desc"
                  value={formData.process1Desc || ''}
                  onChange={handleChange}
                  placeholder="Step 1 Description"
                  className="w-full px-3 py-1.5 rounded-lg border text-xs"
                />
              </div>

              <div className="p-4 bg-[#fcfaf7] rounded-xl border border-[#dfcbba]/70 space-y-2">
                <span className="text-[10px] font-bold text-[#01422e] uppercase block">Step 02</span>
                <input
                  type="text"
                  name="process2Title"
                  value={formData.process2Title || ''}
                  onChange={handleChange}
                  placeholder="Step 2 Title"
                  className="w-full px-3 py-1.5 rounded-lg border text-xs font-bold"
                />
                <textarea
                  rows={2}
                  name="process2Desc"
                  value={formData.process2Desc || ''}
                  onChange={handleChange}
                  placeholder="Step 2 Description"
                  className="w-full px-3 py-1.5 rounded-lg border text-xs"
                />
              </div>

              <div className="p-4 bg-[#fcfaf7] rounded-xl border border-[#dfcbba]/70 space-y-2">
                <span className="text-[10px] font-bold text-[#01422e] uppercase block">Step 03</span>
                <input
                  type="text"
                  name="process3Title"
                  value={formData.process3Title || ''}
                  onChange={handleChange}
                  placeholder="Step 3 Title"
                  className="w-full px-3 py-1.5 rounded-lg border text-xs font-bold"
                />
                <textarea
                  rows={2}
                  name="process3Desc"
                  value={formData.process3Desc || ''}
                  onChange={handleChange}
                  placeholder="Step 3 Description"
                  className="w-full px-3 py-1.5 rounded-lg border text-xs"
                />
              </div>

              <div className="p-4 bg-[#fcfaf7] rounded-xl border border-[#dfcbba]/70 space-y-2">
                <span className="text-[10px] font-bold text-[#01422e] uppercase block">Step 04</span>
                <input
                  type="text"
                  name="process4Title"
                  value={formData.process4Title || ''}
                  onChange={handleChange}
                  placeholder="Step 4 Title"
                  className="w-full px-3 py-1.5 rounded-lg border text-xs font-bold"
                />
                <textarea
                  rows={2}
                  name="process4Desc"
                  value={formData.process4Desc || ''}
                  onChange={handleChange}
                  placeholder="Step 4 Description"
                  className="w-full px-3 py-1.5 rounded-lg border text-xs"
                />
              </div>
            </div>
          </div>

          {/* SECTION 6: 3 PRODUCT PILLARS */}
          <div className="bg-white rounded-3xl border border-[#dfcbba] p-6 sm:p-8 shadow-xs space-y-5">
            <h3 className="font-serif font-bold text-lg text-[#01422e] flex items-center gap-2 pb-3 border-b border-gray-100">
              <Layers className="w-5 h-5 text-agri-gold-dark" />
              <span>6. The Three Core Foundations (Ghee, Flour, Masale)</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Pillar 1 */}
              <div className="p-4 bg-[#fcfaf7] rounded-2xl border border-[#dfcbba]/70 space-y-3">
                <span className="text-xs font-bold text-[#01422e] block">Pillar 1 (Ghee)</span>
                <input
                  type="text"
                  name="pillar1Title"
                  value={formData.pillar1Title || ''}
                  onChange={handleChange}
                  placeholder="Pillar 1 Title"
                  className="w-full px-3 py-1.5 rounded-lg border text-xs font-bold"
                />
                <textarea
                  rows={3}
                  name="pillar1Description"
                  value={formData.pillar1Description || ''}
                  onChange={handleChange}
                  placeholder="Pillar 1 Description"
                  className="w-full px-3 py-1.5 rounded-lg border text-xs"
                />
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleImageUpload('pillar1Image', e)}
                  className="text-xs file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-[11px] file:bg-[#f5efe6] file:text-[#01422e] cursor-pointer"
                />
              </div>

              {/* Pillar 2 */}
              <div className="p-4 bg-[#fcfaf7] rounded-2xl border border-[#dfcbba]/70 space-y-3">
                <span className="text-xs font-bold text-[#01422e] block">Pillar 2 (Aata)</span>
                <input
                  type="text"
                  name="pillar2Title"
                  value={formData.pillar2Title || ''}
                  onChange={handleChange}
                  placeholder="Pillar 2 Title"
                  className="w-full px-3 py-1.5 rounded-lg border text-xs font-bold"
                />
                <textarea
                  rows={3}
                  name="pillar2Description"
                  value={formData.pillar2Description || ''}
                  onChange={handleChange}
                  placeholder="Pillar 2 Description"
                  className="w-full px-3 py-1.5 rounded-lg border text-xs"
                />
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleImageUpload('pillar2Image', e)}
                  className="text-xs file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-[11px] file:bg-[#f5efe6] file:text-[#01422e] cursor-pointer"
                />
              </div>

              {/* Pillar 3 */}
              <div className="p-4 bg-[#fcfaf7] rounded-2xl border border-[#dfcbba]/70 space-y-3">
                <span className="text-xs font-bold text-[#01422e] block">Pillar 3 (Masale)</span>
                <input
                  type="text"
                  name="pillar3Title"
                  value={formData.pillar3Title || ''}
                  onChange={handleChange}
                  placeholder="Pillar 3 Title"
                  className="w-full px-3 py-1.5 rounded-lg border text-xs font-bold"
                />
                <textarea
                  rows={3}
                  name="pillar3Description"
                  value={formData.pillar3Description || ''}
                  onChange={handleChange}
                  placeholder="Pillar 3 Description"
                  className="w-full px-3 py-1.5 rounded-lg border text-xs"
                />
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleImageUpload('pillar3Image', e)}
                  className="text-xs file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-[11px] file:bg-[#f5efe6] file:text-[#01422e] cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* SECTION 7: NABL LAB VERIFICATION & FOUNDER PLEDGE */}
          <div className="bg-white rounded-3xl border border-[#dfcbba] p-6 sm:p-8 shadow-xs space-y-5">
            <h3 className="font-serif font-bold text-lg text-[#01422e] flex items-center gap-2 pb-3 border-b border-gray-100">
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
              <span>7. Lab Verification Promise & Founder Pledge</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Lab Promise Title</label>
                <input
                  type="text"
                  name="promiseTitle"
                  value={formData.promiseTitle || ''}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-xl border text-xs font-bold"
                />
                <label className="block text-xs font-bold text-gray-700 mt-3 mb-1">Lab Promise Description</label>
                <textarea
                  rows={3}
                  name="promiseDescription"
                  value={formData.promiseDescription || ''}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-xl border text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Founder Pledge Headline</label>
                <input
                  type="text"
                  name="founderNoteTitle"
                  value={formData.founderNoteTitle || ''}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-xl border text-xs font-bold"
                />
                <label className="block text-xs font-bold text-gray-700 mt-3 mb-1">Founder Pledge Quote</label>
                <textarea
                  rows={3}
                  name="founderNoteText"
                  value={formData.founderNoteText || ''}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-xl border text-xs"
                />
              </div>
            </div>
          </div>

          {/* SAVE BUTTON */}
          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-8 py-3.5 bg-[#01422e] hover:bg-[#025a3f] text-agri-gold font-bold text-xs sm:text-sm rounded-2xl shadow-md transition disabled:opacity-50 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving Changes...' : 'Save All About Page Updates'}</span>
            </button>
          </div>

        </form>
      </main>
    </>
  );
}
