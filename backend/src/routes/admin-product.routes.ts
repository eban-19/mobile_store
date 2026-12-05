import { Router } from "express";

import {
    authenticate,
    authorizeRoles,
} from "../middleware/auth.middleware.js";

import validate from "../middleware/validate.middleware.js";
import { uploadProductImages } from "../middleware/upload.middleware.js";
import { uploadProductModel } from "../middleware/upload-model.middleware.js";

import {
    createProductModel3DSchema,
    productModelParamsSchema,
    updateProductModel3DStatusSchema,
} from "../validators/product-model.validator.js";

import {
    uploadProductModel3DController,
    updateProductModel3DStatusController,
    deleteProductModel3DController,
} from "../controllers/product-models.controller.js";

import {
    adminProductListQuerySchema,
    createProductSchema,
    productIdParamSchema,
    updateProductSchema,
    updateProductStatusSchema,
} from "../validators/product.validator.js";

import {
    uploadProductImagesSchema,
    productImageParamsSchema,
} from "../validators/product-image.validator.js";

import {
    listProductsAdmin,
    getProductAdmin,
    createProductAdmin,
    updateProductAdmin,
    updateProductStatusAdmin,
    archiveProductAdmin,
} from "../controllers/products.controller.js";

import {
    uploadProductImagesController,
    setPrimaryProductImageController,
    deleteProductImageController,
} from "../controllers/product-images.controller.js";

import {
    createProductVariantSchema,
    updateProductVariantSchema,
    updateProductVariantStatusSchema,
    productVariantParamsSchema,
    replaceVariantAttributesSchema,
} from "../validators/product-variant.validator.js";

import {
    listProductVariantsController,
    createProductVariantController,
    updateProductVariantController,
    updateProductVariantStatusController,
    replaceProductVariantAttributesController,
} from "../controllers/product-variants.controller.js";

import {
    productSpecificationParamsSchema,
    replaceProductSpecificationsSchema,
    updateProductSpecificationSchema,
} from "../validators/product-specification.validator.js";

import {
    listProductSpecificationsController,
    replaceProductSpecificationsController,
    updateProductSpecificationController,
    deleteProductSpecificationController,
} from "../controllers/product-specifications.controller.js";


const router = Router();

// All routes require an authenticated administrator.
router.use(authenticate);
router.use(authorizeRoles("ADMIN"));

// List products (including DRAFT and ARCHIVED) for admin.
router.get(
    "/",
    validate(adminProductListQuerySchema, "query"),
    listProductsAdmin
);

// Get full product details for admin.
router.get(
    "/:productId",
    validate(productIdParamSchema, "params"),
    getProductAdmin
);

// Create a product.
router.post(
    "/",
    validate(createProductSchema, "body"),
    createProductAdmin
);

// Update a product.
router.patch(
    "/:productId",
    validate(productIdParamSchema, "params"),
    validate(updateProductSchema, "body"),
    updateProductAdmin
);

// Publish or unpublish a product (ACTIVE / DRAFT).
router.patch(
    "/:productId/status",
    validate(productIdParamSchema, "params"),
    validate(updateProductStatusSchema, "body"),
    updateProductStatusAdmin
);

// Archive a product.
router.patch(
    "/:productId/archive",
    validate(productIdParamSchema, "params"),
    archiveProductAdmin
);

// List all variants belonging to a product.
router.get(
    "/:productId/variants",
    validate(productIdParamSchema, "params"),
    listProductVariantsController
);

// Create a new variant.
router.post(
    "/:productId/variants",
    validate(productIdParamSchema, "params"),
    validate(createProductVariantSchema, "body"),
    createProductVariantController
);

// Update variant details.
router.patch(
    "/:productId/variants/:variantId",
    validate(productVariantParamsSchema, "params"),
    validate(updateProductVariantSchema, "body"),
    updateProductVariantController
);

// Activate or deactivate a variant.
router.patch(
    "/:productId/variants/:variantId/status",
    validate(productVariantParamsSchema, "params"),
    validate(updateProductVariantStatusSchema, "body"),
    updateProductVariantStatusController
);

// Replace a variant's attribute assignments.
router.put(
    "/:productId/variants/:variantId/attributes",
    validate(productVariantParamsSchema, "params"),
    validate(replaceVariantAttributesSchema, "body"),
    replaceProductVariantAttributesController
);

// List all specifications belonging to a product.
router.get(
    "/:productId/specifications",
    validate(productIdParamSchema, "params"),
    listProductSpecificationsController
);

// Replace all specifications belonging to a product.
router.put(
    "/:productId/specifications",
    validate(productIdParamSchema, "params"),
    validate(replaceProductSpecificationsSchema, "body"),
    replaceProductSpecificationsController
);

// Update a single product specification.
router.patch(
    "/:productId/specifications/:specificationId",
    validate(productSpecificationParamsSchema, "params"),
    validate(updateProductSpecificationSchema, "body"),
    updateProductSpecificationController
);

// Delete a single product specification.
router.delete(
    "/:productId/specifications/:specificationId",
    validate(productSpecificationParamsSchema, "params"),
    deleteProductSpecificationController
);

// Upload product or variant images.
router.post(
    "/:productId/images",
    validate(productIdParamSchema, "params"),
    uploadProductImages,
    validate(uploadProductImagesSchema, "body"),
    uploadProductImagesController
);

// Activate or deactivate a 3D model.
router.patch(
    "/:productId/models-3d/:modelId/status",
    validate(productModelParamsSchema, "params"),
    validate(updateProductModel3DStatusSchema, "body"),
    updateProductModel3DStatusController
);

// Delete a 3D model.
router.delete(
    "/:productId/models-3d/:modelId",
    validate(productModelParamsSchema, "params"),
    deleteProductModel3DController
);

// Set a product or variant image as primary.
router.patch(
    "/:productId/images/:imageId/primary",
    validate(productImageParamsSchema, "params"),
    setPrimaryProductImageController
);

// Delete a product or variant image.
router.delete(
    "/:productId/images/:imageId",
    validate(productImageParamsSchema, "params"),
    deleteProductImageController
);

// Upload a product-level or variant-level 3D model.
router.post(
    "/:productId/models-3d",
    validate(productIdParamSchema, "params"),
    uploadProductModel,
    validate(createProductModel3DSchema, "body"),
    uploadProductModel3DController
);

export default router;