import { z } from "zod";

const bigIntId = (label: string) =>
    z
        .string()
        .regex(/^[1-9]\d*$/, `Invalid ${label} ID.`)
        .transform((value) => BigInt(value));

export const cartItemIdParamSchema = z.object({
    cartItemId: bigIntId("cart item"),
});

export const addCartItemSchema = z.object({
    variantId: bigIntId("variant"),
    quantity: z
        .number()
        .int("Quantity must be an integer.")
        .min(1, "Quantity must be at least 1.")
        .max(100, "Maximum quantity per item is 100.")
        .default(1),
});

export const updateCartItemSchema = z.object({
    quantity: z
        .number()
        .int("Quantity must be an integer.")
        .min(1, "Quantity must be at least 1.")
        .max(100, "Maximum quantity per item is 100."),
});

export type AddCartItemInput = z.infer<typeof addCartItemSchema>;
export type UpdateCartItemInput = z.infer<typeof updateCartItemSchema>;
