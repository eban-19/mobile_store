import { z } from "zod";

const bigIntId = (label: string) =>
    z
        .string()
        .regex(/^[1-9]\d*$/, `Invalid ${label} ID.`)
        .transform((value) => BigInt(value));

export const returnIdParamSchema = z.object({
    returnId: bigIntId("return"),
});

export const createReturnRequestSchema = z.object({
    orderNumber: z.string().trim().min(3).max(50),
    reason: z.string().trim().min(3).max(255),
    description: z.preprocess(
        (v) => (typeof v === "string" && v.trim() === "" ? null : v),
        z.string().trim().max(2000).nullable().optional()
    ),
    items: z
        .array(
            z.object({
                orderItemId: bigIntId("order item"),
                quantity: z.coerce.number().int().min(1),
                orderItemDeviceId: bigIntId("order item device").optional(),
            })
        )
        .min(1, "Select at least one item to return."),
});

export const adminReturnListQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(25),
    status: z
        .enum([
            "REQUESTED",
            "APPROVED",
            "REJECTED",
            "RECEIVED",
            "REFUNDED",
            "CLOSED",
        ])
        .optional(),
    search: z.preprocess(
        (v) => (typeof v === "string" && v.trim() === "" ? undefined : v),
        z.string().trim().min(1).max(100).optional()
    ),
});

export const updateReturnStatusSchema = z.object({
    status: z.enum([
        "APPROVED",
        "REJECTED",
        "RECEIVED",
        "REFUNDED",
        "CLOSED",
    ]),
    condition: z.preprocess(
        (v) => (typeof v === "string" && v.trim() === "" ? null : v),
        z.string().trim().max(100).nullable().optional()
    ),
    inspectionNote: z.preprocess(
        (v) => (typeof v === "string" && v.trim() === "" ? null : v),
        z.string().trim().max(1000).nullable().optional()
    ),
    restockItems: z.boolean().optional().default(true),
});

export type CreateReturnRequestInput = z.infer<
    typeof createReturnRequestSchema
>;
export type AdminReturnListQuery = z.infer<typeof adminReturnListQuerySchema>;
export type UpdateReturnStatusInput = z.infer<typeof updateReturnStatusSchema>;
