import { z } from "zod";

const positiveInteger = z.coerce.number().int().min(1);

const optionalSearchString = z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
    z.string().trim().min(1).max(100).optional()
);

export const productListQuerySchema = z.object({
    page: positiveInteger.default(1),

    limit: z.coerce.number().int().min(1).max(50).default(12),

    search: optionalSearchString,

    brandId: z
        .string()
        .regex(/^[1-9]\d*$/, "Invalid brand ID")
        .transform((value) => BigInt(value))
        .optional(),

    categoryId: z
        .string()
        .regex(/^[1-9]\d*$/, "Invalid category ID")
        .transform((value) => BigInt(value))
        .optional(),

    sortBy: z.enum(["createdAt", "name"]).default("createdAt"),

    sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export const adminProductListQuerySchema = z.object({
    page: positiveInteger.default(1),

    limit: z.coerce.number().int().min(1).max(50).default(12),

    search: z.string().trim().min(1).max(100).optional(),

    status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]).optional(),

    brandId: z
        .string()
        .regex(/^[1-9]\d*$/, "Invalid brand ID")
        .transform((value) => BigInt(value))
        .optional(),

    categoryId: z
        .string()
        .regex(/^[1-9]\d*$/, "Invalid category ID")
        .transform((value) => BigInt(value))
        .optional(),

    sortBy: z
        .enum(["createdAt", "updatedAt", "name"])
        .default("createdAt"),

    sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export const updateProductStatusSchema = z.object({
    status: z.enum(["DRAFT", "ACTIVE"]),
});

export const productIdParamSchema = z.object({
    productId: z
        .string()
        .regex(/^[1-9]\d*$/, "Invalid product ID")
        .transform((value) => BigInt(value)),
});


export const createProductSchema = z.object({
    brandId: z
        .string()
        .regex(/^[1-9]\d*$/, "Invalid brand ID")
        .transform((value) => BigInt(value)),

    name: z.string().trim().min(2).max(200),

    slug: z
        .string()
        .trim()
        .min(2)
        .max(220)
        .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),

    shortDescription: z.string().trim().max(500).nullable().optional(),

    description: z.string().trim().nullable().optional(),

    inventoryTrackingType: z.enum(["IMEI", "QUANTITY"]),

    metaTitle: z.string().trim().max(255).nullable().optional(),

    metaDescription: z.string().trim().max(500).nullable().optional(),

    categoryIds: z
        .array(
            z.string()
                .regex(/^[1-9]\d*$/, "Invalid category ID")
                .transform((value) => BigInt(value))
        )
        .max(30)
        .default([])
        .refine(
            (ids) => new Set(ids.map(String)).size === ids.length,
            "Duplicate category IDs are not allowed."
        ),

    variants: z
        .array(
            z.object({
                sku: z.string().trim().min(1).max(100),

                barcode: z.string().trim().max(100).nullable().optional(),

                price: z.string().regex(
                    /^\d{1,10}(\.\d{1,2})?$/,
                    "Invalid price. Use a maximum of 2 decimal places."
                ),

                compareAtPrice: z
                    .string()
                    .regex(
                        /^\d{1,10}(\.\d{1,2})?$/,
                        "Invalid compare-at price."
                    )
                    .nullable()
                    .optional(),
            })
        )
        .max(100)
        .default([])
        .refine(
            (variants) =>
                new Set(variants.map((variant) => variant.sku)).size ===
                variants.length,
            "Duplicate variant SKUs are not allowed."
        ),
});


export const updateProductSchema = z
    .object({
        brandId: z
            .string()
            .regex(/^[1-9]\d*$/, "Invalid brand ID")
            .transform((value) => BigInt(value))
            .optional(),

        name: z.string().trim().min(2).max(200).optional(),

        slug: z
            .string()
            .trim()
            .min(2)
            .max(220)
            .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
            .optional(),

        shortDescription: z
            .string()
            .trim()
            .max(500)
            .nullable()
            .optional(),

        description: z.string().trim().nullable().optional(),

        inventoryTrackingType: z
            .enum(["IMEI", "QUANTITY"])
            .optional(),

        metaTitle: z
            .string()
            .trim()
            .max(255)
            .nullable()
            .optional(),

        metaDescription: z
            .string()
            .trim()
            .max(500)
            .nullable()
            .optional(),

        categoryIds: z
            .array(
                z
                    .string()
                    .regex(/^[1-9]\d*$/, "Invalid category ID")
                    .transform((value) => BigInt(value))
            )
            .max(30)
            .refine(
                (ids) => new Set(ids.map(String)).size === ids.length,
                "Duplicate category IDs are not allowed."
            )
            .optional(),
    })
    .refine(
        (data) => Object.keys(data).length > 0,
        "At least one field must be provided for an update."
    );

export type UpdateProductInput = z.infer<typeof updateProductSchema>;



export type ProductListQuery = z.infer<typeof productListQuerySchema>;

export type AdminProductListQuery = z.infer<
    typeof adminProductListQuerySchema
>;

export type UpdateProductStatusInput = z.infer<
    typeof updateProductStatusSchema
>;

export type CreateProductInput = z.infer<typeof createProductSchema>;