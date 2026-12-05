import { Router } from "express";

import validate from "../middleware/validate.middleware.js";

import {
    productListQuerySchema,
    productIdParamSchema,
} from "../validators/product.validator.js";

import {
    listProducts,
    getProduct,
} from "../controllers/products.controller.js";

const router = Router();

router.get(
    "/",
    validate(productListQuerySchema, "query"),
    listProducts
);

router.get(
    "/:productId",
    validate(productIdParamSchema, "params"),
    getProduct
);

export default router;