import { prisma } from "../config/prisma.js";
import AppError from "../utils/app-error.js";
import type {
    AdminProductListQuery,
    CreateProductInput,
    ProductListQuery,
    UpdateProductInput,
    UpdateProductStatusInput,
} from "../validators/product.validator.js";

const computeAvailableQuantity = (
    inventoryRows: Array<{ quantity: number; reservedQuantity: number }>
): number =>
    inventoryRows.reduce(
        (sum, row) => sum + Math.max(0, row.quantity - row.reservedQuantity),
        0
    );

export const getProducts = async (query: ProductListQuery) => {
    const {
        page,
        limit,
        search,
        brandId,
        categoryId,
        sortBy,
        sortOrder,
    } = query;

    const searchTokens = search
        ? search.trim().split(/\s+/).filter(Boolean)
        : [];

    const where = {
        status: "ACTIVE" as const,

        brand: {
            is: {
                isActive: true,
                ...(brandId !== undefined ? { brandId } : {}),
            },
        },

        ...(categoryId !== undefined
            ? {
                categories: {
                    some: {
                        categoryId,
                        category: {
                            is: {
                                isActive: true,
                            },
                        },
                    },
                },
            }
            : {}),

        ...(searchTokens.length > 0
            ? {
                AND: searchTokens.map((token) => ({
                    OR: [
                        {
                            name: {
                                contains: token,
                            },
                        },
                        {
                            slug: {
                                contains: token,
                            },
                        },
                        {
                            shortDescription: {
                                contains: token,
                            },
                        },
                        {
                            description: {
                                contains: token,
                            },
                        },
                        {
                            brand: {
                                is: {
                                    name: {
                                        contains: token,
                                    },
                                },
                            },
                        },
                        {
                            categories: {
                                some: {
                                    category: {
                                        is: {
                                            isActive: true,
                                            name: {
                                                contains: token,
                                            },
                                        },
                                    },
                                },
                            },
                        },
                        {
                            variants: {
                                some: {
                                    isActive: true,
                                    sku: {
                                        contains: token,
                                    },
                                },
                            },
                        },
                    ],
                })),
            }
            : {}),
    };

    const [products, total] = await prisma.$transaction([
        prisma.product.findMany({
            where,

            skip: (page - 1) * limit,
            take: limit,

            orderBy: {
                [sortBy]: sortOrder,
            },

            include: {
                brand: {
                    select: {
                        brandId: true,
                        name: true,
                        slug: true,
                        logoUrl: true,
                    },
                },

                categories: {
                    where: {
                        category: {
                            is: {
                                isActive: true,
                            },
                        },
                    },
                    include: {
                        category: {
                            select: {
                                categoryId: true,
                                name: true,
                                slug: true,
                            },
                        },
                    },
                },

                variants: {
                    where: {
                        isActive: true,
                    },
                    select: {
                        variantId: true,
                        sku: true,
                        price: true,
                        compareAtPrice: true,
                        inventory: {
                            where: {
                                location: {
                                    is: {
                                        isActive: true,
                                    },
                                },
                            },
                            select: {
                                quantity: true,
                                reservedQuantity: true,
                            },
                        },
                    },
                },

                images: {
                    where: {
                        variantId: null,
                    },
                    orderBy: [
                        { isPrimary: "desc" },
                        { displayOrder: "asc" },
                    ],
                },

                models3D: {
                    where: {
                        isActive: true,
                    },
                    orderBy: [
                        { variantId: "asc" },
                        { modelId: "asc" },
                    ],
                    select: {
                        modelId: true,
                        productId: true,
                        variantId: true,
                        modelUrl: true,
                        format: true,
                        posterImageUrl: true,
                        isActive: true,
                        createdAt: true,
                    },
                },
            },
        }),

        prisma.product.count({ where }),
    ]);

    const productsWithAvailability = products.map((product) => ({
        ...product,
        variants: product.variants.map(({ inventory, ...variant }) => {
            const availableQuantity = computeAvailableQuantity(inventory);
            return {
                ...variant,
                availableQuantity,
                inStock: availableQuantity > 0,
            };
        }),
    }));

    return {
        products: productsWithAvailability,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    };
};

