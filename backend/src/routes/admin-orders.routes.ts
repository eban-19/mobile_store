import { Router } from "express";

import {
    authenticate,
    authorizeRoles,
} from "../middleware/auth.middleware.js";
import validate from "../middleware/validate.middleware.js";

import {
    orderIdParamSchema,
    adminOrderListQuerySchema,
    adminUpdateOrderStatusSchema,
    adminMarkCashPaymentSchema,
} from "../validators/orders.validator.js";

import {
    listAdminOrdersController,
    getAdminOrderController,
    updateAdminOrderStatusController,
    markAdminCashPaymentPaidController,
} from "../controllers/orders.controller.js";

const router = Router();

router.use(authenticate);
router.use(authorizeRoles("ADMIN"));

router.get(
    "/",
    validate(adminOrderListQuerySchema, "query"),
    listAdminOrdersController
);

router.get(
    "/:orderId",
    validate(orderIdParamSchema, "params"),
    getAdminOrderController
);

router.patch(
    "/:orderId/status",
    validate(orderIdParamSchema, "params"),
    validate(adminUpdateOrderStatusSchema, "body"),
    updateAdminOrderStatusController
);

router.patch(
    "/:orderId/payment/mark-paid",
    validate(orderIdParamSchema, "params"),
    validate(adminMarkCashPaymentSchema, "body"),
    markAdminCashPaymentPaidController
);

export default router;
