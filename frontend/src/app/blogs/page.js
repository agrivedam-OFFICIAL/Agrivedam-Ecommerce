"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import { api } from '../../lib/api';
import {
  BookOpen,
  Calendar,
  Clock,
  ArrowRight,
  Video,
  Sparkles,
  ShoppingBag,
  RefreshCw
} from 'lucide-react';

export default function BlogsPage() {
  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadBlogs() {
      try {
        setLoading(true);
        const res = await api.getBlogs(false); // Only published blogs for customers
        if (res && res.success && Array.isArray(res.blogs)) {
          setBlogs(res.blogs);
        }
      } catch (err) {
        console.error('Error loading blogs:', err);
      } finally {
        setLoading(false);
      }
    }
    loadBlogs();
  }, []);

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-[#fcfbf9] pb-16">
        {/* Hero Header Banner */}
        <section className="bg-[#01422e] text-white py-6 md:py-8 px-4 relative overflow-hidden">
          {/* Subtle decorative background glow */}
          <div className="absolute top-0 right-0 w-96 h-96 bg-[#ecac10]/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-80 h-80 bg-white/5 rounded-full blur-2xl pointer-events-none" />

          <div className="max-w-[1400px] mx-auto text-center relative z-10 space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 backdrop-blur-xs text-[11px] font-bold text-agri-gold uppercase tracking-widest border border-white/10">
              <Sparkles className="w-3.5 h-3.5 text-agri-gold" />
              Vedic Wisdom &amp; Healthy Living
            </div>
            <h1 className="font-serif text-2xl sm:text-3xl md:text-4xl font-bold text-white tracking-tight">
              Agrivedam Stories &amp; Wellness Journal
            </h1>
          </div>
        </section>

      {/* Blogs Content Section */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 mt-8 md:mt-10">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 space-y-3">
            <RefreshCw className="w-8 h-8 text-[#01422e] animate-spin" />
            <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">Loading stories...</p>
          </div>
        ) : blogs.length === 0 ? (
          /* Empty State - No Dummy Data */
          <div className="bg-white rounded-3xl p-10 md:p-16 text-center border border-[#dfcbba] max-w-xl mx-auto space-y-5 shadow-xs">
            <div className="w-16 h-16 bg-[#f5efe6] rounded-full flex items-center justify-center mx-auto text-[#01422e]">
              <BookOpen className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#01422e]">
                Fresh Stories Coming Soon
              </h2>
              <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                Our farm experts and Ayurvedic practitioners are currently preparing authentic guides, video stories, and Vedic recipes. Please check back soon!
              </p>
            </div>
            <Link
              href="/products"
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#01422e] text-white rounded-xl text-xs font-bold hover:bg-[#025a3f] transition shadow-xs group"
            >
              <ShoppingBag className="w-4 h-4 text-agri-gold" />
              <span>Explore Pure Farm Staples</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        ) : (
          /* Real Blog Cards Grid — balanced medium proportions across screen widths */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 sm:gap-6">
            {blogs.map((blog) => {
              const blogId = blog._id || blog.id || blog.slug;
              return (
                <article
                  key={blogId}
                  className="bg-white rounded-2xl border border-[#dfcbba] overflow-hidden shadow-xs hover:shadow-lg transition-all duration-300 flex flex-col group"
                >
                  {/* Card Media Preview (Image or Video) */}
                  <Link href={`/blogs/${blog.slug || blogId}`} className="block relative aspect-[16/10] w-full bg-black/5 overflow-hidden">
                    {blog.mediaType === 'video' ? (
                      <div className="relative w-full h-full">
                        <video
                          src={blog.mediaUrl}
                          className="w-full h-full object-cover"
                          preload="metadata"
                        />
                        <div className="absolute inset-0 bg-black/25 flex items-center justify-center group-hover:bg-black/10 transition-colors">
                          <div className="w-10 h-10 rounded-full bg-white/90 text-[#01422e] flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                            <Video className="w-5 h-5" />
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="relative w-full h-full">
                        <Image
                          src={blog.mediaUrl || '/logo.png'}
                          alt={blog.imageAlt || blog.title}
                          fill
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, (max-width: 1280px) 33vw, 25vw"
                          className="object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      </div>
                    )}

                    {/* Category Pill Overlay */}
                    <div className="absolute top-2.5 left-2.5 z-10">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#01422e]/90 text-agri-gold uppercase tracking-wider backdrop-blur-xs shadow-xs">
                        {blog.category || 'Vedic Living'}
                      </span>
                    </div>
                  </Link>

                  {/* Card Body */}
                  <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between space-y-3">
                    <div className="space-y-1.5">
                      {blog.headingLine && (
                        <p className="text-[10px] font-bold uppercase tracking-widest text-agri-gold-dark line-clamp-1">
                          {blog.headingLine}
                        </p>
                      )}

                      <Link href={`/blogs/${blog.slug || blogId}`}>
                        <h2 className="font-serif text-base font-bold text-[#01422e] line-clamp-2 leading-snug group-hover:text-agri-gold-dark transition-colors">
                          {blog.title}
                        </h2>
                      </Link>

                      <p className="text-xs text-gray-600 line-clamp-2 leading-relaxed">
                        {blog.excerpt || blog.description}
                      </p>
                    </div>

                    {/* Meta info & Read More Button */}
                    <div className="pt-3 border-t border-gray-100 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-[10.5px] text-gray-500 font-medium min-w-0 truncate">
                        <Clock className="w-3 h-3 shrink-0" />
                        <span className="truncate">{blog.readTime || '3 min read'}</span>
                        <span>•</span>
                        <span className="shrink-0">{new Date(blog.publishDate || blog.createdAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                      </div>

                      {/* Read More Button */}
                      <Link
                        href={`/blogs/${blog.slug || blogId}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#f5efe6] hover:bg-[#01422e] text-[#01422e] hover:text-white rounded-lg text-[11px] font-bold transition-colors cursor-pointer group/btn shrink-0"
                      >
                        <span>Read More</span>
                        <ArrowRight className="w-3 h-3 group-hover/btn:translate-x-0.5 transition-transform" />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
      </main>
      <Footer />
    </>
  );
}
