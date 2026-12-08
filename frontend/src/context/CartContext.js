"use client";

import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { useAuth } from './AuthContext';
import { api } from '../lib/api';
import { toPaise, fromPaise } from '../lib/pricing';

const CartContext = createContext();

export function CartProvider({ children }) {
  const { user, requireAuth } = useAuth();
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
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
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

  // Add all products of a Vedic Combo Offer to cart in one atomic DB sync
  const addComboToCart = (offer) => {
    const isAllowed = requireAuth(
      null,
      'Please log in first to add Discounts & Vedic Combo Offers to your cart!'
    );
    if (!isAllowed) return false;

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
