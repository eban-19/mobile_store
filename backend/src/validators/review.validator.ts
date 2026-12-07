import { z } from "zod";

const positiveInteger = z.coerce.number().int().min(1);

const bigIntIdSchema = z
    .string()
    .regex(/^[1-9]\d*$/, "Invalid ID.")
    .transform((value) => BigInt(value));

export const productReviewsParamSchema = z.object({
    productId: bigIntIdSchema,
});

export const reviewIdParamSchema = z.object({
    reviewId: bigIntIdSchema,
});

export const productReviewsQuerySchema = z.object({
    page: positiveInteger.default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const createReviewSchema = z.object({
    orderItemId: bigIntIdSchema,
    rating: z.coerce.number().int().min(1).max(5),
    title: z.preprocess(
        (v) => (typeof v === "string" && v.trim() === "" ? null : v),
        z.string().trim().max(200).nullable().optional()
    ),
    comment: z.preprocess(
        (v) => (typeof v === "string" && v.trim() === "" ? null : v),
        z.string().trim().max(2000).nullable().optional()
    ),
});

export const adminReviewListQuerySchema = z.object({
    page: positiveInteger.default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    status: z.enum(["PENDING", "APPROVED", "REJECTED"]).optional(),
    search: z.preprocess(
        (v) => (typeof v === "string" && v.trim() === "" ? undefined : v),
        z.string().trim().min(1).max(100).optional()
    ),
});

export const moderateReviewSchema = z.object({
    status: z.enum(["APPROVED", "REJECTED"]),
});

export type ProductReviewsQuery = z.infer<typeof productReviewsQuerySchema>;
export type CreateReviewInput = z.infer<typeof createReviewSchema>;
export type AdminReviewListQuery = z.infer<typeof adminReviewListQuerySchema>;
export type ModerateReviewInput = z.infer<typeof moderateReviewSchema>;
