import { RequestHandler } from "express";
import { CART_SESSION_COOKIE_NAME } from "../config/auth.js";
import {
    createAdminCoupon,
    createAdminPromotion,
    deleteAdminCoupon,
    deleteAdminPromotion,
    listActivePromotions,
    listAdminCoupons,
    listAdminPromotions,
    updateAdminCouponStatus,
    updateAdminPromotion,
    validateCouponForCart,
} from "../services/coupons.service.js";
import { jsonSafe } from "../utils/json-serializer.js";
import type {
    CreateCouponInput,
    CreatePromotionInput,
    UpdateCouponStatusInput,
    UpdatePromotionInput,
    ValidateCouponInput,
} from "../validators/coupon-promotion.validator.js";

export const listActivePromotionsController: RequestHandler = async (
    _req,
    res
) => {
    const promotions = await listActivePromotions();
    res.status(200).json({
        success: true,
        message: "Active promotions retrieved successfully.",
        data: jsonSafe(promotions),
    });
};

export const validateCouponController: RequestHandler = async (req, res) => {
    const authUser = res.locals.authUser as { userId: bigint } | undefined;
    const guestToken = req.cookies?.[CART_SESSION_COOKIE_NAME] as
        | string
        | undefined;
    const { code } = res.locals.validatedBody as ValidateCouponInput;

    const preview = await validateCouponForCart(
        {
            userId: authUser?.userId,
            guestToken,
        },
        code
    );

    res.status(200).json({
        success: true,
        message: "Coupon is valid.",
        data: jsonSafe(preview),
    });
};

// Admin Controllers
export const listAdminCouponsController: RequestHandler = async (
    _req,
    res
) => {
    const coupons = await listAdminCoupons();
    res.status(200).json({
        success: true,
        message: "Coupons retrieved successfully.",
        data: jsonSafe(coupons),
    });
};

export const createAdminCouponController: RequestHandler = async (
    _req,
    res
) => {
    const input = res.locals.validatedBody as CreateCouponInput;
    const coupon = await createAdminCoupon(input);

    res.status(201).json({
        success: true,
        message: "Coupon created successfully.",
        data: jsonSafe(coupon),
    });
};

export const updateAdminCouponStatusController: RequestHandler = async (
    _req,
    res
) => {
    const { couponId } = res.locals.validatedParams as { couponId: bigint };
    const { isActive } = res.locals.validatedBody as UpdateCouponStatusInput;
    const coupon = await updateAdminCouponStatus(couponId, isActive);

    res.status(200).json({
        success: true,
        message: `Coupon ${coupon.isActive ? "activated" : "deactivated"}.`,
        data: jsonSafe(coupon),
    });
};

export const deleteAdminCouponController: RequestHandler = async (
    _req,
    res
) => {
    const { couponId } = res.locals.validatedParams as { couponId: bigint };
    const deleted = await deleteAdminCoupon(couponId);

    res.status(200).json({
        success: true,
        message: "Coupon deleted successfully.",
        data: jsonSafe(deleted),
    });
};

export const listAdminPromotionsController: RequestHandler = async (
    _req,
    res
) => {
    const promotions = await listAdminPromotions();
    res.status(200).json({
        success: true,
        message: "Promotions retrieved successfully.",
        data: jsonSafe(promotions),
    });
};

export const createAdminPromotionController: RequestHandler = async (
    _req,
    res
) => {
    const input = res.locals.validatedBody as CreatePromotionInput;
    const promotion = await createAdminPromotion(input);

    res.status(201).json({
        success: true,
        message: "Promotion created successfully.",
        data: jsonSafe(promotion),
    });
};

export const updateAdminPromotionController: RequestHandler = async (
    _req,
    res
) => {
    const { promotionId } = res.locals.validatedParams as {
        promotionId: bigint;
    };
    const input = res.locals.validatedBody as UpdatePromotionInput;
    const promotion = await updateAdminPromotion(promotionId, input);

    res.status(200).json({
        success: true,
        message: "Promotion updated successfully.",
        data: jsonSafe(promotion),
    });
};

export const deleteAdminPromotionController: RequestHandler = async (
    _req,
    res
) => {
    const { promotionId } = res.locals.validatedParams as {
        promotionId: bigint;
    };
    const deleted = await deleteAdminPromotion(promotionId);

    res.status(200).json({
        success: true,
        message: "Promotion deleted successfully.",
        data: jsonSafe(deleted),
    });
};
