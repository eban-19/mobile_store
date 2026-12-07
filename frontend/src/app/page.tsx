"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { motion } from "motion/react";
import {
  ArrowRight,
  Box,
  MapPin,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Truck,
} from "lucide-react";
import { catalogApi, productsApi, storefrontApi } from "@/lib/api";
import type {
  Brand,
  Category,
  ProductListItem,
  StoreLocation,
  StorefrontSettings,
} from "@/lib/types";
import { ProductCard } from "@/components/product/product-card";
import { ScrollShowcase3D } from "@/components/home/scroll-showcase-3d";
import { Button } from "@/components/ui/button";

export default function HomePage() {
  const heroRef = useRef<HTMLElement>(null);
  const [products, setProducts] = useState<ProductListItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [locations, setLocations] = useState<StoreLocation[]>([]);
  const [storefront, setStorefront] = useState<StorefrontSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!heroRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from(".hero-stagger", {
        y: 18,
        opacity: 0,
        duration: 0.55,
        stagger: 0.08,
        ease: "power2.out",
      });
    }, heroRef);
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    let active = true;

    async function loadHomeData() {
      try {
        const [prodRes, catRes, brandRes, locRes, sfRes] = await Promise.all([
          productsApi.list({ page: 1, limit: 8, sortBy: "createdAt", sortOrder: "desc" }),
          catalogApi.categories(),
          catalogApi.brands(),
          catalogApi.locations(),
          storefrontApi.get().catch(() => null),
        ]);

        if (!active) return;
        setProducts(prodRes.data);
        setCategories(catRes.data);
        setBrands(brandRes.data);
        setLocations(locRes.data);
        if (sfRes?.data) {
          setStorefront(sfRes.data);
        }
      } catch {
        // Storefront renders graceful empty state if API is offline.
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void loadHomeData();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-10 sm:space-y-14">
      {/* Mobile-first Hero with Scroll-Reactive 3D Store Showcase */}
      <section
        ref={heroRef}
        className="relative overflow-hidden bg-slate-950 text-white min-h-[520px] sm:min-h-[580px] flex items-center"
      >
        <ScrollShowcase3D
          heroRef={heroRef}
          heroVisualMode={storefront?.heroVisualMode ?? "PROCEDURAL_3D"}
          backgroundTheme={storefront?.backgroundTheme ?? "AURORA_BLUE"}
          enableParticles={storefront?.enableParticles ?? true}
          scrollRotationSpeed={Number(storefront?.scrollRotationSpeed ?? 1.45)}
          modelUrl={storefront?.heroModelUrl}
          imageUrl={storefront?.heroImageUrl}
        />
        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:py-24">
          <div className="max-w-xl space-y-5 rounded-3xl bg-slate-950/55 p-5 backdrop-blur-md border border-white/10 sm:border-none sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
            <div className="hero-stagger inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-blue-200 backdrop-blur-md shadow-xs">
              <Sparkles className="h-3.5 w-3.5 text-blue-300" />
              {storefront?.heroBadge ?? "Official Smartphones & Accessories"}
            </div>

            <h1 className="hero-stagger text-3xl font-bold tracking-tight sm:text-5xl lg:text-[3.25rem] lg:leading-[1.1] bg-gradient-to-br from-white via-white to-slate-300 bg-clip-text text-transparent">
              {storefront?.heroTitle ??
                "Flagship phones & genuine gear, built for everyday life."}
            </h1>

            <p className="hero-stagger text-sm sm:text-base text-slate-300 leading-relaxed">
              {storefront?.heroSubtitle ??
                "Explore Samsung, Apple, Xiaomi, Tecno, Infinix, and Google Pixel devices with live branch stock, interactive 3D previews, and fast Chapa or cash checkout."}
            </p>

            <div className="hero-stagger flex flex-wrap gap-3 pt-1">
              <Link href={storefront?.primaryCtaHref ?? "/products"}>
                <Button
                  size="lg"
                  className="gap-2 shadow-lg shadow-blue-600/30 transition-all hover:-translate-y-0.5 hover:shadow-blue-500/45"
                >
                  {storefront?.primaryCtaLabel ?? "Browse Catalog"}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              {(storefront?.secondaryCtaLabel ?? "All Accessories") && (
                <Link
                  href={
                    storefront?.secondaryCtaHref ??
                    "/products?sortBy=name&sortOrder=asc"
                  }
                >
                  <Button
                    size="lg"
                    variant="outline"
                    className="border-white/25 bg-white/10 text-white backdrop-blur-md transition-all hover:-translate-y-0.5 hover:bg-white/15"
                  >
                    {storefront?.secondaryCtaLabel ?? "All Accessories"}
                  </Button>
                </Link>
              )}
            </div>
          </div>

          <div className="hero-stagger mt-10 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/[0.06] p-3.5 backdrop-blur-md transition-all hover:border-white/25 hover:bg-white/10">
              <ShieldCheck className="h-5 w-5 text-emerald-400 shrink-0" />
              <div>
                <p className="text-xs font-semibold">IMEI Verified Devices</p>
                <p className="text-[11px] text-slate-300">
                  Authentic stock tracked per unit
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/[0.06] p-3.5 backdrop-blur-md transition-all hover:border-white/25 hover:bg-white/10">
              <Box className="h-5 w-5 text-blue-400 shrink-0" />
              <div>
                <p className="text-xs font-semibold">Interactive 3D Previews</p>
                <p className="text-[11px] text-slate-300">
                  Inspect eligible phones from any angle
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/[0.06] p-3.5 backdrop-blur-md transition-all hover:border-white/25 hover:bg-white/10">
              <Truck className="h-5 w-5 text-amber-400 shrink-0" />
              <div>
                <p className="text-xs font-semibold">Delivery or Branch Pickup</p>
                <p className="text-[11px] text-slate-300">
                  Pay via Chapa, COD, or at pickup
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Strip */}
      {categories.length > 0 && (
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="mx-auto max-w-7xl px-4 sm:px-6"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg sm:text-xl font-bold text-slate-950">
              Shop by Category
            </h2>
            <Link
              href="/products"
              className="text-xs sm:text-sm font-medium text-blue-600 hover:underline"
            >
              View all
            </Link>
          </div>
          <div className="flex gap-2.5 overflow-x-auto pb-2 no-scrollbar">
            {categories.map((cat) => (
              <Link
                key={cat.categoryId}
                href={`/products?categoryId=${cat.categoryId}`}
                className="shrink-0 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-400 hover:text-blue-700 hover:shadow-md"
              >
                {cat.name}
              </Link>
            ))}
          </div>
        </motion.section>
      )}

      {/* Brands Strip (single horizontal non-wrapping row) */}
      {brands.length > 0 && (
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.4, delay: 0.05, ease: "easeOut" }}
          className="mx-auto max-w-7xl px-4 sm:px-6"
        >
          <h2 className="text-lg sm:text-xl font-bold text-slate-950 mb-4">
            Featured Brands
          </h2>
          <div className="flex flex-nowrap gap-2.5 overflow-x-auto pb-2 no-scrollbar">
            {brands.map((brand) => (
              <Link
                key={brand.brandId}
                href={`/products?brandId=${brand.brandId}`}
                className="shrink-0 whitespace-nowrap min-w-[120px] sm:min-w-[140px] flex items-center justify-center rounded-2xl border border-slate-200 bg-white px-5 py-3.5 text-center text-sm font-semibold text-slate-800 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-400 hover:text-blue-700 hover:shadow-md"
              >
                {brand.name}
              </Link>
            ))}
          </div>
        </motion.section>
      )}

      {/* Featured Products */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.1 }}
        transition={{ duration: 0.45, ease: "easeOut" }}
        className="mx-auto max-w-7xl px-4 sm:px-6"
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg sm:text-xl font-bold text-slate-950">
            Latest Arrivals
          </h2>
          <Link
            href="/products"
            className="inline-flex items-center gap-1 text-xs sm:text-sm font-medium text-blue-600 hover:underline"
          >
            Explore all
            <ArrowRight className="h-3.5 w-3.5" />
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
        ) : products.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <Smartphone className="mx-auto h-10 w-10 text-slate-300" />
            <h3 className="mt-3 text-base font-semibold text-slate-900">
              No active products yet
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Publish products from the Admin Dashboard to display them here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {products.map((product, index) => (
              <ProductCard
                key={product.productId}
                product={product}
                index={index}
              />
            ))}
          </div>
        )}
      </motion.section>

      {/* Store Location Banner */}
      {locations.length > 0 && (
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          className="mx-auto max-w-7xl px-4 sm:px-6 pb-4"
        >
          <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-white via-white to-slate-50 p-5 sm:p-6 shadow-xs">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-950 mb-3">
              <MapPin className="h-4 w-4 text-blue-600" />
              Visit Our Store Branch
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {locations.map((loc) => (
                <div
                  key={loc.locationId}
                  className="rounded-xl border border-slate-100 bg-slate-50/80 p-3.5 text-sm transition-colors hover:border-blue-200 hover:bg-blue-50/30"
                >
                  <p className="font-semibold text-slate-900">{loc.name}</p>
                  <p className="mt-0.5 text-xs text-slate-600">{loc.address}</p>
                  {loc.phone && (
                    <p className="mt-1 text-xs font-mono text-slate-500">
                      {loc.phone}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </motion.section>
      )}
    </div>
  );
}
