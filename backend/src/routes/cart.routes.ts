import { Router } from "express";

import { optionalAuthenticate } from "../middleware/auth.middleware.js";
import validate from "../middleware/validate.middleware.js";

import {
    cartItemIdParamSchema,
    addCartItemSchema,
    updateCartItemSchema,
} from "../validators/cart.validator.js";

import {
    getCartController,
    addCartItemController,
    updateCartItemController,
    removeCartItemController,
    clearCartController,
} from "../controllers/cart.controller.js";

const router = Router();

router.use(optionalAuthenticate);

router.get("/", getCartController);

router.post(
    "/items",
    validate(addCartItemSchema, "body"),
    addCartItemController
);

router.patch(
    "/items/:cartItemId",
    validate(cartItemIdParamSchema, "params"),
    validate(updateCartItemSchema, "body"),
    updateCartItemController
);

router.delete(
    "/items/:cartItemId",
    validate(cartItemIdParamSchema, "params"),
    removeCartItemController
);

router.delete("/", clearCartController);

export default router;
