import type { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../config/prisma.js";
import AppError from "../utils/app-error.js";
import type {
    AdminReviewListQuery,
    CreateReviewInput,
    ModerateReviewInput,
    ProductReviewsQuery,
} from "../validators/review.validator.js";

// Public: List approved reviews for an active product along with rating breakdown.
export const getProductReviews = async (
    productId: bigint,
    query: ProductReviewsQuery
) => {
    const { page, limit } = query;

    const where: Prisma.ReviewWhereInput = {
        productId,
        status: "APPROVED",
    };

    const [reviews, total, grouped] = await prisma.$transaction([
        prisma.review.findMany({
            where,
            skip: (page - 1) * limit,
            take: limit,
            orderBy: { createdAt: "desc" },
            include: {
                user: {
                    select: {
                        userId: true,
                        firstName: true,
                        lastName: true,
                    },
                },
                orderItem: {
                    select: {
                        sku: true,
                        variantDescription: true,
                    },
                },
            },
        }),
        prisma.review.count({ where }),
        prisma.review.groupBy({
            by: ["rating"],
            where,
            orderBy: { rating: "asc" },
            _count: { rating: true },
        }),
    ]);

    const distribution: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let weightedSum = 0;
    let totalRatings = 0;

    for (const row of grouped) {
        const count =
            typeof row._count === "object" && row._count !== null
                ? (row._count.rating ?? 0)
                : 0;
        distribution[row.rating] = count;
        weightedSum += row.rating * count;
        totalRatings += count;
    }

    const averageRating =
        totalRatings > 0 ? Number((weightedSum / totalRatings).toFixed(1)) : 0;

    return {
        reviews,
        summary: {
            averageRating,
            totalReviews: totalRatings,
            distribution,
        },
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    };
};

// Customer: Check purchased order items eligible for review + existing reviews by this user.
export const getReviewEligibilityForProduct = async (
    userId: bigint,
    productId: bigint
) => {
    const [eligibleItems, myReviews] = await Promise.all([
        prisma.orderItem.findMany({
            where: {
                variant: {
                    is: { productId },
                },
                review: {
                    is: null,
                },
                order: {
                    userId,
                    orderStatus: {
                        in: ["DELIVERED", "COMPLETED"],
                    },
                },
            },
            orderBy: {
                order: { placedAt: "desc" },
            },
            select: {
                orderItemId: true,
                sku: true,
                variantDescription: true,
                order: {
                    select: {
                        orderNumber: true,
                        placedAt: true,
                    },
                },
            },
        }),
        prisma.review.findMany({
            where: {
                userId,
                productId,
            },
            orderBy: { createdAt: "desc" },
            select: {
                reviewId: true,
                orderItemId: true,
                rating: true,
                title: true,
                comment: true,
                status: true,
                createdAt: true,
            },
        }),
    ]);

    return {
        canReview: eligibleItems.length > 0,
        eligibleItems,
        myReviews,
    };
};

// Customer: Submit a verified-purchase product review (starts as PENDING moderation).
export const createProductReview = async (
    userId: bigint,
    productId: bigint,
    input: CreateReviewInput
) => {
    const orderItem = await prisma.orderItem.findFirst({
        where: {
            orderItemId: input.orderItemId,
            order: {
                userId,
            },
        },
        include: {
            order: {
                select: {
                    orderStatus: true,
                },
            },
            variant: {
                select: {
                    productId: true,
                },
            },
            review: {
                select: {
                    reviewId: true,
                },
            },
        },
    });

    if (!orderItem) {
        throw new AppError("Purchased order item not found.", 404);
    }

    if (orderItem.variant?.productId !== productId) {
        throw new AppError(
            "This order item does not belong to the selected product.",
            400
        );
    }

    if (
        orderItem.order.orderStatus !== "DELIVERED" &&
        orderItem.order.orderStatus !== "COMPLETED"
    ) {
        throw new AppError(
            "You can review this product once your order is delivered or completed.",
            409
        );
    }

    if (orderItem.review) {
        throw new AppError(
            "You have already submitted a review for this purchased item.",
            409
        );
    }

    return prisma.review.create({
        data: {
            userId,
            productId,
            orderItemId: orderItem.orderItemId,
            rating: input.rating,
            title: input.title ?? null,
            comment: input.comment ?? null,
            status: "PENDING",
            createdAt: new Date(),
        },
        include: {
            user: {
                select: {
                    userId: true,
                    firstName: true,
                    lastName: true,
                },
            },
        },
    });
};

// Admin: List all reviews with optional status & search filters plus moderation counts.
export const listAdminReviews = async (query: AdminReviewListQuery) => {
    const { page, limit, status, search } = query;

    const where: Prisma.ReviewWhereInput = {
        ...(status !== undefined ? { status } : {}),
        ...(search
            ? {
                OR: [
                    { title: { contains: search } },
                    { comment: { contains: search } },
                    { product: { is: { name: { contains: search } } } },
                    { user: { is: { firstName: { contains: search } } } },
                    { user: { is: { lastName: { contains: search } } } },
                    { user: { is: { phone: { contains: search } } } },
                ],
            }
            : {}),
    };

    const [reviews, total, pendingCount, approvedCount, rejectedCount] =
        await prisma.$transaction([
            prisma.review.findMany({
                where,
                skip: (page - 1) * limit,
                take: limit,
                orderBy: { createdAt: "desc" },
                include: {
                    user: {
                        select: {
                            userId: true,
                            firstName: true,
                            lastName: true,
                            phone: true,
                        },
                    },
                    product: {
                        select: {
                            productId: true,
                            name: true,
                        },
                    },
                    orderItem: {
                        select: {
                            sku: true,
                            order: {
                                select: {
                                    orderNumber: true,
                                },
                            },
                        },
                    },
                },
            }),
            prisma.review.count({ where }),
            prisma.review.count({ where: { status: "PENDING" } }),
            prisma.review.count({ where: { status: "APPROVED" } }),
            prisma.review.count({ where: { status: "REJECTED" } }),
        ]);

    return {
        reviews,
        counts: {
            pending: pendingCount,
            approved: approvedCount,
            rejected: rejectedCount,
            total: pendingCount + approvedCount + rejectedCount,
        },
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    };
};

// Admin: Approve or reject a review.
export const moderateAdminReview = async (
    reviewId: bigint,
    input: ModerateReviewInput
) => {
    const existing = await prisma.review.findUnique({
        where: { reviewId },
        select: { reviewId: true },
    });

    if (!existing) {
        throw new AppError("Review not found.", 404);
    }

    return prisma.review.update({
        where: { reviewId },
        data: { status: input.status },
        select: {
            reviewId: true,
            status: true,
            updatedAt: true,
        },
    });
};

// Admin: Delete a review permanently.
export const deleteAdminReview = async (reviewId: bigint) => {
    const existing = await prisma.review.findUnique({
        where: { reviewId },
        select: { reviewId: true },
    });

    if (!existing) {
        throw new AppError("Review not found.", 404);
    }

    await prisma.review.delete({
        where: { reviewId },
    });

    return { reviewId };
};