export const getProductById = async (productId: bigint) => {
    const product = await prisma.product.findFirst({
        where: {
            productId,
            status: "ACTIVE",

            brand: {
                is: {
                    isActive: true,
                },
            },
        },

        include: {
            brand: {
                select: {
                    brandId: true,
                    name: true,
                    slug: true,
                    description: true,
                    logoUrl: true,
                },
            },

            categories: {
                where: {
                    category: {
                        is: {
                            isActive: true,
                        },
                    },
                },
                include: {
                    category: {
                        select: {
                            categoryId: true,
                            name: true,
                            slug: true,
                            description: true,
                        },
                    },
                },
            },

            variants: {
                where: {
                    isActive: true,
                },
                include: {
                    images: {
                        orderBy: [
                            { isPrimary: "desc" },
                            { displayOrder: "asc" },
                        ],
                    },

                    models3D: {
                        where: {
                            isActive: true,
                        },
                    },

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

                    inventory: {
                        where: {
                            location: {
                                is: {
                                    isActive: true,
                                },
                            },
                        },
                        select: {
                            quantity: true,
                            reservedQuantity: true,
                        },
                    },
                },
            },

            specifications: {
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

                orderBy: {
                    displayOrder: "asc",
                },
            },

            images: {
                where: {
                    variantId: null,
                },
                orderBy: [
                    { isPrimary: "desc" },
                    { displayOrder: "asc" },
                ],
            },

            models3D: {
                where: {
                    variantId: null,
                    isActive: true,
                },
            },
        },
    });

    if (!product) {
        return null;
    }

    return {
        ...product,
        variants: product.variants.map(({ inventory, ...variant }) => {
            const availableQuantity = computeAvailableQuantity(inventory);
            return {
                ...variant,
                availableQuantity,
                inStock: availableQuantity > 0,
            };
        }),
    };
};


export const createProduct = async (input: CreateProductInput) => {
    try {
        return await prisma.$transaction(async (tx) => {
            // 1. Verify that the selected brand exists and is active.
            const brand = await tx.brand.findFirst({
                where: {
                    brandId: input.brandId,
                    isActive: true,
                },
                select: {
                    brandId: true,
                },
            });

            if (!brand) {
                throw new AppError(
                    "The selected brand does not exist or is inactive.",
                    400
                );
            }

            // 2. Verify that all selected categories exist and are active.
            if (input.categoryIds.length > 0) {
                const activeCategoryCount = await tx.category.count({
                    where: {
                        categoryId: {
                            in: input.categoryIds,
                        },
                        isActive: true,
                    },
                });

                if (activeCategoryCount !== input.categoryIds.length) {
                    throw new AppError(
                        "One or more selected categories do not exist or are inactive.",
                        400
                    );
                }
            }

            // 3. Generate one timestamp for all records.
            const now = new Date();

            // 4. Create the product and its related records atomically.
            const product = await tx.product.create({
                data: {
                    brandId: input.brandId,
                    name: input.name,
                    slug: input.slug,
                    shortDescription: input.shortDescription ?? null,
                    description: input.description ?? null,
                    inventoryTrackingType: input.inventoryTrackingType,
                    status: "DRAFT",
                    metaTitle: input.metaTitle ?? null,
                    metaDescription: input.metaDescription ?? null,
                    createdAt: now,

                    // ProductCategories junction records.
                    categories: {
                        create: input.categoryIds.map((categoryId) => ({
                            categoryId,
                            assignedAt: now,
                        })),
                    },

                    // ProductVariants records.
                    variants: {
                        create: input.variants.map((variant) => ({
                            sku: variant.sku,
                            barcode: variant.barcode ?? null,
                            price: variant.price,
                            compareAtPrice: variant.compareAtPrice ?? null,
                            createdAt: now,
                        })),
                    },
                },

                include: {
                    brand: {
                        select: {
                            brandId: true,
                            name: true,
                            slug: true,
                        },
                    },

                    categories: {
                        include: {
                            category: {
                                select: {
                                    categoryId: true,
                                    name: true,
                                    slug: true,
                                },
                            },
                        },
                    },

                    variants: true,
                },
            });

            return product;
        });
    } catch (error) {
        if (
            error instanceof AppError
        ) {
            throw error;
        }

        const prismaError = error as { code?: string };

        if (prismaError.code === "P2002") {
            throw new AppError(
                "A product slug, variant SKU, or barcode already exists.",
                409
            );
        }

        throw error;
    }
};


