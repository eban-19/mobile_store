import { Router } from "express";
import { authenticate } from "../middleware/auth.middleware.js";
import validate from "../middleware/validate.middleware.js";
import { wishlistProductParamSchema } from "../validators/wishlist.validator.js";
import {
    addWishlistItemController,
    getWishlistController,
    removeWishlistItemController,
    toggleWishlistItemController,
} from "../controllers/wishlist.controller.js";

const router = Router();

router.use(authenticate);

router.get("/", getWishlistController);

router.post(
    "/items/:productId",
    validate(wishlistProductParamSchema, "params"),
    addWishlistItemController
);

router.post(
    "/items/:productId/toggle",
    validate(wishlistProductParamSchema, "params"),
    toggleWishlistItemController
);

router.delete(
    "/items/:productId",
    validate(wishlistProductParamSchema, "params"),
    removeWishlistItemController
);

export default router;
