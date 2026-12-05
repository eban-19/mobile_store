import { z } from "zod";
import { productIdParamSchema } from "./product.validator.js";

const specificationValueSchema = z
    .string()
    .trim()
    .min(1, "Specification value cannot be empty.")
    .max(500, "Specification value must be 500 characters or fewer.");

export const productSpecificationParamsSchema =
    productIdParamSchema.extend({
        specificationId: z
            .string()
            .regex(/^[1-9]\d*$/, "Invalid specification ID.")
            .transform((value) => BigInt(value)),
    });

export const replaceProductSpecificationsSchema = z.object({
    specifications: z
        .array(
            z.object({
                attributeId: z
                    .string()
                    .regex(/^[1-9]\d*$/, "Invalid attribute ID.")
                    .transform((value) => BigInt(value)),

                value: specificationValueSchema,

                displayOrder: z
                    .number()
                    .int("Display order must be an integer.")
                    .min(0, "Display order must be zero or greater.")
                    .default(0),
            })
        )
        .max(100)
        .refine(
            (specifications) =>
                new Set(
                    specifications.map((item) =>
                        item.attributeId.toString()
                    )
                ).size === specifications.length,
            "Duplicate attributes are not allowed in product specifications."
        ),
});

export const updateProductSpecificationSchema = z
    .object({
        value: specificationValueSchema.optional(),

        displayOrder: z
            .number()
            .int("Display order must be an integer.")
            .min(0, "Display order must be zero or greater.")
            .optional(),
    })
    .refine(
        (data) => Object.keys(data).length > 0,
        "At least one field must be provided."
    );

export type ProductSpecificationParams = z.infer<
    typeof productSpecificationParamsSchema
>;

export type ReplaceProductSpecificationsInput = z.infer<
    typeof replaceProductSpecificationsSchema
>;

export type UpdateProductSpecificationInput = z.infer<
    typeof updateProductSpecificationSchema
>;
