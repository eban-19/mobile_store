"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus, Power, Trash2 } from "lucide-react";
import { adminApi, ApiError } from "@/lib/api";
import type {
  AdminAttribute,
  Brand,
  Category,
  CategoryAttributeConfig,
} from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { slugify } from "@/lib/utils";

export default function AdminCatalogPage() {
  const [brands, setBrands] = useState<Brand[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [attributes, setAttributes] = useState<AdminAttribute[]>([]);

  const [brandName, setBrandName] = useState("");
  const [catName, setCatName] = useState("");
  const [attrName, setAttrName] = useState("");
  const [attrType, setAttrType] = useState<"TEXT" | "NUMBER" | "BOOLEAN">(
    "TEXT"
  );

  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [selectedAttrId, setSelectedAttrId] = useState("");
  const [isVariantAttr, setIsVariantAttr] = useState(false);

  const [valueAttrId, setValueAttrId] = useState("");
  const [attrValueInput, setAttrValueInput] = useState("");
  const [linkedConfigs, setLinkedConfigs] = useState<CategoryAttributeConfig[]>(
    []
  );

  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadCatalog = useCallback(async () => {
    try {
      const [b, c, a] = await Promise.all([
        adminApi.listBrands(),
        adminApi.listCategories(),
        adminApi.listAttributes(),
      ]);
      setBrands(b.data);
      setCategories(c.data);
      setAttributes(a.data);
      if (!selectedCategoryId && c.data[0]) {
        setSelectedCategoryId(c.data[0].categoryId);
      }
      if (!selectedAttrId && a.data[0]) {
        setSelectedAttrId(a.data[0].attributeId);
      }
      if (!valueAttrId && a.data[0]) {
        setValueAttrId(a.data[0].attributeId);
      }
    } catch {
      // Handled gracefully.
    }
  }, [selectedCategoryId, selectedAttrId, valueAttrId]);

  const loadLinkedConfigs = useCallback(async (categoryId: string) => {
    if (!categoryId) {
      setLinkedConfigs([]);
      return;
    }
    try {
      const res = await adminApi.getCategoryAttributes(categoryId);
      setLinkedConfigs(res.data);
    } catch {
      setLinkedConfigs([]);
    }
  }, []);

  useEffect(() => {
    void loadLinkedConfigs(selectedCategoryId);
  }, [selectedCategoryId, loadLinkedConfigs]);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  const handleAddBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setErrorMsg(null);
    try {
      await adminApi.createBrand({
        name: brandName.trim(),
        slug: slugify(brandName),
      });
      setBrandName("");
      setFeedback("Brand created.");
      await loadCatalog();
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError ? error.message : "Failed to create brand."
      );
    }
  };

  const handleToggleBrand = async (brand: Brand) => {
    setFeedback(null);
    setErrorMsg(null);
    try {
      await adminApi.updateBrand(brand.brandId, { isActive: !brand.isActive });
      setFeedback(
        `Brand "${brand.name}" ${brand.isActive ? "deactivated" : "activated"}.`
      );
      await loadCatalog();
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError ? error.message : "Failed to update brand."
      );
    }
  };

  const handleDeleteBrand = async (brand: Brand) => {
    setFeedback(null);
    setErrorMsg(null);
    try {
      await adminApi.deleteBrand(brand.brandId);
      setFeedback(`Brand "${brand.name}" deleted.`);
      await loadCatalog();
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError ? error.message : "Failed to delete brand."
      );
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setErrorMsg(null);
    try {
      await adminApi.createCategory({
        name: catName.trim(),
        slug: slugify(catName),
      });
      setCatName("");
      setFeedback("Category created.");
      await loadCatalog();
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError
          ? error.message
          : "Failed to create category."
      );
    }
  };

  const handleToggleCategory = async (category: Category) => {
    setFeedback(null);
    setErrorMsg(null);
    try {
      await adminApi.updateCategory(category.categoryId, {
        isActive: !category.isActive,
      });
      setFeedback(
        `Category "${category.name}" ${
          category.isActive ? "deactivated" : "activated"
        }.`
      );
      await loadCatalog();
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError
          ? error.message
          : "Failed to update category."
      );
    }
  };

  const handleDeleteCategory = async (category: Category) => {
    setFeedback(null);
    setErrorMsg(null);
    try {
      await adminApi.deleteCategory(category.categoryId);
      if (selectedCategoryId === category.categoryId) {
        setSelectedCategoryId("");
      }
      setFeedback(`Category "${category.name}" deleted.`);
      await loadCatalog();
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError
          ? error.message
          : "Failed to delete category."
      );
    }
  };

  const handleAddAttribute = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setErrorMsg(null);
    try {
      await adminApi.createAttribute({
        name: attrName.trim(),
        slug: slugify(attrName),
        dataType: attrType,
      });
      setAttrName("");
      setFeedback("Attribute created.");
      await loadCatalog();
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError
          ? error.message
          : "Failed to create attribute."
      );
    }
  };

  const handleAddAttributeValue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valueAttrId || !attrValueInput.trim()) return;
    setFeedback(null);
    setErrorMsg(null);
    try {
      await adminApi.createAttributeValue(valueAttrId, attrValueInput.trim());
      setAttrValueInput("");
      setFeedback("Preset option value added to attribute.");
      await loadCatalog();
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError
          ? error.message
          : "Failed to add attribute value."
      );
    }
  };

  const handleAttachAttributeToCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCategoryId || !selectedAttrId) return;
    setFeedback(null);
    setErrorMsg(null);

    try {
      const existing = await adminApi.getCategoryAttributes(selectedCategoryId);
      const filtered = existing.data.filter(
        (item) => item.attributeId !== selectedAttrId
      );
      await adminApi.replaceCategoryAttributes(selectedCategoryId, [
        ...filtered.map((item) => ({
          attributeId: item.attributeId,
          isVariantAttribute: item.isVariantAttribute,
          isFilterable: item.isFilterable,
          isRequired: item.isRequired,
          displayOrder: item.displayOrder,
        })),
        {
          attributeId: selectedAttrId,
          isVariantAttribute: isVariantAttr,
          isFilterable: true,
          isRequired: false,
          displayOrder: filtered.length + 1,
        },
      ]);
      setFeedback("Attribute linked to category.");
      await loadLinkedConfigs(selectedCategoryId);
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError
          ? error.message
          : "Failed to link attribute to category."
      );
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-950">
          Catalog & Attributes
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Manage brands, categories, product specs, and category rules
        </p>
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

      <div className="grid gap-6 md:grid-cols-2">
        {/* Brands */}
        <section className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-950">Brands</h2>
            <span className="text-xs text-slate-400">{brands.length} total</span>
          </div>
          {brands.length === 0 ? (
            <p className="text-sm text-slate-500">No brands yet.</p>
          ) : (
            <div className="max-h-60 overflow-auto rounded-xl border border-slate-200/80">
              <table className="w-full text-left border-collapse text-sm">
                <thead className="sticky top-0 bg-slate-50">
                  <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-2 px-3">Brand</th>
                    <th className="py-2 px-3">Status</th>
                    <th className="py-2 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {brands.map((b) => (
                    <tr key={b.brandId} className="hover:bg-slate-50/70">
                      <td className="py-2 px-3 font-medium text-slate-900">
                        {b.name}
                      </td>
                      <td className="py-2 px-3 whitespace-nowrap">
                        <Badge variant={b.isActive ? "primary" : "default"}>
                          {b.isActive ? "Active" : "Hidden"}
                        </Badge>
                      </td>
                      <td className="py-2 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => void handleToggleBrand(b)}
                            title={
                              b.isActive ? "Deactivate brand" : "Activate brand"
                            }
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                          >
                            <Power className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteBrand(b)}
                            title="Delete brand"
                            className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <form onSubmit={handleAddBrand} className="flex flex-wrap sm:flex-nowrap gap-2">
            <Input
              required
              value={brandName}
              onChange={(e) => setBrandName(e.target.value)}
              placeholder="New brand name"
              className="min-w-0 flex-1"
            />
            <Button type="submit" className="gap-1 shrink-0 w-full sm:w-auto">
              <Plus className="h-4 w-4" />
              Add
            </Button>
          </form>
        </section>

        {/* Categories */}
        <section className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-950">Categories</h2>
            <span className="text-xs text-slate-400">
              {categories.length} total
            </span>
          </div>
          {categories.length === 0 ? (
            <p className="text-sm text-slate-500">No categories yet.</p>
          ) : (
            <div className="max-h-60 overflow-auto rounded-xl border border-slate-200/80">
              <table className="w-full text-left border-collapse text-sm">
                <thead className="sticky top-0 bg-slate-50">
                  <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-2 px-3">Category</th>
                    <th className="py-2 px-3">Status</th>
                    <th className="py-2 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {categories.map((c) => (
                    <tr key={c.categoryId} className="hover:bg-slate-50/70">
                      <td className="py-2 px-3 font-medium text-slate-900">
                        {c.name}
                      </td>
                      <td className="py-2 px-3 whitespace-nowrap">
                        <Badge variant={c.isActive ? "success" : "default"}>
                          {c.isActive ? "Active" : "Hidden"}
                        </Badge>
                      </td>
                      <td className="py-2 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => void handleToggleCategory(c)}
                            title={
                              c.isActive
                                ? "Deactivate category"
                                : "Activate category"
                            }
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                          >
                            <Power className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteCategory(c)}
                            title="Delete category"
                            className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <form
            onSubmit={handleAddCategory}
            className="flex flex-wrap sm:flex-nowrap gap-2"
          >
            <Input
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="New category name"
              className="min-w-0 flex-1"
            />
            <Button type="submit" className="gap-1 shrink-0 w-full sm:w-auto">
              <Plus className="h-4 w-4" />
              Add
            </Button>
          </form>
        </section>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Attributes */}
        <section className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs space-y-4">
          <div>
            <h2 className="text-base font-bold text-slate-950">Attributes</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Define reusable property names (e.g. Color, Storage, Refresh Rate)
              and optional preset choices for variants.
            </p>
          </div>
          <div className="max-h-60 overflow-auto rounded-xl border border-slate-200/80">
            <table className="w-full text-left border-collapse text-sm">
              <thead className="sticky top-0 bg-slate-50">
                <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-2 px-3">Attribute & Preset Options</th>
                  <th className="py-2 px-3 text-right">Type</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {attributes.map((a) => (
                  <tr key={a.attributeId} className="hover:bg-slate-50/70">
                    <td className="py-2 px-3">
                      <p className="font-medium text-slate-900">{a.name}</p>
                      {a.values.length > 0 && (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {a.values.map((v) => (
                            <span
                              key={v.attributeValueId}
                              className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600"
                            >
                              {v.value}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="py-2 px-3 text-right whitespace-nowrap align-top">
                      <Badge>{a.dataType}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <form onSubmit={handleAddAttribute} className="flex flex-wrap gap-2">
            <Input
              required
              value={attrName}
              onChange={(e) => setAttrName(e.target.value)}
              placeholder="New attribute name (e.g. Color, Storage)"
              className="w-full sm:flex-1 sm:min-w-40"
            />
            <select
              value={attrType}
              onChange={(e) =>
                setAttrType(e.target.value as "TEXT" | "NUMBER" | "BOOLEAN")
              }
              className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm"
            >
              <option value="TEXT">TEXT</option>
              <option value="NUMBER">NUMBER</option>
              <option value="BOOLEAN">BOOLEAN</option>
            </select>
            <Button type="submit">Create</Button>
          </form>

          {attributes.length > 0 && (
            <form
              onSubmit={handleAddAttributeValue}
              className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 space-y-2"
            >
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Add Selectable Value (for Variant dropdowns)
              </p>
              <div className="flex flex-wrap gap-2">
                <select
                  value={valueAttrId}
                  onChange={(e) => setValueAttrId(e.target.value)}
                  className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs"
                >
                  {attributes.map((a) => (
                    <option key={a.attributeId} value={a.attributeId}>
                      {a.name}
                    </option>
                  ))}
                </select>
                <Input
                  required
                  value={attrValueInput}
                  onChange={(e) => setAttrValueInput(e.target.value)}
                  placeholder="e.g. 256GB, Black, 120Hz"
                  className="h-9 flex-1 min-w-32 bg-white text-xs"
                />
                <Button type="submit" size="sm" variant="secondary">
                  Add Value
                </Button>
              </div>
            </form>
          )}
        </section>

        {/* Link Attribute to Category */}
        <section className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs space-y-4">
          <div>
            <h2 className="text-base font-bold text-slate-950">
              Assign Attribute to Category
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Connect an attribute to a category so products in that category
              show it in the Product Editor.
            </p>
          </div>
          <form
            onSubmit={handleAttachAttributeToCategory}
            className="space-y-3"
          >
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Category
              </label>
              <select
                value={selectedCategoryId}
                onChange={(e) => setSelectedCategoryId(e.target.value)}
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
              >
                {categories.map((c) => (
                  <option key={c.categoryId} value={c.categoryId}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Attribute
              </label>
              <select
                value={selectedAttrId}
                onChange={(e) => setSelectedAttrId(e.target.value)}
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
              >
                {attributes.map((a) => (
                  <option key={a.attributeId} value={a.attributeId}>
                    {a.name} ({a.dataType})
                  </option>
                ))}
              </select>
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={isVariantAttr}
                onChange={(e) => setIsVariantAttr(e.target.checked)}
              />
              Variant attribute (e.g. Color, Storage) — unchecked means Product
              Specification
            </label>
            <Button type="submit">Save Assignment</Button>
          </form>

          {selectedCategoryId && (
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Currently Linked to Selected Category ({linkedConfigs.length})
              </p>
              {linkedConfigs.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No attributes assigned to this category yet.
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {linkedConfigs.map((cfg) => (
                    <Badge
                      key={cfg.attributeId}
                      variant={cfg.isVariantAttribute ? "primary" : "default"}
                    >
                      {cfg.attribute.name} (
                      {cfg.isVariantAttribute ? "Variant" : "Spec"})
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
