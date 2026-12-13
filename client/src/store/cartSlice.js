import { createSlice } from '@reduxjs/toolkit';
import { calculateOrderTotals } from '../../../shared/constants.js';

const CART_STORAGE_KEY = 'shopnest_cart_v1';

function loadCartFromStorage() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persistCart(items) {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota issues
  }
}

const cartSlice = createSlice({
  name: 'cart',
  initialState: {
    items: loadCartFromStorage()
  },
  reducers: {
    addToCart(state, action) {
      const { product, quantity = 1 } = action.payload;
      if (!product || !product.id) return;
      const qtyToAdd = Math.max(1, Math.floor(Number(quantity) || 1));
      const existing = state.items.find((item) => item.productId === product.id);
      const maxStock = Math.max(0, Number(product.stock) || 0);

      if (existing) {
        existing.quantity = Math.min(maxStock || 50, existing.quantity + qtyToAdd);
        existing.price = product.price;
        existing.stock = product.stock;
        existing.image = product.images?.[0]?.url || existing.image;
      } else if (maxStock > 0) {
        state.items.push({
          productId: product.id,
          name: product.name,
          slug: product.slug,
          price: product.price,
          stock: product.stock,
          image: product.images?.[0]?.url || '',
          category: product.category,
          quantity: Math.min(maxStock, qtyToAdd)
        });
      }
      persistCart(state.items);
    },

    updateCartQuantity(state, action) {
      const { productId, quantity } = action.payload;
      const idx = state.items.findIndex((item) => item.productId === productId);
      if (idx === -1) return;

      const parsedQty = Math.floor(Number(quantity) || 0);
      if (parsedQty <= 0) {
        state.items.splice(idx, 1);
      } else {
        const maxStock = Math.max(1, Number(state.items[idx].stock) || 50);
        state.items[idx].quantity = Math.min(maxStock, parsedQty);
      }
      persistCart(state.items);
    },

    removeFromCart(state, action) {
      const productId = action.payload;
      state.items = state.items.filter((item) => item.productId !== productId);
      persistCart(state.items);
    },

    clearCart(state) {
      state.items = [];
      persistCart(state.items);
    }
  }
});

export const { addToCart, updateCartQuantity, removeFromCart, clearCart } = cartSlice.actions;

export const selectCartItems = (state) => state.cart.items;
export const selectCartCount = (state) =>
  state.cart.items.reduce((sum, item) => sum + item.quantity, 0);
export const selectCartTotals = (state) => calculateOrderTotals(state.cart.items);

export default cartSlice.reducer;
