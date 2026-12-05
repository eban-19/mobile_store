
import { RequestHandler } from "express";

import { prisma } from "../config/prisma.js";
import { env } from "../config/env.js";
import { verifyToken } from "../utils/jwt.js";
import AppError from "../utils/app-error.js";
import { authCookieOptions } from "../config/auth.js";

interface AuthContext {
    userId: bigint;
    roles: string[];
}

export const authenticate: RequestHandler = async (
    _req,
    res,
    next
) => {
    const token = _req.cookies?.[env.AUTH_COOKIE_NAME];

    if (!token || typeof token !== "string") {
        throw new AppError("Authentication required.", 401);
    }

    let userIdString: string;

    try {
        userIdString = await verifyToken(token);
    } catch {
        res.clearCookie(env.AUTH_COOKIE_NAME, authCookieOptions);
        throw new AppError("Invalid or expired authentication token.", 401);
    }

    if (!/^\d+$/.test(userIdString)) {
        res.clearCookie(env.AUTH_COOKIE_NAME, authCookieOptions);
        throw new AppError("Invalid authentication token.", 401);
    }

    const user = await prisma.user.findUnique({
        where: {
            userId: BigInt(userIdString),
        },
        select: {
            userId: true,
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
        res.clearCookie(env.AUTH_COOKIE_NAME, authCookieOptions);
        throw new AppError("Your account is unavailable.", 401);
    }

    const authContext: AuthContext = {
        userId: user.userId,
        roles: user.roles.map((userRole) => userRole.role.name),
    };

    res.locals.authUser = authContext;

    next();
};

export const optionalAuthenticate: RequestHandler = async (
    req,
    res,
    next
) => {
    const token = req.cookies?.[env.AUTH_COOKIE_NAME];

    if (!token || typeof token !== "string") {
        return next();
    }

    try {
        const userIdString = await verifyToken(token);

        if (!/^\d+$/.test(userIdString)) {
            return next();
        }

        const user = await prisma.user.findUnique({
            where: {
                userId: BigInt(userIdString),
            },
            select: {
                userId: true,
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
            return next();
        }

        res.locals.authUser = {
            userId: user.userId,
            roles: user.roles.map((userRole) => userRole.role.name),
        } satisfies AuthContext;
    } catch {
        // Ignore invalid or expired tokens for guest-accessible routes.
    }

    next();
};

export const authorizeRoles = (
    ...allowedRoles: string[]
): RequestHandler => {
    return (_req, res, next) => {
        const authUser = res.locals.authUser as AuthContext | undefined;

        if (!authUser) {
            return next(new AppError("Authentication required.", 401));
        }

        const hasPermission = authUser.roles.some((role) =>
            allowedRoles.includes(role)
        );

        if (!hasPermission) {
            return next(
                new AppError("You do not have permission to access this resource.", 403)
            );
        }

        next();
    };
};