export const updateProduct = async (
    productId: bigint,
    input: UpdateProductInput
) => {
    try {
        return await prisma.$transaction(async (tx) => {
            // 1. Check that the product exists and is not archived.
            const existingProduct = await tx.product.findUnique({
                where: {
                    productId,
                },
                select: {
                    status: true,
                    inventoryTrackingType: true,
                },
            });

            if (!existingProduct) {
                throw new AppError("Product not found.", 404);
            }

            if (existingProduct.status === "ARCHIVED") {
                throw new AppError(
                    "Archived products cannot be updated.",
                    409
                );
            }

            // 2. Validate the brand if one was supplied.
            if (input.brandId !== undefined) {
                const brand = await tx.brand.findFirst({
                    where: {
                        brandId: input.brandId,
                        isActive: true,
                    },
                    select: {
                        brandId: true,
                    },
                });

                if (!brand) {
                    throw new AppError(
                        "The selected brand does not exist or is inactive.",
                        400
                    );
                }
            }

            // 3. Validate categories if categoryIds was supplied.
            if (input.categoryIds !== undefined) {
                const activeCategoryCount = await tx.category.count({
                    where: {
                        categoryId: {
                            in: input.categoryIds,
                        },
                        isActive: true,
                    },
                });

                if (activeCategoryCount !== input.categoryIds.length) {
                    throw new AppError(
                        "One or more selected categories do not exist or are inactive.",
                        400
                    );
                }
            }

            // 4. Protect inventory tracking consistency.
            if (
                input.inventoryTrackingType !== undefined &&
                input.inventoryTrackingType !== existingProduct.inventoryTrackingType
            ) {
                const existingTrackedRecords =
                    await tx.productVariant.findFirst({
                        where: {
                            productId,
                            OR: [
                                {
                                    inventory: {
                                        some: {},
                                    },
                                },
                                {
                                    serializedDevices: {
                                        some: {},
                                    },
                                },
                            ],
                        },
                        select: {
                            variantId: true,
                        },
                    });

                if (existingTrackedRecords) {
                    throw new AppError(
                        "Inventory tracking type cannot be changed after inventory or serialized device records exist.",
                        409
                    );
                }
            }

            // 5. Update only the fields supplied in the request.
            const now = new Date();

            const product = await tx.product.update({
                where: {
                    productId,
                },

                data: {
                    ...(input.brandId !== undefined
                        ? {
                            brand: {
                                connect: {
                                    brandId: input.brandId,
                                },
                            },
                        }
                        : {}),

                    ...(input.name !== undefined
                        ? { name: input.name }
                        : {}),

                    ...(input.slug !== undefined
                        ? { slug: input.slug }
                        : {}),

                    ...(input.shortDescription !== undefined
                        ? { shortDescription: input.shortDescription }
                        : {}),

                    ...(input.description !== undefined
                        ? { description: input.description }
                        : {}),

                    ...(input.inventoryTrackingType !== undefined
                        ? {
                            inventoryTrackingType:
                                input.inventoryTrackingType,
                        }
                        : {}),

                    ...(input.metaTitle !== undefined
                        ? { metaTitle: input.metaTitle }
                        : {}),

                    ...(input.metaDescription !== undefined
                        ? { metaDescription: input.metaDescription }
                        : {}),

                    // Replace category assignments only when supplied.
                    ...(input.categoryIds !== undefined
                        ? {
                            categories: {
                                deleteMany: {},
                                create: input.categoryIds.map(
                                    (categoryId) => ({
                                        categoryId,
                                        assignedAt: now,
                                    })
                                ),
                            },
                        }
                        : {}),
                },

                include: {
                    brand: {
                        select: {
                            brandId: true,
                            name: true,
                            slug: true,
                        },
                    },

                    categories: {
                        include: {
                            category: {
                                select: {
                                    categoryId: true,
                                    name: true,
                                    slug: true,
                                },
                            },
                        },
                    },

                    variants: true,
                },
            });

            return product;
        });
    } catch (error) {
        if (error instanceof AppError) {
            throw error;
        }

        const prismaError = error as { code?: string };

        if (prismaError.code === "P2002") {
            throw new AppError(
                "A product slug, variant SKU, or barcode already exists.",
                409
            );
        }

        throw error;
    }
};

