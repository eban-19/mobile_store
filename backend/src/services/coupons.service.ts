import crypto from "node:crypto";
import type { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../config/prisma.js";
import AppError from "../utils/app-error.js";
import type { CartActor } from "./cart.service.js";
import type {
    CreateCouponInput,
    CreatePromotionInput,
    UpdatePromotionInput,
} from "../validators/coupon-promotion.validator.js";

const hashCartSessionToken = (token: string): string =>
    crypto.createHash("sha256").update(token).digest("hex");

const formatCents = (cents: number): string => (cents / 100).toFixed(2);

// Compute best promotion discount in cents for a single unit price.
export const computePromotionUnitDiscountCents = (
    unitPriceCents: number,
    promotions: Array<{
        discountType: "PERCENTAGE" | "FIXED_AMOUNT";
        discountValue: Prisma.Decimal | number | string;
    }>
): number => {
    let bestCents = 0;
    for (const promo of promotions) {
        const val = Number(promo.discountValue);
        if (!Number.isFinite(val) || val <= 0) continue;

        let discount = 0;
        if (promo.discountType === "PERCENTAGE") {
            discount = Math.round((unitPriceCents * val) / 100);
        } else {
            discount = Math.round(val * 100);
        }
        discount = Math.min(unitPriceCents, Math.max(0, discount));
        if (discount > bestCents) {
            bestCents = discount;
        }
    }
    return bestCents;
};

// Shared transactional validator & discount calculator for coupon codes.
export const evaluateCouponInTx = async (
    tx: Prisma.TransactionClient,
    code: string,
    eligibleSubtotalCents: number,
    userId?: bigint
) => {
    const normalizedCode = code.trim().toUpperCase();
    const now = new Date();

    const coupon = await tx.coupon.findUnique({
        where: { code: normalizedCode },
    });

    if (!coupon || !coupon.isActive) {
        throw new AppError("Coupon code is invalid or inactive.", 400);
    }

    if (coupon.startsAt && coupon.startsAt > now) {
        throw new AppError("This coupon is not active yet.", 400);
    }

    if (coupon.expiresAt && coupon.expiresAt < now) {
        throw new AppError("This coupon has expired.", 400);
    }

    if (coupon.minimumOrderAmount !== null) {
        const minCents = Math.round(Number(coupon.minimumOrderAmount) * 100);
        if (eligibleSubtotalCents < minCents) {
            throw new AppError(
                `Minimum order amount of ETB ${Number(
                    coupon.minimumOrderAmount
                ).toFixed(2)} is required for this coupon.`,
                400
            );
        }
    }

    if (coupon.usageLimit !== null) {
        const totalUsages = await tx.couponUsage.count({
            where: { couponId: coupon.couponId },
        });
        if (totalUsages >= coupon.usageLimit) {
            throw new AppError("This coupon has reached its usage limit.", 400);
        }
    }

    if (coupon.usageLimitPerUser !== null) {
        if (userId === undefined) {
            throw new AppError(
                "Please sign in to apply this customer-limited coupon.",
                401
            );
        }

        const userUsages = await tx.couponUsage.count({
            where: {
                couponId: coupon.couponId,
                userId,
            },
        });
        if (userUsages >= coupon.usageLimitPerUser) {
            throw new AppError(
                "You have already used this coupon the maximum number of times.",
                400
            );
        }
    }

    const rawVal = Number(coupon.discountValue);
    let discountCents =
        coupon.discountType === "PERCENTAGE"
            ? Math.round((eligibleSubtotalCents * rawVal) / 100)
            : Math.round(rawVal * 100);

    if (coupon.maximumDiscount !== null) {
        const maxCents = Math.round(Number(coupon.maximumDiscount) * 100);
        discountCents = Math.min(discountCents, maxCents);
    }

    discountCents = Math.min(eligibleSubtotalCents, Math.max(0, discountCents));

    return {
        coupon,
        discountCents,
        discountAmount: formatCents(discountCents),
    };
};

// Public: Validate coupon against the actor's active shopping cart.
export const validateCouponForCart = async (
    actor: CartActor,
    code: string
) => {
    return prisma.$transaction(async (tx) => {
        const now = new Date();
        const cart =
            actor.userId !== undefined
                ? await tx.cart.findFirst({
                      where: { userId: actor.userId, status: "ACTIVE" },
                      orderBy: { cartId: "desc" },
                      include: {
                          items: {
                              include: {
                                  variant: {
                                      select: {
                                          price: true,
                                          productId: true,
                                      },
                                  },
                              },
                          },
                      },
                  })
                : actor.guestToken
                ? await tx.cart.findFirst({
                      where: {
                          sessionTokenHash: hashCartSessionToken(
                              actor.guestToken
                          ),
                          status: "ACTIVE",
                      },
                      include: {
                          items: {
                              include: {
                                  variant: {
                                      select: {
                                          price: true,
                                          productId: true,
                                      },
                                  },
                              },
                          },
                      },
                  })
                : null;

        if (!cart || cart.items.length === 0) {
            throw new AppError("Your cart is empty.", 400);
        }

        const productIds = Array.from(
            new Set(cart.items.map((item) => item.variant.productId))
        );

        const activePromotions = await tx.promotion.findMany({
            where: {
                isActive: true,
                startsAt: { lte: now },
                expiresAt: { gte: now },
                products: {
                    some: {
                        productId: { in: productIds },
                    },
                },
            },
            include: {
                products: {
                    select: { productId: true },
                },
            },
        });

        let subtotalCents = 0;
        let promoDiscountCents = 0;

        for (const item of cart.items) {
            const unitPriceCents = Math.round(Number(item.variant.price) * 100);
            subtotalCents += unitPriceCents * item.quantity;

            const matchingPromos = activePromotions.filter((p) =>
                p.products.some((pp) => pp.productId === item.variant.productId)
            );
            const unitPromoCents = computePromotionUnitDiscountCents(
                unitPriceCents,
                matchingPromos
            );
            promoDiscountCents += unitPromoCents * item.quantity;
        }

        const afterPromoCents = Math.max(0, subtotalCents - promoDiscountCents);
        const evaluated = await evaluateCouponInTx(
            tx,
            code,
            afterPromoCents,
            actor.userId
        );

        const totalDiscountCents = promoDiscountCents + evaluated.discountCents;
        const finalTotalCents = Math.max(0, subtotalCents - totalDiscountCents);

        return {
            code: evaluated.coupon.code,
            description: evaluated.coupon.description,
            discountType: evaluated.coupon.discountType,
            discountValue: evaluated.coupon.discountValue,
            subtotal: formatCents(subtotalCents),
            promotionDiscount: formatCents(promoDiscountCents),
            couponDiscount: evaluated.discountAmount,
            totalDiscount: formatCents(totalDiscountCents),
            finalTotal: formatCents(finalTotalCents),
        };
    });
};

// Public: List currently active promotions with linked products.
export const listActivePromotions = async () => {
    const now = new Date();
    return prisma.promotion.findMany({
        where: {
            isActive: true,
            startsAt: { lte: now },
            expiresAt: { gte: now },
        },
        orderBy: { expiresAt: "asc" },
        include: {
            products: {
                include: {
                    product: {
                        select: {
                            productId: true,
                            name: true,
                            slug: true,
                        },
                    },
                },
            },
        },
    });
};

// Admin: Coupons CRUD
export const listAdminCoupons = async () => {
    return prisma.coupon.findMany({
        orderBy: { createdAt: "desc" },
        include: {
            _count: {
                select: { usages: true },
            },
        },
    });
};

export const createAdminCoupon = async (input: CreateCouponInput) => {
    const existing = await prisma.coupon.findUnique({
        where: { code: input.code },
        select: { couponId: true },
    });

    if (existing) {
        throw new AppError("A coupon with this code already exists.", 409);
    }

    return prisma.coupon.create({
        data: {
            code: input.code,
            description: input.description ?? null,
            discountType: input.discountType,
            discountValue: input.discountValue.toFixed(2),
            minimumOrderAmount:
                input.minimumOrderAmount !== null &&
                input.minimumOrderAmount !== undefined
                    ? input.minimumOrderAmount.toFixed(2)
                    : null,
            maximumDiscount:
                input.maximumDiscount !== null &&
                input.maximumDiscount !== undefined
                    ? input.maximumDiscount.toFixed(2)
                    : null,
            usageLimit: input.usageLimit ?? null,
            usageLimitPerUser: input.usageLimitPerUser ?? null,
            startsAt: input.startsAt ?? null,
            expiresAt: input.expiresAt ?? null,
            isActive: input.isActive,
            createdAt: new Date(),
        },
        include: {
            _count: { select: { usages: true } },
        },
    });
};

export const updateAdminCouponStatus = async (
    couponId: bigint,
    isActive: boolean
) => {
    const existing = await prisma.coupon.findUnique({
        where: { couponId },
        select: { couponId: true },
    });

    if (!existing) {
        throw new AppError("Coupon not found.", 404);
    }

    return prisma.coupon.update({
        where: { couponId },
        data: { isActive },
        include: {
            _count: { select: { usages: true } },
        },
    });
};

export const deleteAdminCoupon = async (couponId: bigint) => {
    const coupon = await prisma.coupon.findUnique({
        where: { couponId },
        include: {
            _count: { select: { usages: true } },
        },
    });

    if (!coupon) {
        throw new AppError("Coupon not found.", 404);
    }

    if (coupon._count.usages > 0) {
        throw new AppError(
            "Cannot delete a coupon that has already been used in orders. Deactivate it instead.",
            409
        );
    }

    await prisma.coupon.delete({ where: { couponId } });
    return { couponId };
};

// Admin: Promotions CRUD
export const listAdminPromotions = async () => {
    return prisma.promotion.findMany({
        orderBy: { createdAt: "desc" },
        include: {
            products: {
                include: {
                    product: {
                        select: {
                            productId: true,
                            name: true,
                        },
                    },
                },
            },
        },
    });
};

export const createAdminPromotion = async (input: CreatePromotionInput) => {
    return prisma.promotion.create({
        data: {
            name: input.name,
            description: input.description ?? null,
            discountType: input.discountType,
            discountValue: input.discountValue.toFixed(2),
            startsAt: input.startsAt,
            expiresAt: input.expiresAt,
            isActive: input.isActive,
            createdAt: new Date(),
            products: {
                create: Array.from(new Set(input.productIds)).map(
                    (productId) => ({
                        productId,
                    })
                ),
            },
        },
        include: {
            products: {
                include: {
                    product: {
                        select: {
                            productId: true,
                            name: true,
                        },
                    },
                },
            },
        },
    });
};

export const updateAdminPromotion = async (
    promotionId: bigint,
    input: UpdatePromotionInput
) => {
    return prisma.$transaction(async (tx) => {
        const existing = await tx.promotion.findUnique({
            where: { promotionId },
            select: { promotionId: true },
        });

        if (!existing) {
            throw new AppError("Promotion not found.", 404);
        }

        if (input.productIds !== undefined) {
            await tx.promotionProduct.deleteMany({
                where: { promotionId },
            });
            if (input.productIds.length > 0) {
                await tx.promotionProduct.createMany({
                    data: Array.from(new Set(input.productIds)).map(
                        (productId) => ({
                            promotionId,
                            productId,
                        })
                    ),
                });
            }
        }

        return tx.promotion.update({
            where: { promotionId },
            data: {
                ...(input.isActive !== undefined
                    ? { isActive: input.isActive }
                    : {}),
            },
            include: {
                products: {
                    include: {
                        product: {
                            select: {
                                productId: true,
                                name: true,
                            },
                        },
                    },
                },
            },
        });
    });
};

export const deleteAdminPromotion = async (promotionId: bigint) => {
    return prisma.$transaction(async (tx) => {
        const existing = await tx.promotion.findUnique({
            where: { promotionId },
            select: { promotionId: true },
        });

        if (!existing) {
            throw new AppError("Promotion not found.", 404);
        }

        await tx.promotionProduct.deleteMany({ where: { promotionId } });
        await tx.promotion.delete({ where: { promotionId } });
        return { promotionId };
    });
};
