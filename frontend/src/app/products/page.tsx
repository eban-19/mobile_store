"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Filter, Search, SlidersHorizontal, Smartphone, X } from "lucide-react";
import { catalogApi, productsApi } from "@/lib/api";
import type {
  Brand,
  Category,
  PaginationMeta,
  ProductListItem,
} from "@/lib/types";
import { ProductCard } from "@/components/product/product-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function ProductsCatalogContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const search = searchParams.get("search") ?? "";
  const brandId = searchParams.get("brandId") ?? "";
  const categoryId = searchParams.get("categoryId") ?? "";
  const sortBy =
    (searchParams.get("sortBy") as "createdAt" | "name") || "createdAt";
  const sortOrder =
    (searchParams.get("sortOrder") as "asc" | "desc") || "desc";
  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);

  const [searchInput, setSearchInput] = useState(search);
  const [products, setProducts] = useState<ProductListItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  useEffect(() => {
    Promise.all([catalogApi.brands(), catalogApi.categories()])
      .then(([b, c]) => {
        setBrands(b.data);
        setCategories(c.data);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setIsLoading(true);

    productsApi
      .list({
        page,
        limit: 12,
        search: search || undefined,
        brandId: brandId || undefined,
        categoryId: categoryId || undefined,
        sortBy,
        sortOrder,
      })
      .then((res) => {
        if (!active) return;
        setProducts(res.data);
        setPagination(res.pagination);
      })
      .catch(() => {
        if (!active) return;
        setProducts([]);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, search, brandId, categoryId, sortBy, sortOrder]);

  const updateParams = useCallback(
    (updates: Record<string, string | undefined>) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [k, v] of Object.entries(updates)) {
        if (!v) {
          next.delete(k);
        } else {
          next.set(k, v);
        }
      }
      if (updates.page === undefined) {
        next.delete("page");
      }
      const qs = next.toString();
      router.push(qs ? `/products?${qs}` : "/products");
    },
    [router, searchParams]
  );

  useEffect(() => {
    if (searchInput.trim() === search.trim()) return;
    const timer = setTimeout(() => {
      updateParams({ search: searchInput.trim() || undefined });
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, search, updateParams]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateParams({ search: searchInput.trim() || undefined });
  };

  const hasActiveFilters = Boolean(search || brandId || categoryId);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950">
            Shop Catalog
          </h1>
          <p className="text-sm text-slate-500">
            {pagination
              ? `${pagination.total} product${pagination.total === 1 ? "" : "s"} available`
              : "Browse smartphones & accessories"}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowFilters((v) => !v)}
            className="lg:hidden gap-1.5"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Filters
          </Button>

          <select
            value={`${sortBy}:${sortOrder}`}
            onChange={(e) => {
              const [sb, so] = e.target.value.split(":");
              updateParams({ sortBy: sb, sortOrder: so });
            }}
            aria-label="Sort products"
            className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs sm:text-sm text-slate-800 focus:border-blue-600 focus:outline-none"
          >
            <option value="createdAt:desc">Newest first</option>
            <option value="createdAt:asc">Oldest first</option>
            <option value="name:asc">Name: A to Z</option>
            <option value="name:desc">Name: Z to A</option>
          </select>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-4 lg:items-start">
        {/* Sidebar Filters — scrolls independently on desktop */}
        <aside
          className={`${
            showFilters ? "block" : "hidden"
          } lg:block space-y-5 rounded-2xl border border-slate-200 bg-white p-4 lg:h-[calc(100vh-11.5rem)] lg:overflow-y-auto no-scrollbar`}
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900">
              <Filter className="h-4 w-4 text-blue-600" />
              Filter Products
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => router.push("/products")}
                className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:underline cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
                Reset
              </button>
            )}
          </div>

          <form onSubmit={handleSearchSubmit} className="space-y-2">
            <label className="text-xs font-medium text-slate-600">
              Search
            </label>
            <div className="flex gap-1.5">
              <div className="relative flex-1 min-w-0">
                <Input
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Model, brand, or SKU..."
                  className="h-9 pr-7 text-xs"
                />
                {searchInput && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchInput("");
                      updateParams({ search: undefined });
                    }}
                    aria-label="Clear sidebar search"
                    className="absolute right-2 top-2.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <Button type="submit" size="sm" variant="secondary">
                <Search className="h-3.5 w-3.5" />
              </Button>
            </div>
          </form>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Category
            </p>
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => updateParams({ categoryId: undefined })}
                className={`w-full text-left rounded-xl px-3 py-1.5 text-sm cursor-pointer ${
                  !categoryId
                    ? "bg-blue-50 font-semibold text-blue-700"
                    : "text-slate-700 hover:bg-slate-50"
                }`}
              >
                All Categories
              </button>
              {categories.map((c) => (
                <button
                  key={c.categoryId}
                  type="button"
                  onClick={() => updateParams({ categoryId: c.categoryId })}
                  className={`w-full text-left rounded-xl px-3 py-1.5 text-sm cursor-pointer ${
                    categoryId === c.categoryId
                      ? "bg-blue-50 font-semibold text-blue-700"
                      : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Brand
            </p>
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => updateParams({ brandId: undefined })}
                className={`w-full text-left rounded-xl px-3 py-1.5 text-sm cursor-pointer ${
                  !brandId
                    ? "bg-blue-50 font-semibold text-blue-700"
                    : "text-slate-700 hover:bg-slate-50"
                }`}
              >
                All Brands
              </button>
              {brands.map((b) => (
                <button
                  key={b.brandId}
                  type="button"
                  onClick={() => updateParams({ brandId: b.brandId })}
                  className={`w-full text-left rounded-xl px-3 py-1.5 text-sm cursor-pointer ${
                    brandId === b.brandId
                      ? "bg-blue-50 font-semibold text-blue-700"
                      : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {b.name}
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Product Grid — scrolls independently on desktop */}
        <div className="lg:col-span-3 space-y-6 lg:h-[calc(100vh-11.5rem)] lg:overflow-y-auto no-scrollbar lg:pr-1">
          {isLoading ? (
            <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white"
                />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
              <Smartphone className="mx-auto h-10 w-10 text-slate-300" />
              <h3 className="mt-3 text-base font-semibold text-slate-900">
                No matching products found
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Try adjusting your search or clearing active filters.
              </p>
              {hasActiveFilters && (
                <Button
                  variant="outline"
                  className="mt-4"
                  onClick={() => router.push("/products")}
                >
                  Clear filters
                </Button>
              )}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3">
                {products.map((product, index) => (
                  <ProductCard
                    key={product.productId}
                    product={product}
                    index={index}
                  />
                ))}
              </div>

              {pagination && pagination.totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 pt-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => updateParams({ page: String(page - 1) })}
                  >
                    Previous
                  </Button>
                  <span className="text-xs sm:text-sm text-slate-600 px-2">
                    Page {pagination.page} of {pagination.totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= pagination.totalPages}
                    onClick={() => updateParams({ page: String(page + 1) })}
                  >
                    Next
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ProductsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
          <div className="h-8 w-48 animate-pulse rounded-lg bg-slate-200" />
        </div>
      }
    >
      <ProductsCatalogContent />
    </Suspense>
  );
}
