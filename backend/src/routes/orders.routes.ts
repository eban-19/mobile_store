import { Router } from "express";

import { authenticate } from "../middleware/auth.middleware.js";
import validate from "../middleware/validate.middleware.js";

import {
    orderNumberParamSchema,
    customerOrderListQuerySchema,
    cancelOrderSchema,
} from "../validators/orders.validator.js";

import {
    listCustomerOrdersController,
    getCustomerOrderController,
    cancelCustomerOrderController,
} from "../controllers/orders.controller.js";

const router = Router();

router.use(authenticate);

router.get(
    "/",
    validate(customerOrderListQuerySchema, "query"),
    listCustomerOrdersController
);

router.get(
    "/:orderNumber",
    validate(orderNumberParamSchema, "params"),
    getCustomerOrderController
);

router.post(
    "/:orderNumber/cancel",
    validate(orderNumberParamSchema, "params"),
    validate(cancelOrderSchema, "body"),
    cancelCustomerOrderController
);

export default router;
