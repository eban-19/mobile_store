"use client";

import React, { Suspense, use, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  Box,
  Check,
  Heart,
  ImageIcon,
  Minus,
  Plus,
  ShoppingBag,
  Smartphone,
} from "lucide-react";
import { ApiError, productsApi } from "@/lib/api";
import type { ProductDetail, ProductVariantDetail } from "@/lib/types";
import { useCart } from "@/components/providers/cart-provider";
import { useWishlist } from "@/components/providers/wishlist-provider";
import { ProductModelViewer } from "@/components/product/product-model-viewer";
import { ProductReviews } from "@/components/product/product-reviews";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/utils";

function ProductDetailContent({
  params,
}: {
  params: Promise<{ productId: string }>;
}) {
  const { productId } = use(params);
  const { addItem } = useCart();
  const { isSaved, toggleWishlist } = useWishlist();
  const [isTogglingSave, setIsTogglingSave] = useState(false);

  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [selectedVariantId, setSelectedVariantId] = useState<string>("");
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [manualViewMode, setManualViewMode] = useState<"gallery" | "3d" | null>(
    null
  );
  const [quantity, setQuantity] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    setIsLoading(true);

    productsApi
      .getById(productId)
      .then((res) => {
        if (!active) return;
        setProduct(res.data);
        const firstInStock =
          res.data.variants.find((v) => v.inStock) ?? res.data.variants[0];
        if (firstInStock) {
          setSelectedVariantId(firstInStock.variantId);
        }
      })
      .catch(() => {
        if (!active) return;
        setProduct(null);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [productId]);

  const selectedVariant: ProductVariantDetail | null = useMemo(() => {
    if (!product) return null;
    return (
      product.variants.find((v) => v.variantId === selectedVariantId) ??
      product.variants[0] ??
      null
    );
  }, [product, selectedVariantId]);

  const galleryImages = useMemo(() => {
    if (!product) return [];
    const variantImgs = selectedVariant?.images ?? [];
    return variantImgs.length > 0 ? variantImgs : product.images;
  }, [product, selectedVariant]);

  const activeModel = useMemo(() => {
    if (!product) return null;
    return selectedVariant?.models3D[0] ?? product.models3D[0] ?? null;
  }, [product, selectedVariant]);

  // Default to 3D view automatically whenever an active 3D model exists.
  const viewMode: "gallery" | "3d" = activeModel
    ? manualViewMode ?? "3d"
    : "gallery";

  useEffect(() => {
    setSelectedImageIndex(0);
  }, [selectedVariantId]);

  const handleAddToCart = async () => {
    if (!selectedVariant) return;
    setIsAdding(true);
    setFeedback(null);

    try {
      await addItem(selectedVariant.variantId, quantity);
      setFeedback({
        type: "success",
        message: "Added to your shopping cart.",
      });
    } catch (error) {
      setFeedback({
        type: "error",
        message:
          error instanceof ApiError
            ? error.message
            : "Could not add item to cart.",
      });
    } finally {
      setIsAdding(false);
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-2">
          <div className="aspect-square animate-pulse rounded-2xl bg-slate-200" />
          <div className="space-y-4">
            <div className="h-8 w-2/3 animate-pulse rounded-lg bg-slate-200" />
            <div className="h-6 w-1/3 animate-pulse rounded-lg bg-slate-200" />
            <div className="h-32 animate-pulse rounded-xl bg-slate-200" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <Smartphone className="mx-auto h-12 w-12 text-slate-300" />
        <h1 className="mt-4 text-xl font-bold text-slate-900">
          Product not found
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          This product may no longer be available.
        </p>
        <Link href="/products" className="mt-6 inline-block">
          <Button variant="outline">Back to catalog</Button>
        </Link>
      </div>
    );
  }

  const availableQty = selectedVariant?.availableQuantity ?? 0;
  const inStock = Boolean(selectedVariant?.inStock && availableQty > 0);
  const currentImage = galleryImages[selectedImageIndex] ?? galleryImages[0];

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <Link
        href="/products"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-950 mb-5"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to catalog
      </Link>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Media / 3D Viewer Column */}
        <div className="lg:col-span-6 space-y-3">
          <div className="relative aspect-square w-full overflow-hidden rounded-2xl border border-slate-200 bg-white">
            {viewMode === "3d" && activeModel ? (
              <ProductModelViewer
                modelUrl={activeModel.modelUrl}
                productName={product.name}
              />
            ) : currentImage ? (
              <Image
                src={currentImage.imageUrl}
                alt={currentImage.altText || product.name}
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-contain p-4"
                priority
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-slate-300">
                <Smartphone className="h-16 w-16" />
              </div>
            )}

            {activeModel && (
              <div className="absolute top-3 right-3 z-10 flex rounded-xl border border-slate-200 bg-white/95 p-1 shadow-xs">
                <button
                  type="button"
                  onClick={() => setManualViewMode("gallery")}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                    viewMode === "gallery"
                      ? "bg-slate-900 text-white"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <ImageIcon className="h-3.5 w-3.5" />
                  Photos
                </button>
                <button
                  type="button"
                  onClick={() => setManualViewMode("3d")}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                    viewMode === "3d"
                      ? "bg-blue-600 text-white"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Box className="h-3.5 w-3.5" />
                  3D View
                </button>
              </div>
            )}
          </div>

          {galleryImages.length > 1 && viewMode === "gallery" && (
            <div className="flex gap-2.5 overflow-x-auto pb-1">
              {galleryImages.map((img, idx) => (
                <button
                  key={img.imageId}
                  type="button"
                  onClick={() => setSelectedImageIndex(idx)}
                  className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border bg-white cursor-pointer ${
                    idx === selectedImageIndex
                      ? "border-blue-600 ring-2 ring-blue-600/20"
                      : "border-slate-200"
                  }`}
                >
                  <Image
                    src={img.imageUrl}
                    alt={img.altText || product.name}
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Info & Variant Selection */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="primary">{product.brand.name}</Badge>
              {product.categories.map((c) => (
                <Badge key={c.categoryId}>{c.category.name}</Badge>
              ))}
            </div>

            <div className="flex items-start justify-between gap-3 mt-3">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
                {product.name}
              </h1>
              <button
                type="button"
                disabled={isTogglingSave}
                onClick={() => {
                  setIsTogglingSave(true);
                  void toggleWishlist(
                    product.productId,
                    `/products/${product.productId}`
                  ).finally(() => setIsTogglingSave(false));
                }}
                aria-label={
                  isSaved(product.productId)
                    ? "Remove from wishlist"
                    : "Save to wishlist"
                }
                className={`shrink-0 inline-flex h-10 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-all cursor-pointer ${
                  isSaved(product.productId)
                    ? "border-rose-200 bg-rose-50 text-rose-600"
                    : "border-slate-200 bg-white text-slate-700 hover:border-rose-200 hover:text-rose-600"
                }`}
              >
                <Heart
                  className={`h-4 w-4 ${
                    isSaved(product.productId) ? "fill-rose-500" : ""
                  }`}
                />
                <span>{isSaved(product.productId) ? "Saved" : "Save"}</span>
              </button>
            </div>

            {product.shortDescription && (
              <p className="mt-2 text-sm sm:text-base text-slate-600">
                {product.shortDescription}
              </p>
            )}
          </div>

          {selectedVariant ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="flex items-baseline gap-2.5">
                  <span className="text-2xl sm:text-3xl font-bold text-slate-950 font-mono">
                    {formatPrice(selectedVariant.price)}
                  </span>
                  {selectedVariant.compareAtPrice &&
                    Number(selectedVariant.compareAtPrice) >
                      Number(selectedVariant.price) && (
                      <span className="text-sm text-slate-400 line-through font-mono">
                        {formatPrice(selectedVariant.compareAtPrice)}
                      </span>
                    )}
                </div>

                <Badge variant={inStock ? "success" : "destructive"}>
                  {inStock ? `${availableQty} in stock` : "Out of stock"}
                </Badge>
              </div>

              <p className="text-xs font-mono text-slate-500">
                SKU: {selectedVariant.sku}
              </p>

              {/* Variant Selector */}
              {product.variants.length > 0 && (
                <div className="space-y-2 pt-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Select Option
                  </p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {product.variants.map((variant) => {
                      const label =
                        variant.attributeValues.length > 0
                          ? variant.attributeValues
                              .map((av) => av.attributeValue.value)
                              .join(" • ")
                          : variant.sku;
                      const isSelected =
                        variant.variantId === selectedVariant.variantId;

                      return (
                        <button
                          key={variant.variantId}
                          type="button"
                          onClick={() => {
                            setSelectedVariantId(variant.variantId);
                            setQuantity(1);
                            setFeedback(null);
                          }}
                          className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm transition-colors cursor-pointer ${
                            isSelected
                              ? "border-blue-600 bg-blue-50/70 text-blue-950 ring-1 ring-blue-600"
                              : "border-slate-200 bg-white text-slate-800 hover:border-slate-300"
                          }`}
                        >
                          <div>
                            <p className="font-semibold">{label}</p>
                            <p className="text-xs font-mono text-slate-500">
                              {formatPrice(variant.price)}
                            </p>
                          </div>
                          {isSelected && (
                            <Check className="h-4 w-4 text-blue-600 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Quantity & Add to Cart */}
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <div className="inline-flex h-11 items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-2 sm:w-36">
                  <button
                    type="button"
                    disabled={quantity <= 1 || !inStock}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-700 hover:bg-white disabled:opacity-40 cursor-pointer"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="text-sm font-semibold font-mono">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    disabled={!inStock || quantity >= availableQty}
                    onClick={() =>
                      setQuantity((q) => Math.min(availableQty, q + 1))
                    }
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-700 hover:bg-white disabled:opacity-40 cursor-pointer"
                    aria-label="Increase quantity"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <Button
                  size="lg"
                  className="flex-1 gap-2"
                  disabled={!inStock || isAdding}
                  onClick={() => void handleAddToCart()}
                >
                  <ShoppingBag className="h-4 w-4" />
                  {isAdding
                    ? "Adding..."
                    : inStock
                    ? "Add to Cart"
                    : "Out of Stock"}
                </Button>
              </div>

              {feedback && (
                <div
                  className={`rounded-xl px-3.5 py-2.5 text-sm ${
                    feedback.type === "success"
                      ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                      : "bg-rose-50 text-rose-800 border border-rose-200"
                  }`}
                >
                  {feedback.message}{" "}
                  {feedback.type === "success" && (
                    <Link
                      href="/cart"
                      className="font-semibold underline ml-1"
                    >
                      View Cart
                    </Link>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-500">
              No active variants are currently available for this product.
            </div>
          )}

          {product.description && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2">
              <h2 className="text-base font-semibold text-slate-950">
                Overview
              </h2>
              <p className="whitespace-pre-line text-sm leading-relaxed text-slate-600">
                {product.description}
              </p>
            </div>
          )}

          {product.specifications.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
              <div className="border-b border-slate-200 px-5 py-3.5">
                <h2 className="text-base font-semibold text-slate-950">
                  Technical Specifications
                </h2>
              </div>
              <dl className="divide-y divide-slate-100">
                {product.specifications.map((spec) => (
                  <div
                    key={spec.specificationId}
                    className="grid grid-cols-3 gap-3 px-5 py-3 text-sm"
                  >
                    <dt className="font-medium text-slate-500">
                      {spec.attribute.name}
                    </dt>
                    <dd className="col-span-2 font-medium text-slate-900">
                      {spec.attribute.dataType === "BOOLEAN"
                        ? spec.value === "true"
                          ? "Yes"
                          : "No"
                        : spec.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </div>

      <ProductReviews productId={product.productId} />
    </div>
  );
}

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ productId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
          <div className="h-96 animate-pulse rounded-2xl bg-slate-200" />
        </div>
      }
    >
      <ProductDetailContent params={params} />
    </Suspense>
  );
}
