"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { cartApi } from "@/lib/api";
import type { Cart } from "@/lib/types";
import { useAuth } from "./auth-provider";

const EMPTY_CART: Cart = {
  cartId: null,
  items: [],
  summary: {
    itemCount: 0,
    totalQuantity: 0,
    subtotal: "0.00",
    hasUnavailableItems: false,
  },
};

interface CartContextValue {
  cart: Cart;
  isLoading: boolean;
  refreshCart: () => Promise<void>;
  addItem: (variantId: string, quantity?: number) => Promise<void>;
  updateItemQuantity: (cartItemId: string, quantity: number) => Promise<void>;
  removeItem: (cartItemId: string) => Promise<void>;
  clearCart: () => Promise<void>;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user, isLoading: authLoading } = useAuth();
  const [cart, setCart] = useState<Cart>(EMPTY_CART);
  const [isLoading, setIsLoading] = useState(true);

  const refreshCart = useCallback(async () => {
    try {
      const res = await cartApi.get();
      setCart(res.data);
    } catch {
      setCart(EMPTY_CART);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading) {
      void refreshCart();
    }
  }, [authLoading, user?.userId, refreshCart]);

  const addItem = useCallback(async (variantId: string, quantity = 1) => {
    const res = await cartApi.addItem({ variantId, quantity });
    setCart(res.data);
  }, []);

  const updateItemQuantity = useCallback(
    async (cartItemId: string, quantity: number) => {
      const res = await cartApi.updateItem(cartItemId, { quantity });
      setCart(res.data);
    },
    []
  );

  const removeItem = useCallback(async (cartItemId: string) => {
    const res = await cartApi.removeItem(cartItemId);
    setCart(res.data);
  }, []);

  const clearCart = useCallback(async () => {
    const res = await cartApi.clear();
    setCart(res.data);
  }, []);

  return (
    <CartContext.Provider
      value={{
        cart,
        isLoading,
        refreshCart,
        addItem,
        updateItemQuantity,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used inside CartProvider");
  }
  return ctx;
}
