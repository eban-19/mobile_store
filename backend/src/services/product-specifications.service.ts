import type {
    AttributeDataType,
    Prisma,
} from "../../generated/prisma/client.js";
import { prisma } from "../config/prisma.js";
import AppError from "../utils/app-error.js";
import { validateValueForAttributeDataType } from "../utils/attribute-value-validator.js";

import type {
    ReplaceProductSpecificationsInput,
    UpdateProductSpecificationInput,
} from "../validators/product-specification.validator.js";

const attributeSelect = {
    attributeId: true,
    name: true,
    slug: true,
    dataType: true,
} as const;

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

// Admin: List all specifications belonging to a product.
export const getProductSpecifications = async (productId: bigint) => {
    const product = await prisma.product.findUnique({
        where: { productId },
        select: {
            productId: true,
        },
    });

    if (!product) {
        throw new AppError("Product not found.", 404);
    }

    return prisma.productSpecification.findMany({
        where: {
            productId,
        },
        orderBy: [
            { displayOrder: "asc" },
            { specificationId: "asc" },
        ],
        include: {
            attribute: {
                select: attributeSelect,
            },
        },
    });
};

// Admin: Replace all specifications belonging to a product atomically.
export const replaceProductSpecifications = async (
    productId: bigint,
    input: ReplaceProductSpecificationsInput
) => {
    return prisma.$transaction(async (tx) => {
        const product = await getAvailableProduct(tx, productId);

        if (input.specifications.length > 0) {
            const categoryIds = product.categories.map(
                (item) => item.categoryId
            );

            if (categoryIds.length === 0) {
                throw new AppError(
                    "Product specifications require at least one assigned category with configured attributes.",
                    400
                );
            }

            const attributeIds = input.specifications.map(
                (item) => item.attributeId
            );

            const categoryAttributes =
                await tx.categoryAttribute.findMany({
                    where: {
                        categoryId: {
                            in: categoryIds,
                        },
                        attributeId: {
                            in: attributeIds,
                        },
                    },
                    select: {
                        attributeId: true,
                        isVariantAttribute: true,
                        attribute: {
                            select: {
                                attributeId: true,
                                name: true,
                                dataType: true,
                            },
                        },
                    },
                });

            const configuredIds = new Set(
                categoryAttributes.map((item) =>
                    item.attributeId.toString()
                )
            );

            const unconfiguredIds = attributeIds
                .filter((id) => !configuredIds.has(id.toString()))
                .map((id) => id.toString());

            if (unconfiguredIds.length > 0) {
                throw new AppError(
                    "One or more attributes are not configured for this product's categories.",
                    400,
                    true,
                    {
                        invalidAttributeIds: unconfiguredIds,
                    }
                );
            }

            const allowedAttributeMap = new Map<
                string,
                {
                    attributeId: bigint;
                    name: string;
                    dataType: AttributeDataType;
                }
            >();

            for (const item of categoryAttributes) {
                if (!item.isVariantAttribute) {
                    allowedAttributeMap.set(
                        item.attributeId.toString(),
                        item.attribute
                    );
                }
            }

            const variantAttributeIds = attributeIds
                .filter(
                    (id) => !allowedAttributeMap.has(id.toString())
                )
                .map((id) => id.toString());

            if (variantAttributeIds.length > 0) {
                throw new AppError(
                    "Variant attributes cannot be assigned as product specifications.",
                    400,
                    true,
                    {
                        invalidAttributeIds: variantAttributeIds,
                    }
                );
            }

            for (const spec of input.specifications) {
                const attribute = allowedAttributeMap.get(
                    spec.attributeId.toString()
                );

                if (!attribute) {
                    throw new AppError(
                        "Invalid specification attribute.",
                        400
                    );
                }

                validateValueForAttributeDataType(
                    attribute.dataType,
                    spec.value,
                    attribute.attributeId,
                    attribute.name
                );
            }
        }

        await tx.productSpecification.deleteMany({
            where: {
                productId,
            },
        });

        if (input.specifications.length > 0) {
            await tx.productSpecification.createMany({
                data: input.specifications.map((item) => ({
                    productId,
                    attributeId: item.attributeId,
                    value: item.value,
                    displayOrder: item.displayOrder,
                })),
            });
        }

        return tx.productSpecification.findMany({
            where: {
                productId,
            },
            orderBy: [
                { displayOrder: "asc" },
                { specificationId: "asc" },
            ],
            include: {
                attribute: {
                    select: attributeSelect,
                },
            },
        });
    });
};

// Admin: Update a single product specification.
export const updateProductSpecification = async (
    productId: bigint,
    specificationId: bigint,
    input: UpdateProductSpecificationInput
) => {
    return prisma.$transaction(async (tx) => {
        await getAvailableProduct(tx, productId);

        const existingSpecification =
            await tx.productSpecification.findFirst({
                where: {
                    productId,
                    specificationId,
                },
                include: {
                    attribute: {
                        select: attributeSelect,
                    },
                },
            });

        if (!existingSpecification) {
            throw new AppError(
                "Product specification not found.",
                404
            );
        }

        if (input.value !== undefined) {
            validateValueForAttributeDataType(
                existingSpecification.attribute.dataType,
                input.value,
                existingSpecification.attribute.attributeId,
                existingSpecification.attribute.name
            );
        }

        return tx.productSpecification.update({
            where: {
                specificationId,
            },
            data: {
                ...(input.value !== undefined
                    ? { value: input.value }
                    : {}),

                ...(input.displayOrder !== undefined
                    ? { displayOrder: input.displayOrder }
                    : {}),
            },
            include: {
                attribute: {
                    select: attributeSelect,
                },
            },
        });
    });
};

// Admin: Delete a single product specification without deleting the Attribute record.
export const deleteProductSpecification = async (
    productId: bigint,
    specificationId: bigint
) => {
    return prisma.$transaction(async (tx) => {
        await getAvailableProduct(tx, productId);

        const existingSpecification =
            await tx.productSpecification.findFirst({
                where: {
                    productId,
                    specificationId,
                },
                select: {
                    specificationId: true,
                    productId: true,
                    attributeId: true,
                },
            });

        if (!existingSpecification) {
            throw new AppError(
                "Product specification not found.",
                404
            );
        }

        await tx.productSpecification.delete({
            where: {
                specificationId,
            },
        });

        return existingSpecification;
    });
};
