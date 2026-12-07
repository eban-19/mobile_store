import { RequestHandler } from "express";

import {
    getAdminBrands,
    createBrand,
    updateBrand,
    deleteBrand,
    getAdminCategories,
    createCategory,
    updateCategory,
    deleteCategory,
} from "../services/admin-catalog.service.js";

import { jsonSafe } from "../utils/json-serializer.js";

import type {
    ActiveFilterQuery,
    CreateBrandInput,
    UpdateBrandInput,
    CreateCategoryInput,
    UpdateCategoryInput,
} from "../validators/admin-catalog.validator.js";

// List all brands for admin.
export const listAdminBrandsController: RequestHandler = async (
    _req,
    res
) => {
    const query = res.locals.validatedQuery as ActiveFilterQuery;

    const brands = await getAdminBrands(query);

    res.status(200).json({
        success: true,
        message: "Brands retrieved successfully.",
        data: jsonSafe(brands),
    });
};

// Create a brand.
export const createBrandController: RequestHandler = async (
    _req,
    res
) => {
    const input = res.locals.validatedBody as CreateBrandInput;

    const brand = await createBrand(input);

    res.status(201).json({
        success: true,
        message: "Brand created successfully.",
        data: jsonSafe(brand),
    });
};

// Update a brand.
export const updateBrandController: RequestHandler = async (
    _req,
    res
) => {
    const { brandId } = res.locals.validatedParams as {
        brandId: bigint;
    };

    const input = res.locals.validatedBody as UpdateBrandInput;

    const brand = await updateBrand(brandId, input);

    res.status(200).json({
        success: true,
        message: "Brand updated successfully.",
        data: jsonSafe(brand),
    });
};

// List all categories for admin.
export const listAdminCategoriesController: RequestHandler = async (
    _req,
    res
) => {
    const query = res.locals.validatedQuery as ActiveFilterQuery;

    const categories = await getAdminCategories(query);

    res.status(200).json({
        success: true,
        message: "Categories retrieved successfully.",
        data: jsonSafe(categories),
    });
};

// Create a category.
export const createCategoryController: RequestHandler = async (
    _req,
    res
) => {
    const input = res.locals.validatedBody as CreateCategoryInput;

    const category = await createCategory(input);

    res.status(201).json({
        success: true,
        message: "Category created successfully.",
        data: jsonSafe(category),
    });
};

// Update a category.
export const updateCategoryController: RequestHandler = async (
    _req,
    res
) => {
    const { categoryId } = res.locals.validatedParams as {
        categoryId: bigint;
    };

    const input = res.locals.validatedBody as UpdateCategoryInput;

    const category = await updateCategory(categoryId, input);

    res.status(200).json({
        success: true,
        message: "Category updated successfully.",
        data: jsonSafe(category),
    });
};

// Delete a brand.
export const deleteBrandController: RequestHandler = async (_req, res) => {
    const { brandId } = res.locals.validatedParams as {
        brandId: bigint;
    };

    const deleted = await deleteBrand(brandId);

    res.status(200).json({
        success: true,
        message: "Brand deleted successfully.",
        data: jsonSafe(deleted),
    });
};

// Delete a category.
export const deleteCategoryController: RequestHandler = async (
    _req,
    res
) => {
    const { categoryId } = res.locals.validatedParams as {
        categoryId: bigint;
    };

    const deleted = await deleteCategory(categoryId);

    res.status(200).json({
        success: true,
        message: "Category deleted successfully.",
        data: jsonSafe(deleted),
    });
};
