"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Box,
  Loader2,
  Package,
  Plus,
  Search,
  Smartphone,
  Upload,
  X,
} from "lucide-react";
import { adminApi, ApiError } from "@/lib/api";
import type { Brand, Category, ProductListItem } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { slugify } from "@/lib/utils";

const STATUS_FILTERS = [
  { value: "", label: "All" },
  { value: "ACTIVE", label: "Active" },
  { value: "DRAFT", label: "Drafts" },
  { value: "ARCHIVED", label: "Archived" },
];

export default function AdminProductsPage() {
  const router = useRouter();
  const imageInputRef = useRef<HTMLInputElement>(null);
  const modelInputRef = useRef<HTMLInputElement>(null);

  const [products, setProducts] = useState<ProductListItem[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [brandId, setBrandId] = useState("");
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);
  const [shortDescription, setShortDescription] = useState("");
  const [description, setDescription] = useState("");
  const [trackingType, setTrackingType] = useState<"IMEI" | "QUANTITY">(
    "IMEI"
  );
  const [initialSku, setInitialSku] = useState("");
  const [initialPrice, setInitialPrice] = useState("");
  const [initialCompareAtPrice, setInitialCompareAtPrice] = useState("");
  const [initialBarcode, setInitialBarcode] = useState("");
  const [metaTitle, setMetaTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [modelFile, setModelFile] = useState<File | null>(null);
  const [openEditorAfterCreate, setOpenEditorAfterCreate] = useState(true);

  const [isCreating, setIsCreating] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadProducts = useCallback(async () => {
    try {
      const res = await adminApi.listProducts({
        page: 1,
        limit: 50,
        status: statusFilter || undefined,
        search: search.trim() || undefined,
      });
      setProducts(res.data);
    } catch {
      // Handled gracefully.
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  useEffect(() => {
    Promise.all([adminApi.listBrands(), adminApi.listCategories()])
      .then(([b, c]) => {
        setBrands(b.data);
        setCategories(c.data);
        if (b.data[0]) setBrandId(b.data[0].brandId);
        if (c.data[0]) setSelectedCategoryIds([c.data[0].categoryId]);
      })
      .catch(() => {});
  }, []);

  const toggleCategory = (id: string) => {
    setSelectedCategoryIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const resetForm = () => {
    setName("");
    setSlug("");
    setShortDescription("");
    setDescription("");
    setInitialSku("");
    setInitialPrice("");
    setInitialCompareAtPrice("");
    setInitialBarcode("");
    setMetaTitle("");
    setMetaDescription("");
    setImageFiles([]);
    setModelFile(null);
    if (imageInputRef.current) imageInputRef.current.value = "";
    if (modelInputRef.current) modelInputRef.current.value = "";
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setErrorMsg(null);

    if (initialSku.trim() && !initialPrice.trim()) {
      setErrorMsg("Please enter a price for the initial variant SKU.");
      return;
    }

    setIsCreating(true);
    let createdProductId: string | null = null;

    try {
      const created = await adminApi.createProduct({
        brandId,
        name: name.trim(),
        slug: slug.trim() || slugify(name),
        shortDescription: shortDescription.trim() || null,
        description: description.trim() || null,
        inventoryTrackingType: trackingType,
        metaTitle: metaTitle.trim() || null,
        metaDescription: metaDescription.trim() || null,
        categoryIds: selectedCategoryIds,
        variants: initialSku.trim()
          ? [
              {
                sku: initialSku.trim(),
                barcode: initialBarcode.trim() || null,
                price: initialPrice.trim(),
                compareAtPrice: initialCompareAtPrice.trim() || null,
              },
            ]
          : [],
      });

      createdProductId = created.data.productId;

      if (imageFiles.length > 0) {
        const imgFd = new FormData();
        imageFiles.forEach((file) => imgFd.append("images", file));
        await adminApi.uploadImages(createdProductId, imgFd);
      }

      if (modelFile) {
        const modelFd = new FormData();
        modelFd.append("model", modelFile);
        await adminApi.uploadModel3D(createdProductId, modelFd);
      }

      resetForm();
      setShowCreate(false);

      if (openEditorAfterCreate) {
        router.push(`/admin/products/${createdProductId}`);
        return;
      }

      setFeedback("Product created as DRAFT (with selected media uploaded).");
      await loadProducts();
    } catch (error) {
      const msg =
        error instanceof ApiError
          ? error.message
          : "Failed to complete product creation.";
      if (createdProductId) {
        setErrorMsg(
          `Product #${createdProductId} was created as DRAFT, but media upload failed: ${msg}. Click Edit on the product to retry.`
        );
        await loadProducts();
      } else {
        setErrorMsg(msg);
      }
    } finally {
      setIsCreating(false);
    }
  };

  const handleStatusChange = async (
    productId: string,
    nextStatus: "DRAFT" | "ACTIVE"
  ) => {
    setFeedback(null);
    setErrorMsg(null);
    try {
      await adminApi.updateProductStatus(productId, nextStatus);
      setFeedback(`Product updated to ${nextStatus}.`);
      await loadProducts();
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError ? error.message : "Failed to change status."
      );
    }
  };

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-950">
            Products
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Create listings, manage variants, media, and stock availability
          </p>
        </div>

        <Button onClick={() => setShowCreate(true)} className="gap-1.5">
          <Plus className="h-4 w-4" />
          New Product
        </Button>
      </div>

      {feedback && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {feedback}
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {errorMsg}
        </div>
      )}

      {/* Search & Status Pills */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex gap-1.5 overflow-x-auto pb-1 sm:pb-0 no-scrollbar">
          {STATUS_FILTERS.map((tab) => {
            const active = statusFilter === tab.value;
            return (
              <button
                key={tab.value || "all"}
                type="button"
                onClick={() => setStatusFilter(tab.value)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                  active
                    ? "bg-slate-950 text-white shadow-2xs"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products..."
            className="h-10 pl-9 bg-white"
          />
        </div>
      </div>

      {/* Product List */}
      {isLoading ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-center text-sm text-slate-400">
          Loading products...
        </div>
      ) : products.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center space-y-2">
          <Package className="mx-auto h-8 w-8 text-slate-300" />
          <p className="text-sm font-medium text-slate-700">
            No matching products
          </p>
          <p className="text-xs text-slate-400">
            Click &ldquo;New Product&rdquo; to add your first smartphone or
            accessory.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200/80 bg-white shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">Brand</th>
                  <th className="py-3 px-4">Tracking</th>
                  <th className="py-3 px-4">Variants</th>
                  <th className="py-3 px-4">Stock</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((product) => {
                  const totalAvailable = product.variants.reduce(
                    (sum, v) => sum + (v.availableQuantity ?? 0),
                    0
                  );
                  const thumb = product.images[0]?.imageUrl;
                  const hasModel = (product.models3D?.length ?? 0) > 0;

                  return (
                    <tr
                      key={product.productId}
                      className="hover:bg-slate-50/60 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3 min-w-[200px]">
                          <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-slate-200/80 bg-slate-100 flex items-center justify-center">
                            {thumb ? (
                              <Image
                                src={thumb}
                                alt={product.name}
                                fill
                                sizes="40px"
                                className="object-cover"
                              />
                            ) : hasModel ? (
                              <Box className="h-4 w-4 text-blue-600" />
                            ) : (
                              <Smartphone className="h-4 w-4 text-slate-400" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <Link
                              href={`/admin/products/${product.productId}`}
                              className="font-semibold text-slate-950 hover:text-blue-600 line-clamp-1"
                            >
                              {product.name}
                            </Link>
                            {product.status === "ACTIVE" &&
                              totalAvailable === 0 && (
                                <p className="text-[11px] text-amber-600">
                                  Needs stock in Inventory
                                </p>
                              )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                        {product.brand.name}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <Badge>{product.inventoryTrackingType}</Badge>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                        {product.variants.length}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <Badge
                          variant={
                            totalAvailable > 0 ? "success" : "destructive"
                          }
                        >
                          {totalAvailable} in stock
                        </Badge>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <Badge
                          variant={
                            product.status === "ACTIVE"
                              ? "success"
                              : product.status === "ARCHIVED"
                              ? "destructive"
                              : "warning"
                          }
                        >
                          {product.status}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <Link href={`/admin/products/${product.productId}`}>
                            <Button variant="outline" size="sm">
                              Edit
                            </Button>
                          </Link>
                          {product.status === "DRAFT" && (
                            <Button
                              size="sm"
                              onClick={() =>
                                void handleStatusChange(
                                  product.productId,
                                  "ACTIVE"
                                )
                              }
                            >
                              Publish
                            </Button>
                          )}
                          {product.status === "ACTIVE" && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                void handleStatusChange(
                                  product.productId,
                                  "DRAFT"
                                )
                              }
                            >
                              Draft
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create Product Centered Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => !isCreating && setShowCreate(false)}
            aria-hidden="true"
          />

          <form
            onSubmit={handleCreate}
            className="relative z-10 flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h2 className="text-base font-bold text-slate-950">
                  Add New Product
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Starts as DRAFT until you publish it to the store
                </p>
              </div>
              <button
                type="button"
                disabled={isCreating}
                onClick={() => setShowCreate(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {/* Basics */}
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 space-y-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Basic Information
                </p>
                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      Product Name *
                    </label>
                    <Input
                      required
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        setSlug(slugify(e.target.value));
                      }}
                      placeholder="Samsung Galaxy S25 Ultra"
                      className="bg-white"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      Slug *
                    </label>
                    <Input
                      required
                      value={slug}
                      onChange={(e) => setSlug(e.target.value)}
                      placeholder="samsung-galaxy-s25-ultra"
                      className="bg-white font-mono text-xs"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      Brand *
                    </label>
                    <select
                      required
                      value={brandId}
                      onChange={(e) => setBrandId(e.target.value)}
                      className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
                    >
                      {brands.map((b) => (
                        <option key={b.brandId} value={b.brandId}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      Inventory Tracking *
                    </label>
                    <select
                      value={trackingType}
                      onChange={(e) =>
                        setTrackingType(e.target.value as "IMEI" | "QUANTITY")
                      }
                      className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
                    >
                      <option value="IMEI">IMEI (Serialized Phones)</option>
                      <option value="QUANTITY">QUANTITY (Accessories)</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-1.5 block text-xs font-medium text-slate-600">
                      Categories
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {categories.map((c) => {
                        const selected = selectedCategoryIds.includes(
                          c.categoryId
                        );
                        return (
                          <button
                            key={c.categoryId}
                            type="button"
                            onClick={() => toggleCategory(c.categoryId)}
                            className={`rounded-full border px-3 py-1 text-xs font-medium cursor-pointer transition-colors ${
                              selected
                                ? "border-slate-950 bg-slate-950 text-white"
                                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                            }`}
                          >
                            {c.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      Short Description
                    </label>
                    <Input
                      value={shortDescription}
                      onChange={(e) => setShortDescription(e.target.value)}
                      placeholder="Brief highlight shown on product cards"
                      className="bg-white"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      Full Description
                    </label>
                    <textarea
                      rows={3}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Detailed product overview..."
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                    />
                  </div>
                </div>
              </div>

              {/* Initial Variant */}
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 space-y-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Initial Variant (Optional)
                </p>
                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      SKU
                    </label>
                    <Input
                      value={initialSku}
                      onChange={(e) => setInitialSku(e.target.value)}
                      placeholder="SAM-S25U-256"
                      className="bg-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      Price (ETB)
                    </label>
                    <Input
                      value={initialPrice}
                      onChange={(e) => setInitialPrice(e.target.value)}
                      placeholder="85000.00"
                      className="bg-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      Compare-at Price
                    </label>
                    <Input
                      value={initialCompareAtPrice}
                      onChange={(e) => setInitialCompareAtPrice(e.target.value)}
                      placeholder="Optional original price"
                      className="bg-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      Barcode
                    </label>
                    <Input
                      value={initialBarcode}
                      onChange={(e) => setInitialBarcode(e.target.value)}
                      placeholder="Optional barcode"
                      className="bg-white"
                    />
                  </div>
                </div>
              </div>

              {/* Media Upload */}
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 space-y-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Product Media (Optional)
                </p>
                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div className="rounded-xl border border-dashed border-slate-300 bg-white p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                        <Upload className="h-3.5 w-3.5 text-blue-600" />
                        Photos
                      </span>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => imageInputRef.current?.click()}
                      >
                        {imageFiles.length > 0 ? "Change" : "Choose"}
                      </Button>
                    </div>
                    <input
                      ref={imageInputRef}
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) =>
                        setImageFiles(Array.from(e.target.files ?? []))
                      }
                      className="hidden"
                    />
                    <p className="text-xs text-slate-500 truncate">
                      {imageFiles.length > 0
                        ? `${imageFiles.length} image(s) selected`
                        : "JPEG, PNG, WebP (max 5 MB)"}
                    </p>
                  </div>

                  <div className="rounded-xl border border-dashed border-slate-300 bg-white p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                        <Box className="h-3.5 w-3.5 text-blue-600" />
                        3D Model
                      </span>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => modelInputRef.current?.click()}
                      >
                        {modelFile ? "Change" : "Choose"}
                      </Button>
                    </div>
                    <input
                      ref={modelInputRef}
                      type="file"
                      accept=".glb,.gltf"
                      onChange={(e) =>
                        setModelFile(e.target.files?.[0] ?? null)
                      }
                      className="hidden"
                    />
                    <p className="text-xs text-slate-500 truncate">
                      {modelFile
                        ? `${modelFile.name} (${(
                            modelFile.size /
                            (1024 * 1024)
                          ).toFixed(2)} MB)`
                        : ".glb / .gltf (under 10 MB)"}
                    </p>
                  </div>
                </div>
              </div>

              {/* SEO */}
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 space-y-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  SEO Metadata (Optional)
                </p>
                <div className="grid gap-3.5 sm:grid-cols-2">
                  <Input
                    value={metaTitle}
                    onChange={(e) => setMetaTitle(e.target.value)}
                    placeholder="Meta Title"
                    className="bg-white"
                  />
                  <Input
                    value={metaDescription}
                    onChange={(e) => setMetaDescription(e.target.value)}
                    placeholder="Meta Description"
                    className="bg-white"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer px-1">
                <input
                  type="checkbox"
                  checked={openEditorAfterCreate}
                  onChange={(e) => setOpenEditorAfterCreate(e.target.checked)}
                />
                Open full product editor immediately after saving
              </label>
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 bg-slate-50 px-6 py-4">
              <Button
                type="button"
                variant="outline"
                disabled={isCreating}
                onClick={() => setShowCreate(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isCreating} className="gap-2">
                {isCreating && <Loader2 className="h-4 w-4 animate-spin" />}
                {isCreating ? "Creating..." : "Create Product"}
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
