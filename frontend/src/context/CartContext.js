"use client";

import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { api } from '../lib/api';

const CartContext = createContext();

export function CartProvider({ children }) {
  const { user, requireAuth } = useAuth();
  const [cart, setCart] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [appliedCoupon, setAppliedCouponState] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);

  // Load user cart, wishlist & coupon directly from MongoDB when user logs in
  useEffect(() => {
    if (user) {
      if (Array.isArray(user.cart)) {
        setCart(user.cart);
      } else {
        api.getCart().then((res) => {
          if (res && res.success && Array.isArray(res.cart)) {
            setCart(res.cart);
          }
        }).catch(() => {});
      }

      if (Array.isArray(user.wishlist)) {
        setWishlist(user.wishlist);
      } else {
        api.getWishlist().then((res) => {
          if (res && res.success && Array.isArray(res.wishlist)) {
            setWishlist(res.wishlist);
          }
        }).catch(() => {});
      }

      if (user.appliedCoupon) {
        setAppliedCouponState(user.appliedCoupon);
      }
    } else {
      setCart([]);
      setWishlist([]);
      setAppliedCouponState(null);
    }
  }, [user]);

  const showNotification = (msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 5000);
  };

  // Sync cart to MongoDB Database
  const syncCartToDB = (updatedCart) => {
    if (user) {
      api.updateCart(updatedCart).catch((err) => {
        console.error('Failed to sync cart with database:', err);
      });
    }
  };

  // Sync wishlist to MongoDB Database
  const syncWishlistToDB = (updatedWishlist) => {
    if (user) {
      api.updateWishlist(updatedWishlist).catch((err) => {
        console.error('Failed to sync wishlist with database:', err);
      });
    }
  };

  // Set & Sync applied coupon to MongoDB Database
  const applyCoupon = async (couponData) => {
    setAppliedCouponState(couponData);
    if (user) {
      try {
        await api.updateAppliedCoupon(couponData);
      } catch (err) {
        console.error('Failed to sync coupon with database:', err);
      }
    }
  };

  const removeCoupon = async () => {
    setAppliedCouponState(null);
    if (user) {
      try {
        await api.updateAppliedCoupon(null);
      } catch (err) {
        console.error('Failed to remove coupon in database:', err);
      }
    }
  };

  // Add to cart - Strictly requires login!
  const addToCart = (product, qty = 1) => {
    const isAllowed = requireAuth(
      null,
      'Please log in first to add items to your cart!'
    );
    if (!isAllowed) return false;

    setCart((prev) => {
      const existing = prev.find((item) => (item._id || item.id) === (product._id || product.id));
      let nextCart;
      if (existing) {
        showNotification(`Updated ${product.name} quantity to ${existing.quantity + qty}!`);
        nextCart = prev.map((item) =>
          (item._id || item.id) === (product._id || product.id)
            ? { ...item, quantity: item.quantity + qty }
            : item
        );
      } else {
        showNotification(`Added ${product.name} to Cart!`);
        nextCart = [...prev, { ...product, quantity: qty }];
      }
      syncCartToDB(nextCart);
      return nextCart;
    });
    return true;
  };

  const removeFromCart = (productId) => {
    setCart((prev) => {
      const nextCart = prev.filter((item) => (item._id || item.id) !== productId);
      syncCartToDB(nextCart);
      return nextCart;
    });
    showNotification('Item removed from cart');
  };

  const updateQuantity = (productId, newQty) => {
    if (newQty <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart((prev) => {
      const nextCart = prev.map((item) =>
        (item._id || item.id) === productId ? { ...item, quantity: newQty } : item
      );
      syncCartToDB(nextCart);
      return nextCart;
    });
  };

  const clearCart = () => {
    setCart([]);
    syncCartToDB([]);
  };

  // Toggle wishlist - Strictly requires login!
  const toggleWishlist = (product) => {
    const isAllowed = requireAuth(
      null,
      'Please log in first to add items to your wishlist!'
    );
    if (!isAllowed) return false;

    setWishlist((prev) => {
      const exists = prev.some((p) => (p._id || p.id) === (product._id || product.id));
      let nextWishlist;
      if (exists) {
        showNotification(`Removed ${product.name} from Wishlist`);
        nextWishlist = prev.filter((p) => (p._id || p.id) !== (product._id || product.id));
      } else {
        showNotification(`Added ${product.name} to Wishlist!`);
        nextWishlist = [...prev, product];
      }
      syncWishlistToDB(nextWishlist);
      return nextWishlist;
    });
    return true;
  };

  const isInWishlist = (productId) => {
    return wishlist.some((p) => (p._id || p.id) === productId);
  };

  const cartCount = cart.reduce((total, item) => total + (item.quantity || 1), 0);
  const cartSubtotal = cart.reduce((total, item) => total + ((item.price || 0) * (item.quantity || 1)), 0);

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        cartCount,
        cartSubtotal,
        wishlist,
        toggleWishlist,
        isInWishlist,
        appliedCoupon,
        applyCoupon,
        removeCoupon,
        toastMessage,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
