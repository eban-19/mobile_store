import { Router } from "express";
import { optionalAuthenticate } from "../middleware/auth.middleware.js";
import validate from "../middleware/validate.middleware.js";
import { validateCouponSchema } from "../validators/coupon-promotion.validator.js";
import {
    listActivePromotionsController,
    validateCouponController,
} from "../controllers/coupons.controller.js";

const router = Router();

router.get("/active", listActivePromotionsController);

router.post(
    "/coupons/validate",
    optionalAuthenticate,
    validate(validateCouponSchema, "body"),
    validateCouponController
);

export default router;
