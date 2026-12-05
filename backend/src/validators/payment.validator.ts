import { z } from "zod";

export const chapaTxRefParamSchema = z.object({
    txRef: z
        .string()
        .trim()
        .min(3, "Invalid transaction reference.")
        .max(150, "Transaction reference is too long."),
});

export const chapaWebhookBodySchema = z
    .object({
        tx_ref: z.string().trim().min(1).max(150).optional(),
        trx_ref: z.string().trim().min(1).max(150).optional(),
        reference: z.string().trim().max(150).optional(),
        status: z.string().trim().max(50).optional(),
        event: z.string().trim().max(100).optional(),
    })
    .passthrough();

export type ChapaWebhookBody = z.infer<typeof chapaWebhookBodySchema>;
