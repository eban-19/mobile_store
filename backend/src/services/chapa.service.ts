import crypto from "node:crypto";
import { env } from "../config/env.js";
import AppError from "../utils/app-error.js";

export interface InitializeChapaInput {
    amount: string;
    currency: string;
    email: string;
    firstName: string;
    lastName: string;
    phoneNumber: string;
    txRef: string;
    callbackUrl: string;
    returnUrl: string;
    orderNumber: string;
}

export interface ChapaVerifyResponse {
    status: string;
    message?: string;
    data?: {
        first_name?: string;
        last_name?: string;
        email?: string;
        currency?: string;
        amount?: number | string;
        charge?: number | string;
        status?: string;
        reference?: string;
        tx_ref?: string;
        payment_method?: string;
    };
}

export const assertChapaConfigured = (): string => {
    if (!env.CHAPA_SECRET_KEY) {
        throw new AppError(
            "Chapa payment integration is not configured yet.",
            503
        );
    }

    return env.CHAPA_SECRET_KEY;
};

export const initializeChapaTransaction = async (
    input: InitializeChapaInput
): Promise<{ checkoutUrl: string }> => {
    const secretKey = assertChapaConfigured();

    const response = await fetch(
        `${env.CHAPA_BASE_URL}/transaction/initialize`,
        {
            method: "POST",
            headers: {
                Authorization: `Bearer ${secretKey}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                amount: input.amount,
                currency: input.currency,
                email: input.email,
                first_name: input.firstName,
                last_name: input.lastName,
                phone_number: input.phoneNumber,
                tx_ref: input.txRef,
                callback_url: input.callbackUrl,
                return_url: input.returnUrl,
                customization: {
                    title: "Mobile Store Order",
                    description: `Payment for order ${input.orderNumber}`,
                },
            }),
        }
    );

    const payload = (await response.json().catch(() => null)) as {
        status?: string;
        message?: string;
        data?: { checkout_url?: string };
    } | null;

    if (
        !response.ok ||
        payload?.status !== "success" ||
        !payload.data?.checkout_url
    ) {
        throw new AppError(
            payload?.message || "Failed to initialize Chapa payment.",
            502
        );
    }

    return {
        checkoutUrl: payload.data.checkout_url,
    };
};

export const verifyChapaTransaction = async (
    txRef: string
): Promise<ChapaVerifyResponse> => {
    const secretKey = assertChapaConfigured();

    const response = await fetch(
        `${env.CHAPA_BASE_URL}/transaction/verify/${encodeURIComponent(txRef)}`,
        {
            method: "GET",
            headers: {
                Authorization: `Bearer ${secretKey}`,
            },
        }
    );

    const payload = (await response.json().catch(() => null)) as
        | ChapaVerifyResponse
        | null;

    if (!response.ok || !payload) {
        throw new AppError(
            payload?.message || "Failed to verify Chapa transaction.",
            502
        );
    }

    return payload;
};

export const verifyChapaWebhookSignature = (
    rawBody: Buffer | undefined,
    signatureHeader: string | undefined
): boolean => {
    if (!env.CHAPA_WEBHOOK_SECRET || !rawBody || !signatureHeader) {
        return false;
    }

    const expected = crypto
        .createHmac("sha256", env.CHAPA_WEBHOOK_SECRET)
        .update(rawBody)
        .digest("hex");

    const receivedBuffer = Buffer.from(signatureHeader.trim(), "utf8");
    const expectedBuffer = Buffer.from(expected, "utf8");

    if (receivedBuffer.length !== expectedBuffer.length) {
        return false;
    }

    return crypto.timingSafeEqual(receivedBuffer, expectedBuffer);
};
