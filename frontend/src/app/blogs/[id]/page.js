"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useParams, useRouter } from 'next/navigation';
import Navbar from '../../../components/Navbar';
import Footer from '../../../components/Footer';
import { api } from '../../../lib/api';
import {
  ArrowLeft,
  Calendar,
  Clock,
  User,
  Share2,
  Bookmark,
  Sparkles,
  ShoppingBag,
  RefreshCw,
  Video,
  CheckCircle2
} from 'lucide-react';

export default function SingleBlogPage() {
  const params = useParams();
  const router = useRouter();
  const [blog, setBlog] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    async function loadBlog() {
      if (!params?.id) return;
      try {
        setLoading(true);
        const res = await api.getBlog(params.id);
        if (res && res.success && res.blog) {
          setBlog(res.blog);
        }
      } catch (err) {
        console.error('Error fetching blog article:', err);
      } finally {
        setLoading(false);
      }
    }
    loadBlog();
  }, [params?.id]);

  const handleShare = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    }
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <main className="min-h-[70vh] flex flex-col items-center justify-center bg-[#fcfbf9] py-20">
          <RefreshCw className="w-9 h-9 text-[#01422e] animate-spin mb-3" />
          <p className="text-xs font-bold text-gray-500 uppercase tracking-widest">Opening Article...</p>
        </main>
        <Footer />
      </>
    );
  }

  if (!blog) {
    return (
      <>
        <Navbar />
        <main className="min-h-[70vh] flex flex-col items-center justify-center bg-[#fcfbf9] py-20 px-4 text-center">
          <div className="max-w-md bg-white p-8 rounded-3xl border border-[#dfcbba] space-y-4 shadow-xs">
            <h1 className="font-serif text-2xl font-bold text-[#01422e]">Article Not Found</h1>
            <p className="text-xs text-gray-500">
              The blog article you are looking for does not exist or may have been unpublished.
            </p>
            <Link
              href="/blogs"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#01422e] text-white rounded-xl text-xs font-bold hover:bg-[#025a3f] transition"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to All Blogs</span>
            </Link>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  // Format description into paragraphs
  const paragraphs = (blog.description || '').split('\n').filter(p => p.trim());

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-[#fcfbf9] pb-20">
      {/* Top Header / Breadcrumb Bar */}
      <div className="bg-white border-b border-[#dfcbba]">
        <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <Link
            href="/blogs"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#01422e] hover:text-agri-gold-dark transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Stories &amp; Articles</span>
          </Link>

          <button
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#f5efe6] text-xs font-bold text-[#01422e] hover:bg-[#01422e] hover:text-white transition cursor-pointer"
          >
            {copied ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
            <span>{copied ? 'Link Copied!' : 'Share Article'}</span>
          </button>
        </div>
      </div>

      {/* Main Blog Article Container */}
      <article className="max-w-[1000px] mx-auto px-4 sm:px-6 pt-8 md:pt-12 space-y-8">
        
        {/* Header Block */}
        <header className="space-y-4 text-center sm:text-left">
          <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#01422e] text-agri-gold uppercase tracking-wider">
              {blog.category || 'Vedic Living'}
            </span>
            <span className="text-xs text-gray-400">•</span>
            <span className="flex items-center gap-1 text-xs text-gray-500 font-medium">
              <Clock className="w-3.5 h-3.5" />
              {blog.readTime || '3 min read'}
            </span>
          </div>

          {blog.headingLine && (
            <p className="text-xs sm:text-sm font-bold uppercase tracking-widest text-agri-gold-dark">
              {blog.headingLine}
            </p>
          )}

          <h1 className="font-serif text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold text-[#01422e] leading-tight">
            {blog.title}
          </h1>

          <div className="flex items-center justify-center sm:justify-start gap-3 pt-2 text-xs text-gray-500 border-t border-gray-100">
            <div className="flex items-center gap-1.5 font-bold text-gray-700">
              <div className="w-6 h-6 rounded-full bg-[#01422e] text-agri-gold flex items-center justify-center text-[10px]">
                A
              </div>
              <span>{blog.author || 'Agrivedam Team'}</span>
            </div>
            <span>•</span>
            <span className="flex items-center gap-1 text-gray-500">
              <Calendar className="w-3.5 h-3.5" />
              {new Date(blog.publishDate || blog.createdAt).toLocaleDateString('en-IN', { dateStyle: 'long' })}
            </span>
          </div>
          {blog.excerpt && (
            <p className="text-sm sm:text-base text-gray-600 italic leading-relaxed">
              {blog.excerpt}
            </p>
          )}
        </header>

        {/* Featured Media Showcase (Image or Video) */}
        <div className="relative aspect-video w-full rounded-3xl overflow-hidden shadow-lg border border-[#dfcbba] bg-black/5">
          {blog.mediaType === 'video' ? (
            <video
              src={blog.mediaUrl}
              controls
              autoPlay
              muted
              className="w-full h-full object-cover"
              poster="/logo.png"
            />
          ) : (
            <div className="relative w-full h-full">
              <Image
                src={blog.mediaUrl || '/logo.png'}
                alt={blog.imageAlt || blog.title}
                fill
                priority
                sizes="(max-width: 1000px) 100vw, 1000px"
                className="object-cover"
              />
            </div>
          )}
        </div>

        {/* Blog Article Body / Paragraphs */}
        <div className="bg-white rounded-3xl p-6 sm:p-10 md:p-12 border border-[#dfcbba] shadow-xs space-y-6">
          {paragraphs.map((p, idx) => (
            <p
              key={idx}
              className={`text-sm sm:text-base text-gray-700 leading-relaxed font-sans ${
                idx === 0 ? 'text-base sm:text-lg font-medium text-gray-900 leading-snug first-letter:text-4xl first-letter:font-serif first-letter:font-bold first-letter:text-[#01422e] first-letter:mr-2' : ''
              }`}
            >
              {p}
            </p>
          ))}
        </div>

        {/* Bottom CTA / Pure Staples Promotion */}
        <div className="bg-[#01422e] text-white rounded-3xl p-8 sm:p-10 border border-[#dfcbba]/30 shadow-md flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 text-center md:text-left">
            <span className="text-[10px] font-bold uppercase tracking-widest text-agri-gold bg-white/10 px-3 py-1 rounded-full inline-block">
              Experience Authentic Vedic Purity
            </span>
            <h3 className="font-serif text-xl sm:text-2xl font-bold text-white">
              Revive Your Kitchen With Agrivedam Staples
            </h3>
            <p className="text-xs sm:text-sm text-gray-300 max-w-xl">
              100% pure Bilona A2 Ghee, fresh Stone-ground Aata, and hand-pounded natural spices shipped fresh to your doorstep.
            </p>
          </div>

          <div className="flex items-center gap-3 flex-shrink-0 flex-wrap justify-center">
            <Link
              href="/products?category=Aata"
              className="px-5 py-2.5 bg-agri-gold hover:bg-[#d99c0a] text-[#01422e] font-bold text-xs rounded-xl transition shadow-xs"
            >
              Shop Fresh Aata
            </Link>
            <Link
              href="/products?category=Ghee"
              className="px-5 py-2.5 bg-white hover:bg-gray-100 text-[#01422e] font-bold text-xs rounded-xl transition shadow-xs"
            >
              Shop Pure Ghee
            </Link>
          </div>
        </div>

      </article>
    </main>
    <Footer />
  </>
);
}
