import { RequestHandler } from "express";

import {
    getAdminAttributes,
    getAdminAttributeById,
    createAttribute,
    updateAttribute,
    createAttributeValue,
    deleteAttributeValue,
    getCategoryAttributes,
    replaceCategoryAttributes,
    updateCategoryAttribute,
    deleteCategoryAttribute,
} from "../services/admin-attributes.service.js";

import { jsonSafe } from "../utils/json-serializer.js";

import type {
    AttributeValueParams,
    CategoryAttributeParams,
    CreateAttributeInput,
    UpdateAttributeInput,
    CreateAttributeValueInput,
    ReplaceCategoryAttributesInput,
    UpdateCategoryAttributeInput,
} from "../validators/admin-attribute.validator.js";

// List all attributes.
export const listAdminAttributesController: RequestHandler = async (
    _req,
    res
) => {
    const attributes = await getAdminAttributes();

    res.status(200).json({
        success: true,
        message: "Attributes retrieved successfully.",
        data: jsonSafe(attributes),
    });
};

// Get a single attribute with values and category assignments.
export const getAdminAttributeController: RequestHandler = async (
    _req,
    res
) => {
    const { attributeId } = res.locals.validatedParams as {
        attributeId: bigint;
    };

    const attribute = await getAdminAttributeById(attributeId);

    res.status(200).json({
        success: true,
        message: "Attribute retrieved successfully.",
        data: jsonSafe(attribute),
    });
};

// Create an attribute.
export const createAttributeController: RequestHandler = async (
    _req,
    res
) => {
    const input = res.locals.validatedBody as CreateAttributeInput;

    const attribute = await createAttribute(input);

    res.status(201).json({
        success: true,
        message: "Attribute created successfully.",
        data: jsonSafe(attribute),
    });
};

// Update an attribute.
export const updateAttributeController: RequestHandler = async (
    _req,
    res
) => {
    const { attributeId } = res.locals.validatedParams as {
        attributeId: bigint;
    };

    const input = res.locals.validatedBody as UpdateAttributeInput;

    const attribute = await updateAttribute(attributeId, input);

    res.status(200).json({
        success: true,
        message: "Attribute updated successfully.",
        data: jsonSafe(attribute),
    });
};

// Add an allowed value to an attribute.
export const createAttributeValueController: RequestHandler = async (
    _req,
    res
) => {
    const { attributeId } = res.locals.validatedParams as {
        attributeId: bigint;
    };

    const input = res.locals.validatedBody as CreateAttributeValueInput;

    const value = await createAttributeValue(attributeId, input);

    res.status(201).json({
        success: true,
        message: "Attribute value created successfully.",
        data: jsonSafe(value),
    });
};

// Delete an attribute value.
export const deleteAttributeValueController: RequestHandler = async (
    _req,
    res
) => {
    const { attributeId, attributeValueId } =
        res.locals.validatedParams as AttributeValueParams;

    const deleted = await deleteAttributeValue(
        attributeId,
        attributeValueId
    );

    res.status(200).json({
        success: true,
        message: "Attribute value deleted successfully.",
        data: jsonSafe(deleted),
    });
};

// List attributes configured for a category.
export const listCategoryAttributesController: RequestHandler = async (
    _req,
    res
) => {
    const { categoryId } = res.locals.validatedParams as {
        categoryId: bigint;
    };

    const categoryAttributes = await getCategoryAttributes(categoryId);

    res.status(200).json({
        success: true,
        message: "Category attributes retrieved successfully.",
        data: jsonSafe(categoryAttributes),
    });
};

// Replace all attribute configurations for a category.
export const replaceCategoryAttributesController: RequestHandler =
    async (_req, res) => {
        const { categoryId } = res.locals.validatedParams as {
            categoryId: bigint;
        };

        const input =
            res.locals.validatedBody as ReplaceCategoryAttributesInput;

        const categoryAttributes = await replaceCategoryAttributes(
            categoryId,
            input
        );

        res.status(200).json({
            success: true,
            message: "Category attributes updated successfully.",
            data: jsonSafe(categoryAttributes),
        });
    };

// Update a single category-attribute configuration.
export const updateCategoryAttributeController: RequestHandler = async (
    _req,
    res
) => {
    const { categoryId, attributeId } =
        res.locals.validatedParams as CategoryAttributeParams;

    const input =
        res.locals.validatedBody as UpdateCategoryAttributeInput;

    const updated = await updateCategoryAttribute(
        categoryId,
        attributeId,
        input
    );

    res.status(200).json({
        success: true,
        message: "Category attribute updated successfully.",
        data: jsonSafe(updated),
    });
};

// Remove an attribute configuration from a category.
export const deleteCategoryAttributeController: RequestHandler = async (
    _req,
    res
) => {
    const { categoryId, attributeId } =
        res.locals.validatedParams as CategoryAttributeParams;

    const deleted = await deleteCategoryAttribute(
        categoryId,
        attributeId
    );

    res.status(200).json({
        success: true,
        message: "Category attribute removed successfully.",
        data: jsonSafe(deleted),
    });
};
