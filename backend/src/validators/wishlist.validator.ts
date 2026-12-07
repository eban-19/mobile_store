import { z } from "zod";

export const wishlistProductParamSchema = z.object({
    productId: z
        .string()
        .regex(/^[1-9]\d*$/, "Invalid product ID.")
        .transform((value) => BigInt(value)),
});
