
import bcrypt from "bcryptjs";

import { prisma } from "../config/prisma.js";
import { generateToken } from "../utils/jwt.js";
import AppError from "../utils/app-error.js";
import type { RegisterInput } from "../validators/auth.validator.js";

interface LoginInput {
    identifier: string;
    password: string;
}

const INVALID_CREDENTIALS = "Invalid phone number/email or password.";

export const loginUser = async (input: LoginInput) => {
    const identifier = input.identifier.trim();

    const user = await prisma.user.findFirst({
        where: {
            OR: [
                { phone: identifier },
                { email: identifier },
            ],
        },
        select: {
            userId: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
            passwordHash: true,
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

    if (!user || !user.passwordHash) {
        throw new AppError(INVALID_CREDENTIALS, 401);
    }

    const passwordMatches = await bcrypt.compare(
        input.password,
        user.passwordHash
    );

    if (!passwordMatches) {
        throw new AppError(INVALID_CREDENTIALS, 401);
    }

    if (user.status !== "ACTIVE") {
        throw new AppError("Your account is unavailable.", 403);
    }

    const token = await generateToken(user.userId);

    return {
        token,
        user: {
            userId: user.userId.toString(),
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            phone: user.phone,
            roles: user.roles.map((userRole) => userRole.role.name),
        },
    };
};

export const registerCustomer = async (input: RegisterInput) => {
    const phone = input.phone.trim();
    const email = input.email ?? null;

    try {
        const user = await prisma.$transaction(async (tx) => {
            const customerRole = await tx.role.findUnique({
                where: { name: "CUSTOMER" },
                select: { roleId: true, name: true },
            });

            if (!customerRole) {
                throw new AppError(
                    "Customer registration is unavailable right now.",
                    500
                );
            }

            const existingByPhone = await tx.user.findUnique({
                where: { phone },
                select: { userId: true },
            });

            if (existingByPhone) {
                throw new AppError(
                    "An account with this phone number already exists.",
                    409
                );
            }

            if (email) {
                const existingByEmail = await tx.user.findUnique({
                    where: { email },
                    select: { userId: true },
                });

                if (existingByEmail) {
                    throw new AppError(
                        "An account with this email address already exists.",
                        409
                    );
                }
            }

            const passwordHash = await bcrypt.hash(input.password, 12);
            const now = new Date();

            return tx.user.create({
                data: {
                    firstName: input.firstName,
                    lastName: input.lastName,
                    phone,
                    email,
                    passwordHash,
                    status: "ACTIVE",
                    createdAt: now,
                    roles: {
                        create: {
                            roleId: customerRole.roleId,
                            assignedAt: now,
                        },
                    },
                },
                select: {
                    userId: true,
                    firstName: true,
                    lastName: true,
                    email: true,
                    phone: true,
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
        });

        const token = await generateToken(user.userId);

        return {
            token,
            user: {
                userId: user.userId.toString(),
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email,
                phone: user.phone,
                roles: user.roles.map((userRole) => userRole.role.name),
            },
        };
    } catch (error) {
        if (error instanceof AppError) {
            throw error;
        }

        const prismaError = error as { code?: string };

        if (prismaError.code === "P2002") {
            throw new AppError(
                "An account with this phone number or email already exists.",
                409
            );
        }

        throw error;
    }
};
