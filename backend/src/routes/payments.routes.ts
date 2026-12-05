import { Router } from "express";

import validate from "../middleware/validate.middleware.js";
import {
    chapaTxRefParamSchema,
    chapaWebhookBodySchema,
} from "../validators/payment.validator.js";
import {
    verifyChapaPaymentController,
    chapaWebhookController,
} from "../controllers/payments.controller.js";

const router = Router();

router.get(
    "/chapa/verify/:txRef",
    validate(chapaTxRefParamSchema, "params"),
    verifyChapaPaymentController
);

router.post(
    "/chapa/webhook",
    validate(chapaWebhookBodySchema, "body"),
    chapaWebhookController
);

export default router;
