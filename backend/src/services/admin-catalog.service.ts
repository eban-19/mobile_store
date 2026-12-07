import type { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../config/prisma.js";
import AppError from "../utils/app-error.js";

import type {
    ActiveFilterQuery,
    CreateBrandInput,
    UpdateBrandInput,
    CreateCategoryInput,
    UpdateCategoryInput,
} from "../validators/admin-catalog.validator.js";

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

// Ensure assigning parentCategoryId does not create a hierarchy cycle.
const validateCategoryParent = async (
    tx: Prisma.TransactionClient,
    categoryId: bigint | null,
    parentCategoryId: bigint
): Promise<void> => {
    if (categoryId !== null && parentCategoryId === categoryId) {
        throw new AppError(
            "A category cannot be its own parent.",
            400
        );
    }

    let currentId: bigint | null = parentCategoryId;
    const visited = new Set<string>();

    while (currentId !== null) {
        const key = currentId.toString();

        if (visited.has(key)) {
            throw new AppError(
                "Category hierarchy contains a cycle.",
                409
            );
        }

        visited.add(key);

        if (categoryId !== null && currentId === categoryId) {
            throw new AppError(
                "A category cannot be assigned under one of its own descendants.",
                400
            );
        }

        const parentRecord: {
            categoryId: bigint;
            parentCategoryId: bigint | null;
        } | null = await tx.category.findUnique({
            where: { categoryId: currentId },
            select: {
                categoryId: true,
                parentCategoryId: true,
            },
        });

        if (!parentRecord) {
            if (currentId === parentCategoryId) {
                throw new AppError(
                    "Parent category not found.",
                    400
                );
            }

            break;
        }

        currentId = parentRecord.parentCategoryId;
    }
};

// Admin: List all brands.
export const getAdminBrands = async (query: ActiveFilterQuery) => {
    return prisma.brand.findMany({
        where: {
            ...(query.isActive !== undefined
                ? { isActive: query.isActive }
                : {}),
        },
        orderBy: {
            name: "asc",
        },
    });
};

// Admin: Create a brand.
export const createBrand = async (input: CreateBrandInput) => {
    try {
        const now = new Date();

        return await prisma.brand.create({
            data: {
                name: input.name,
                slug: input.slug,
                description: input.description ?? null,
                logoUrl: input.logoUrl ?? null,
                isActive: input.isActive,
                createdAt: now,
            },
        });
    } catch (error) {
        return handleUniqueConstraintError(
            error,
            "A brand with this name or slug already exists."
        );
    }
};

// Admin: Update a brand.
export const updateBrand = async (
    brandId: bigint,
    input: UpdateBrandInput
) => {
    try {
        return await prisma.$transaction(async (tx) => {
            const existing = await tx.brand.findUnique({
                where: { brandId },
                select: { brandId: true },
            });

            if (!existing) {
                throw new AppError("Brand not found.", 404);
            }

            return tx.brand.update({
                where: { brandId },
                data: {
                    ...(input.name !== undefined
                        ? { name: input.name }
                        : {}),
                    ...(input.slug !== undefined
                        ? { slug: input.slug }
                        : {}),
                    ...(input.description !== undefined
                        ? { description: input.description }
                        : {}),
                    ...(input.logoUrl !== undefined
                        ? { logoUrl: input.logoUrl }
                        : {}),
                    ...(input.isActive !== undefined
                        ? { isActive: input.isActive }
                        : {}),
                },
            });
        });
    } catch (error) {
        return handleUniqueConstraintError(
            error,
            "A brand with this name or slug already exists."
        );
    }
};

// Admin: List all categories.
export const getAdminCategories = async (query: ActiveFilterQuery) => {
    return prisma.category.findMany({
        where: {
            ...(query.isActive !== undefined
                ? { isActive: query.isActive }
                : {}),
        },
        include: {
            parent: {
                select: {
                    categoryId: true,
                    name: true,
                    slug: true,
                },
            },
        },
        orderBy: {
            name: "asc",
        },
    });
};

// Admin: Create a category.
export const createCategory = async (input: CreateCategoryInput) => {
    try {
        return await prisma.$transaction(async (tx) => {
            if (
                input.parentCategoryId !== undefined &&
                input.parentCategoryId !== null
            ) {
                await validateCategoryParent(
                    tx,
                    null,
                    input.parentCategoryId
                );
            }

            const now = new Date();

            return tx.category.create({
                data: {
                    parentCategoryId: input.parentCategoryId ?? null,
                    name: input.name,
                    slug: input.slug,
                    description: input.description ?? null,
                    imageUrl: input.imageUrl ?? null,
                    isActive: input.isActive,
                    createdAt: now,
                },
                include: {
                    parent: {
                        select: {
                            categoryId: true,
                            name: true,
                            slug: true,
                        },
                    },
                },
            });
        });
    } catch (error) {
        return handleUniqueConstraintError(
            error,
            "A category with this slug already exists."
        );
    }
};

// Admin: Update a category.
export const updateCategory = async (
    categoryId: bigint,
    input: UpdateCategoryInput
) => {
    try {
        return await prisma.$transaction(async (tx) => {
            const existing = await tx.category.findUnique({
                where: { categoryId },
                select: { categoryId: true },
            });

            if (!existing) {
                throw new AppError("Category not found.", 404);
            }

            if (
                input.parentCategoryId !== undefined &&
                input.parentCategoryId !== null
            ) {
                await validateCategoryParent(
                    tx,
                    categoryId,
                    input.parentCategoryId
                );
            }

            return tx.category.update({
                where: { categoryId },
                data: {
                    ...(input.parentCategoryId !== undefined
                        ? { parentCategoryId: input.parentCategoryId }
                        : {}),
                    ...(input.name !== undefined
                        ? { name: input.name }
                        : {}),
                    ...(input.slug !== undefined
                        ? { slug: input.slug }
                        : {}),
                    ...(input.description !== undefined
                        ? { description: input.description }
                        : {}),
                    ...(input.imageUrl !== undefined
                        ? { imageUrl: input.imageUrl }
                        : {}),
                    ...(input.isActive !== undefined
                        ? { isActive: input.isActive }
                        : {}),
                },
                include: {
                    parent: {
                        select: {
                            categoryId: true,
                            name: true,
                            slug: true,
                        },
                    },
                },
            });
        });
    } catch (error) {
        return handleUniqueConstraintError(
            error,
            "A category with this slug already exists."
        );
    }
};

// Admin: Delete a brand when no products depend on it.
export const deleteBrand = async (brandId: bigint) => {
    const brand = await prisma.brand.findUnique({
        where: { brandId },
        include: {
            _count: {
                select: {
                    products: true,
                },
            },
        },
    });

    if (!brand) {
        throw new AppError("Brand not found.", 404);
    }

    if (brand._count.products > 0) {
        throw new AppError(
            "Cannot delete a brand that has products assigned. Deactivate it instead.",
            409
        );
    }

    await prisma.brand.delete({
        where: { brandId },
    });

    return {
        brandId: brand.brandId,
        name: brand.name,
    };
};

// Admin: Delete a category when no products or child categories depend on it.
export const deleteCategory = async (categoryId: bigint) => {
    return prisma.$transaction(async (tx) => {
        const category = await tx.category.findUnique({
            where: { categoryId },
            include: {
                _count: {
                    select: {
                        productCategories: true,
                        children: true,
                    },
                },
            },
        });

        if (!category) {
            throw new AppError("Category not found.", 404);
        }

        if (category._count.productCategories > 0) {
            throw new AppError(
                "Cannot delete a category that has products assigned. Deactivate it instead.",
                409
            );
        }

        if (category._count.children > 0) {
            throw new AppError(
                "Cannot delete a category that has child categories.",
                409
            );
        }

        await tx.categoryAttribute.deleteMany({
            where: { categoryId },
        });

        await tx.category.delete({
            where: { categoryId },
        });

        return {
            categoryId: category.categoryId,
            name: category.name,
        };
    });
};
