import type { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../config/prisma.js";
import AppError from "../utils/app-error.js";
import { validateValueForAttributeDataType } from "../utils/attribute-value-validator.js";

import type {
    CreateAttributeInput,
    UpdateAttributeInput,
    CreateAttributeValueInput,
    ReplaceCategoryAttributesInput,
    UpdateCategoryAttributeInput,
} from "../validators/admin-attribute.validator.js";

const handleUniqueConstraintError = (
    error: unknown,
    message: string
): never => {
    if (error instanceof AppError) {
        throw error;
    }

    const prismaError = error as { code?: string };

    if (prismaError.code === "P2002") {
        throw new AppError(message, 409);
    }

    throw error;
};

// Verify that removing or flipping category attribute roles will not orphan
// existing product specifications or variant attribute assignments.
const ensureNoCategoryAttributeUsageConflict = async (
    tx: Prisma.TransactionClient,
    categoryId: bigint,
    lostSpecAttributeIds: bigint[],
    lostVariantAttributeIds: bigint[]
): Promise<void> => {
    if (lostSpecAttributeIds.length > 0) {
        const affectedSpecs = await tx.productSpecification.findMany({
            where: {
                attributeId: { in: lostSpecAttributeIds },
                product: {
                    categories: {
                        some: { categoryId },
                    },
                },
            },
            select: {
                attributeId: true,
                product: {
                    select: {
                        productId: true,
                        categories: {
                            where: {
                                categoryId: { not: categoryId },
                            },
                            select: {
                                category: {
                                    select: {
                                        categoryAttributes: {
                                            where: {
                                                attributeId: {
                                                    in: lostSpecAttributeIds,
                                                },
                                                isVariantAttribute: false,
                                            },
                                            select: {
                                                attributeId: true,
                                            },
                                        },
                                    },
                                },
                            },
                        },
                    },
                },
            },
        });

        for (const spec of affectedSpecs) {
            const coveredByOtherCategory = spec.product.categories.some(
                (pc) =>
                    pc.category.categoryAttributes.some(
                        (ca) => ca.attributeId === spec.attributeId
                    )
            );

            if (!coveredByOtherCategory) {
                throw new AppError(
                    "Cannot remove or convert a specification attribute that is currently used by products in this category.",
                    409,
                    true,
                    {
                        attributeId: spec.attributeId.toString(),
                        productId: spec.product.productId.toString(),
                    }
                );
            }
        }
    }

    if (lostVariantAttributeIds.length > 0) {
        const affectedVariantAssignments =
            await tx.productVariantAttributeValue.findMany({
                where: {
                    attributeId: { in: lostVariantAttributeIds },
                    variant: {
                        product: {
                            categories: {
                                some: { categoryId },
                            },
                        },
                    },
                },
                select: {
                    attributeId: true,
                    variant: {
                        select: {
                            variantId: true,
                            product: {
                                select: {
                                    productId: true,
                                    categories: {
                                        where: {
                                            categoryId: { not: categoryId },
                                        },
                                        select: {
                                            category: {
                                                select: {
                                                    categoryAttributes: {
                                                        where: {
                                                            attributeId: {
                                                                in: lostVariantAttributeIds,
                                                            },
                                                            isVariantAttribute:
                                                                true,
                                                        },
                                                        select: {
                                                            attributeId: true,
                                                        },
                                                    },
                                                },
                                            },
                                        },
                                    },
                                },
                            },
                        },
                    },
                },
            });

        for (const assignment of affectedVariantAssignments) {
            const coveredByOtherCategory =
                assignment.variant.product.categories.some((pc) =>
                    pc.category.categoryAttributes.some(
                        (ca) => ca.attributeId === assignment.attributeId
                    )
                );

            if (!coveredByOtherCategory) {
                throw new AppError(
                    "Cannot remove or convert a variant attribute that is currently assigned to product variants in this category.",
                    409,
                    true,
                    {
                        attributeId: assignment.attributeId.toString(),
                        variantId: assignment.variant.variantId.toString(),
                    }
                );
            }
        }
    }
};

// Admin: List all attributes with values and category assignment counts.
export const getAdminAttributes = async () => {
    return prisma.attribute.findMany({
        include: {
            values: {
                orderBy: {
                    attributeValueId: "asc",
                },
            },
            _count: {
                select: {
                    categories: true,
                    specifications: true,
                },
            },
        },
        orderBy: {
            name: "asc",
        },
    });
};

// Admin: Get a single attribute with values and category assignments.
export const getAdminAttributeById = async (attributeId: bigint) => {
    const attribute = await prisma.attribute.findUnique({
        where: { attributeId },
        include: {
            values: {
                orderBy: {
                    attributeValueId: "asc",
                },
            },
            categories: {
                include: {
                    category: {
                        select: {
                            categoryId: true,
                            name: true,
                            slug: true,
                            isActive: true,
                        },
                    },
                },
                orderBy: {
                    displayOrder: "asc",
                },
            },
        },
    });

    if (!attribute) {
        throw new AppError("Attribute not found.", 404);
    }

    return attribute;
};

// Admin: Create an attribute.
export const createAttribute = async (input: CreateAttributeInput) => {
    try {
        const now = new Date();

        return await prisma.attribute.create({
            data: {
                name: input.name,
                slug: input.slug,
                dataType: input.dataType,
                createdAt: now,
            },
        });
    } catch (error) {
        return handleUniqueConstraintError(
            error,
            "An attribute with this name or slug already exists."
        );
    }
};

// Admin: Update an attribute.
export const updateAttribute = async (
    attributeId: bigint,
    input: UpdateAttributeInput
) => {
    try {
        return await prisma.$transaction(async (tx) => {
            const existing = await tx.attribute.findUnique({
                where: { attributeId },
                include: {
                    _count: {
                        select: {
                            values: true,
                            specifications: true,
                        },
                    },
                },
            });

            if (!existing) {
                throw new AppError("Attribute not found.", 404);
            }

            if (
                input.dataType !== undefined &&
                input.dataType !== existing.dataType &&
                (existing._count.values > 0 ||
                    existing._count.specifications > 0)
            ) {
                throw new AppError(
                    "Cannot change attribute data type after attribute values or product specifications exist.",
                    409
                );
            }

            return tx.attribute.update({
                where: { attributeId },
                data: {
                    ...(input.name !== undefined
                        ? { name: input.name }
                        : {}),
                    ...(input.slug !== undefined
                        ? { slug: input.slug }
                        : {}),
                    ...(input.dataType !== undefined
                        ? { dataType: input.dataType }
                        : {}),
                },
            });
        });
    } catch (error) {
        return handleUniqueConstraintError(
            error,
            "An attribute with this name or slug already exists."
        );
    }
};

// Admin: Add an allowed value to an attribute.
export const createAttributeValue = async (
    attributeId: bigint,
    input: CreateAttributeValueInput
) => {
    try {
        return await prisma.$transaction(async (tx) => {
            const attribute = await tx.attribute.findUnique({
                where: { attributeId },
                select: {
                    attributeId: true,
                    name: true,
                    dataType: true,
                },
            });

            if (!attribute) {
                throw new AppError("Attribute not found.", 404);
            }

            validateValueForAttributeDataType(
                attribute.dataType,
                input.value,
                attribute.attributeId,
                attribute.name
            );

            return tx.attributeValue.create({
                data: {
                    attributeId,
                    value: input.value,
                },
            });
        });
    } catch (error) {
        return handleUniqueConstraintError(
            error,
            "This value already exists for the selected attribute."
        );
    }
};

// Admin: Delete an unused attribute value.
export const deleteAttributeValue = async (
    attributeId: bigint,
    attributeValueId: bigint
) => {
    return prisma.$transaction(async (tx) => {
        const existingValue = await tx.attributeValue.findFirst({
            where: {
                attributeId,
                attributeValueId,
            },
            include: {
                _count: {
                    select: {
                        variantAssignments: true,
                    },
                },
            },
        });

        if (!existingValue) {
            throw new AppError("Attribute value not found.", 404);
        }

        if (existingValue._count.variantAssignments > 0) {
            throw new AppError(
                "Cannot delete an attribute value that is currently assigned to product variants.",
                409
            );
        }

        await tx.attributeValue.delete({
            where: {
                attributeValueId,
            },
        });

        return {
            attributeValueId: existingValue.attributeValueId,
            attributeId: existingValue.attributeId,
            value: existingValue.value,
        };
    });
};

// Admin: List attributes configured for a category.
export const getCategoryAttributes = async (categoryId: bigint) => {
    const category = await prisma.category.findUnique({
        where: { categoryId },
        select: { categoryId: true },
    });

    if (!category) {
        throw new AppError("Category not found.", 404);
    }

    return prisma.categoryAttribute.findMany({
        where: { categoryId },
        orderBy: [
            { displayOrder: "asc" },
            { attributeId: "asc" },
        ],
        include: {
            attribute: {
                include: {
                    values: {
                        orderBy: {
                            attributeValueId: "asc",
                        },
                    },
                },
            },
        },
    });
};

// Admin: Atomically replace attribute configurations for a category.
export const replaceCategoryAttributes = async (
    categoryId: bigint,
    input: ReplaceCategoryAttributesInput
) => {
    return prisma.$transaction(async (tx) => {
        const category = await tx.category.findUnique({
            where: { categoryId },
            select: { categoryId: true },
        });

        if (!category) {
            throw new AppError("Category not found.", 404);
        }

        const requestedIds = input.attributes.map(
            (item) => item.attributeId
        );

        if (requestedIds.length > 0) {
            const existingAttributes = await tx.attribute.findMany({
                where: {
                    attributeId: { in: requestedIds },
                },
                select: {
                    attributeId: true,
                },
            });

            const existingIdSet = new Set(
                existingAttributes.map((item) =>
                    item.attributeId.toString()
                )
            );

            const missingIds = requestedIds
                .filter((id) => !existingIdSet.has(id.toString()))
                .map((id) => id.toString());

            if (missingIds.length > 0) {
                throw new AppError(
                    "One or more attributes do not exist.",
                    400,
                    true,
                    { invalidAttributeIds: missingIds }
                );
            }
        }

        const currentConfigs = await tx.categoryAttribute.findMany({
            where: { categoryId },
            select: {
                attributeId: true,
                isVariantAttribute: true,
            },
        });

        const nextConfigMap = new Map(
            input.attributes.map((item) => [
                item.attributeId.toString(),
                item.isVariantAttribute,
            ])
        );

        const lostSpecAttributeIds: bigint[] = [];
        const lostVariantAttributeIds: bigint[] = [];

        for (const current of currentConfigs) {
            const key = current.attributeId.toString();
            const nextIsVariant = nextConfigMap.get(key);

            if (
                !current.isVariantAttribute &&
                (nextIsVariant === undefined || nextIsVariant === true)
            ) {
                lostSpecAttributeIds.push(current.attributeId);
            }

            if (
                current.isVariantAttribute &&
                (nextIsVariant === undefined || nextIsVariant === false)
            ) {
                lostVariantAttributeIds.push(current.attributeId);
            }
        }

        await ensureNoCategoryAttributeUsageConflict(
            tx,
            categoryId,
            lostSpecAttributeIds,
            lostVariantAttributeIds
        );

        await tx.categoryAttribute.deleteMany({
            where: { categoryId },
        });

        if (input.attributes.length > 0) {
            await tx.categoryAttribute.createMany({
                data: input.attributes.map((item) => ({
                    categoryId,
                    attributeId: item.attributeId,
                    isVariantAttribute: item.isVariantAttribute,
                    isFilterable: item.isFilterable,
                    isRequired: item.isRequired,
                    displayOrder: item.displayOrder,
                })),
            });
        }

        return tx.categoryAttribute.findMany({
            where: { categoryId },
            orderBy: [
                { displayOrder: "asc" },
                { attributeId: "asc" },
            ],
            include: {
                attribute: {
                    include: {
                        values: {
                            orderBy: {
                                attributeValueId: "asc",
                            },
                        },
                    },
                },
            },
        });
    });
};

// Admin: Update flags/order for a single category-attribute configuration.
export const updateCategoryAttribute = async (
    categoryId: bigint,
    attributeId: bigint,
    input: UpdateCategoryAttributeInput
) => {
    return prisma.$transaction(async (tx) => {
        const existing = await tx.categoryAttribute.findUnique({
            where: {
                categoryId_attributeId: {
                    categoryId,
                    attributeId,
                },
            },
        });

        if (!existing) {
            throw new AppError(
                "Category attribute configuration not found.",
                404
            );
        }

        if (
            input.isVariantAttribute !== undefined &&
            input.isVariantAttribute !== existing.isVariantAttribute
        ) {
            await ensureNoCategoryAttributeUsageConflict(
                tx,
                categoryId,
                !existing.isVariantAttribute ? [attributeId] : [],
                existing.isVariantAttribute ? [attributeId] : []
            );
        }

        return tx.categoryAttribute.update({
            where: {
                categoryId_attributeId: {
                    categoryId,
                    attributeId,
                },
            },
            data: {
                ...(input.isVariantAttribute !== undefined
                    ? { isVariantAttribute: input.isVariantAttribute }
                    : {}),
                ...(input.isFilterable !== undefined
                    ? { isFilterable: input.isFilterable }
                    : {}),
                ...(input.isRequired !== undefined
                    ? { isRequired: input.isRequired }
                    : {}),
                ...(input.displayOrder !== undefined
                    ? { displayOrder: input.displayOrder }
                    : {}),
            },
            include: {
                attribute: {
                    include: {
                        values: {
                            orderBy: {
                                attributeValueId: "asc",
                            },
                        },
                    },
                },
            },
        });
    });
};

// Admin: Remove an attribute from a category.
export const deleteCategoryAttribute = async (
    categoryId: bigint,
    attributeId: bigint
) => {
    return prisma.$transaction(async (tx) => {
        const existing = await tx.categoryAttribute.findUnique({
            where: {
                categoryId_attributeId: {
                    categoryId,
                    attributeId,
                },
            },
        });

        if (!existing) {
            throw new AppError(
                "Category attribute configuration not found.",
                404
            );
        }

        await ensureNoCategoryAttributeUsageConflict(
            tx,
            categoryId,
            !existing.isVariantAttribute ? [attributeId] : [],
            existing.isVariantAttribute ? [attributeId] : []
        );

        await tx.categoryAttribute.delete({
            where: {
                categoryId_attributeId: {
                    categoryId,
                    attributeId,
                },
            },
        });

        return {
            categoryId: existing.categoryId,
            attributeId: existing.attributeId,
        };
    });
};
