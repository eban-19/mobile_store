
import { RequestHandler } from "express";

import { loginUser, registerCustomer } from "../services/auth.service.js";
import { mergeGuestCartForUser } from "../services/cart.service.js";
import type { RegisterInput } from "../validators/auth.validator.js";
import { prisma } from "../config/prisma.js";
import { env } from "../config/env.js";
import {
    authCookieOptions,
    authCookieMaxAge,
    CART_SESSION_COOKIE_NAME,
    cartCookieOptions,
} from "../config/auth.js";
import AppError from "../utils/app-error.js";

interface AuthContext {
    userId: bigint;
    roles: string[];
}

interface LoginInput {
    identifier: string;
    password: string;
}

export const register: RequestHandler = async (req, res) => {
    const input = res.locals.validatedBody as RegisterInput;

    const { token, user } = await registerCustomer(input);

    const guestCartToken = req.cookies?.[CART_SESSION_COOKIE_NAME];
    if (typeof guestCartToken === "string" && guestCartToken.length > 0) {
        await mergeGuestCartForUser(BigInt(user.userId), guestCartToken);
        res.clearCookie(CART_SESSION_COOKIE_NAME, cartCookieOptions);
    }

    res.cookie(env.AUTH_COOKIE_NAME, token, {
        ...authCookieOptions,
        maxAge: authCookieMaxAge,
    });

    res.status(201).json({
        success: true,
        message: "Registration successful.",
        data: { user },
    });
};

export const login: RequestHandler = async (req, res) => {
    const { identifier, password } =
        res.locals.validatedData as LoginInput;

    const { token, user } = await loginUser({
        identifier,
        password,
    });

    const guestCartToken = req.cookies?.[CART_SESSION_COOKIE_NAME];
    if (typeof guestCartToken === "string" && guestCartToken.length > 0) {
        await mergeGuestCartForUser(BigInt(user.userId), guestCartToken);
        res.clearCookie(CART_SESSION_COOKIE_NAME, cartCookieOptions);
    }

    res.cookie(env.AUTH_COOKIE_NAME, token, {
        ...authCookieOptions,
        maxAge: authCookieMaxAge,
    });

    res.status(200).json({
        success: true,
        message: "Login successful.",
        data: { user },
    });
};

export const logout: RequestHandler = (_req, res) => {
    res.clearCookie(env.AUTH_COOKIE_NAME, authCookieOptions);

    res.status(200).json({
        success: true,
        message: "Logout successful.",
    });
};

export const getMe: RequestHandler = async (_req, res) => {
    const authUser = res.locals.authUser as AuthContext;

    const user = await prisma.user.findUnique({
        where: {
            userId: authUser.userId,
        },
        select: {
            userId: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
            status: true,
            roles: {
                select: {
                    role: {
                        select: {
                            name: true,
                        },
                    },
                },
            },
        },
    });

    if (!user || user.status !== "ACTIVE") {
        throw new AppError("User account not found.", 404);
    }

    res.status(200).json({
        success: true,
        data: {
            user: {
                userId: user.userId.toString(),
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email,
                phone: user.phone,
                roles: user.roles.map(
                    (userRole) => userRole.role.name
                ),
            },
        },
    });
};
