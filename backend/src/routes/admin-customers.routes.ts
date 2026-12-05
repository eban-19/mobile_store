import { Router } from "express";

import {
    authenticate,
    authorizeRoles,
} from "../middleware/auth.middleware.js";
import validate from "../middleware/validate.middleware.js";

import {
    customerIdParamSchema,
    adminCustomerListQuerySchema,
    updateCustomerStatusSchema,
} from "../validators/admin-customer.validator.js";

import {
    listAdminCustomersController,
    getAdminCustomerController,
    updateAdminCustomerStatusController,
} from "../controllers/admin-customers.controller.js";

const router = Router();

router.use(authenticate);
router.use(authorizeRoles("ADMIN"));

router.get(
    "/",
    validate(adminCustomerListQuerySchema, "query"),
    listAdminCustomersController
);

router.get(
    "/:customerId",
    validate(customerIdParamSchema, "params"),
    getAdminCustomerController
);

router.patch(
    "/:customerId/status",
    validate(customerIdParamSchema, "params"),
    validate(updateCustomerStatusSchema, "body"),
    updateAdminCustomerStatusController
);

export default router;
