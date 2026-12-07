import { z } from "zod";

const bigIntId = (label: string) =>
    z
        .string()
        .regex(/^[1-9]\d*$/, `Invalid ${label} ID.`)
        .transform((value) => BigInt(value));

const optionalDate = z.preprocess(
    (v) => (v === "" || v === undefined || v === null ? null : v),
    z.coerce.date().nullable().optional()
);

const optionalPositiveDecimal = z.preprocess(
    (v) => (v === "" || v === undefined || v === null ? null : Number(v)),
    z.number().positive().nullable().optional()
);

const optionalPositiveInt = z.preprocess(
    (v) => (v === "" || v === undefined || v === null ? null : Number(v)),
    z.number().int().min(1).nullable().optional()
);

export const couponIdParamSchema = z.object({
    couponId: bigIntId("coupon"),
});

export const promotionIdParamSchema = z.object({
    promotionId: bigIntId("promotion"),
});

export const validateCouponSchema = z.object({
    code: z
        .string()
        .trim()
        .min(1, "Coupon code is required.")
        .max(100)
        .transform((v) => v.toUpperCase()),
});

export const createCouponSchema = z
    .object({
        code: z
            .string()
            .trim()
            .min(2)
            .max(100)
            .transform((v) => v.toUpperCase()),
        description: z.preprocess(
            (v) => (typeof v === "string" && v.trim() === "" ? null : v),
            z.string().trim().max(1000).nullable().optional()
        ),
        discountType: z.enum(["PERCENTAGE", "FIXED_AMOUNT"]),
        discountValue: z.coerce.number().positive(),
        minimumOrderAmount: optionalPositiveDecimal,
        maximumDiscount: optionalPositiveDecimal,
        usageLimit: optionalPositiveInt,
        usageLimitPerUser: optionalPositiveInt,
        startsAt: optionalDate,
        expiresAt: optionalDate,
        isActive: z.boolean().default(true),
    })
    .superRefine((data, ctx) => {
        if (data.discountType === "PERCENTAGE" && data.discountValue > 100) {
            ctx.addIssue({
                code: "custom",
                message: "Percentage discount cannot exceed 100%.",
                path: ["discountValue"],
            });
        }
        if (
            data.startsAt &&
            data.expiresAt &&
            data.expiresAt <= data.startsAt
        ) {
            ctx.addIssue({
                code: "custom",
                message: "Expiration date must be after start date.",
                path: ["expiresAt"],
            });
        }
    });

export const updateCouponStatusSchema = z.object({
    isActive: z.boolean(),
});

export const createPromotionSchema = z
    .object({
        name: z.string().trim().min(2).max(150),
        description: z.preprocess(
            (v) => (typeof v === "string" && v.trim() === "" ? null : v),
            z.string().trim().max(1000).nullable().optional()
        ),
        discountType: z.enum(["PERCENTAGE", "FIXED_AMOUNT"]),
        discountValue: z.coerce.number().positive(),
        startsAt: z.coerce.date(),
        expiresAt: z.coerce.date(),
        isActive: z.boolean().default(true),
        productIds: z.array(bigIntId("product")).default([]),
    })
    .superRefine((data, ctx) => {
        if (data.discountType === "PERCENTAGE" && data.discountValue > 100) {
            ctx.addIssue({
                code: "custom",
                message: "Percentage discount cannot exceed 100%.",
                path: ["discountValue"],
            });
        }
        if (data.expiresAt <= data.startsAt) {
            ctx.addIssue({
                code: "custom",
                message: "Promotion end date must be after start date.",
                path: ["expiresAt"],
            });
        }
    });

export const updatePromotionSchema = z.object({
    isActive: z.boolean().optional(),
    productIds: z.array(bigIntId("product")).optional(),
});

export type ValidateCouponInput = z.infer<typeof validateCouponSchema>;
export type CreateCouponInput = z.infer<typeof createCouponSchema>;
export type UpdateCouponStatusInput = z.infer<typeof updateCouponStatusSchema>;
export type CreatePromotionInput = z.infer<typeof createPromotionSchema>;
export type UpdatePromotionInput = z.infer<typeof updatePromotionSchema>;
