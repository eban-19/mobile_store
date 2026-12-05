import { z } from "zod";
import { productIdParamSchema } from "./product.validator.js";

export const createProductModel3DSchema = z.object({
    variantId: z
        .string()
        .regex(/^[1-9]\d*$/, "Invalid variant ID.")
        .transform((value) => BigInt(value))
        .optional(),

    posterImageUrl: z
        .string()
        .trim()
        .url("Invalid poster image URL.")
        .max(500)
        .optional(),
});

export type CreateProductModel3DInput = z.infer<
    typeof createProductModel3DSchema
>;

export const updateProductModel3DStatusSchema = z.object({
    isActive: z.boolean(),
});

export const productModelParamsSchema = productIdParamSchema.extend({
    modelId: z
        .string()
        .regex(/^[1-9]\d*$/, "Invalid model ID.")
        .transform((value) => BigInt(value)),
});

export type ProductModelParams = z.infer<
    typeof productModelParamsSchema
>;