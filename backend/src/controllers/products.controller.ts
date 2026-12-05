
import { RequestHandler } from "express";

import {
    getProducts,
    getProductById,
    getAdminProducts,
    getAdminProductById,
    createProduct,
    updateProduct,
    updateProductStatus,
    archiveProduct,
} from "../services/products.service.js";

import { jsonSafe } from "../utils/json-serializer.js";
import AppError from "../utils/app-error.js";

import type {
    AdminProductListQuery,
    ProductListQuery,
    CreateProductInput,
    UpdateProductInput,
    UpdateProductStatusInput,
} from "../validators/product.validator.js";



export const listProducts: RequestHandler = async (_req, res) => {
    const query = res.locals.validatedData as ProductListQuery;

    const result = await getProducts(query);

    res.status(200).json({
        success: true,
        message: "Products retrieved successfully",
        data: jsonSafe(result.products),
        pagination: result.pagination,
    });
};

export const getProduct: RequestHandler = async (_req, res) => {
    const { productId } = res.locals.validatedData as {
        productId: bigint;
    };

    const product = await getProductById(productId);

    if (!product) {
        throw new AppError("Product not found", 404);
    }

    res.status(200).json({
        success: true,
        message: "Product retrieved successfully",
        data: jsonSafe(product),
    });
};

// Admin: Create a new product.
export const createProductAdmin: RequestHandler = async (_req, res) => {
    const input = res.locals.validatedData as CreateProductInput;

    const product = await createProduct(input);

    res.status(201).json({
        success: true,
        message: "Product created successfully as a draft",
        data: jsonSafe(product),
    });
};

// Admin: Update an existing product.
export const updateProductAdmin: RequestHandler = async (_req, res) => {
    const { productId } = res.locals.validatedParams as {
        productId: bigint;
    };

    const input = res.locals.validatedBody as UpdateProductInput;

    const product = await updateProduct(productId, input);

    res.status(200).json({
        success: true,
        message: "Product updated successfully",
        data: jsonSafe(product),
    });
};

// Admin: List all products regardless of status.
export const listProductsAdmin: RequestHandler = async (_req, res) => {
    const query = res.locals.validatedQuery as AdminProductListQuery;

    const result = await getAdminProducts(query);

    res.status(200).json({
        success: true,
        message: "Admin products retrieved successfully",
        data: jsonSafe(result.products),
        pagination: result.pagination,
    });
};

// Admin: Get full product details regardless of status.
export const getProductAdmin: RequestHandler = async (_req, res) => {
    const { productId } = res.locals.validatedParams as {
        productId: bigint;
    };

    const product = await getAdminProductById(productId);

    res.status(200).json({
        success: true,
        message: "Admin product retrieved successfully",
        data: jsonSafe(product),
    });
};

// Admin: Update product status (DRAFT or ACTIVE).
export const updateProductStatusAdmin: RequestHandler = async (
    _req,
    res
) => {
    const { productId } = res.locals.validatedParams as {
        productId: bigint;
    };

    const input = res.locals.validatedBody as UpdateProductStatusInput;

    const product = await updateProductStatus(productId, input);

    res.status(200).json({
        success: true,
        message:
            input.status === "ACTIVE"
                ? "Product published successfully"
                : "Product moved to draft successfully",
        data: jsonSafe(product),
    });
};

// Admin: Archive an existing product.
export const archiveProductAdmin: RequestHandler = async (_req, res) => {
    const { productId } = res.locals.validatedParams as {
        productId: bigint;
    };

    const product = await archiveProduct(productId);

    res.status(200).json({
        success: true,
        message: "Product archived successfully",
        data: jsonSafe(product),
    });
};
