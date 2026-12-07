import { Router } from "express";
import { authenticate, authorizeRoles } from "../middleware/auth.middleware.js";
import validate from "../middleware/validate.middleware.js";
import {
    couponIdParamSchema,
    createCouponSchema,
    createPromotionSchema,
    promotionIdParamSchema,
    updateCouponStatusSchema,
    updatePromotionSchema,
} from "../validators/coupon-promotion.validator.js";
import {
    createAdminCouponController,
    createAdminPromotionController,
    deleteAdminCouponController,
    deleteAdminPromotionController,
    listAdminCouponsController,
    listAdminPromotionsController,
    updateAdminCouponStatusController,
    updateAdminPromotionController,
} from "../controllers/coupons.controller.js";

const router = Router();

router.use(authenticate);
router.use(authorizeRoles("ADMIN"));

router.get("/coupons", listAdminCouponsController);
router.post(
    "/coupons",
    validate(createCouponSchema, "body"),
    createAdminCouponController
);
router.patch(
    "/coupons/:couponId/status",
    validate(couponIdParamSchema, "params"),
    validate(updateCouponStatusSchema, "body"),
    updateAdminCouponStatusController
);
router.delete(
    "/coupons/:couponId",
    validate(couponIdParamSchema, "params"),
    deleteAdminCouponController
);

router.get("/", listAdminPromotionsController);
router.post(
    "/",
    validate(createPromotionSchema, "body"),
    createAdminPromotionController
);
router.patch(
    "/:promotionId",
    validate(promotionIdParamSchema, "params"),
    validate(updatePromotionSchema, "body"),
    updateAdminPromotionController
);
router.delete(
    "/:promotionId",
    validate(promotionIdParamSchema, "params"),
    deleteAdminPromotionController
);

export default router;
