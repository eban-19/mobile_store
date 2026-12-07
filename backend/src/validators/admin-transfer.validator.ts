import { z } from "zod";

const bigIntId = (label: string) =>
    z
        .string()
        .regex(/^[1-9]\d*$/, `Invalid ${label} ID.`)
        .transform((value) => BigInt(value));

export const transferIdParamSchema = z.object({
    transferId: bigIntId("transfer"),
});

export const adminTransferListQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(25),
    status: z
        .enum(["REQUESTED", "APPROVED", "IN_TRANSIT", "RECEIVED", "CANCELLED"])
        .optional(),
});

export const createStockTransferSchema = z
    .object({
        fromLocationId: bigIntId("source location"),
        toLocationId: bigIntId("destination location"),
        note: z.preprocess(
            (v) => (typeof v === "string" && v.trim() === "" ? null : v),
            z.string().trim().max(1000).nullable().optional()
        ),
        items: z
            .array(
                z.object({
                    variantId: bigIntId("variant"),
                    quantity: z.coerce.number().int().min(1).optional(),
                    deviceIds: z.array(bigIntId("device")).optional(),
                })
            )
            .min(1, "At least one transfer item is required."),
    })
    .superRefine((data, ctx) => {
        if (data.fromLocationId === data.toLocationId) {
            ctx.addIssue({
                code: "custom",
                message: "Source and destination branches must be different.",
                path: ["toLocationId"],
            });
        }
    });

export type AdminTransferListQuery = z.infer<
    typeof adminTransferListQuerySchema
>;
export type CreateStockTransferInput = z.infer<
    typeof createStockTransferSchema
>;
