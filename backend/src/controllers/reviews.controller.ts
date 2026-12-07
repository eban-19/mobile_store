import { RequestHandler } from "express";
import {
    createProductReview,
    deleteAdminReview,
    getProductReviews,
    getReviewEligibilityForProduct,
    listAdminReviews,
    moderateAdminReview,
} from "../services/reviews.service.js";
import { jsonSafe } from "../utils/json-serializer.js";
import type {
    AdminReviewListQuery,
    CreateReviewInput,
    ModerateReviewInput,
    ProductReviewsQuery,
} from "../validators/review.validator.js";

export const listProductReviewsController: RequestHandler = async (
    _req,
    res
) => {
    const { productId } = res.locals.validatedParams as { productId: bigint };
    const query = res.locals.validatedQuery as ProductReviewsQuery;

    const result = await getProductReviews(productId, query);

    res.status(200).json({
        success: true,
        message: "Product reviews retrieved successfully.",
        data: jsonSafe({
            reviews: result.reviews,
            summary: result.summary,
        }),
        pagination: result.pagination,
    });
};

export const getReviewEligibilityController: RequestHandler = async (
    _req,
    res
) => {
    const authUser = res.locals.authUser as { userId: bigint };
    const { productId } = res.locals.validatedParams as { productId: bigint };

    const result = await getReviewEligibilityForProduct(
        authUser.userId,
        productId
    );

    res.status(200).json({
        success: true,
        message: "Review eligibility retrieved.",
        data: jsonSafe(result),
    });
};

export const createProductReviewController: RequestHandler = async (
    _req,
    res
) => {
    const authUser = res.locals.authUser as { userId: bigint };
    const { productId } = res.locals.validatedParams as { productId: bigint };
    const input = res.locals.validatedBody as CreateReviewInput;

    const review = await createProductReview(authUser.userId, productId, input);

    res.status(201).json({
        success: true,
        message: "Review submitted and awaiting moderation.",
        data: jsonSafe(review),
    });
};

export const listAdminReviewsController: RequestHandler = async (_req, res) => {
    const query = res.locals.validatedQuery as AdminReviewListQuery;
    const result = await listAdminReviews(query);

    res.status(200).json({
        success: true,
        message: "Admin reviews retrieved successfully.",
        data: jsonSafe({
            reviews: result.reviews,
            counts: result.counts,
        }),
        pagination: result.pagination,
    });
};

export const moderateAdminReviewController: RequestHandler = async (
    _req,
    res
) => {
    const { reviewId } = res.locals.validatedParams as { reviewId: bigint };
    const input = res.locals.validatedBody as ModerateReviewInput;

    const updated = await moderateAdminReview(reviewId, input);

    res.status(200).json({
        success: true,
        message: `Review marked as ${updated.status}.`,
        data: jsonSafe(updated),
    });
};

export const deleteAdminReviewController: RequestHandler = async (
    _req,
    res
) => {
    const { reviewId } = res.locals.validatedParams as { reviewId: bigint };
    const deleted = await deleteAdminReview(reviewId);

    res.status(200).json({
        success: true,
        message: "Review deleted successfully.",
        data: jsonSafe(deleted),
    });
};
