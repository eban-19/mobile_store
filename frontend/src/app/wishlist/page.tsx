"use client";

import React from "react";
import Link from "next/link";
import { Heart, ShoppingBag } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { useWishlist } from "@/components/providers/wishlist-provider";
import { ProductCard } from "@/components/product/product-card";
import { Button } from "@/components/ui/button";

export default function WishlistPage() {
  const { user, isLoading: authLoading } = useAuth();
  const { wishlist, isLoading } = useWishlist();

  if (!authLoading && !user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center space-y-4">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-500">
          <Heart className="h-7 w-7" />
        </div>
        <h1 className="text-2xl font-bold text-slate-950">Your Wishlist</h1>
        <p className="text-sm text-slate-500">
          Sign in to save your favorite smartphones and accessories across
          sessions.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <Link href="/login?redirect=/wishlist">
            <Button>Sign in</Button>
          </Link>
          <Link href="/products">
            <Button variant="outline">Browse Catalog</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950 flex items-center gap-2">
            <Heart className="h-5 w-5 text-rose-500 fill-rose-500" />
            Saved Items
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {wishlist.items.length} saved item
            {wishlist.items.length === 1 ? "" : "s"} in your wishlist
          </p>
        </div>

        <Link href="/products">
          <Button variant="outline" className="gap-1.5">
            <ShoppingBag className="h-4 w-4" />
            Continue Shopping
          </Button>
        </Link>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : wishlist.items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center space-y-3">
          <Heart className="mx-auto h-10 w-10 text-slate-300" />
          <h2 className="text-base font-semibold text-slate-900">
            Your wishlist is empty
          </h2>
          <p className="text-sm text-slate-500">
            Tap the heart icon on any product to save it for later.
          </p>
          <Link href="/products" className="inline-block pt-1">
            <Button>Explore Products</Button>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
          {wishlist.items.map((item, idx) => (
            <ProductCard
              key={item.wishlistItemId}
              product={item.product}
              index={idx}
            />
          ))}
        </div>
      )}
    </div>
  );
}
