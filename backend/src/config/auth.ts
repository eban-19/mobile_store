
import { env } from "./env.js";

export const authCookieOptions = {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
};

export const authCookieMaxAge = 15 * 60 * 1000;
