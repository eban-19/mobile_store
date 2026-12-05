import crypto from "node:crypto";
import type { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../config/prisma.js";
import AppError from "../utils/app-error.js";

import type {
    AddCartItemInput,
    UpdateCartItemInput,
} from "../validators/cart.validator.js";

export interface CartActor {
    userId?: bigint;
    guestToken?: string;
}

const hashCartSessionToken = (token: string): string =>
    crypto.createHash("sha256").update(token).digest("hex");

const generateCartSessionToken = (): string =>
    crypto.randomBytes(32).toString("hex");

const formatCents = (cents: number): string => (cents / 100).toFixed(2);

const computeAvailableQuantity = (
    inventoryRows: Array<{ quantity: number; reservedQuantity: number }>
): number =>
    inventoryRows.reduce(
        (sum, row) => sum + Math.max(0, row.quantity - row.reservedQuantity),
        0
    );

const emptyCartResponse = () => ({
    cartId: null,
    items: [],
    summary: {
        itemCount: 0,
        totalQuantity: 0,
        subtotal: "0.00",
        hasUnavailableItems: false,
    },
});

const loadFormattedCart = async (
    tx: Prisma.TransactionClient,
    cartId: bigint
) => {
    const cart = await tx.cart.findUnique({
        where: { cartId },
        include: {
            items: {
                orderBy: [
                    { addedAt: "asc" },
                    { cartItemId: "asc" },
                ],
                include: {
                    variant: {
                        include: {
                            product: {
                                select: {
                                    productId: true,
                                    name: true,
                                    slug: true,
                                    status: true,
                                    brand: {
                                        select: {
                                            brandId: true,
                                            name: true,
                                            slug: true,
                                            isActive: true,
                                        },
                                    },
                                    images: {
                                        where: { variantId: null },
                                        orderBy: [
                                            { isPrimary: "desc" },
                                            { displayOrder: "asc" },
                                        ],
                                        take: 1,
                                    },
                                },
                            },
                            images: {
                                orderBy: [
                                    { isPrimary: "desc" },
                                    { displayOrder: "asc" },
                                ],
                                take: 1,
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
                },
            },
        },
    });

    if (!cart) {
        return emptyCartResponse();
    }

    let totalQuantity = 0;
    let subtotalCents = 0;
    let hasUnavailableItems = false;

    const items = cart.items.map((item) => {
        const availableQuantity = computeAvailableQuantity(
            item.variant.inventory
        );

        const isProductPurchasable =
            item.variant.isActive &&
            item.variant.product.status === "ACTIVE" &&
            item.variant.product.brand.isActive;

        let availabilityStatus:
            | "AVAILABLE"
            | "INSUFFICIENT_STOCK"
            | "UNAVAILABLE";

        if (!isProductPurchasable || availableQuantity <= 0) {
            availabilityStatus = "UNAVAILABLE";
            hasUnavailableItems = true;
        } else if (item.quantity > availableQuantity) {
            availabilityStatus = "INSUFFICIENT_STOCK";
            hasUnavailableItems = true;
        } else {
            availabilityStatus = "AVAILABLE";
        }

        const unitPriceCents = Math.round(Number(item.variant.price) * 100);
        const lineTotalCents = unitPriceCents * item.quantity;

        totalQuantity += item.quantity;
        subtotalCents += lineTotalCents;

        const primaryImage =
            item.variant.images[0] ?? item.variant.product.images[0] ?? null;

        return {
            cartItemId: item.cartItemId,
            variantId: item.variantId,
            quantity: item.quantity,
            unitPrice: item.variant.price,
            compareAtPrice: item.variant.compareAtPrice,
            lineTotal: formatCents(lineTotalCents),
            availableQuantity,
            availabilityStatus,
            addedAt: item.addedAt,
            updatedAt: item.updatedAt,
            variant: {
                variantId: item.variant.variantId,
                sku: item.variant.sku,
                isActive: item.variant.isActive,
                attributes: item.variant.attributeValues.map((av) => ({
                    attributeId: av.attributeValue.attribute.attributeId,
                    name: av.attributeValue.attribute.name,
                    slug: av.attributeValue.attribute.slug,
                    value: av.attributeValue.value,
                })),
            },
            product: {
                productId: item.variant.product.productId,
                name: item.variant.product.name,
                slug: item.variant.product.slug,
                status: item.variant.product.status,
                brand: {
                    brandId: item.variant.product.brand.brandId,
                    name: item.variant.product.brand.name,
                    slug: item.variant.product.brand.slug,
                },
                imageUrl: primaryImage?.imageUrl ?? null,
                altText: primaryImage?.altText ?? null,
            },
        };
    });

    return {
        cartId: cart.cartId,
        items,
        summary: {
            itemCount: items.length,
            totalQuantity,
            subtotal: formatCents(subtotalCents),
            hasUnavailableItems,
        },
    };
};

// Merge a guest session cart into an authenticated user's active cart.
const mergeGuestCartInTx = async (
    tx: Prisma.TransactionClient,
    userId: bigint,
    guestToken: string
): Promise<boolean> => {
    const tokenHash = hashCartSessionToken(guestToken);

    const guestCart = await tx.cart.findFirst({
        where: {
            sessionTokenHash: tokenHash,
            status: "ACTIVE",
        },
        include: {
            items: true,
        },
    });

    if (!guestCart) {
        return false;
    }

    if (guestCart.items.length > 0) {
        const now = new Date();

        let userCart = await tx.cart.findFirst({
            where: {
                userId,
                status: "ACTIVE",
            },
            orderBy: { cartId: "desc" },
        });

        if (!userCart) {
            userCart = await tx.cart.create({
                data: {
                    userId,
                    status: "ACTIVE",
                    createdAt: now,
                },
            });
        }

        for (const guestItem of guestCart.items) {
            const variant = await tx.productVariant.findUnique({
                where: { variantId: guestItem.variantId },
                select: {
                    variantId: true,
                    isActive: true,
                    product: {
                        select: {
                            status: true,
                            brand: { select: { isActive: true } },
                        },
                    },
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
            });

            if (
                !variant ||
                !variant.isActive ||
                variant.product.status !== "ACTIVE" ||
                !variant.product.brand.isActive
            ) {
                continue;
            }

            const availableQuantity = computeAvailableQuantity(
                variant.inventory
            );

            if (availableQuantity <= 0) {
                continue;
            }

            const existingItem = await tx.cartItem.findUnique({
                where: {
                    cartId_variantId: {
                        cartId: userCart.cartId,
                        variantId: guestItem.variantId,
                    },
                },
            });

            const combinedQuantity =
                (existingItem?.quantity ?? 0) + guestItem.quantity;
            const cappedQuantity = Math.min(
                100,
                availableQuantity,
                combinedQuantity
            );

            if (cappedQuantity <= 0) {
                continue;
            }

            if (existingItem) {
                await tx.cartItem.update({
                    where: { cartItemId: existingItem.cartItemId },
                    data: { quantity: cappedQuantity },
                });
            } else {
                await tx.cartItem.create({
                    data: {
                        cartId: userCart.cartId,
                        variantId: guestItem.variantId,
                        quantity: cappedQuantity,
                        addedAt: now,
                    },
                });
            }
        }
    }

    await tx.cart.update({
        where: { cartId: guestCart.cartId },
        data: {
            status: "CONVERTED",
            sessionTokenHash: null,
        },
    });

    return true;
};

export const mergeGuestCartForUser = async (
    userId: bigint,
    guestToken?: string
): Promise<boolean> => {
    if (!guestToken) {
        return false;
    }

    return prisma.$transaction((tx) =>
        mergeGuestCartInTx(tx, userId, guestToken)
    );
};

// Resolve an existing active cart (and merge guest cart if authenticated).
const resolveExistingCart = async (
    tx: Prisma.TransactionClient,
    actor: CartActor
): Promise<{ cartId: bigint | null; clearGuestCookie: boolean }> => {
    let clearGuestCookie = false;

    if (actor.userId !== undefined) {
        if (actor.guestToken) {
            await mergeGuestCartInTx(tx, actor.userId, actor.guestToken);
            clearGuestCookie = true;
        }

        const userCart = await tx.cart.findFirst({
            where: {
                userId: actor.userId,
                status: "ACTIVE",
            },
            orderBy: { cartId: "desc" },
            select: { cartId: true },
        });

        return {
            cartId: userCart?.cartId ?? null,
            clearGuestCookie,
        };
    }

    if (actor.guestToken) {
        const guestCart = await tx.cart.findFirst({
            where: {
                sessionTokenHash: hashCartSessionToken(actor.guestToken),
                status: "ACTIVE",
            },
            select: { cartId: true },
        });

        return {
            cartId: guestCart?.cartId ?? null,
            clearGuestCookie: false,
        };
    }

    return { cartId: null, clearGuestCookie: false };
};

// Validate variant purchasability and available stock.
const assertVariantPurchasable = async (
    tx: Prisma.TransactionClient,
    variantId: bigint,
    requestedQuantity: number
) => {
    const variant = await tx.productVariant.findUnique({
        where: { variantId },
        select: {
            variantId: true,
            isActive: true,
            product: {
                select: {
                    status: true,
                    brand: {
                        select: {
                            isActive: true,
                        },
                    },
                    categories: {
                        where: {
                            category: {
                                is: { isActive: true },
                            },
                        },
                        select: {
                            categoryId: true,
                        },
                        take: 1,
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
    });

    if (
        !variant ||
        !variant.isActive ||
        variant.product.status !== "ACTIVE" ||
        !variant.product.brand.isActive ||
        variant.product.categories.length === 0
    ) {
        throw new AppError(
            "This product variant is currently unavailable.",
            404
        );
    }

    const availableQuantity = computeAvailableQuantity(variant.inventory);

    if (availableQuantity <= 0) {
        throw new AppError("This product variant is out of stock.", 409, true, {
            availableQuantity: 0,
        });
    }

    if (requestedQuantity > availableQuantity) {
        throw new AppError(
            `Only ${availableQuantity} unit(s) available in stock.`,
            409,
            true,
            { availableQuantity }
        );
    }
};

export const getActiveCart = async (actor: CartActor) => {
    return prisma.$transaction(async (tx) => {
        const { cartId, clearGuestCookie } = await resolveExistingCart(
            tx,
            actor
        );

        const cart = cartId
            ? await loadFormattedCart(tx, cartId)
            : emptyCartResponse();

        return {
            cart,
            clearGuestCookie,
            newGuestToken: undefined as string | undefined,
        };
    });
};

export const addCartItem = async (
    actor: CartActor,
    input: AddCartItemInput
) => {
    return prisma.$transaction(async (tx) => {
        const resolved = await resolveExistingCart(tx, actor);
        let cartId = resolved.cartId;
        let newGuestToken: string | undefined;
        const now = new Date();

        if (!cartId) {
            if (actor.userId !== undefined) {
                const created = await tx.cart.create({
                    data: {
                        userId: actor.userId,
                        status: "ACTIVE",
                        createdAt: now,
                    },
                    select: { cartId: true },
                });
                cartId = created.cartId;
            } else {
                const token = actor.guestToken || generateCartSessionToken();
                if (!actor.guestToken) {
                    newGuestToken = token;
                }
                const created = await tx.cart.create({
                    data: {
                        sessionTokenHash: hashCartSessionToken(token),
                        status: "ACTIVE",
                        createdAt: now,
                    },
                    select: { cartId: true },
                });
                cartId = created.cartId;
            }
        }

        const existingItem = await tx.cartItem.findUnique({
            where: {
                cartId_variantId: {
                    cartId,
                    variantId: input.variantId,
                },
            },
        });

        const nextQuantity = (existingItem?.quantity ?? 0) + input.quantity;

        if (nextQuantity > 100) {
            throw new AppError(
                "Maximum quantity per item in the cart is 100.",
                400
            );
        }

        await assertVariantPurchasable(tx, input.variantId, nextQuantity);

        if (existingItem) {
            await tx.cartItem.update({
                where: { cartItemId: existingItem.cartItemId },
                data: { quantity: nextQuantity },
            });
        } else {
            await tx.cartItem.create({
                data: {
                    cartId,
                    variantId: input.variantId,
                    quantity: nextQuantity,
                    addedAt: now,
                },
            });
        }

        const cart = await loadFormattedCart(tx, cartId);

        return {
            cart,
            clearGuestCookie: resolved.clearGuestCookie,
            newGuestToken,
        };
    });
};

export const updateCartItemQuantity = async (
    actor: CartActor,
    cartItemId: bigint,
    input: UpdateCartItemInput
) => {
    return prisma.$transaction(async (tx) => {
        const resolved = await resolveExistingCart(tx, actor);

        if (!resolved.cartId) {
            throw new AppError("Cart item not found.", 404);
        }

        const existingItem = await tx.cartItem.findFirst({
            where: {
                cartItemId,
                cartId: resolved.cartId,
            },
        });

        if (!existingItem) {
            throw new AppError("Cart item not found.", 404);
        }

        await assertVariantPurchasable(
            tx,
            existingItem.variantId,
            input.quantity
        );

        await tx.cartItem.update({
            where: { cartItemId },
            data: { quantity: input.quantity },
        });

        const cart = await loadFormattedCart(tx, resolved.cartId);

        return {
            cart,
            clearGuestCookie: resolved.clearGuestCookie,
            newGuestToken: undefined as string | undefined,
        };
    });
};

export const removeCartItem = async (
    actor: CartActor,
    cartItemId: bigint
) => {
    return prisma.$transaction(async (tx) => {
        const resolved = await resolveExistingCart(tx, actor);

        if (!resolved.cartId) {
            throw new AppError("Cart item not found.", 404);
        }

        const existingItem = await tx.cartItem.findFirst({
            where: {
                cartItemId,
                cartId: resolved.cartId,
            },
            select: { cartItemId: true },
        });

        if (!existingItem) {
            throw new AppError("Cart item not found.", 404);
        }

        await tx.cartItem.delete({
            where: { cartItemId },
        });

        const cart = await loadFormattedCart(tx, resolved.cartId);

        return {
            cart,
            clearGuestCookie: resolved.clearGuestCookie,
            newGuestToken: undefined as string | undefined,
        };
    });
};

export const clearActiveCart = async (actor: CartActor) => {
    return prisma.$transaction(async (tx) => {
        const resolved = await resolveExistingCart(tx, actor);

        if (resolved.cartId) {
            await tx.cartItem.deleteMany({
                where: { cartId: resolved.cartId },
            });
        }

        const cart = resolved.cartId
            ? await loadFormattedCart(tx, resolved.cartId)
            : emptyCartResponse();

        return {
            cart,
            clearGuestCookie: resolved.clearGuestCookie,
            newGuestToken: undefined as string | undefined,
        };
    });
};
