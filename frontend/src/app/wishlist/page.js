"use client";

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import {
  Heart,
  ShoppingBag,
  ShoppingCart,
  Trash2,
  ArrowRight,
  Sparkles
} from 'lucide-react';

export default function WishlistPage() {
  const { wishlist, toggleWishlist, addToCart } = useCart();
  const { user, setAuthModalOpen } = useAuth();

  return (
    <>
      <Navbar />

      <main className="min-h-[70vh] max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-8 sm:py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-10 sm:mb-12 gap-4 pb-6 border-b border-[#dfcbba]">
          <div className="text-left">
            <span className="inline-block text-[11px] sm:text-xs font-bold text-emerald-900 uppercase tracking-widest bg-emerald-100 px-4 py-1 rounded-full border border-emerald-200">
              Saved Items
            </span>
            <h1 className="font-serif text-2xl sm:text-4xl font-bold text-[#01422e] mt-3">
              My Wishlist
            </h1>
            <p className="text-xs sm:text-sm text-gray-600 mt-1">
              {wishlist.length} {wishlist.length === 1 ? 'pure staple saved for later' : 'pure staples saved for later'}
            </p>
          </div>

          <Link
            href="/products"
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-agri-gold-dark hover:text-[#01422e] transition underline underline-offset-4 self-start sm:self-auto"
          >
            <span>Continue Shopping</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {!user && (
          <div className="mb-8 p-4 rounded-2xl bg-[#f5efe6] border border-[#dfcbba] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5 text-[#01422e] font-semibold">
              <Heart className="w-4 h-4 text-red-500 fill-red-500 flex-shrink-0" />
              <span>Log in to sync your wishlist across all your devices!</span>
            </div>
            <button
              onClick={() => setAuthModalOpen(true)}
              className="px-5 py-2 bg-agri-gold hover:bg-agri-gold-dark text-[#01422e] font-bold rounded-full transition shadow-2xs cursor-pointer self-start sm:self-auto"
            >
              Sign In Now
            </button>
          </div>
        )}

        {wishlist.length === 0 ? (
          <div className="bg-white rounded-3xl border border-[#dfcbba] p-10 sm:p-16 text-center max-w-lg mx-auto shadow-sm my-8">
            <div className="w-20 h-20 mx-auto rounded-full bg-[#f5efe6] flex items-center justify-center text-[#01422e] mb-4 border border-[#dfcbba]">
              <Heart className="w-10 h-10 text-agri-gold-dark" />
            </div>
            <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#01422e] mb-2">
              Your Wishlist is Empty
            </h3>
            <p className="text-xs sm:text-sm text-gray-600 mb-6 leading-relaxed max-w-sm mx-auto">
              Explore our fresh batches of A2 Gir cow bilona ghee, cold stone-milled flours, and organic spices. Click the heart icon on any product to save it here!
            </p>
            <Link
              href="/products"
              className="inline-flex items-center gap-2 px-8 py-3.5 bg-agri-gold hover:bg-agri-gold-dark text-[#01422e] text-xs sm:text-sm font-bold rounded-full shadow-md hover:shadow-lg transition cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 text-[#01422e]" />
              <span>Browse All Products</span>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6 justify-start items-start">
            {wishlist.map((product) => {
              const productId = product._id || product.id;
              const productImage = product.images?.[0] || product.image || '/logo.png';

              return (
                <div
                  key={productId}
                  className="bg-white rounded-2xl border border-[#dfcbba] overflow-hidden shadow-2xs hover:shadow-md transition flex flex-col group text-left"
                >
                  <div className="relative aspect-square w-full bg-[#fcfbf9] overflow-hidden border-b border-gray-100">
                    <Link href={`/products/${productId}`} className="block relative w-full h-full">
                      <Image
                        src={productImage}
                        alt={product.name}
                        fill
                        className="object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    </Link>

                    {product.discountPercent > 0 && (
                      <span className="absolute top-2.5 left-2.5 z-10 bg-emerald-700 text-white text-[9px] sm:text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full shadow-md border border-white/20">
                        {product.discountPercent}% OFF
                      </span>
                    )}
                  </div>

                  <div className="p-3 sm:p-4 flex-1 flex flex-col justify-between space-y-2 sm:space-y-3">
                    <div>
                      <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-agri-gold-dark block truncate">
                        {product.category || 'Pure Staple'}
                      </span>
                      <Link href={`/products/${productId}`}>
                        <h4 className="font-serif text-xs sm:text-sm font-bold text-gray-900 group-hover:text-[#01422e] transition line-clamp-2 mt-0.5 leading-snug">
                          {product.name}
                        </h4>
                      </Link>
                    </div>

                    <div className="flex items-baseline gap-1.5 flex-wrap pt-0.5">
                      <span className="font-serif text-sm sm:text-base font-extrabold text-[#01422e]">
                        ₹{product.price}
                      </span>
                      {product.originalPrice && product.originalPrice > product.price && (
                        <span className="text-[11px] text-gray-400 line-through">
                          ₹{product.originalPrice}
                        </span>
                      )}
                      {product.weight && (
                        <span className="text-[9px] sm:text-[10px] text-gray-500 bg-gray-50 px-1.5 py-0.5 rounded border border-gray-200 ml-auto">
                          {product.weight}
                        </span>
                      )}
                    </div>

                    <div className="pt-1 flex items-center gap-1.5 sm:gap-2">
                      <button
                        onClick={() => addToCart(product, 1)}
                        className="flex-1 py-1.5 sm:py-2.5 px-1 sm:px-2 bg-agri-gold hover:bg-agri-gold-dark text-[#01422e] text-[10px] sm:text-xs font-bold rounded-none shadow-2xs hover:shadow-xs transition flex items-center justify-center gap-1 sm:gap-1.5 cursor-pointer active:scale-95 whitespace-nowrap"
                      >
                        <ShoppingCart className="w-3 sm:w-3.5 h-3 sm:h-3.5 text-[#01422e] flex-shrink-0" />
                        <span>Move to Cart</span>
                      </button>
                      <button
                        onClick={() => toggleWishlist(product)}
                        className="p-1.5 sm:p-2.5 rounded-none bg-gray-50 hover:bg-red-50 text-gray-400 hover:text-red-600 border border-gray-200 transition flex items-center justify-center cursor-pointer active:scale-95 flex-shrink-0"
                        title="Remove from Wishlist"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <Footer />
    </>
  );
}
