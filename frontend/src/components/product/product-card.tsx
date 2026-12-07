"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "motion/react";
import { Box, Heart, ImageIcon, Smartphone } from "lucide-react";
import { useWishlist } from "@/components/providers/wishlist-provider";
import { Badge } from "@/components/ui/badge";
import { ProductModelViewer } from "@/components/product/product-model-viewer";
import { formatPrice } from "@/lib/utils";
import type { ProductListItem } from "@/lib/types";

export function ProductCard({
  product,
  index = 0,
}: {
  product: ProductListItem;
  index?: number;
}) {
  const primaryImage = product.images[0] ?? null;
  const firstModel = product.models3D?.[0] ?? null;
  const { isSaved, toggleWishlist } = useWishlist();
  const saved = isSaved(product.productId);
  const [isTogglingWishlist, setIsTogglingWishlist] = useState(false);

  // Automatically render 3D on the card when the product has a 3D model and no 2D photo,
  // or allow toggling between Photo and 3D when both exist.
  const [manual3D, setManual3D] = useState<boolean | null>(null);
  const show3D = Boolean(
    firstModel && (manual3D !== null ? manual3D : !primaryImage)
  );

  const prices = product.variants
    .map((v) => Number(v.price))
    .filter(Number.isFinite);
  const minPrice = prices.length > 0 ? Math.min(...prices) : null;
  const maxCompareAt = product.variants
    .map((v) => (v.compareAtPrice ? Number(v.compareAtPrice) : 0))
    .reduce((a, b) => Math.max(a, b), 0);

  const hasStock = product.variants.some((v) => v.inStock);
  const discountPct =
    minPrice !== null && maxCompareAt > minPrice
      ? Math.round(((maxCompareAt - minPrice) / maxCompareAt) * 100)
      : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, delay: Math.min(index * 0.04, 0.24) }}
    >
      <Link
        href={`/products/${product.productId}`}
        className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs transition-all duration-300 hover:-translate-y-1 hover:border-blue-300 hover:shadow-xl hover:shadow-slate-900/5"
      >
        <div className="relative aspect-square w-full overflow-hidden bg-[radial-gradient(circle_at_50%_40%,_#f8fafc_0%,_#f1f5f9_100%)]">
          {show3D && firstModel ? (
            <div className="h-full w-full">
              <ProductModelViewer
                modelUrl={firstModel.modelUrl}
                productName={product.name}
                compact
              />
            </div>
          ) : primaryImage ? (
            <Image
              src={primaryImage.imageUrl}
              alt={primaryImage.altText || product.name}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className="object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-slate-300">
              <Smartphone className="h-12 w-12" />
            </div>
          )}

          <div className="absolute top-2.5 left-2.5 z-10 flex flex-wrap gap-1.5">
            <Badge variant={hasStock ? "success" : "destructive"}>
              {hasStock ? "In Stock" : "Out of Stock"}
            </Badge>
            {discountPct > 0 && (
              <Badge variant="primary" className="shadow-xs">
                -{discountPct}%
              </Badge>
            )}
          </div>

          {firstModel && (
            <div className="absolute top-2.5 right-2.5 z-10">
              {primaryImage ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setManual3D(!show3D);
                  }}
                  className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-slate-800 shadow-xs hover:bg-blue-600 hover:text-white cursor-pointer"
                  aria-label={show3D ? "Show photo" : "Show 3D view"}
                >
                  {show3D ? (
                    <>
                      <ImageIcon className="h-3 w-3" />
                      Photo
                    </>
                  ) : (
                    <>
                      <Box className="h-3 w-3 text-blue-600" />
                      3D
                    </>
                  )}
                </button>
              ) : (
                <Badge variant="primary" className="gap-1">
                  <Box className="h-3 w-3" />
                  3D
                </Badge>
              )}
            </div>
          )}

          <button
            type="button"
            disabled={isTogglingWishlist}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setIsTogglingWishlist(true);
              void toggleWishlist(
                product.productId,
                `/products/${product.productId}`
              ).finally(() => setIsTogglingWishlist(false));
            }}
            aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
            title={saved ? "Saved to wishlist" : "Save to wishlist"}
            className={`absolute bottom-2.5 right-2.5 z-10 flex h-8 w-8 items-center justify-center rounded-full border shadow-xs backdrop-blur-md transition-all cursor-pointer ${
              saved
                ? "border-rose-200 bg-rose-50/95 text-rose-600"
                : "border-slate-200/80 bg-white/90 text-slate-600 hover:border-rose-200 hover:text-rose-600"
            }`}
          >
            <Heart className={`h-4 w-4 ${saved ? "fill-rose-500" : ""}`} />
          </button>
        </div>

        <div className="flex flex-1 flex-col p-3.5 sm:p-4">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-600">
            {product.brand.name}
          </span>
          <h3 className="mt-1 line-clamp-2 text-sm sm:text-base font-semibold text-slate-900 group-hover:text-blue-700">
            {product.name}
          </h3>
          {product.shortDescription && (
            <p className="mt-1 line-clamp-2 text-xs text-slate-500">
              {product.shortDescription}
            </p>
          )}

          <div className="mt-auto pt-3 flex items-baseline gap-2 flex-wrap">
            <span className="text-sm sm:text-base font-bold text-slate-950 font-mono">
              {minPrice !== null ? formatPrice(minPrice) : "View options"}
            </span>
            {minPrice !== null && maxCompareAt > minPrice && (
              <span className="text-xs text-slate-400 line-through font-mono">
                {formatPrice(maxCompareAt)}
              </span>
            )}
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
