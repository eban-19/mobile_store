import { Router } from "express";

import {
    authenticate,
    authorizeRoles,
} from "../middleware/auth.middleware.js";
import validate from "../middleware/validate.middleware.js";

import {
    attributeIdParamSchema,
    attributeValueParamsSchema,
    createAttributeSchema,
    updateAttributeSchema,
    createAttributeValueSchema,
} from "../validators/admin-attribute.validator.js";

import {
    listAdminAttributesController,
    getAdminAttributeController,
    createAttributeController,
    updateAttributeController,
    createAttributeValueController,
    deleteAttributeValueController,
} from "../controllers/admin-attributes.controller.js";

const router = Router();

router.use(authenticate);
router.use(authorizeRoles("ADMIN"));

router.get("/", listAdminAttributesController);

router.get(
    "/:attributeId",
    validate(attributeIdParamSchema, "params"),
    getAdminAttributeController
);

router.post(
    "/",
    validate(createAttributeSchema, "body"),
    createAttributeController
);

router.patch(
    "/:attributeId",
    validate(attributeIdParamSchema, "params"),
    validate(updateAttributeSchema, "body"),
    updateAttributeController
);

router.post(
    "/:attributeId/values",
    validate(attributeIdParamSchema, "params"),
    validate(createAttributeValueSchema, "body"),
    createAttributeValueController
);

router.delete(
    "/:attributeId/values/:attributeValueId",
    validate(attributeValueParamsSchema, "params"),
    deleteAttributeValueController
);

export default router;
