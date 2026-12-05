import { Request, RequestHandler } from "express";

import {
    verifyChapaPaymentByTxRef,
    handleChapaWebhook,
} from "../services/payments.service.js";
import { jsonSafe } from "../utils/json-serializer.js";
import type { ChapaWebhookBody } from "../validators/payment.validator.js";

export const verifyChapaPaymentController: RequestHandler = async (
    _req,
    res
) => {
    const { txRef } = res.locals.validatedParams as { txRef: string };

    const result = await verifyChapaPaymentByTxRef(txRef);

    res.status(200).json({
        success: true,
        message: "Payment verification completed.",
        data: jsonSafe(result),
    });
};

export const chapaWebhookController: RequestHandler = async (req, res) => {
    const rawBody = (req as Request & { rawBody?: Buffer }).rawBody;
    const signature =
        req.get("chapa-signature") ?? req.get("x-chapa-signature");
    const body = res.locals.validatedBody as ChapaWebhookBody;

    const result = await handleChapaWebhook(rawBody, signature, body);

    res.status(200).json({
        success: true,
        message: "Webhook processed successfully.",
        data: jsonSafe(result),
    });
};
