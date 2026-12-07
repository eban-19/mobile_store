import { Router } from "express";
import { authenticate } from "../middleware/auth.middleware.js";
import validate from "../middleware/validate.middleware.js";
import {
    createReviewSchema,
    productReviewsParamSchema,
    productReviewsQuerySchema,
} from "../validators/review.validator.js";
import {
    createProductReviewController,
    getReviewEligibilityController,
    listProductReviewsController,
} from "../controllers/reviews.controller.js";

const router = Router();

router.get(
    "/products/:productId",
    validate(productReviewsParamSchema, "params"),
    validate(productReviewsQuerySchema, "query"),
    listProductReviewsController
);

router.get(
    "/products/:productId/eligibility",
    authenticate,
    validate(productReviewsParamSchema, "params"),
    getReviewEligibilityController
);

router.post(
    "/products/:productId",
    authenticate,
    validate(productReviewsParamSchema, "params"),
    validate(createReviewSchema, "body"),
    createProductReviewController
);

export default router;
