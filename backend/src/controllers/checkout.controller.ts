import { RequestHandler } from "express";

import { CART_SESSION_COOKIE_NAME, cartCookieOptions } from "../config/auth.js";
import { createCheckoutOrder } from "../services/checkout.service.js";
import { jsonSafe } from "../utils/json-serializer.js";
import type { CheckoutInput } from "../validators/checkout.validator.js";

export const checkoutController: RequestHandler = async (req, res) => {
    const authUser = res.locals.authUser as
        | { userId: bigint; roles: string[] }
        | undefined;

    const rawGuestToken = req.cookies?.[CART_SESSION_COOKIE_NAME];
    const guestToken =
        typeof rawGuestToken === "string" && rawGuestToken.length > 0
            ? rawGuestToken
            : undefined;

    const input = res.locals.validatedBody as CheckoutInput;

    const result = await createCheckoutOrder(
        {
            userId: authUser?.userId,
            guestToken,
        },
        input
    );

    if (guestToken) {
        res.clearCookie(CART_SESSION_COOKIE_NAME, cartCookieOptions);
    }

    res.status(201).json({
        success: true,
        message: "Order placed successfully.",
        data: jsonSafe(result),
    });
};
