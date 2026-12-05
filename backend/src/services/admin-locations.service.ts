import { prisma } from "../config/prisma.js";
import AppError from "../utils/app-error.js";

import type {
    LocationListQuery,
    CreateLocationInput,
    UpdateLocationInput,
} from "../validators/admin-location.validator.js";

// Admin: List all store locations.
export const getAdminLocations = async (query: LocationListQuery) => {
    return prisma.storeLocation.findMany({
        where: {
            ...(query.isActive !== undefined
                ? { isActive: query.isActive }
                : {}),
        },
        include: {
            _count: {
                select: {
                    inventories: true,
                    serializedDevices: true,
                },
            },
        },
        orderBy: {
            locationId: "asc",
        },
    });
};

// Admin: Get a single store location.
export const getAdminLocationById = async (locationId: bigint) => {
    const location = await prisma.storeLocation.findUnique({
        where: { locationId },
        include: {
            _count: {
                select: {
                    inventories: true,
                    serializedDevices: true,
                },
            },
        },
    });

    if (!location) {
        throw new AppError("Store location not found.", 404);
    }

    return location;
};

// Admin: Create a store location.
export const createLocation = async (input: CreateLocationInput) => {
    const now = new Date();

    return prisma.storeLocation.create({
        data: {
            name: input.name,
            address: input.address,
            phone: input.phone ?? null,
            isActive: input.isActive,
            createdAt: now,
        },
    });
};

// Admin: Update a store location.
export const updateLocation = async (
    locationId: bigint,
    input: UpdateLocationInput
) => {
    const existing = await prisma.storeLocation.findUnique({
        where: { locationId },
        select: { locationId: true },
    });

    if (!existing) {
        throw new AppError("Store location not found.", 404);
    }

    return prisma.storeLocation.update({
        where: { locationId },
        data: {
            ...(input.name !== undefined ? { name: input.name } : {}),
            ...(input.address !== undefined
                ? { address: input.address }
                : {}),
            ...(input.phone !== undefined ? { phone: input.phone } : {}),
            ...(input.isActive !== undefined
                ? { isActive: input.isActive }
                : {}),
        },
    });
};
