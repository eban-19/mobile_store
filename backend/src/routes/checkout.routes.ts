import { Router } from "express";

import { optionalAuthenticate } from "../middleware/auth.middleware.js";
import validate from "../middleware/validate.middleware.js";
import { checkoutSchema } from "../validators/checkout.validator.js";
import { checkoutController } from "../controllers/checkout.controller.js";

const router = Router();

router.post(
    "/",
    optionalAuthenticate,
    validate(checkoutSchema, "body"),
    checkoutController
);

export default router;
