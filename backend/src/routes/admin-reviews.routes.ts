import { Router } from "express";
import { authenticate, authorizeRoles } from "../middleware/auth.middleware.js";
import validate from "../middleware/validate.middleware.js";
import {
    adminReviewListQuerySchema,
    moderateReviewSchema,
    reviewIdParamSchema,
} from "../validators/review.validator.js";
import {
    deleteAdminReviewController,
    listAdminReviewsController,
    moderateAdminReviewController,
} from "../controllers/reviews.controller.js";

const router = Router();

router.use(authenticate);
router.use(authorizeRoles("ADMIN"));

router.get(
    "/",
    validate(adminReviewListQuerySchema, "query"),
    listAdminReviewsController
);

router.patch(
    "/:reviewId/moderate",
    validate(reviewIdParamSchema, "params"),
    validate(moderateReviewSchema, "body"),
    moderateAdminReviewController
);

router.delete(
    "/:reviewId",
    validate(reviewIdParamSchema, "params"),
    deleteAdminReviewController
);

export default router;
