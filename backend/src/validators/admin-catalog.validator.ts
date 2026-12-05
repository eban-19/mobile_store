import { z } from "zod";

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const bigIntId = (label: string) =>
    z
        .string()
        .regex(/^[1-9]\d*$/, `Invalid ${label} ID.`)
        .transform((value) => BigInt(value));

export const brandIdParamSchema = z.object({
    brandId: bigIntId("brand"),
});

export const categoryIdParamSchema = z.object({
    categoryId: bigIntId("category"),
});

export const activeFilterQuerySchema = z.object({
    isActive: z
        .enum(["true", "false"])
        .transform((value) => value === "true")
        .optional(),
});

export const createBrandSchema = z.object({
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

    description: z.string().trim().nullable().optional(),

    logoUrl: z
        .string()
        .trim()
        .url("Invalid logo URL.")
        .max(500)
        .nullable()
        .optional(),

    isActive: z.boolean().default(true),
});

export const updateBrandSchema = z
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

        description: z.string().trim().nullable().optional(),

        logoUrl: z
            .string()
            .trim()
            .url("Invalid logo URL.")
            .max(500)
            .nullable()
            .optional(),

        isActive: z.boolean().optional(),
    })
    .refine(
        (data) => Object.keys(data).length > 0,
        "At least one field must be provided."
    );

export const createCategorySchema = z.object({
    parentCategoryId: bigIntId("parent category")
        .nullable()
        .optional(),

    name: z.string().trim().min(1).max(100),

    slug: z
        .string()
        .trim()
        .min(2)
        .max(150)
        .regex(
            slugRegex,
            "Slug must contain lowercase letters, numbers, and hyphens only."
        ),

    description: z.string().trim().nullable().optional(),

    imageUrl: z
        .string()
        .trim()
        .url("Invalid image URL.")
        .max(500)
        .nullable()
        .optional(),

    isActive: z.boolean().default(true),
});

export const updateCategorySchema = z
    .object({
        parentCategoryId: bigIntId("parent category")
            .nullable()
            .optional(),

        name: z.string().trim().min(1).max(100).optional(),

        slug: z
            .string()
            .trim()
            .min(2)
            .max(150)
            .regex(
                slugRegex,
                "Slug must contain lowercase letters, numbers, and hyphens only."
            )
            .optional(),

        description: z.string().trim().nullable().optional(),

        imageUrl: z
            .string()
            .trim()
            .url("Invalid image URL.")
            .max(500)
            .nullable()
            .optional(),

        isActive: z.boolean().optional(),
    })
    .refine(
        (data) => Object.keys(data).length > 0,
        "At least one field must be provided."
    );

export type ActiveFilterQuery = z.infer<typeof activeFilterQuerySchema>;
export type CreateBrandInput = z.infer<typeof createBrandSchema>;
export type UpdateBrandInput = z.infer<typeof updateBrandSchema>;
export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
