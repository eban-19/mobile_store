"use client";

import React, {
  Suspense,
  use,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  Box,
  Boxes,
  Loader2,
  Pencil,
  Plus,
  Star,
  Trash2,
  Upload,
} from "lucide-react";
import { adminApi, ApiError } from "@/lib/api";
import type {
  Brand,
  Category,
  CategoryAttributeConfig,
  ProductDetail,
  ProductVariantDetail,
} from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatPrice } from "@/lib/utils";

function AdminProductEditorContent({
  params,
}: {
  params: Promise<{ productId: string }>;
}) {
  const { productId } = use(params);

  const imageInputRef = useRef<HTMLInputElement>(null);
  const modelInputRef = useRef<HTMLInputElement>(null);

  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryConfigs, setCategoryConfigs] = useState<
    CategoryAttributeConfig[]
  >([]);
  const [isLoading, setIsLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"details" | "variants" | "media">(
    "details"
  );

  // Product detail fields
  const [editName, setEditName] = useState("");
  const [editSlug, setEditSlug] = useState("");
  const [editBrandId, setEditBrandId] = useState("");
  const [editCategoryIds, setEditCategoryIds] = useState<string[]>([]);
  const [editShortDescription, setEditShortDescription] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editTrackingType, setEditTrackingType] = useState<"IMEI" | "QUANTITY">(
    "IMEI"
  );
  const [editMetaTitle, setEditMetaTitle] = useState("");
  const [editMetaDescription, setEditMetaDescription] = useState("");
  const [isSavingProduct, setIsSavingProduct] = useState(false);

  // New variant fields
  const [newSku, setNewSku] = useState("");
  const [newPrice, setNewPrice] = useState("");
  const [newCompareAtPrice, setNewCompareAtPrice] = useState("");
  const [newBarcode, setNewBarcode] = useState("");

  // Edit variant state
  const [editingVariantId, setEditingVariantId] = useState<string | null>(null);
  const [variantSku, setVariantSku] = useState("");
  const [variantPrice, setVariantPrice] = useState("");
  const [variantCompareAtPrice, setVariantCompareAtPrice] = useState("");
  const [variantBarcode, setVariantBarcode] = useState("");
  const [variantAttrSelections, setVariantAttrSelections] = useState<
    Record<string, Record<string, string>>
  >({});

  // Specifications
  const [specValues, setSpecValues] = useState<Record<string, string>>({});

  // Media uploads
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [imageVariantId, setImageVariantId] = useState("");
  const [isUploadingImages, setIsUploadingImages] = useState(false);
  const [imageStatus, setImageStatus] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [modelFile, setModelFile] = useState<File | null>(null);
  const [modelVariantId, setModelVariantId] = useState("");
  const [isUploadingModel, setIsUploadingModel] = useState(false);
  const [modelStatus, setModelStatus] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const loadProduct = useCallback(async () => {
    try {
      const [res, brandRes, catRes] = await Promise.all([
        adminApi.getProduct(productId),
        adminApi.listBrands(),
        adminApi.listCategories(),
      ]);

      const p = res.data;
      setProduct(p);
      setBrands(brandRes.data);
      setCategories(catRes.data);

      setEditName(p.name);
      setEditSlug(p.slug);
      setEditBrandId(p.brandId);
      setEditCategoryIds(p.categories.map((c) => c.categoryId));
      setEditShortDescription(p.shortDescription ?? "");
      setEditDescription(p.description ?? "");
      setEditTrackingType(p.inventoryTrackingType);
      setEditMetaTitle(p.metaTitle ?? "");
      setEditMetaDescription(p.metaDescription ?? "");

      const initialSpecs: Record<string, string> = {};
      for (const spec of p.specifications) {
        initialSpecs[spec.attributeId] = spec.value;
      }
      setSpecValues(initialSpecs);

      const initialVariantAttrs: Record<string, Record<string, string>> = {};
      for (const v of p.variants) {
        const attrMap: Record<string, string> = {};
        for (const av of v.attributeValues) {
          attrMap[av.attributeId] = av.attributeValueId;
        }
        initialVariantAttrs[v.variantId] = attrMap;
      }
      setVariantAttrSelections(initialVariantAttrs);

      const catIds = p.categories.map((c) => c.categoryId);
      if (catIds.length > 0) {
        const attrLists = await Promise.all(
          catIds.map((id) => adminApi.getCategoryAttributes(id))
        );
        const merged = new Map<string, CategoryAttributeConfig>();
        for (const list of attrLists) {
          for (const cfg of list.data) {
            merged.set(cfg.attributeId, cfg);
          }
        }
        setCategoryConfigs(Array.from(merged.values()));
      } else {
        setCategoryConfigs([]);
      }
    } catch {
      setProduct(null);
    } finally {
      setIsLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    void loadProduct();
  }, [loadProduct]);

  const toggleEditCategory = (id: string) => {
    setEditCategoryIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSaveProductDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingProduct(true);
    setFeedback(null);
    setErrorMsg(null);

    try {
      await adminApi.updateProduct(productId, {
        brandId: editBrandId,
        name: editName.trim(),
        slug: editSlug.trim(),
        shortDescription: editShortDescription.trim() || null,
        description: editDescription.trim() || null,
        inventoryTrackingType: editTrackingType,
        metaTitle: editMetaTitle.trim() || null,
        metaDescription: editMetaDescription.trim() || null,
        categoryIds: editCategoryIds,
      });
      setFeedback("Product details updated.");
      await loadProduct();
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError
          ? error.message
          : "Failed to update product details."
      );
    } finally {
      setIsSavingProduct(false);
    }
  };

  const handleStatusChange = async (nextStatus: "DRAFT" | "ACTIVE") => {
    setFeedback(null);
    setErrorMsg(null);
    try {
      await adminApi.updateProductStatus(productId, nextStatus);
      setFeedback(`Product status changed to ${nextStatus}.`);
      await loadProduct();
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError ? error.message : "Failed to change status."
      );
    }
  };

  const handleArchiveProduct = async () => {
    setFeedback(null);
    setErrorMsg(null);
    try {
      await adminApi.archiveProduct(productId);
      setFeedback("Product archived.");
      await loadProduct();
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError ? error.message : "Failed to archive product."
      );
    }
  };

  const handleCreateVariant = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setErrorMsg(null);
    try {
      await adminApi.createVariant(productId, {
        sku: newSku.trim(),
        price: newPrice.trim(),
        compareAtPrice: newCompareAtPrice.trim() || null,
        barcode: newBarcode.trim() || null,
      });
      setNewSku("");
      setNewPrice("");
      setNewCompareAtPrice("");
      setNewBarcode("");
      setFeedback("Variant added.");
      await loadProduct();
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError ? error.message : "Failed to create variant."
      );
    }
  };

  const startEditingVariant = (v: ProductVariantDetail) => {
    setEditingVariantId(v.variantId);
    setVariantSku(v.sku);
    setVariantPrice(v.price);
    setVariantCompareAtPrice(v.compareAtPrice ?? "");
    setVariantBarcode(v.barcode ?? "");
  };

  const handleSaveVariantEdit = async (variantId: string) => {
    setFeedback(null);
    setErrorMsg(null);
    try {
      await adminApi.updateVariant(productId, variantId, {
        sku: variantSku.trim(),
        price: variantPrice.trim(),
        compareAtPrice: variantCompareAtPrice.trim() || null,
        barcode: variantBarcode.trim() || null,
      });
      setEditingVariantId(null);
      setFeedback("Variant updated.");
      await loadProduct();
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError ? error.message : "Failed to update variant."
      );
    }
  };

  const handleSaveVariantAttributes = async (variantId: string) => {
    setFeedback(null);
    setErrorMsg(null);
    try {
      const selections = variantAttrSelections[variantId] ?? {};
      const payload = Object.entries(selections)
        .filter(([, valueId]) => Boolean(valueId))
        .map(([attributeId, attributeValueId]) => ({
          attributeId,
          attributeValueId,
        }));

      await adminApi.replaceVariantAttributes(productId, variantId, payload);
      setFeedback("Variant attributes saved.");
      await loadProduct();
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError
          ? error.message
          : "Failed to save variant attributes."
      );
    }
  };

  const handleSaveSpecs = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setErrorMsg(null);
    try {
      const specAttrs = categoryConfigs.filter((c) => !c.isVariantAttribute);
      const payload = specAttrs
        .filter((c) => (specValues[c.attributeId] ?? "").trim().length > 0)
        .map((c, idx) => ({
          attributeId: c.attributeId,
          value: specValues[c.attributeId].trim(),
          displayOrder: idx + 1,
        }));

      await adminApi.replaceSpecifications(productId, payload);
      setFeedback("Specifications saved.");
      await loadProduct();
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError
          ? error.message
          : "Failed to save specifications."
      );
    }
  };

  const uploadImages = async () => {
    setImageStatus(null);

    if (imageFiles.length === 0) {
      setImageStatus({
        type: "error",
        text: "Please select at least one JPEG, PNG, or WebP image file first.",
      });
      imageInputRef.current?.click();
      return;
    }

    setIsUploadingImages(true);

    try {
      const fd = new FormData();
      imageFiles.forEach((f) => fd.append("images", f));
      if (imageVariantId) {
        fd.append("variantId", imageVariantId);
      }

      await adminApi.uploadImages(productId, fd);
      setImageFiles([]);
      if (imageInputRef.current) {
        imageInputRef.current.value = "";
      }
      setImageStatus({
        type: "success",
        text: "Images uploaded successfully.",
      });
      await loadProduct();
    } catch (error) {
      setImageStatus({
        type: "error",
        text:
          error instanceof ApiError
            ? error.message
            : "Failed to upload images.",
      });
    } finally {
      setIsUploadingImages(false);
    }
  };

  const uploadModel = async () => {
    setModelStatus(null);

    if (!modelFile) {
      setModelStatus({
        type: "error",
        text: "Please select a .glb or .gltf 3D model file first.",
      });
      modelInputRef.current?.click();
      return;
    }

    setIsUploadingModel(true);

    try {
      const fd = new FormData();
      fd.append("model", modelFile);
      if (modelVariantId) {
        fd.append("variantId", modelVariantId);
      }

      await adminApi.uploadModel3D(productId, fd);
      setModelFile(null);
      if (modelInputRef.current) {
        modelInputRef.current.value = "";
      }
      setModelStatus({
        type: "success",
        text: "3D model uploaded successfully.",
      });
      await loadProduct();
    } catch (error) {
      setModelStatus({
        type: "error",
        text:
          error instanceof ApiError
            ? error.message
            : "Failed to upload 3D model.",
      });
    } finally {
      setIsUploadingModel(false);
    }
  };

  if (isLoading) {
    return <div className="p-6 text-sm text-slate-500">Loading product...</div>;
  }

  if (!product) {
    return (
      <div className="p-6 space-y-3">
        <p className="text-sm text-slate-600">Product not found.</p>
        <Link href="/admin/products">
          <Button variant="outline">Back</Button>
        </Link>
      </div>
    );
  }

  const specAttrs = categoryConfigs.filter((c) => !c.isVariantAttribute);
  const variantAttrs = categoryConfigs.filter((c) => c.isVariantAttribute);
  const allImages = [
    ...product.images,
    ...product.variants.flatMap((v) => v.images),
  ];
  const allModels = [
    ...product.models3D,
    ...product.variants.flatMap((v) => v.models3D),
  ];
  const totalAvailable = product.variants.reduce(
    (sum, v) => sum + (v.availableQuantity ?? 0),
    0
  );
  const isArchived = product.status === "ARCHIVED";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <Link
            href="/admin/products"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-950"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to products
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-950">
              {product.name}
            </h1>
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
            <Badge variant={totalAvailable > 0 ? "success" : "destructive"}>
              {totalAvailable} in stock
            </Badge>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link href="/admin/inventory">
            <Button variant="outline" size="sm" className="gap-1.5">
              <Boxes className="h-4 w-4" />
              Receive Stock
            </Button>
          </Link>
          {product.status === "DRAFT" && (
            <Button size="sm" onClick={() => void handleStatusChange("ACTIVE")}>
              Publish Product
            </Button>
          )}
          {product.status === "ACTIVE" && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => void handleStatusChange("DRAFT")}
            >
              Move to Draft
            </Button>
          )}
          {!isArchived && (
            <Button
              variant="destructive"
              size="sm"
              onClick={() => void handleArchiveProduct()}
            >
              Archive
            </Button>
          )}
        </div>
      </div>

      {totalAvailable === 0 && !isArchived && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          This product currently has <strong>0 stock</strong> in MySQL, so it
          will display as <strong>Out of Stock</strong> on the public store.{" "}
          <Link href="/admin/inventory" className="font-semibold underline">
            Go to Inventory & Branches
          </Link>{" "}
          to add a branch (if needed) and receive stock or IMEI devices.
        </div>
      )}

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

      {/* Clean Tab Navigation */}
      <div className="flex gap-1.5 overflow-x-auto border-b border-slate-200 pb-3 no-scrollbar">
        {[
          { id: "details" as const, label: "Details & Specs" },
          {
            id: "variants" as const,
            label: `Variants (${product.variants.length})`,
          },
          {
            id: "media" as const,
            label: `Images & 3D (${allImages.length + allModels.length})`,
          },
        ].map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`shrink-0 rounded-xl px-4 py-2 text-xs sm:text-sm font-medium transition-all cursor-pointer ${
                active
                  ? "bg-slate-950 text-white shadow-2xs"
                  : "bg-white text-slate-600 border border-slate-200/80 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Product Details + Specs */}
      {activeTab === "details" && (
      <div className="space-y-6">
      <form
        onSubmit={handleSaveProductDetails}
        className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-2xs space-y-4"
      >
        <h2 className="text-base font-bold text-slate-950">Product Details</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Name *
            </label>
            <Input
              required
              disabled={isArchived}
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Slug *
            </label>
            <Input
              required
              disabled={isArchived}
              value={editSlug}
              onChange={(e) => setEditSlug(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Brand *
            </label>
            <select
              disabled={isArchived}
              value={editBrandId}
              onChange={(e) => setEditBrandId(e.target.value)}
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
              Inventory Tracking Type
            </label>
            <select
              disabled={isArchived}
              value={editTrackingType}
              onChange={(e) =>
                setEditTrackingType(e.target.value as "IMEI" | "QUANTITY")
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
                const selected = editCategoryIds.includes(c.categoryId);
                return (
                  <button
                    key={c.categoryId}
                    type="button"
                    disabled={isArchived}
                    onClick={() => toggleEditCategory(c.categoryId)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-medium cursor-pointer ${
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
              disabled={isArchived}
              value={editShortDescription}
              onChange={(e) => setEditShortDescription(e.target.value)}
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Full Description
            </label>
            <textarea
              rows={3}
              disabled={isArchived}
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Meta Title (SEO)
            </label>
            <Input
              disabled={isArchived}
              value={editMetaTitle}
              onChange={(e) => setEditMetaTitle(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Meta Description (SEO)
            </label>
            <Input
              disabled={isArchived}
              value={editMetaDescription}
              onChange={(e) => setEditMetaDescription(e.target.value)}
            />
          </div>
        </div>

        {!isArchived && (
          <Button type="submit" disabled={isSavingProduct}>
            {isSavingProduct ? "Saving..." : "Save Product Details"}
          </Button>
        )}
      </form>

      {/* Specifications */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-2xs space-y-4">
        <h2 className="text-base font-bold text-slate-950">
          Product Specifications
        </h2>
        {specAttrs.length === 0 ? (
          <p className="text-sm text-slate-500">
            No non-variant specification attributes are configured for this
            product&apos;s categories yet. Configure them in Catalog &
            Attributes.
          </p>
        ) : (
          <form onSubmit={handleSaveSpecs} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              {specAttrs.map((cfg) => (
                <div key={cfg.attributeId}>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    {cfg.attribute.name} ({cfg.attribute.dataType})
                  </label>
                  <Input
                    disabled={isArchived}
                    value={specValues[cfg.attributeId] ?? ""}
                    onChange={(e) =>
                      setSpecValues((prev) => ({
                        ...prev,
                        [cfg.attributeId]: e.target.value,
                      }))
                    }
                    placeholder={
                      cfg.attribute.dataType === "BOOLEAN"
                        ? "true or false"
                        : cfg.attribute.dataType === "NUMBER"
                        ? "Numeric value"
                        : "Specification value"
                    }
                  />
                </div>
              ))}
            </div>
            {!isArchived && <Button type="submit">Save Specifications</Button>}
          </form>
        )}
      </section>
      </div>
      )}

      {/* Variants & Attributes */}
      {activeTab === "variants" && (
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-2xs space-y-5">
        <h2 className="text-base font-bold text-slate-950">
          Variants & Attributes
        </h2>
        <div className="overflow-x-auto rounded-xl border border-slate-200/80">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-2.5 px-4">SKU</th>
                <th className="py-2.5 px-4">Price</th>
                <th className="py-2.5 px-4">Compare-At</th>
                <th className="py-2.5 px-4">Stock</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {product.variants.map((v) => {
                const isEditing = editingVariantId === v.variantId;
                const avail = v.availableQuantity ?? 0;

                return (
                  <React.Fragment key={v.variantId}>
                    <tr className="hover:bg-slate-50/60">
                      <td className="py-3 px-4 font-mono font-semibold text-slate-950 whitespace-nowrap">
                        {v.sku}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-700 whitespace-nowrap">
                        {formatPrice(v.price)}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-400 whitespace-nowrap">
                        {v.compareAtPrice ? formatPrice(v.compareAtPrice) : "—"}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <Badge variant={avail > 0 ? "success" : "destructive"}>
                          {avail} in stock
                        </Badge>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <Badge variant={v.isActive ? "success" : "default"}>
                          {v.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {!isArchived && (
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() =>
                                isEditing
                                  ? setEditingVariantId(null)
                                  : startEditingVariant(v)
                              }
                              className="gap-1"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              {isEditing ? "Cancel" : "Edit"}
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                void adminApi
                                  .updateVariantStatus(
                                    productId,
                                    v.variantId,
                                    !v.isActive
                                  )
                                  .then(loadProduct)
                                  .catch((err) =>
                                    setErrorMsg(
                                      err instanceof ApiError
                                        ? err.message
                                        : "Failed to toggle variant."
                                    )
                                  )
                              }
                            >
                              {v.isActive ? "Deactivate" : "Activate"}
                            </Button>
                          </div>
                        )}
                      </td>
                    </tr>

                    {(isEditing || variantAttrs.length > 0) && (
                      <tr className="bg-slate-50/50">
                        <td colSpan={6} className="px-4 py-3 space-y-3">
                          {isEditing && (
                            <div className="grid gap-2 sm:grid-cols-5 rounded-xl border border-slate-200 bg-white p-3">
                              <Input
                                value={variantSku}
                                onChange={(e) => setVariantSku(e.target.value)}
                                placeholder="SKU"
                              />
                              <Input
                                value={variantPrice}
                                onChange={(e) => setVariantPrice(e.target.value)}
                                placeholder="Price"
                              />
                              <Input
                                value={variantCompareAtPrice}
                                onChange={(e) =>
                                  setVariantCompareAtPrice(e.target.value)
                                }
                                placeholder="Compare-at Price"
                              />
                              <Input
                                value={variantBarcode}
                                onChange={(e) =>
                                  setVariantBarcode(e.target.value)
                                }
                                placeholder="Barcode"
                              />
                              <Button
                                type="button"
                                size="sm"
                                onClick={() =>
                                  void handleSaveVariantEdit(v.variantId)
                                }
                              >
                                Save Variant
                              </Button>
                            </div>
                          )}

                          {variantAttrs.length > 0 && (
                            <div className="flex flex-wrap items-end gap-2">
                              {variantAttrs.map((cfg) => (
                                <div key={cfg.attributeId} className="min-w-36">
                                  <label className="mb-1 block text-[11px] font-medium text-slate-600">
                                    {cfg.attribute.name}
                                    {cfg.isRequired ? " *" : ""}
                                  </label>
                                  <select
                                    disabled={isArchived}
                                    value={
                                      variantAttrSelections[v.variantId]?.[
                                        cfg.attributeId
                                      ] ?? ""
                                    }
                                    onChange={(e) =>
                                      setVariantAttrSelections((prev) => ({
                                        ...prev,
                                        [v.variantId]: {
                                          ...(prev[v.variantId] ?? {}),
                                          [cfg.attributeId]: e.target.value,
                                        },
                                      }))
                                    }
                                    className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs"
                                  >
                                    <option value="">
                                      Select {cfg.attribute.name}
                                    </option>
                                    {cfg.attribute.values.map((val) => (
                                      <option
                                        key={val.attributeValueId}
                                        value={val.attributeValueId}
                                      >
                                        {val.value}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              ))}
                              {!isArchived && (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="secondary"
                                  onClick={() =>
                                    void handleSaveVariantAttributes(
                                      v.variantId
                                    )
                                  }
                                >
                                  Save Attributes
                                </Button>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>

        {!isArchived && (
          <form
            onSubmit={handleCreateVariant}
            className="grid gap-2 sm:grid-cols-5 pt-2"
          >
            <Input
              required
              value={newSku}
              onChange={(e) => setNewSku(e.target.value)}
              placeholder="New variant SKU *"
            />
            <Input
              required
              value={newPrice}
              onChange={(e) => setNewPrice(e.target.value)}
              placeholder="Price ETB *"
            />
            <Input
              value={newCompareAtPrice}
              onChange={(e) => setNewCompareAtPrice(e.target.value)}
              placeholder="Compare-at Price"
            />
            <Input
              value={newBarcode}
              onChange={(e) => setNewBarcode(e.target.value)}
              placeholder="Barcode"
            />
            <Button type="submit" className="gap-1.5">
              <Plus className="h-4 w-4" />
              Add Variant
            </Button>
          </form>
        )}
      </section>
      )}

      {/* Images & 3D Models */}
      {activeTab === "media" && (
      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
          <h2 className="text-base font-bold text-slate-950">Product Images</h2>
          <div className="grid grid-cols-3 gap-2">
            {allImages.map((img) => (
              <div
                key={img.imageId}
                className="relative aspect-square rounded-xl border border-slate-200 overflow-hidden bg-slate-50"
              >
                <Image
                  src={img.imageUrl}
                  alt={img.altText || product.name}
                  fill
                  sizes="120px"
                  className="object-cover"
                />
                <div className="absolute top-1 right-1 flex gap-1">
                  {!img.isPrimary && (
                    <button
                      type="button"
                      onClick={() =>
                        void adminApi
                          .setPrimaryImage(productId, img.imageId)
                          .then(loadProduct)
                      }
                      className="rounded-lg bg-white/90 p-1 text-amber-500 shadow-xs cursor-pointer"
                      aria-label="Set as primary image"
                      title="Set as primary image"
                    >
                      <Star className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      void adminApi
                        .deleteImage(productId, img.imageId)
                        .then(loadProduct)
                    }
                    className="rounded-lg bg-white/90 p-1 text-rose-600 shadow-xs cursor-pointer"
                    aria-label="Delete image"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                {img.isPrimary && (
                  <span className="absolute bottom-1 left-1 rounded-md bg-blue-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                    Primary
                  </span>
                )}
              </div>
            ))}
          </div>

          <div className="space-y-3">
            {product.variants.length > 0 && (
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Target (Optional)
                </label>
                <select
                  value={imageVariantId}
                  onChange={(e) => setImageVariantId(e.target.value)}
                  className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs"
                >
                  <option value="">General Product Gallery</option>
                  {product.variants
                    .filter((v) => v.isActive)
                    .map((v) => (
                      <option key={v.variantId} value={v.variantId}>
                        Variant: {v.sku}
                      </option>
                    ))}
                </select>
              </div>
            )}

            <input
              ref={imageInputRef}
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => {
                setImageFiles(Array.from(e.target.files ?? []));
                setImageStatus(null);
              }}
              className="hidden"
            />

            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-slate-600">
                  {imageFiles.length > 0
                    ? `${imageFiles.length} image(s) ready to upload`
                    : "JPEG, PNG, or WebP (max 5 MB each)"}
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

              {imageFiles.length > 0 && (
                <ul className="space-y-1 text-xs text-slate-700">
                  {imageFiles.map((f, idx) => (
                    <li key={`${f.name}-${idx}`} className="truncate font-mono">
                      • {f.name} ({(f.size / (1024 * 1024)).toFixed(2)} MB)
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {imageStatus && (
              <div
                className={`rounded-xl px-3 py-2 text-xs ${
                  imageStatus.type === "success"
                    ? "border border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border border-rose-200 bg-rose-50 text-rose-800"
                }`}
              >
                {imageStatus.text}
              </div>
            )}

            <Button
              type="button"
              disabled={isUploadingImages || isArchived}
              onClick={() => void uploadImages()}
              className="w-full gap-2"
            >
              {isUploadingImages ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Upload className="h-4 w-4" />
              )}
              {isUploadingImages
                ? "Uploading Images..."
                : imageFiles.length > 0
                ? `Upload ${imageFiles.length} Selected Image(s)`
                : "Upload Images"}
            </Button>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
          <h2 className="text-base font-bold text-slate-950">3D Models</h2>
          <div className="space-y-2">
            {allModels.map((m) => (
              <div
                key={m.modelId}
                className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-sm"
              >
                <div className="flex items-center gap-2">
                  <Box className="h-4 w-4 text-blue-600" />
                  <span className="font-mono">{m.format}</span>
                  {m.variantId && <Badge>Variant #{m.variantId}</Badge>}
                  <Badge variant={m.isActive ? "success" : "default"}>
                    {m.isActive ? "Active" : "Inactive"}
                  </Badge>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      void adminApi
                        .updateModel3DStatus(productId, m.modelId, !m.isActive)
                        .then(loadProduct)
                    }
                  >
                    {m.isActive ? "Deactivate" : "Activate"}
                  </Button>
                  <button
                    type="button"
                    onClick={() =>
                      void adminApi
                        .deleteModel3D(productId, m.modelId)
                        .then(loadProduct)
                    }
                    className="text-rose-600 hover:text-rose-700 cursor-pointer"
                    aria-label="Delete 3D model"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-3">
            {product.variants.length > 0 && (
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Target (Optional)
                </label>
                <select
                  value={modelVariantId}
                  onChange={(e) => setModelVariantId(e.target.value)}
                  className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs"
                >
                  <option value="">General Product 3D Model</option>
                  {product.variants
                    .filter((v) => v.isActive)
                    .map((v) => (
                      <option key={v.variantId} value={v.variantId}>
                        Variant: {v.sku}
                      </option>
                    ))}
                </select>
              </div>
            )}

            <input
              ref={modelInputRef}
              type="file"
              accept=".glb,.gltf"
              onChange={(e) => {
                setModelFile(e.target.files?.[0] ?? null);
                setModelStatus(null);
              }}
              className="hidden"
            />

            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-slate-600">
                  {modelFile
                    ? `Ready: ${modelFile.name} (${(
                        modelFile.size /
                        (1024 * 1024)
                      ).toFixed(2)} MB)`
                    : ".glb or .gltf file (max 10 MB on Cloudinary free plan)"}
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => modelInputRef.current?.click()}
                >
                  {modelFile ? "Change File" : "Choose .GLB / .GLTF"}
                </Button>
              </div>
            </div>

            {modelStatus && (
              <div
                className={`rounded-xl px-3 py-2 text-xs ${
                  modelStatus.type === "success"
                    ? "border border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border border-rose-200 bg-rose-50 text-rose-800"
                }`}
              >
                {modelStatus.text}
              </div>
            )}

            <Button
              type="button"
              disabled={isUploadingModel || isArchived}
              onClick={() => void uploadModel()}
              className="w-full gap-2"
            >
              {isUploadingModel ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Upload className="h-4 w-4" />
              )}
              {isUploadingModel
                ? "Uploading 3D Model..."
                : modelFile
                ? "Upload Selected 3D Model"
                : "Upload GLB / GLTF"}
            </Button>
          </div>
        </section>
      </div>
      )}
    </div>
  );
}

export default function AdminProductEditorPage({
  params,
}: {
  params: Promise<{ productId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-sm text-slate-500">
          Loading product editor...
        </div>
      }
    >
      <AdminProductEditorContent params={params} />
    </Suspense>
  );
}
