import { z } from "zod";
import { categoryIdParamSchema } from "./admin-catalog.validator.js";

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const bigIntId = (label: string) =>
    z
        .string()
        .regex(/^[1-9]\d*$/, `Invalid ${label} ID.`)
        .transform((value) => BigInt(value));

export const attributeIdParamSchema = z.object({
    attributeId: bigIntId("attribute"),
});

export const attributeValueParamsSchema = attributeIdParamSchema.extend({
    attributeValueId: bigIntId("attribute value"),
});

export const categoryAttributeParamsSchema =
    categoryIdParamSchema.extend({
        attributeId: bigIntId("attribute"),
    });

export const createAttributeSchema = z.object({
    name: z.string().trim().min(1).max(100),

    slug: z
        .string()
        .trim()
        .min(2)
        .max(120)
        .regex(
            slugRegex,
            "Slug must contain lowercase letters, numbers, and hyphens only."
        ),

    dataType: z.enum(["TEXT", "NUMBER", "BOOLEAN"]),
});

export const updateAttributeSchema = z
    .object({
        name: z.string().trim().min(1).max(100).optional(),

        slug: z
            .string()
            .trim()
            .min(2)
            .max(120)
            .regex(
                slugRegex,
                "Slug must contain lowercase letters, numbers, and hyphens only."
            )
            .optional(),

        dataType: z.enum(["TEXT", "NUMBER", "BOOLEAN"]).optional(),
    })
    .refine(
        (data) => Object.keys(data).length > 0,
        "At least one field must be provided."
    );

export const createAttributeValueSchema = z.object({
    value: z
        .string()
        .trim()
        .min(1, "Attribute value cannot be empty.")
        .max(150, "Attribute value must be 150 characters or fewer."),
});

export const replaceCategoryAttributesSchema = z.object({
    attributes: z
        .array(
            z.object({
                attributeId: bigIntId("attribute"),
                isVariantAttribute: z.boolean().default(false),
                isFilterable: z.boolean().default(false),
                isRequired: z.boolean().default(false),
                displayOrder: z
                    .number()
                    .int("Display order must be an integer.")
                    .min(0, "Display order must be zero or greater.")
                    .default(0),
            })
        )
        .max(100)
        .refine(
            (items) =>
                new Set(items.map((item) => item.attributeId.toString()))
                    .size === items.length,
            "Duplicate attributes are not allowed in category configuration."
        ),
});

export const updateCategoryAttributeSchema = z
    .object({
        isVariantAttribute: z.boolean().optional(),
        isFilterable: z.boolean().optional(),
        isRequired: z.boolean().optional(),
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

export type AttributeValueParams = z.infer<
    typeof attributeValueParamsSchema
>;
export type CategoryAttributeParams = z.infer<
    typeof categoryAttributeParamsSchema
>;
export type CreateAttributeInput = z.infer<typeof createAttributeSchema>;
export type UpdateAttributeInput = z.infer<typeof updateAttributeSchema>;
export type CreateAttributeValueInput = z.infer<
    typeof createAttributeValueSchema
>;
export type ReplaceCategoryAttributesInput = z.infer<
    typeof replaceCategoryAttributesSchema
>;
export type UpdateCategoryAttributeInput = z.infer<
    typeof updateCategoryAttributeSchema
>;
