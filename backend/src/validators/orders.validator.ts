import { z } from "zod";

const positiveInteger = z.coerce.number().int().min(1);

const bigIntId = (label: string) =>
    z
        .string()
        .regex(/^[1-9]\d*$/, `Invalid ${label} ID.`)
        .transform((value) => BigInt(value));

const orderStatusEnum = z.enum([
    "PENDING",
    "CONFIRMED",
    "PROCESSING",
    "READY_FOR_PICKUP",
    "SHIPPED",
    "DELIVERED",
    "COMPLETED",
    "CANCELLED",
    "PARTIALLY_RETURNED",
    "RETURNED",
]);

export const orderNumberParamSchema = z.object({
    orderNumber: z.string().trim().min(3).max(50),
});

export const orderIdParamSchema = z.object({
    orderId: bigIntId("order"),
});

export const customerOrderListQuerySchema = z.object({
    page: positiveInteger.default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
    orderStatus: orderStatusEnum.optional(),
});

export const cancelOrderSchema = z.object({
    reason: z.string().trim().min(1).max(255).optional(),
});

export const adminOrderListQuerySchema = z.object({
    page: positiveInteger.default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    orderStatus: orderStatusEnum.optional(),
    paymentStatus: z
        .enum([
            "PENDING",
            "PAID",
            "FAILED",
            "PARTIALLY_REFUNDED",
            "REFUNDED",
        ])
        .optional(),
    fulfillmentType: z.enum(["DELIVERY", "PICKUP"]).optional(),
    search: z.string().trim().min(1).max(100).optional(),
});

export const adminUpdateOrderStatusSchema = z.object({
    orderStatus: z.enum([
        "CONFIRMED",
        "PROCESSING",
        "READY_FOR_PICKUP",
        "SHIPPED",
        "DELIVERED",
        "COMPLETED",
        "CANCELLED",
    ]),
    note: z.string().trim().max(2000).optional(),
    deliveryProvider: z.string().trim().min(1).max(150).optional(),
    trackingNumber: z.string().trim().min(1).max(150).optional(),
});

export const adminMarkCashPaymentSchema = z.object({
    note: z.string().trim().max(500).optional(),
});

export type CustomerOrderListQuery = z.infer<
    typeof customerOrderListQuerySchema
>;
export type CancelOrderInput = z.infer<typeof cancelOrderSchema>;
export type AdminOrderListQuery = z.infer<typeof adminOrderListQuerySchema>;
export type AdminUpdateOrderStatusInput = z.infer<
    typeof adminUpdateOrderStatusSchema
>;
export type AdminMarkCashPaymentInput = z.infer<
    typeof adminMarkCashPaymentSchema
>;
