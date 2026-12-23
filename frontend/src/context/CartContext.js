"use client";

import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { useAuth } from './AuthContext';
import { api } from '../lib/api';
import { toPaise, fromPaise } from '../lib/pricing';

const CartContext = createContext();

const GUEST_CART_KEY = 'agrivedam_guest_cart';
const GUEST_WISHLIST_KEY = 'agrivedam_guest_wishlist';
const GUEST_COUPON_KEY = 'agrivedam_guest_coupon';

const readGuestStorage = (key, fallback = []) => {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const writeGuestStorage = (key, value) => {
  if (typeof window === 'undefined') return;
  try {
    if (value === null || value === undefined || (Array.isArray(value) && value.length === 0)) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, JSON.stringify(value));
    }
  } catch {}
};

const mergeCartLists = (serverCart = [], guestCart = []) => {
  const merged = Array.isArray(serverCart) ? serverCart.map((item) => ({ ...item })) : [];
  (Array.isArray(guestCart) ? guestCart : []).forEach((gItem) => {
    const gKey = gItem.cartItemId || gItem._id || gItem.id;
    const gPid = gItem._id || gItem.id;
    const existingIdx = merged.findIndex(
      (item) => (item.cartItemId || item._id || item.id) === gKey || (!item.cartItemId && !gItem.cartItemId && (item._id || item.id) === gPid)
    );
    if (existingIdx !== -1) {
      merged[existingIdx] = {
        ...merged[existingIdx],
        quantity: Math.max(1, Number(merged[existingIdx].quantity) || 1) + Math.max(1, Number(gItem.quantity) || 1)
      };
    } else {
      merged.push(gItem);
    }
  });
  return merged;
};

