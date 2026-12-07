import { Router } from "express";
import { authenticate, authorizeRoles } from "../middleware/auth.middleware.js";
import validate from "../middleware/validate.middleware.js";
import {
    adminReturnListQuerySchema,
    returnIdParamSchema,
    updateReturnStatusSchema,
} from "../validators/return.validator.js";
import {
    listAdminReturnsController,
    updateAdminReturnStatusController,
} from "../controllers/returns.controller.js";

const router = Router();

router.use(authenticate);
router.use(authorizeRoles("ADMIN"));

router.get(
    "/",
    validate(adminReturnListQuerySchema, "query"),
    listAdminReturnsController
);

router.patch(
    "/:returnId/status",
    validate(returnIdParamSchema, "params"),
    validate(updateReturnStatusSchema, "body"),
    updateAdminReturnStatusController
);

export default router;
