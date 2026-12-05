import { RequestHandler } from "express";

import {
    getProductVariants,
    createProductVariant,
    updateProductVariant,
    updateProductVariantStatus,
    replaceProductVariantAttributes,
} from "../services/product-variants.service.js";

import { jsonSafe } from "../utils/json-serializer.js";

import type {
    ProductVariantParams,
    CreateProductVariantInput,
    UpdateProductVariantInput,
    ReplaceVariantAttributesInput,
} from "../validators/product-variant.validator.js";

// List variants.
export const listProductVariantsController: RequestHandler =
    async (_req, res) => {
        const { productId } =
            res.locals.validatedParams as ProductVariantParams;

        const variants = await getProductVariants(productId);

        res.status(200).json({
            success: true,
            message: "Product variants retrieved successfully.",
            data: jsonSafe(variants),
        });
    };

// Create variant.
export const createProductVariantController: RequestHandler =
    async (_req, res) => {
        const { productId } =
            res.locals.validatedParams as { productId: bigint };

        const input =
            res.locals.validatedBody as CreateProductVariantInput;

        const variant = await createProductVariant(
            productId,
            input
        );

        res.status(201).json({
            success: true,
            message: "Product variant created successfully.",
            data: jsonSafe(variant),
        });
    };

// Update variant.
export const updateProductVariantController: RequestHandler =
    async (_req, res) => {
        const { productId, variantId } =
            res.locals.validatedParams as ProductVariantParams;

        const input =
            res.locals.validatedBody as UpdateProductVariantInput;

        const variant = await updateProductVariant(
            productId,
            variantId,
            input
        );

        res.status(200).json({
            success: true,
            message: "Product variant updated successfully.",
            data: jsonSafe(variant),
        });
    };

// Activate or deactivate variant.
export const updateProductVariantStatusController: RequestHandler =
    async (_req, res) => {
        const { productId, variantId } =
            res.locals.validatedParams as ProductVariantParams;

        const { isActive } =
            res.locals.validatedBody as { isActive: boolean };

        const variant = await updateProductVariantStatus(
            productId,
            variantId,
            isActive
        );

        res.status(200).json({
            success: true,
            message: isActive
                ? "Product variant activated successfully."
                : "Product variant deactivated successfully.",
            data: jsonSafe(variant),
        });
    };

// Replace variant attributes.
export const replaceProductVariantAttributesController: RequestHandler =
    async (_req, res) => {
        const { productId, variantId } =
            res.locals.validatedParams as ProductVariantParams;

        const input =
            res.locals.validatedBody as ReplaceVariantAttributesInput;

        const variant = await replaceProductVariantAttributes(
            productId,
            variantId,
            input
        );

        res.status(200).json({
            success: true,
            message: "Product variant attributes updated successfully.",
            data: jsonSafe(variant),
        });
    };