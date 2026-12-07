import { Router } from "express";

import {
    authenticate,
    authorizeRoles,
} from "../middleware/auth.middleware.js";
import validate from "../middleware/validate.middleware.js";

import {
    activeFilterQuerySchema,
    brandIdParamSchema,
    categoryIdParamSchema,
    createBrandSchema,
    updateBrandSchema,
    createCategorySchema,
    updateCategorySchema,
} from "../validators/admin-catalog.validator.js";

import {
    listAdminBrandsController,
    createBrandController,
    updateBrandController,
    deleteBrandController,
    listAdminCategoriesController,
    createCategoryController,
    updateCategoryController,
    deleteCategoryController,
} from "../controllers/admin-catalog.controller.js";

import {
    categoryAttributeParamsSchema,
    replaceCategoryAttributesSchema,
    updateCategoryAttributeSchema,
} from "../validators/admin-attribute.validator.js";

import {
    listCategoryAttributesController,
    replaceCategoryAttributesController,
    updateCategoryAttributeController,
    deleteCategoryAttributeController,
} from "../controllers/admin-attributes.controller.js";

const router = Router();

router.use(authenticate);
router.use(authorizeRoles("ADMIN"));

// Brand management.
router.get(
    "/brands",
    validate(activeFilterQuerySchema, "query"),
    listAdminBrandsController
);

router.post(
    "/brands",
    validate(createBrandSchema, "body"),
    createBrandController
);

router.patch(
    "/brands/:brandId",
    validate(brandIdParamSchema, "params"),
    validate(updateBrandSchema, "body"),
    updateBrandController
);

router.delete(
    "/brands/:brandId",
    validate(brandIdParamSchema, "params"),
    deleteBrandController
);

// Category management.
router.get(
    "/categories",
    validate(activeFilterQuerySchema, "query"),
    listAdminCategoriesController
);

router.post(
    "/categories",
    validate(createCategorySchema, "body"),
    createCategoryController
);

router.patch(
    "/categories/:categoryId",
    validate(categoryIdParamSchema, "params"),
    validate(updateCategorySchema, "body"),
    updateCategoryController
);

router.delete(
    "/categories/:categoryId",
    validate(categoryIdParamSchema, "params"),
    deleteCategoryController
);

// Category-attribute configuration.
router.get(
    "/categories/:categoryId/attributes",
    validate(categoryIdParamSchema, "params"),
    listCategoryAttributesController
);

router.put(
    "/categories/:categoryId/attributes",
    validate(categoryIdParamSchema, "params"),
    validate(replaceCategoryAttributesSchema, "body"),
    replaceCategoryAttributesController
);

router.patch(
    "/categories/:categoryId/attributes/:attributeId",
    validate(categoryAttributeParamsSchema, "params"),
    validate(updateCategoryAttributeSchema, "body"),
    updateCategoryAttributeController
);

router.delete(
    "/categories/:categoryId/attributes/:attributeId",
    validate(categoryAttributeParamsSchema, "params"),
    deleteCategoryAttributeController
);

export default router;
