import type { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../config/prisma.js";
import AppError from "../utils/app-error.js";

import type {
    CreateProductVariantInput,
    UpdateProductVariantInput,
    ReplaceVariantAttributesInput,
} from "../validators/product-variant.validator.js";

// Check that the product exists and is not archived.
const getAvailableProduct = async (
    tx: Prisma.TransactionClient,
    productId: bigint
) => {
    const product = await tx.product.findUnique({
        where: { productId },
        select: {
            productId: true,
            status: true,
            categories: {
                select: {
                    categoryId: true,
                },
            },
        },
    });

    if (!product) {
        throw new AppError("Product not found.", 404);
    }

    if (product.status === "ARCHIVED") {
        throw new AppError(
            "Archived products cannot be modified.",
            409
        );
    }

    return product;
};

// Get required variant attributes across the product's categories.
const getRequiredVariantAttributes = async (
    tx: Prisma.TransactionClient,
    categoryIds: bigint[]
) => {
    if (categoryIds.length === 0) {
        return [];
    }

    return tx.categoryAttribute.findMany({
        where: {
            categoryId: {
                in: categoryIds,
            },
            isVariantAttribute: true,
            isRequired: true,
        },
        select: {
            attributeId: true,
        },
    });
};

// Ensure every required attribute has been assigned.
const validateRequiredAttributes = async (
    tx: Prisma.TransactionClient,
    categoryIds: bigint[],
    assignedAttributeIds: bigint[]
) => {
    const requiredAttributes =
        await getRequiredVariantAttributes(tx, categoryIds);

    const assigned = new Set(
        assignedAttributeIds.map((id) => id.toString())
    );

    const missingAttributes = requiredAttributes
        .filter((item) => !assigned.has(item.attributeId.toString()))
        .map((item) => item.attributeId.toString());

    if (missingAttributes.length > 0) {
        throw new AppError(
            "The variant is missing one or more required attributes.",
            400,
            true,
            {
                missingAttributeIds: missingAttributes,
            }
        );
    }
};

// Admin: List all variants belonging to a product.
export const getProductVariants = async (
    productId: bigint
) => {
    const product = await prisma.product.findUnique({
        where: { productId },
        select: {
            productId: true,
            status: true,
        },
    });

    if (!product) {
        throw new AppError("Product not found.", 404);
    }

    return prisma.productVariant.findMany({
        where: {
            productId,
        },
        orderBy: {
            variantId: "asc",
        },
        include: {
            attributeValues: {
                include: {
                    attributeValue: {
                        include: {
                            attribute: {
                                select: {
                                    attributeId: true,
                                    name: true,
                                    slug: true,
                                    dataType: true,
                                },
                            },
                        },
                    },
                },
            },
        },
    });
};

// Admin: Create a new variant.
export const createProductVariant = async (
    productId: bigint,
    input: CreateProductVariantInput
) => {
    try {
        return await prisma.$transaction(async (tx) => {
            await getAvailableProduct(tx, productId);

            const now = new Date();

            return tx.productVariant.create({
                data: {
                    productId,
                    sku: input.sku,
                    barcode: input.barcode ?? null,
                    price: input.price,
                    compareAtPrice: input.compareAtPrice ?? null,
                    isActive: true,
                    createdAt: now,
                },
            });
        });
    } catch (error) {
        if (error instanceof AppError) {
            throw error;
        }

        const prismaError = error as { code?: string };

        if (prismaError.code === "P2002") {
            throw new AppError(
                "The SKU or barcode is already in use.",
                409
            );
        }

        throw error;
    }
};

// Admin: Update variant details.
export const updateProductVariant = async (
    productId: bigint,
    variantId: bigint,
    input: UpdateProductVariantInput
) => {
    try {
        return await prisma.$transaction(async (tx) => {
            await getAvailableProduct(tx, productId);

            const existingVariant =
                await tx.productVariant.findFirst({
                    where: {
                        productId,
                        variantId,
                    },
                });

            if (!existingVariant) {
                throw new AppError(
                    "Product variant not found.",
                    404
                );
            }

            return tx.productVariant.update({
                where: {
                    variantId,
                },
                data: {
                    ...(input.sku !== undefined
                        ? { sku: input.sku }
                        : {}),

                    ...(input.barcode !== undefined
                        ? { barcode: input.barcode }
                        : {}),

                    ...(input.price !== undefined
                        ? { price: input.price }
                        : {}),

                    ...(input.compareAtPrice !== undefined
                        ? { compareAtPrice: input.compareAtPrice }
                        : {}),
                },
            });
        });
    } catch (error) {
        if (error instanceof AppError) {
            throw error;
        }

        const prismaError = error as { code?: string };

        if (prismaError.code === "P2002") {
            throw new AppError(
                "The SKU or barcode is already in use.",
                409
            );
        }

        throw error;
    }
};

// Admin: Activate or deactivate a variant.
export const updateProductVariantStatus = async (
    productId: bigint,
    variantId: bigint,
    isActive: boolean
) => {
    return prisma.$transaction(async (tx) => {
        const product = await getAvailableProduct(tx, productId);

        const variant = await tx.productVariant.findFirst({
            where: {
                productId,
                variantId,
            },
            include: {
                attributeValues: {
                    select: {
                        attributeId: true,
                    },
                },
            },
        });

        if (!variant) {
            throw new AppError(
                "Product variant not found.",
                404
            );
        }

        // Required attributes must be assigned before activation.
        if (isActive) {
            await validateRequiredAttributes(
                tx,
                product.categories.map((item) => item.categoryId),
                variant.attributeValues.map(
                    (item) => item.attributeId
                )
            );
        }

        return tx.productVariant.update({
            where: {
                variantId,
            },
            data: {
                isActive,
            },
        });
    });
};

// Admin: Replace all attributes assigned to a variant.
export const replaceProductVariantAttributes = async (
    productId: bigint,
    variantId: bigint,
    input: ReplaceVariantAttributesInput
) => {
    return prisma.$transaction(async (tx) => {
        const product = await getAvailableProduct(tx, productId);

        const variant = await tx.productVariant.findFirst({
            where: {
                productId,
                variantId,
            },
            select: {
                variantId: true,
                isActive: true,
            },
        });

        if (!variant) {
            throw new AppError(
                "Product variant not found.",
                404
            );
        }

        const categoryIds = product.categories.map(
            (item) => item.categoryId
        );

        const attributeIds = input.attributes.map(
            (item) => item.attributeId
        );

        // Each assigned attribute must be configured as a
        // variant attribute for at least one product category.
        if (attributeIds.length > 0) {
            const allowedAttributes =
                await tx.categoryAttribute.findMany({
                    where: {
                        categoryId: {
                            in: categoryIds,
                        },
                        attributeId: {
                            in: attributeIds,
                        },
                        isVariantAttribute: true,
                    },
                    select: {
                        attributeId: true,
                    },
                });

            const allowedIds = new Set(
                allowedAttributes.map(
                    (item) => item.attributeId.toString()
                )
            );

            const invalidIds = attributeIds.filter(
                (id) => !allowedIds.has(id.toString())
            );

            if (invalidIds.length > 0) {
                throw new AppError(
                    "One or more attributes are not configured as variant attributes for this product.",
                    400,
                    true,
                    {
                        invalidAttributeIds: invalidIds.map(
                            (id) => id.toString()
                        ),
                    }
                );
            }

            // Verify that each selected value belongs to its attribute.
            const valueIds = input.attributes.map(
                (item) => item.attributeValueId
            );

            const values = await tx.attributeValue.findMany({
                where: {
                    attributeValueId: {
                        in: valueIds,
                    },
                },
                select: {
                    attributeId: true,
                    attributeValueId: true,
                },
            });

            const valueMap = new Map(
                values.map((item) => [
                    item.attributeValueId.toString(),
                    item.attributeId.toString(),
                ])
            );

            for (const assignment of input.attributes) {
                const actualAttributeId = valueMap.get(
                    assignment.attributeValueId.toString()
                );

                if (
                    actualAttributeId !==
                    assignment.attributeId.toString()
                ) {
                    throw new AppError(
                        "An attribute value does not belong to its selected attribute.",
                        400
                    );
                }
            }
        }

        // Active variants must remain complete.
        if (variant.isActive) {
            await validateRequiredAttributes(
                tx,
                categoryIds,
                attributeIds
            );
        }

        // Replace the junction records atomically.
        await tx.productVariantAttributeValue.deleteMany({
            where: {
                variantId,
            },
        });

        if (input.attributes.length > 0) {
            await tx.productVariantAttributeValue.createMany({
                data: input.attributes.map((item) => ({
                    variantId,
                    attributeId: item.attributeId,
                    attributeValueId: item.attributeValueId,
                })),
            });
        }

        return tx.productVariant.findUnique({
            where: {
                variantId,
            },
            include: {
                attributeValues: {
                    include: {
                        attributeValue: {
                            include: {
                                attribute: {
                                    select: {
                                        attributeId: true,
                                        name: true,
                                        slug: true,
                                        dataType: true,
                                    },
                                },
                            },
                        },
                    },
                },
            },
        });
    });
};