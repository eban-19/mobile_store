import { Router } from "express";
import { authenticate } from "../middleware/auth.middleware.js";
import validate from "../middleware/validate.middleware.js";
import { createReturnRequestSchema } from "../validators/return.validator.js";
import {
    createReturnController,
    listMyReturnsController,
} from "../controllers/returns.controller.js";

const router = Router();

router.use(authenticate);

router.get("/", listMyReturnsController);
router.post(
    "/",
    validate(createReturnRequestSchema, "body"),
    createReturnController
);

export default router;
