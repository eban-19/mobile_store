import { RequestHandler } from "express";

import {
    getProductSpecifications,
    replaceProductSpecifications,
    updateProductSpecification,
    deleteProductSpecification,
} from "../services/product-specifications.service.js";

import { jsonSafe } from "../utils/json-serializer.js";

import type {
    ProductSpecificationParams,
    ReplaceProductSpecificationsInput,
    UpdateProductSpecificationInput,
} from "../validators/product-specification.validator.js";

// List specifications.
export const listProductSpecificationsController: RequestHandler =
    async (_req, res) => {
        const { productId } =
            res.locals.validatedParams as { productId: bigint };

        const specifications =
            await getProductSpecifications(productId);

        res.status(200).json({
            success: true,
            message: "Product specifications retrieved successfully.",
            data: jsonSafe(specifications),
        });
    };

// Replace all specifications.
export const replaceProductSpecificationsController: RequestHandler =
    async (_req, res) => {
        const { productId } =
            res.locals.validatedParams as { productId: bigint };

        const input =
            res.locals.validatedBody as ReplaceProductSpecificationsInput;

        const specifications = await replaceProductSpecifications(
            productId,
            input
        );

        res.status(200).json({
            success: true,
            message: "Product specifications updated successfully.",
            data: jsonSafe(specifications),
        });
    };

// Update a single specification.
export const updateProductSpecificationController: RequestHandler =
    async (_req, res) => {
        const { productId, specificationId } =
            res.locals.validatedParams as ProductSpecificationParams;

        const input =
            res.locals.validatedBody as UpdateProductSpecificationInput;

        const specification = await updateProductSpecification(
            productId,
            specificationId,
            input
        );

        res.status(200).json({
            success: true,
            message: "Product specification updated successfully.",
            data: jsonSafe(specification),
        });
    };

// Delete a single specification.
export const deleteProductSpecificationController: RequestHandler =
    async (_req, res) => {
        const { productId, specificationId } =
            res.locals.validatedParams as ProductSpecificationParams;

        const deletedSpecification = await deleteProductSpecification(
            productId,
            specificationId
        );

        res.status(200).json({
            success: true,
            message: "Product specification deleted successfully.",
            data: jsonSafe(deletedSpecification),
        });
    };
