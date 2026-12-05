import type { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../config/prisma.js";
import AppError from "../utils/app-error.js";

import type {
    AdminCustomerListQuery,
    UpdateCustomerStatusInput,
} from "../validators/admin-customer.validator.js";

const customerSummarySelect = {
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
    _count: {
        select: {
            addresses: true,
            orders: true,
        },
    },
} as const;

// Admin: List registered customers with optional status and search filters.
export const getAdminCustomers = async (query: AdminCustomerListQuery) => {
    const { page, limit, status, search } = query;

    const where: Prisma.UserWhereInput = {
        roles: {
            some: {
                role: {
                    name: "CUSTOMER",
                },
            },
        },
        ...(status !== undefined ? { status } : {}),
        ...(search
            ? {
                OR: [
                    { firstName: { contains: search } },
                    { lastName: { contains: search } },
                    { email: { contains: search } },
                    { phone: { contains: search } },
                ],
            }
            : {}),
    };

    const [customers, total] = await prisma.$transaction([
        prisma.user.findMany({
            where,
            skip: (page - 1) * limit,
            take: limit,
            orderBy: {
                createdAt: "desc",
            },
            select: customerSummarySelect,
        }),
        prisma.user.count({ where }),
    ]);

    return {
        customers,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    };
};

// Admin: Get full customer details (excluding sensitive credentials).
export const getAdminCustomerById = async (customerId: bigint) => {
    const customer = await prisma.user.findFirst({
        where: {
            userId: customerId,
            roles: {
                some: {
                    role: {
                        name: "CUSTOMER",
                    },
                },
            },
        },
        select: {
            ...customerSummarySelect,
            addresses: {
                orderBy: [
                    { isDefault: "desc" },
                    { addressId: "asc" },
                ],
            },
        },
    });

    if (!customer) {
        throw new AppError("Customer not found.", 404);
    }

    return customer;
};

// Admin: Update a customer's account status (ACTIVE, INACTIVE, SUSPENDED).
export const updateAdminCustomerStatus = async (
    customerId: bigint,
    input: UpdateCustomerStatusInput,
    actingAdminId: bigint
) => {
    if (customerId === actingAdminId) {
        throw new AppError(
            "You cannot modify your own account status here.",
            409
        );
    }

    const user = await prisma.user.findUnique({
        where: { userId: customerId },
        select: {
            userId: true,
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

    if (!user) {
        throw new AppError("Customer not found.", 404);
    }

    const roleNames = user.roles.map((r) => r.role.name);

    if (!roleNames.includes("CUSTOMER")) {
        throw new AppError("Customer not found.", 404);
    }

    if (roleNames.includes("ADMIN")) {
        throw new AppError(
            "Administrator account status cannot be changed from customer management.",
            409
        );
    }

    return prisma.user.update({
        where: { userId: customerId },
        data: {
            status: input.status,
        },
        select: customerSummarySelect,
    });
};
