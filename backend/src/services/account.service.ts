import bcrypt from "bcryptjs";
import { prisma } from "../config/prisma.js";
import AppError from "../utils/app-error.js";

import type {
    UpdateProfileInput,
    ChangePasswordInput,
    CreateAddressInput,
    UpdateAddressInput,
} from "../validators/account.validator.js";

const profileSelect = {
    userId: true,
    firstName: true,
    lastName: true,
    email: true,
    phone: true,
    status: true,
    emailVerifiedAt: true,
    phoneVerifiedAt: true,
    createdAt: true,
    updatedAt: true,
    roles: {
        select: {
            role: {
                select: {
                    name: true,
                },
            },
        },
    },
} as const;

const formatProfile = (user: {
    userId: bigint;
    firstName: string;
    lastName: string;
    email: string | null;
    phone: string;
    status: string;
    emailVerifiedAt: Date | null;
    phoneVerifiedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
    roles: Array<{ role: { name: string } }>;
}) => ({
    userId: user.userId.toString(),
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    phone: user.phone,
    status: user.status,
    emailVerifiedAt: user.emailVerifiedAt,
    phoneVerifiedAt: user.phoneVerifiedAt,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    roles: user.roles.map((r) => r.role.name),
});

export const getAccountProfile = async (userId: bigint) => {
    const user = await prisma.user.findUnique({
        where: { userId },
        select: profileSelect,
    });

    if (!user) {
        throw new AppError("User account not found.", 404);
    }

    return formatProfile(user);
};

export const updateAccountProfile = async (
    userId: bigint,
    input: UpdateProfileInput
) => {
    try {
        const updated = await prisma.user.update({
            where: { userId },
            data: {
                ...(input.firstName !== undefined
                    ? { firstName: input.firstName }
                    : {}),
                ...(input.lastName !== undefined
                    ? { lastName: input.lastName }
                    : {}),
                ...(input.phone !== undefined ? { phone: input.phone } : {}),
                ...(input.email !== undefined ? { email: input.email } : {}),
            },
            select: profileSelect,
        });

        return formatProfile(updated);
    } catch (error) {
        if (error instanceof AppError) {
            throw error;
        }

        const prismaError = error as { code?: string };

        if (prismaError.code === "P2002") {
            throw new AppError(
                "Another account already uses this phone number or email.",
                409
            );
        }

        throw error;
    }
};

export const changeAccountPassword = async (
    userId: bigint,
    input: ChangePasswordInput
) => {
    const user = await prisma.user.findUnique({
        where: { userId },
        select: {
            userId: true,
            passwordHash: true,
        },
    });

    if (!user || !user.passwordHash) {
        throw new AppError("User account not found.", 404);
    }

    const matchesCurrent = await bcrypt.compare(
        input.currentPassword,
        user.passwordHash
    );

    if (!matchesCurrent) {
        throw new AppError("Current password is incorrect.", 400);
    }

    if (input.currentPassword === input.newPassword) {
        throw new AppError(
            "New password must differ from your current password.",
            400
        );
    }

    const newHash = await bcrypt.hash(input.newPassword, 12);

    await prisma.user.update({
        where: { userId },
        data: {
            passwordHash: newHash,
        },
    });
};

export const getAccountAddresses = async (userId: bigint) => {
    return prisma.address.findMany({
        where: { userId },
        orderBy: [
            { isDefault: "desc" },
            { addressId: "asc" },
        ],
    });
};

export const createAccountAddress = async (
    userId: bigint,
    input: CreateAddressInput
) => {
    return prisma.$transaction(async (tx) => {
        const existingCount = await tx.address.count({
            where: { userId },
        });

        const shouldBeDefault = input.isDefault || existingCount === 0;

        if (shouldBeDefault && existingCount > 0) {
            await tx.address.updateMany({
                where: { userId, isDefault: true },
                data: { isDefault: false },
            });
        }

        const now = new Date();

        return tx.address.create({
            data: {
                userId,
                label: input.label ?? null,
                recipientName: input.recipientName,
                phone: input.phone,
                region: input.region ?? null,
                city: input.city,
                subCity: input.subCity ?? null,
                woreda: input.woreda ?? null,
                specificAddress: input.specificAddress ?? null,
                latitude: input.latitude ?? null,
                longitude: input.longitude ?? null,
                isDefault: shouldBeDefault,
                createdAt: now,
            },
        });
    });
};

export const updateAccountAddress = async (
    userId: bigint,
    addressId: bigint,
    input: UpdateAddressInput
) => {
    return prisma.$transaction(async (tx) => {
        const existing = await tx.address.findFirst({
            where: { addressId, userId },
        });

        if (!existing) {
            throw new AppError("Address not found.", 404);
        }

        if (input.isDefault === true) {
            await tx.address.updateMany({
                where: {
                    userId,
                    addressId: { not: addressId },
                    isDefault: true,
                },
                data: { isDefault: false },
            });
        }

        return tx.address.update({
            where: { addressId },
            data: {
                ...(input.label !== undefined ? { label: input.label } : {}),
                ...(input.recipientName !== undefined
                    ? { recipientName: input.recipientName }
                    : {}),
                ...(input.phone !== undefined ? { phone: input.phone } : {}),
                ...(input.region !== undefined ? { region: input.region } : {}),
                ...(input.city !== undefined ? { city: input.city } : {}),
                ...(input.subCity !== undefined
                    ? { subCity: input.subCity }
                    : {}),
                ...(input.woreda !== undefined ? { woreda: input.woreda } : {}),
                ...(input.specificAddress !== undefined
                    ? { specificAddress: input.specificAddress }
                    : {}),
                ...(input.latitude !== undefined
                    ? { latitude: input.latitude }
                    : {}),
                ...(input.longitude !== undefined
                    ? { longitude: input.longitude }
                    : {}),
                ...(input.isDefault !== undefined
                    ? { isDefault: input.isDefault }
                    : {}),
            },
        });
    });
};

export const setDefaultAccountAddress = async (
    userId: bigint,
    addressId: bigint
) => {
    return prisma.$transaction(async (tx) => {
        const existing = await tx.address.findFirst({
            where: { addressId, userId },
        });

        if (!existing) {
            throw new AppError("Address not found.", 404);
        }

        await tx.address.updateMany({
            where: {
                userId,
                addressId: { not: addressId },
                isDefault: true,
            },
            data: { isDefault: false },
        });

        return tx.address.update({
            where: { addressId },
            data: { isDefault: true },
        });
    });
};

export const deleteAccountAddress = async (
    userId: bigint,
    addressId: bigint
) => {
    return prisma.$transaction(async (tx) => {
        const existing = await tx.address.findFirst({
            where: { addressId, userId },
        });

        if (!existing) {
            throw new AppError("Address not found.", 404);
        }

        await tx.address.delete({
            where: { addressId },
        });

        if (existing.isDefault) {
            const replacement = await tx.address.findFirst({
                where: { userId },
                orderBy: { addressId: "asc" },
                select: { addressId: true },
            });

            if (replacement) {
                await tx.address.update({
                    where: { addressId: replacement.addressId },
                    data: { isDefault: true },
                });
            }
        }

        return {
            addressId: existing.addressId,
        };
    });
};
