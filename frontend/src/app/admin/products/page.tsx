"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Box, Loader2, Plus, Search, Upload } from "lucide-react";
import { adminApi, ApiError } from "@/lib/api";
import type { Brand, Category, ProductListItem } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { slugify } from "@/lib/utils";

export default function AdminProductsPage() {
  const router = useRouter();
  const imageInputRef = useRef<HTMLInputElement>(null);
  const modelInputRef = useRef<HTMLInputElement>(null);

  const [products, setProducts] = useState<ProductListItem[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-950">Products</h1>
          <p className="text-sm text-slate-500">
            Create, edit, publish, and manage product variants, media, and stock
          </p>
        </div>

        <Button onClick={() => setShowCreate((v) => !v)} className="gap-1.5">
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

      {showCreate && (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-950">
              Add New Product
            </h2>
            <span className="text-xs text-slate-500">
              Starts as DRAFT until published
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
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
                Inventory Tracking Type *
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
                Categories (select at least one)
              </label>
              <div className="flex flex-wrap gap-2">
                {categories.map((c) => {
                  const selected = selectedCategoryIds.includes(c.categoryId);
                  return (
                    <button
                      key={c.categoryId}
                      type="button"
                      onClick={() => toggleCategory(c.categoryId)}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                        selected
                          ? "border-blue-600 bg-blue-50 text-blue-700"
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

          {/* Initial Variant */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">
              Initial Variant (Optional — you can add more after saving)
            </p>
            <div className="grid gap-3 sm:grid-cols-4">
              <Input
                value={initialSku}
                onChange={(e) => setInitialSku(e.target.value)}
                placeholder="SKU (e.g. SAM-S25U-256)"
              />
              <Input
                value={initialPrice}
                onChange={(e) => setInitialPrice(e.target.value)}
                placeholder="Price ETB (e.g. 85000.00)"
              />
              <Input
                value={initialCompareAtPrice}
                onChange={(e) => setInitialCompareAtPrice(e.target.value)}
                placeholder="Compare-at Price (optional)"
              />
              <Input
                value={initialBarcode}
                onChange={(e) => setInitialBarcode(e.target.value)}
                placeholder="Barcode (optional)"
              />
            </div>
          </div>

          {/* Product Images & 3D Model right on creation */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                  <Upload className="h-3.5 w-3.5 text-blue-600" />
                  Product Images (JPEG/PNG/WebP)
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => imageInputRef.current?.click()}
                >
                  {imageFiles.length > 0 ? "Change Files" : "Choose Image(s)"}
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
                  ? `${imageFiles.length} image(s): ${imageFiles
                      .map((f) => f.name)
                      .join(", ")}`
                  : "Optional — max 5 MB per image"}
              </p>
            </div>

            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                  <Box className="h-3.5 w-3.5 text-blue-600" />
                  3D Model (.glb / .gltf)
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => modelInputRef.current?.click()}
                >
                  {modelFile ? "Change 3D File" : "Choose .GLB / .GLTF"}
                </Button>
              </div>
              <input
                ref={modelInputRef}
                type="file"
                accept=".glb,.gltf"
                onChange={(e) => setModelFile(e.target.files?.[0] ?? null)}
                className="hidden"
              />
              <p className="text-xs text-slate-500 truncate">
                {modelFile
                  ? `${modelFile.name} (${(
                      modelFile.size /
                      (1024 * 1024)
                    ).toFixed(2)} MB)`
                  : "Optional — under 10 MB for Cloudinary"}
              </p>
            </div>
          </div>

          {/* SEO Metadata */}
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              value={metaTitle}
              onChange={(e) => setMetaTitle(e.target.value)}
              placeholder="Meta Title (optional SEO)"
            />
            <Input
              value={metaDescription}
              onChange={(e) => setMetaDescription(e.target.value)}
              placeholder="Meta Description (optional SEO)"
            />
          </div>

          <label className="flex items-center gap-2 text-xs sm:text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={openEditorAfterCreate}
              onChange={(e) => setOpenEditorAfterCreate(e.target.checked)}
            />
            Open full product editor right after saving (to add specifications,
            variant attributes, or publish)
          </label>

          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={isCreating} className="gap-2">
              {isCreating && <Loader2 className="h-4 w-4 animate-spin" />}
              {isCreating ? "Creating & Uploading..." : "Create Product"}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={isCreating}
              onClick={() => setShowCreate(false)}
            >
              Cancel
            </Button>
          </div>
        </form>
      )}

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative w-full sm:flex-1 sm:min-w-56">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products..."
            className="pl-9"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-11 w-full sm:w-auto rounded-xl border border-slate-200 bg-white px-3 text-sm"
        >
          <option value="">All Statuses</option>
          <option value="DRAFT">DRAFT</option>
          <option value="ACTIVE">ACTIVE</option>
          <option value="ARCHIVED">ARCHIVED</option>
        </select>
      </div>

      {/* List */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden divide-y divide-slate-100">
        {products.map((product) => {
          const totalAvailable = product.variants.reduce(
            (sum, v) => sum + (v.availableQuantity ?? 0),
            0
          );

          return (
            <div
              key={product.productId}
              className="flex flex-wrap items-center justify-between gap-3 p-4"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/admin/products/${product.productId}`}
                    className="font-semibold text-slate-950 hover:text-blue-600"
                  >
                    {product.name}
                  </Link>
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
                  <Badge>{product.inventoryTrackingType}</Badge>
                  <Badge variant={totalAvailable > 0 ? "success" : "destructive"}>
                    {totalAvailable} in stock
                  </Badge>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  {product.brand.name} • {product.variants.length} variant(s)
                  {product.status === "ACTIVE" && totalAvailable === 0
                    ? " — Receive stock in Inventory & Branches so shoppers can buy it"
                    : ""}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Link href={`/admin/products/${product.productId}`}>
                  <Button variant="outline" size="sm">
                    Edit
                  </Button>
                </Link>
                {product.status === "DRAFT" && (
                  <Button
                    size="sm"
                    onClick={() =>
                      void handleStatusChange(product.productId, "ACTIVE")
                    }
                  >
                    Publish
                  </Button>
                )}
                {product.status === "ACTIVE" && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      void handleStatusChange(product.productId, "DRAFT")
                    }
                  >
                    Move to Draft
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
