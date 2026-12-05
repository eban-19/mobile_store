
import { env } from "./env.js";

export const authCookieOptions = {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
};

export const authCookieMaxAge = 15 * 60 * 1000;

export const CART_SESSION_COOKIE_NAME = "mobile_store_cart_session";

export const cartCookieOptions = {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
};

export const cartCookieMaxAge = 30 * 24 * 60 * 60 * 1000;
