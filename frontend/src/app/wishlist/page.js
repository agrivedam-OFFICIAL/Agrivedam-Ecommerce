"use client";

import React from 'react';
import Link from 'next/link';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import ProductCard from '../../components/ProductCard';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import {
  Heart,
  ShoppingBag
} from 'lucide-react';

export default function WishlistPage() {
  const { wishlist, toggleWishlist, addToCart } = useCart();
  const { user, setAuthModalOpen, setAuthModalMessage } = useAuth();

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-[#fcfbf9]">
        {/* HERO BANNER */}
        <div className="wishlist-heading-banner bg-[#f7f2ea] dark:bg-[#0b130f] border-b border-[#dfcbba] dark:border-emerald-950/60 py-2.5 sm:py-3.5">
          <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
            <h1 className="font-serif text-xl sm:text-2xl font-bold text-[#01422e] dark:!text-white">
              My Wishlist
            </h1>
            <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mt-0.5">
              Review and manage your saved pure organic staples.
            </p>
          </div>
        </div>

        <div className="max-w-[1600px] mx-auto px-2 sm:px-6 lg:px-8 xl:px-12 py-8 sm:py-12">

        {!user && (
          <div className="mb-8 p-4 rounded-2xl bg-[#f5efe6] border border-[#dfcbba] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5 text-[#01422e] font-semibold">
              <Heart className="w-4 h-4 text-red-500 fill-red-500 flex-shrink-0" />
              <span>Verify your mobile number via OTP to sync your wishlist across all your devices!</span>
            </div>
            <button
              onClick={() => {
                if (setAuthModalMessage) setAuthModalMessage('');
                setAuthModalOpen(true);
              }}
              className="px-5 py-2 bg-agri-gold hover:bg-agri-gold-dark text-[#01422e] font-bold rounded-full transition shadow-2xs cursor-pointer self-start sm:self-auto"
            >
              Verify Mobile
            </button>
          </div>
        )}

        {wishlist.length === 0 ? (
          <div className="bg-white rounded-3xl border border-[#dfcbba] p-8 sm:p-12 text-center max-w-xl mx-auto shadow-xs my-8 sm:my-12 flex flex-col items-center justify-center">
            <div className="w-16 h-16 rounded-2xl bg-[#f5efe6] flex items-center justify-center text-[#01422e] mb-4 border border-[#dfcbba]">
              <Heart className="w-8 h-8 text-agri-gold-dark" />
            </div>
            <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#01422e] mb-2 text-center">
              Your Wishlist is Empty
            </h3>
            <p className="text-xs sm:text-sm text-gray-600 mb-6 leading-relaxed max-w-md text-center">
              Explore our fresh batches of A2 Gir cow bilona ghee, cold stone-milled flours, and organic spices. Click the heart icon on any product to save it here!
            </p>
            <Link
              href="/products"
              className="inline-flex items-center gap-2 px-7 py-3 bg-agri-gold hover:bg-agri-gold-dark text-[#01422e] text-xs sm:text-sm font-bold rounded-full shadow-md hover:shadow-lg transition cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 text-[#01422e]" />
              <span>Browse All Products</span>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2 sm:gap-3.5 justify-start items-start">
            {wishlist.map((product) => (
              <ProductCard
                key={product._id || product.id}
                product={product}
                isWishlist={true}
              />
            ))}
          </div>
        )}
        </div>
      </main>

      <Footer />
    </>
  );
}
