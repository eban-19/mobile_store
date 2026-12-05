import { z } from "zod";
import { productIdParamSchema } from "./product.validator.js";

export const uploadProductImagesSchema = z.object({
    variantId: z
        .string()
        .regex(/^[1-9]\d*$/, "Invalid variant ID.")
        .transform((value) => BigInt(value))
        .optional(),

    altText: z
        .string()
        .trim()
        .max(255)
        .optional(),

    isPrimary: z
        .enum(["true", "false"])
        .default("false")
        .transform((value) => value === "true"),
});

export type UploadProductImagesInput = z.infer<
    typeof uploadProductImagesSchema
>;

export const productImageParamsSchema =
    productIdParamSchema.extend({
        imageId: z
            .string()
            .regex(/^[1-9]\d*$/, "Invalid image ID.")
            .transform((value) => BigInt(value)),
    });

export type ProductImageParams = z.infer<
    typeof productImageParamsSchema
>;