// Admin: Archive an existing product.
export const archiveProduct = async (productId: bigint) => {
    const existingProduct = await prisma.product.findUnique({
        where: {
            productId,
        },
        select: {
            productId: true,
            status: true,
        },
    });

    if (!existingProduct) {
        throw new AppError("Product not found.", 404);
    }

    if (existingProduct.status === "ARCHIVED") {
        throw new AppError("Product is already archived.", 409);
    }

    const product = await prisma.product.update({
        where: {
            productId,
        },
        data: {
            status: "ARCHIVED",
        },
        select: {
            productId: true,
            name: true,
            slug: true,
            status: true,
            updatedAt: true,
        },
    });

    return product;
};

// Admin: List products across all statuses with filters and pagination.
export const getAdminProducts = async (query: AdminProductListQuery) => {
    const {
        page,
        limit,
        search,
        status,
        brandId,
        categoryId,
        sortBy,
        sortOrder,
    } = query;

    const where = {
        ...(status !== undefined ? { status } : {}),
        ...(brandId !== undefined ? { brandId } : {}),
        ...(categoryId !== undefined
            ? {
                categories: {
                    some: {
                        categoryId,
                    },
                },
            }
            : {}),
        ...(search
            ? {
                OR: [
                    { name: { contains: search } },
                    { slug: { contains: search } },
                    { shortDescription: { contains: search } },
                    {
                        brand: {
                            is: {
                                name: { contains: search },
                            },
                        },
                    },
                ],
            }
            : {}),
    };

    const [products, total] = await prisma.$transaction([
        prisma.product.findMany({
            where,
            skip: (page - 1) * limit,
            take: limit,
            orderBy: {
                [sortBy]: sortOrder,
            },
            include: {
                brand: {
                    select: {
                        brandId: true,
                        name: true,
                        slug: true,
                        isActive: true,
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
                },
                variants: {
                    select: {
                        variantId: true,
                        sku: true,
                        price: true,
                        compareAtPrice: true,
                        isActive: true,
                        inventory: {
                            where: {
                                location: {
                                    is: {
                                        isActive: true,
                                    },
                                },
                            },
                            select: {
                                quantity: true,
                                reservedQuantity: true,
                            },
                        },
                    },
                },
                images: {
                    where: {
                        variantId: null,
                    },
                    orderBy: [
                        { isPrimary: "desc" },
                        { displayOrder: "asc" },
                    ],
                },

                models3D: {
                    where: {
                        isActive: true,
                    },
                    orderBy: [
                        { variantId: "asc" },
                        { modelId: "asc" },
                    ],
                    select: {
                        modelId: true,
                        productId: true,
                        variantId: true,
                        modelUrl: true,
                        format: true,
                        posterImageUrl: true,
                        isActive: true,
                        createdAt: true,
                    },
                },
            },
        }),
        prisma.product.count({ where }),
    ]);

    return {
        products: products.map((product) => ({
            ...product,
            variants: product.variants.map(({ inventory, ...variant }) => {
                const availableQuantity = computeAvailableQuantity(inventory);
                return {
                    ...variant,
                    availableQuantity,
                    inStock: availableQuantity > 0,
                };
            }),
        })),
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    };
};

// Admin: Get full details for a single product regardless of status.
export const getAdminProductById = async (productId: bigint) => {
    const product = await prisma.product.findUnique({
        where: { productId },
        include: {
            brand: {
                select: {
                    brandId: true,
                    name: true,
                    slug: true,
                    description: true,
                    logoUrl: true,
                    isActive: true,
                },
            },
            categories: {
                include: {
                    category: {
                        select: {
                            categoryId: true,
                            name: true,
                            slug: true,
                            description: true,
                            isActive: true,
                        },
                    },
                },
            },
            variants: {
                orderBy: {
                    variantId: "asc",
                },
                include: {
                    images: {
                        orderBy: [
                            { isPrimary: "desc" },
                            { displayOrder: "asc" },
                        ],
                    },
                    models3D: true,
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

                    inventory: {
                        where: {
                            location: {
                                is: {
                                    isActive: true,
                                },
                            },
                        },
                        select: {
                            quantity: true,
                            reservedQuantity: true,
                        },
                    },
                },
            },
            specifications: {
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
                orderBy: [
                    { displayOrder: "asc" },
                    { specificationId: "asc" },
                ],
            },
            images: {
                where: {
                    variantId: null,
                },
                orderBy: [
                    { isPrimary: "desc" },
                    { displayOrder: "asc" },
                ],
            },
            models3D: {
                where: {
                    variantId: null,
                },
            },
        },
    });

    if (!product) {
        throw new AppError("Product not found.", 404);
    }

    return {
        ...product,
        variants: product.variants.map(({ inventory, ...variant }) => {
            const availableQuantity = computeAvailableQuantity(inventory);
            return {
                ...variant,
                availableQuantity,
                inStock: availableQuantity > 0,
            };
        }),
    };
};

// Admin: Publish (DRAFT -> ACTIVE) or unpublish (ACTIVE -> DRAFT) a product.
export const updateProductStatus = async (
    productId: bigint,
    input: UpdateProductStatusInput
) => {
    return prisma.$transaction(async (tx) => {
        const product = await tx.product.findUnique({
            where: { productId },
            select: {
                productId: true,
                status: true,
                brand: {
                    select: {
                        isActive: true,
                    },
                },
                categories: {
                    select: {
                        categoryId: true,
                        category: {
                            select: {
                                isActive: true,
                            },
                        },
                    },
                },
                variants: {
                    where: {
                        isActive: true,
                    },
                    select: {
                        variantId: true,
                        sku: true,
                        attributeValues: {
                            select: {
                                attributeId: true,
                            },
                        },
                    },
                },
                specifications: {
                    select: {
                        attributeId: true,
                    },
                },
            },
        });

        if (!product) {
            throw new AppError("Product not found.", 404);
        }

        if (product.status === "ARCHIVED") {
            throw new AppError(
                "Archived products cannot change status.",
                409
            );
        }

        if (input.status === "ACTIVE") {
            if (!product.brand.isActive) {
                throw new AppError(
                    "Cannot publish a product whose brand is inactive.",
                    400
                );
            }

            const activeCategories = product.categories.filter(
                (item) => item.category.isActive
            );

            if (activeCategories.length === 0) {
                throw new AppError(
                    "Cannot publish a product without at least one active category.",
                    400
                );
            }

            if (product.variants.length === 0) {
                throw new AppError(
                    "Cannot publish a product without at least one active variant.",
                    400
                );
            }

            const categoryIds = activeCategories.map(
                (item) => item.categoryId
            );

            const requiredCategoryAttributes =
                await tx.categoryAttribute.findMany({
                    where: {
                        categoryId: {
                            in: categoryIds,
                        },
                        isRequired: true,
                    },
                    select: {
                        attributeId: true,
                        isVariantAttribute: true,
                    },
                });

            const requiredVariantAttrIds = Array.from(
                new Set(
                    requiredCategoryAttributes
                        .filter((item) => item.isVariantAttribute)
                        .map((item) => item.attributeId.toString())
                )
            );

            if (requiredVariantAttrIds.length > 0) {
                for (const variant of product.variants) {
                    const assignedIds = new Set(
                        variant.attributeValues.map((item) =>
                            item.attributeId.toString()
                        )
                    );

                    const missingVariantAttrIds =
                        requiredVariantAttrIds.filter(
                            (id) => !assignedIds.has(id)
                        );

                    if (missingVariantAttrIds.length > 0) {
                        throw new AppError(
                            `Active variant "${variant.sku}" is missing one or more required variant attributes.`,
                            400,
                            true,
                            {
                                variantId: variant.variantId.toString(),
                                missingAttributeIds: missingVariantAttrIds,
                            }
                        );
                    }
                }
            }

            const requiredSpecAttrIds = Array.from(
                new Set(
                    requiredCategoryAttributes
                        .filter((item) => !item.isVariantAttribute)
                        .map((item) => item.attributeId.toString())
                )
            );

            if (requiredSpecAttrIds.length > 0) {
                const assignedSpecIds = new Set(
                    product.specifications.map((item) =>
                        item.attributeId.toString()
                    )
                );

                const missingSpecAttrIds = requiredSpecAttrIds.filter(
                    (id) => !assignedSpecIds.has(id)
                );

                if (missingSpecAttrIds.length > 0) {
                    throw new AppError(
                        "Product is missing one or more required specification attributes.",
                        400,
                        true,
                        {
                            missingAttributeIds: missingSpecAttrIds,
                        }
                    );
                }
            }
        }

        return tx.product.update({
            where: { productId },
            data: {
                status: input.status,
            },
            select: {
                productId: true,
                name: true,
                slug: true,
                status: true,
                updatedAt: true,
            },
        });
    });
};

