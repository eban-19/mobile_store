import { Request, Response, RequestHandler } from "express";

import {
    CART_SESSION_COOKIE_NAME,
    cartCookieOptions,
    cartCookieMaxAge,
} from "../config/auth.js";

import {
    getActiveCart,
    addCartItem,
    updateCartItemQuantity,
    removeCartItem,
    clearActiveCart,
    type CartActor,
} from "../services/cart.service.js";

import { jsonSafe } from "../utils/json-serializer.js";

import type {
    AddCartItemInput,
    UpdateCartItemInput,
} from "../validators/cart.validator.js";

const buildCartActor = (req: Request, res: Response): CartActor => {
    const authUser = res.locals.authUser as
        | { userId: bigint; roles: string[] }
        | undefined;

    const rawGuestToken = req.cookies?.[CART_SESSION_COOKIE_NAME];
    const guestToken =
        typeof rawGuestToken === "string" && rawGuestToken.length > 0
            ? rawGuestToken
            : undefined;

    return {
        userId: authUser?.userId,
        guestToken,
    };
};

const syncGuestCookie = (
    res: Response,
    result: { clearGuestCookie: boolean; newGuestToken?: string }
): void => {
    if (result.clearGuestCookie) {
        res.clearCookie(CART_SESSION_COOKIE_NAME, cartCookieOptions);
    } else if (result.newGuestToken) {
        res.cookie(CART_SESSION_COOKIE_NAME, result.newGuestToken, {
            ...cartCookieOptions,
            maxAge: cartCookieMaxAge,
        });
    }
};

export const getCartController: RequestHandler = async (req, res) => {
    const actor = buildCartActor(req, res);
    const result = await getActiveCart(actor);

    syncGuestCookie(res, result);

    res.status(200).json({
        success: true,
        message: "Shopping cart retrieved successfully.",
        data: jsonSafe(result.cart),
    });
};

export const addCartItemController: RequestHandler = async (req, res) => {
    const actor = buildCartActor(req, res);
    const input = res.locals.validatedBody as AddCartItemInput;

    const result = await addCartItem(actor, input);

    syncGuestCookie(res, result);

    res.status(200).json({
        success: true,
        message: "Item added to shopping cart.",
        data: jsonSafe(result.cart),
    });
};

export const updateCartItemController: RequestHandler = async (req, res) => {
    const actor = buildCartActor(req, res);
    const { cartItemId } = res.locals.validatedParams as {
        cartItemId: bigint;
    };
    const input = res.locals.validatedBody as UpdateCartItemInput;

    const result = await updateCartItemQuantity(actor, cartItemId, input);

    syncGuestCookie(res, result);

    res.status(200).json({
        success: true,
        message: "Shopping cart updated successfully.",
        data: jsonSafe(result.cart),
    });
};

export const removeCartItemController: RequestHandler = async (req, res) => {
    const actor = buildCartActor(req, res);
    const { cartItemId } = res.locals.validatedParams as {
        cartItemId: bigint;
    };

    const result = await removeCartItem(actor, cartItemId);

    syncGuestCookie(res, result);

    res.status(200).json({
        success: true,
        message: "Item removed from shopping cart.",
        data: jsonSafe(result.cart),
    });
};

export const clearCartController: RequestHandler = async (req, res) => {
    const actor = buildCartActor(req, res);
    const result = await clearActiveCart(actor);

    syncGuestCookie(res, result);

    res.status(200).json({
        success: true,
        message: "Shopping cart cleared successfully.",
        data: jsonSafe(result.cart),
    });
};