const mergeWishlistLists = (serverWishlist = [], guestWishlist = []) => {
  const merged = Array.isArray(serverWishlist) ? [...serverWishlist] : [];
  (Array.isArray(guestWishlist) ? guestWishlist : []).forEach((gItem) => {
    const gPid = gItem._id || gItem.id;
    if (gPid && !merged.some((item) => (item._id || item.id) === gPid)) {
      merged.push(gItem);
    }
  });
  return merged;
};

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [cart, setCart] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [appliedCoupon, setAppliedCouponState] = useState(null);
  const [comboOffers, setComboOffers] = useState([]);
  const [comboDiscount, setComboDiscount] = useState(0);
  const [appliedCombos, setAppliedCombos] = useState([]);
  const [toastMessage, setToastMessage] = useState(null);
  const toastTimerRef = useRef(null);

  // Load active public Discounts & Vedic Combo Offers
  useEffect(() => {
    api.getPublicComboOffers().then((res) => {
      if (res?.success && Array.isArray(res.offers)) {
        setComboOffers(res.offers);
      }
    }).catch(() => {});
  }, []);

  // Evaluate automatic Vedic Combo / Multi-Buy discounts whenever cart changes
  useEffect(() => {
    if (!Array.isArray(cart) || cart.length === 0) {
      setComboDiscount(0);
      setAppliedCombos([]);
      return;
    }
    let cancelled = false;
    api.evaluateCartComboOffers(cart).then((res) => {
      if (cancelled) return;
      if (res?.success) {
        setComboDiscount(Number(res.totalComboDiscount) || 0);
        setAppliedCombos(Array.isArray(res.appliedCombos) ? res.appliedCombos : []);
      }
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [cart]);

  // Load user cart/wishlist from MongoDB (merging any guest selections on login/signup), or load guest storage
  useEffect(() => {
    let cancelled = false;

    async function hydrateAndMerge() {
      const guestCart = readGuestStorage(GUEST_CART_KEY, []);
      const guestWishlist = readGuestStorage(GUEST_WISHLIST_KEY, []);
      const guestCoupon = readGuestStorage(GUEST_COUPON_KEY, null);

      if (user) {
        let baseCart = Array.isArray(user.cart) ? user.cart : null;
        if (!baseCart) {
          try {
            const res = await api.getCart();
            if (res && res.success && Array.isArray(res.cart)) baseCart = res.cart;
          } catch {}
        }
        if (cancelled) return;
        const serverCart = Array.isArray(baseCart) ? baseCart : [];
        if (Array.isArray(guestCart) && guestCart.length > 0) {
          const mergedCart = mergeCartLists(serverCart, guestCart);
          setCart(mergedCart);
          writeGuestStorage(GUEST_CART_KEY, []);
          api.updateCart(mergedCart).catch((err) => console.error('Failed to merge guest cart:', err));
        } else {
          setCart(serverCart);
        }

        let baseWishlist = Array.isArray(user.wishlist) ? user.wishlist : null;
        if (!baseWishlist) {
          try {
            const res = await api.getWishlist();
            if (res && res.success && Array.isArray(res.wishlist)) baseWishlist = res.wishlist;
          } catch {}
        }
        if (cancelled) return;
        const serverWishlist = Array.isArray(baseWishlist) ? baseWishlist : [];
        if (Array.isArray(guestWishlist) && guestWishlist.length > 0) {
          const mergedWishlist = mergeWishlistLists(serverWishlist, guestWishlist);
          setWishlist(mergedWishlist);
          writeGuestStorage(GUEST_WISHLIST_KEY, []);
          api.updateWishlist(mergedWishlist).catch((err) => console.error('Failed to merge guest wishlist:', err));
        } else {
          setWishlist(serverWishlist);
        }

        if (user.appliedCoupon) {
          setAppliedCouponState(user.appliedCoupon);
          if (guestCoupon) writeGuestStorage(GUEST_COUPON_KEY, null);
        } else if (guestCoupon) {
          setAppliedCouponState(guestCoupon);
          writeGuestStorage(GUEST_COUPON_KEY, null);
          api.updateAppliedCoupon(guestCoupon).catch(() => {});
        } else {
          setAppliedCouponState(null);
        }
      } else {
        setCart(Array.isArray(guestCart) ? guestCart : []);
        setWishlist(Array.isArray(guestWishlist) ? guestWishlist : []);
        setAppliedCouponState(guestCoupon || null);
      }
    }

    hydrateAndMerge();
    return () => { cancelled = true; };
  }, [user]);

  const showNotification = (msg) => {
    setToastMessage(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 5000);
  };

  // Sync cart to MongoDB Database (or guest localStorage when logged out)
  const syncCartToDB = (updatedCart) => {
    if (user) {
      api.updateCart(updatedCart).catch((err) => {
        console.error('Failed to sync cart with database:', err);
      });
    } else {
      writeGuestStorage(GUEST_CART_KEY, updatedCart);
    }
  };

  // Sync wishlist to MongoDB Database (or guest localStorage when logged out)
  const syncWishlistToDB = (updatedWishlist) => {
    if (user) {
      api.updateWishlist(updatedWishlist).catch((err) => {
        console.error('Failed to sync wishlist with database:', err);
      });
    } else {
      writeGuestStorage(GUEST_WISHLIST_KEY, updatedWishlist);
    }
  };

  // Set & Sync applied coupon to MongoDB Database (or guest localStorage)
  const applyCoupon = async (couponData) => {
    setAppliedCouponState(couponData);
    if (user) {
      try {
        await api.updateAppliedCoupon(couponData);
      } catch (err) {
        console.error('Failed to sync coupon with database:', err);
      }
    } else {
      writeGuestStorage(GUEST_COUPON_KEY, couponData);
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
    } else {
      writeGuestStorage(GUEST_COUPON_KEY, null);
    }
  };

  // Add to cart - Works for both guests and signed-in users
  const addToCart = (product, qty = 1) => {

    const variantTag = product.selectedVariant || product.unit || product.netQuantity || '';
    const cartItemId = variantTag ? `${product._id || product.id}_${variantTag}` : `${product._id || product.id}`;

    setCart((prev) => {
      const existing = prev.find((item) => (item.cartItemId || item._id || item.id) === cartItemId || (!item.cartItemId && (item._id || item.id) === (product._id || product.id)));
      let nextCart;
      const displayLabel = product.selectedVariant ? `${product.name} (${product.selectedVariant})` : product.name;
      if (existing) {
        showNotification(`Updated ${displayLabel} quantity to ${existing.quantity + qty}!`);
        nextCart = prev.map((item) => {
          const isMatch = (item.cartItemId || item._id || item.id) === cartItemId || (!item.cartItemId && (item._id || item.id) === (product._id || product.id));
          return isMatch ? { ...item, quantity: item.quantity + qty } : item;
        });
      } else {
        showNotification(`Added ${displayLabel} to Cart!`);
        nextCart = [...prev, { ...product, cartItemId, quantity: qty }];
      }
      syncCartToDB(nextCart);
      return nextCart;
    });
    return true;
  };

  // Add all products of a Vedic Combo Offer to cart (works for guests & signed-in users)
  const addComboToCart = (offer) => {

    const bundleProducts = Array.isArray(offer?.products) ? offer.products : [];
    if (bundleProducts.length === 0) return false;

    setCart((prev) => {
      let nextCart = [...prev];
      bundleProducts.forEach((product) => {
        if (product.inStock === false || Number(product.stock || 0) <= 0) return;
        const variantTag = product.unit || product.weight || '';
        const cartItemId = variantTag ? `${product._id}_${variantTag}` : `${product._id}`;
        const existingIdx = nextCart.findIndex(
          (item) => (item.cartItemId || item._id || item.id) === cartItemId || (!item.cartItemId && (item._id || item.id) === product._id)
        );
        if (existingIdx !== -1) {
          nextCart[existingIdx] = { ...nextCart[existingIdx], quantity: (Number(nextCart[existingIdx].quantity) || 1) + 1 };
        } else {
          nextCart.push({
            _id: product._id,
            id: product._id,
            name: product.name,
            slug: product.slug,
            category: product.category,
            price: product.price,
            originalPrice: product.originalPrice || product.price,
            unit: product.unit || 'Standard Pack',
            selectedVariant: product.unit || '',
            image: product.image || '/logo.png',
            images: product.image ? [product.image] : ['/logo.png'],
            stock: product.stock,
            inStock: product.inStock,
            freeShipping: Boolean(product.freeShipping),
            shippingCharge: Number(product.shippingCharge || 0),
            cartItemId,
            quantity: 1,
          });
        }
      });
      syncCartToDB(nextCart);
      return nextCart;
    });
    showNotification(`Added "${offer.title || 'Vedic Combo'}" to Cart! Combo discount applies automatically.`);
    return true;
  };

  const removeFromCart = (identifier) => {
    setCart((prev) => {
      const nextCart = prev.filter((item) => (item.cartItemId || item._id || item.id) !== identifier && (item._id || item.id) !== identifier);
      syncCartToDB(nextCart);
      return nextCart;
    });
    showNotification('Item removed from cart');
  };

  const updateQuantity = (identifier, newQty) => {
    if (newQty <= 0) {
      removeFromCart(identifier);
      return;
    }
    setCart((prev) => {
      const nextCart = prev.map((item) => {
        const isMatch = (item.cartItemId || item._id || item.id) === identifier || (item._id || item.id) === identifier;
        return isMatch ? { ...item, quantity: newQty } : item;
      });
      syncCartToDB(nextCart);
      return nextCart;
    });
  };

  const clearCart = () => {
    setCart([]);
    syncCartToDB([]);
  };

  // Toggle wishlist - Works for both guests and signed-in users
  const toggleWishlist = (product) => {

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

  const cartCount = cart.reduce((total, item) => total + (Number(item.quantity) || 1), 0);
  const cartSubtotal = fromPaise(
    cart.reduce((totalPaise, item) => totalPaise + toPaise(item.price) * (Number(item.quantity) || 1), 0)
  );

  // Live-recalculate applied coupon discount whenever cart subtotal changes (supports percentage, minOrderValue & expiry checks)
  const appliedCouponCode = appliedCoupon?.code || '';
  const appliedCouponDiscount = Number(appliedCoupon?.appliedDiscount || 0);
  const appliedCouponExpiry = appliedCoupon?.expiryDate || '';
  useEffect(() => {
    if (!appliedCouponCode) return;
    if (!Array.isArray(cart) || cart.length === 0 || cartSubtotal <= 0) {
      setAppliedCouponState(null);
      if (user) {
        api.updateAppliedCoupon(null).catch(() => {});
      }
      return;
    }

    if (appliedCouponExpiry && new Date(appliedCouponExpiry).getTime() <= Date.now()) {
      setAppliedCouponState(null);
      if (user) {
        api.updateAppliedCoupon(null).catch(() => {});
      }
      showNotification(`Coupon ${appliedCouponCode} has expired and was removed.`);
      return;
    }

    let cancelled = false;
    api.applyCoupon({
      code: appliedCouponCode,
      subtotal: cartSubtotal,
      email: user?.email || ''
    }).then((res) => {
      if (cancelled) return;
      if (res && res.success && res.coupon) {
        const nextDisc = Number(res.coupon.appliedDiscount || 0);
        if (Math.abs(nextDisc - appliedCouponDiscount) > 0.009 || (!appliedCouponExpiry && res.coupon.expiryDate)) {
          setAppliedCouponState(res.coupon);
          if (user) {
            api.updateAppliedCoupon(res.coupon).catch(() => {});
          }
        }
      } else {
        setAppliedCouponState(null);
        if (user) {
          api.updateAppliedCoupon(null).catch(() => {});
        }
        if (res?.message) {
          showNotification(`Coupon ${appliedCouponCode} removed: ${res.message}`);
        }
      }
    }).catch(() => {});

    return () => { cancelled = true; };
  }, [cartSubtotal, cart.length, appliedCouponCode, appliedCouponDiscount, appliedCouponExpiry, user]);

  // Auto-remove applied coupon the exact moment its expiryDate passes
  useEffect(() => {
    if (!appliedCouponCode || !appliedCouponExpiry) return;
    const msLeft = new Date(appliedCouponExpiry).getTime() - Date.now();
    if (msLeft <= 0) {
      setAppliedCouponState(null);
      if (user) {
        api.updateAppliedCoupon(null).catch(() => {});
      }
      showNotification(`Coupon ${appliedCouponCode} has expired and was removed.`);
      return;
    }
    if (msLeft > 2147483647) return;
    const timer = setTimeout(() => {
      setAppliedCouponState(null);
      if (user) {
        api.updateAppliedCoupon(null).catch(() => {});
      }
      showNotification(`Coupon ${appliedCouponCode} has expired and was removed.`);
    }, msLeft);
    return () => clearTimeout(timer);
  }, [appliedCouponCode, appliedCouponExpiry, user]);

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
        comboOffers,
        comboDiscount,
        appliedCombos,
        addComboToCart,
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
