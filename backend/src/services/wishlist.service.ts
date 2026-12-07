import { prisma } from "../config/prisma.js";
import AppError from "../utils/app-error.js";

const computeAvailableQuantity = (
    inventoryRows: Array<{ quantity: number; reservedQuantity: number }>
): number =>
    inventoryRows.reduce(
        (sum, row) => sum + Math.max(0, row.quantity - row.reservedQuantity),
        0
    );

const getOrCreateDefaultWishlist = async (userId: bigint) => {
    const existing = await prisma.wishlist.findFirst({
        where: { userId },
        orderBy: { wishlistId: "asc" },
    });

    if (existing) {
        return existing;
    }

    return prisma.wishlist.create({
        data: {
            userId,
            name: "Saved Items",
            createdAt: new Date(),
        },
    });
};

// Customer: Fetch active wishlist items formatted like catalog products.
export const getUserWishlist = async (userId: bigint) => {
    const wishlist = await getOrCreateDefaultWishlist(userId);

    const items = await prisma.wishlistItem.findMany({
        where: {
            wishlistId: wishlist.wishlistId,
            product: {
                is: {
                    status: "ACTIVE",
                    brand: { is: { isActive: true } },
                },
            },
        },
        orderBy: { addedAt: "desc" },
        include: {
            product: {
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
                            category: { is: { isActive: true } },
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
                        where: { isActive: true },
                        select: {
                            variantId: true,
                            sku: true,
                            price: true,
                            compareAtPrice: true,
                            inventory: {
                                where: {
                                    location: { is: { isActive: true } },
                                },
                                select: {
                                    quantity: true,
                                    reservedQuantity: true,
                                },
                            },
                        },
                    },
                    images: {
                        where: { variantId: null },
                        orderBy: [{ isPrimary: "desc" }, { displayOrder: "asc" }],
                    },
                    models3D: {
                        where: { isActive: true },
                        orderBy: [{ variantId: "asc" }, { modelId: "asc" }],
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
            },
        },
    });

    const formattedItems = items.map((item) => ({
        wishlistItemId: item.wishlistItemId,
        wishlistId: item.wishlistId,
        productId: item.productId,
        addedAt: item.addedAt,
        product: {
            ...item.product,
            variants: item.product.variants.map(({ inventory, ...variant }) => {
                const availableQuantity = computeAvailableQuantity(inventory);
                return {
                    ...variant,
                    availableQuantity,
                    inStock: availableQuantity > 0,
                };
            }),
        },
    }));

    return {
        wishlistId: wishlist.wishlistId,
        name: wishlist.name,
        items: formattedItems,
    };
};

// Customer: Add an active product to wishlist (idempotent).
export const addProductToWishlist = async (
    userId: bigint,
    productId: bigint
) => {
    const product = await prisma.product.findFirst({
        where: {
            productId,
            status: "ACTIVE",
            brand: { is: { isActive: true } },
        },
        select: { productId: true },
    });

    if (!product) {
        throw new AppError("Product not found or unavailable.", 404);
    }

    const wishlist = await getOrCreateDefaultWishlist(userId);

    const existing = await prisma.wishlistItem.findUnique({
        where: {
            wishlistId_productId: {
                wishlistId: wishlist.wishlistId,
                productId,
            },
        },
    });

    if (!existing) {
        await prisma.wishlistItem.create({
            data: {
                wishlistId: wishlist.wishlistId,
                productId,
                addedAt: new Date(),
            },
        });
    }

    return getUserWishlist(userId);
};

// Customer: Remove a product from wishlist.
export const removeProductFromWishlist = async (
    userId: bigint,
    productId: bigint
) => {
    const wishlist = await getOrCreateDefaultWishlist(userId);

    await prisma.wishlistItem.deleteMany({
        where: {
            wishlistId: wishlist.wishlistId,
            productId,
        },
    });

    return getUserWishlist(userId);
};

// Customer: Toggle product saved state in wishlist.
export const toggleProductInWishlist = async (
    userId: bigint,
    productId: bigint
) => {
    const wishlist = await getOrCreateDefaultWishlist(userId);

    const existing = await prisma.wishlistItem.findUnique({
        where: {
            wishlistId_productId: {
                wishlistId: wishlist.wishlistId,
                productId,
            },
        },
    });

    if (existing) {
        await prisma.wishlistItem.delete({
            where: { wishlistItemId: existing.wishlistItemId },
        });
        return {
            saved: false,
            wishlist: await getUserWishlist(userId),
        };
    }

    const updated = await addProductToWishlist(userId, productId);
    return {
        saved: true,
        wishlist: updated,
    };
};
