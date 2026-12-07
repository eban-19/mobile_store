"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { wishlistApi } from "@/lib/api";
import type { Wishlist } from "@/lib/types";
import { useAuth } from "./auth-provider";

const EMPTY_WISHLIST: Wishlist = {
  wishlistId: null,
  name: "Saved Items",
  items: [],
};

interface WishlistContextValue {
  wishlist: Wishlist;
  isLoading: boolean;
  savedProductIds: Set<string>;
  isSaved: (productId: string) => boolean;
  toggleWishlist: (productId: string, redirectTo?: string) => Promise<boolean>;
  refreshWishlist: () => Promise<void>;
}

const WishlistContext = createContext<WishlistContextValue | undefined>(
  undefined
);

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const [wishlist, setWishlist] = useState<Wishlist>(EMPTY_WISHLIST);
  const [isLoading, setIsLoading] = useState(true);

  const refreshWishlist = useCallback(async () => {
    if (!user) {
      setWishlist(EMPTY_WISHLIST);
      setIsLoading(false);
      return;
    }

    try {
      const res = await wishlistApi.get();
      setWishlist(res.data);
    } catch {
      setWishlist(EMPTY_WISHLIST);
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!authLoading) {
      void refreshWishlist();
    }
  }, [authLoading, user?.userId, refreshWishlist]);

  const savedProductIds = useMemo(
    () => new Set(wishlist.items.map((item) => item.productId)),
    [wishlist.items]
  );

  const isSaved = useCallback(
    (productId: string) => savedProductIds.has(productId),
    [savedProductIds]
  );

  const toggleWishlist = useCallback(
    async (productId: string, redirectTo?: string) => {
      if (!user) {
        const target = redirectTo || "/";
        router.push(`/login?redirect=${encodeURIComponent(target)}`);
        return false;
      }

      const res = await wishlistApi.toggleItem(productId);
      setWishlist(res.data.wishlist);
      return res.data.saved;
    },
    [user, router]
  );

  return (
    <WishlistContext.Provider
      value={{
        wishlist,
        isLoading,
        savedProductIds,
        isSaved,
        toggleWishlist,
        refreshWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist(): WishlistContextValue {
  const ctx = useContext(WishlistContext);
  if (!ctx) {
    throw new Error("useWishlist must be used inside WishlistProvider");
  }
  return ctx;
}
