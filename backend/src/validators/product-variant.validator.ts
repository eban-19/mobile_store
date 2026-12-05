import { z } from "zod";
import { productIdParamSchema } from "./product.validator.js";

const positivePrice = z
    .string()
    .regex(
        /^(0|[1-9]\d{0,9})(\.\d{1,2})?$/,
        "Price must be a valid amount with up to 2 decimal places."
    )
    .refine((value) => Number(value) > 0, "Price must be greater than zero.");

const optionalBarcode = z
    .string()
    .trim()
    .min(1)
    .max(100)
    .nullable()
    .optional();

export const createProductVariantSchema = z.object({
    sku: z.string().trim().min(1).max(100),

    barcode: optionalBarcode,

    price: positivePrice,

    compareAtPrice: positivePrice.nullable().optional(),
});

export const updateProductVariantSchema = z.object({
    sku: z.string().trim().min(1).max(100).optional(),

    barcode: optionalBarcode,

    price: positivePrice.optional(),

    compareAtPrice: positivePrice.nullable().optional(),
}).refine(
    (data) => Object.keys(data).length > 0,
    "At least one field must be provided."
);

export const updateProductVariantStatusSchema = z.object({
    isActive: z.boolean(),
});

export const productVariantParamsSchema = productIdParamSchema.extend({
    variantId: z
        .string()
        .regex(/^[1-9]\d*$/, "Invalid variant ID.")
        .transform((value) => BigInt(value)),
});

export const replaceVariantAttributesSchema = z.object({
    attributes: z.array(
        z.object({
            attributeId: z
                .string()
                .regex(/^[1-9]\d*$/, "Invalid attribute ID.")
                .transform((value) => BigInt(value)),

            attributeValueId: z
                .string()
                .regex(/^[1-9]\d*$/, "Invalid attribute value ID.")
                .transform((value) => BigInt(value)),
        })
    ).max(50),
}).refine(
    (data) =>
        new Set(
            data.attributes.map((item) => item.attributeId.toString())
        ).size === data.attributes.length,
    "An attribute can only be assigned once."
);

export type CreateProductVariantInput = z.infer<
    typeof createProductVariantSchema
>;

export type UpdateProductVariantInput = z.infer<
    typeof updateProductVariantSchema
>;

export type ReplaceVariantAttributesInput = z.infer<
    typeof replaceVariantAttributesSchema
>;

export type ProductVariantParams = z.infer<
    typeof productVariantParamsSchema
>;