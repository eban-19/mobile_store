import type {
    Prisma,
    ProductTrackingType,
} from "../../generated/prisma/client.js";
import { prisma } from "../config/prisma.js";
import AppError from "../utils/app-error.js";

import type {
    InventoryListQuery,
    ReceiveQuantityInventoryInput,
    AdjustQuantityInventoryInput,
    SerializedDeviceListQuery,
    ReceiveSerializedDevicesInput,
    UpdateSerializedDeviceStatusInput,
    InventoryMovementListQuery,
} from "../validators/admin-inventory.validator.js";

// Validate variant and active location, and enforce product tracking type.
const validateVariantAndLocation = async (
    tx: Prisma.TransactionClient,
    variantId: bigint,
    locationId: bigint,
    expectedTrackingType: ProductTrackingType
) => {
    const variant = await tx.productVariant.findUnique({
        where: { variantId },
        select: {
            variantId: true,
            sku: true,
            product: {
                select: {
                    productId: true,
                    name: true,
                    status: true,
                    inventoryTrackingType: true,
                },
            },
        },
    });

    if (!variant) {
        throw new AppError("Product variant not found.", 404);
    }

    if (variant.product.status === "ARCHIVED") {
        throw new AppError(
            "Inventory cannot be modified for an archived product.",
            409
        );
    }

    if (variant.product.inventoryTrackingType !== expectedTrackingType) {
        throw new AppError(
            expectedTrackingType === "IMEI"
                ? "Serialized devices can only be managed for IMEI-tracked products."
                : "IMEI-tracked products must manage stock through serialized devices.",
            400
        );
    }

    const location = await tx.storeLocation.findUnique({
        where: { locationId },
        select: {
            locationId: true,
            name: true,
            isActive: true,
        },
    });

    if (!location) {
        throw new AppError("Store location not found.", 404);
    }

    if (!location.isActive) {
        throw new AppError(
            "Inventory cannot be added or adjusted at an inactive store location.",
            400
        );
    }

    return { variant, location };
};

// Admin: List inventory records with computed availableQuantity.
export const getAdminInventory = async (query: InventoryListQuery) => {
    const {
        page,
        limit,
        locationId,
        productId,
        variantId,
        inStockOnly,
        search,
    } = query;

    const where: Prisma.InventoryWhereInput = {
        ...(locationId !== undefined ? { locationId } : {}),
        ...(variantId !== undefined ? { variantId } : {}),
        ...(productId !== undefined
            ? {
                variant: {
                    is: {
                        productId,
                    },
                },
            }
            : {}),
        ...(inStockOnly ? { quantity: { gt: 0 } } : {}),
        ...(search
            ? {
                variant: {
                    is: {
                        OR: [
                            { sku: { contains: search } },
                            {
                                product: {
                                    is: {
                                        name: { contains: search },
                                    },
                                },
                            },
                        ],
                    },
                },
            }
            : {}),
    };

    const [rows, total] = await prisma.$transaction([
        prisma.inventory.findMany({
            where,
            skip: (page - 1) * limit,
            take: limit,
            orderBy: [
                { locationId: "asc" },
                { variantId: "asc" },
            ],
            include: {
                location: {
                    select: {
                        locationId: true,
                        name: true,
                        isActive: true,
                    },
                },
                variant: {
                    select: {
                        variantId: true,
                        productId: true,
                        sku: true,
                        price: true,
                        isActive: true,
                        product: {
                            select: {
                                productId: true,
                                name: true,
                                slug: true,
                                status: true,
                                inventoryTrackingType: true,
                            },
                        },
                    },
                },
            },
        }),
        prisma.inventory.count({ where }),
    ]);

    const items = rows.map((row) => ({
        ...row,
        availableQuantity: Math.max(0, row.quantity - row.reservedQuantity),
    }));

    return {
        items,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    };
};

// Admin: Receive stock for QUANTITY-tracked products.
export const receiveQuantityInventory = async (
    input: ReceiveQuantityInventoryInput,
    performedBy: bigint
) => {
    return prisma.$transaction(async (tx) => {
        await validateVariantAndLocation(
            tx,
            input.variantId,
            input.locationId,
            "QUANTITY"
        );

        const now = new Date();

        const inventory = await tx.inventory.upsert({
            where: {
                variantId_locationId: {
                    variantId: input.variantId,
                    locationId: input.locationId,
                },
            },
            create: {
                variantId: input.variantId,
                locationId: input.locationId,
                quantity: input.quantity,
                reservedQuantity: 0,
            },
            update: {
                quantity: {
                    increment: input.quantity,
                },
            },
            include: {
                location: {
                    select: {
                        locationId: true,
                        name: true,
                    },
                },
                variant: {
                    select: {
                        variantId: true,
                        sku: true,
                    },
                },
            },
        });

        const movement = await tx.inventoryMovement.create({
            data: {
                variantId: input.variantId,
                toLocationId: input.locationId,
                movementType: "STOCK_RECEIVED",
                quantity: input.quantity,
                referenceNumber: input.referenceNumber ?? null,
                note: input.note ?? null,
                performedBy,
                createdAt: now,
            },
        });

        return {
            inventory: {
                ...inventory,
                availableQuantity: Math.max(
                    0,
                    inventory.quantity - inventory.reservedQuantity
                ),
            },
            movement,
        };
    });
};

// Admin: Adjust stock (increase or decrease) for QUANTITY-tracked products.
export const adjustQuantityInventory = async (
    input: AdjustQuantityInventoryInput,
    performedBy: bigint
) => {
    return prisma.$transaction(async (tx) => {
        await validateVariantAndLocation(
            tx,
            input.variantId,
            input.locationId,
            "QUANTITY"
        );

        const now = new Date();

        let inventory;

        if (input.direction === "INCREASE") {
            inventory = await tx.inventory.upsert({
                where: {
                    variantId_locationId: {
                        variantId: input.variantId,
                        locationId: input.locationId,
                    },
                },
                create: {
                    variantId: input.variantId,
                    locationId: input.locationId,
                    quantity: input.quantity,
                    reservedQuantity: 0,
                },
                update: {
                    quantity: {
                        increment: input.quantity,
                    },
                },
                include: {
                    location: {
                        select: {
                            locationId: true,
                            name: true,
                        },
                    },
                    variant: {
                        select: {
                            variantId: true,
                            sku: true,
                        },
                    },
                },
            });
        } else {
            const existing = await tx.inventory.findUnique({
                where: {
                    variantId_locationId: {
                        variantId: input.variantId,
                        locationId: input.locationId,
                    },
                },
            });

            if (!existing) {
                throw new AppError(
                    "No inventory record exists for this variant at the selected location.",
                    404
                );
            }

            if (existing.quantity - input.quantity < existing.reservedQuantity) {
                throw new AppError(
                    "Insufficient unreserved stock available for this adjustment.",
                    409,
                    true,
                    {
                        currentQuantity: existing.quantity,
                        reservedQuantity: existing.reservedQuantity,
                        availableQuantity:
                            existing.quantity - existing.reservedQuantity,
                    }
                );
            }

            inventory = await tx.inventory.update({
                where: {
                    inventoryId: existing.inventoryId,
                },
                data: {
                    quantity: {
                        decrement: input.quantity,
                    },
                },
                include: {
                    location: {
                        select: {
                            locationId: true,
                            name: true,
                        },
                    },
                    variant: {
                        select: {
                            variantId: true,
                            sku: true,
                        },
                    },
                },
            });
        }

        const movement = await tx.inventoryMovement.create({
            data: {
                variantId: input.variantId,
                ...(input.direction === "INCREASE"
                    ? { toLocationId: input.locationId }
                    : { fromLocationId: input.locationId }),
                movementType: input.reason,
                quantity: input.quantity,
                referenceNumber: input.referenceNumber ?? null,
                note: input.note ?? null,
                performedBy,
                createdAt: now,
            },
        });

        return {
            inventory: {
                ...inventory,
                availableQuantity: Math.max(
                    0,
                    inventory.quantity - inventory.reservedQuantity
                ),
            },
            movement,
        };
    });
};

// Admin: List serialized devices (IMEI units).
export const getSerializedDevices = async (
    query: SerializedDeviceListQuery
) => {
    const {
        page,
        limit,
        locationId,
        productId,
        variantId,
        status,
        search,
    } = query;

    const where: Prisma.SerializedDeviceWhereInput = {
        ...(locationId !== undefined ? { locationId } : {}),
        ...(variantId !== undefined ? { variantId } : {}),
        ...(status !== undefined ? { status } : {}),
        ...(productId !== undefined
            ? {
                variant: {
                    is: { productId },
                },
            }
            : {}),
        ...(search
            ? {
                OR: [
                    { imei1: { contains: search } },
                    { imei2: { contains: search } },
                    { serialNumber: { contains: search } },
                ],
            }
            : {}),
    };

    const [devices, total] = await prisma.$transaction([
        prisma.serializedDevice.findMany({
            where,
            skip: (page - 1) * limit,
            take: limit,
            orderBy: {
                deviceId: "desc",
            },
            include: {
                location: {
                    select: {
                        locationId: true,
                        name: true,
                    },
                },
                variant: {
                    select: {
                        variantId: true,
                        sku: true,
                        product: {
                            select: {
                                productId: true,
                                name: true,
                            },
                        },
                    },
                },
            },
        }),
        prisma.serializedDevice.count({ where }),
    ]);

    return {
        devices,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    };
};

// Admin: Receive serialized IMEI devices atomically and sync Inventory + InventoryMovements.
export const receiveSerializedDevices = async (
    input: ReceiveSerializedDevicesInput,
    performedBy: bigint
) => {
    try {
        return await prisma.$transaction(async (tx) => {
            await validateVariantAndLocation(
                tx,
                input.variantId,
                input.locationId,
                "IMEI"
            );

            const now = new Date();
            const createdDevices = [];

            for (const item of input.devices) {
                const device = await tx.serializedDevice.create({
                    data: {
                        variantId: input.variantId,
                        locationId: input.locationId,
                        imei1: item.imei1,
                        imei2: item.imei2 ?? null,
                        serialNumber: item.serialNumber ?? null,
                        status: "AVAILABLE",
                        receivedAt: now,
                        createdAt: now,
                    },
                });

                await tx.inventoryMovement.create({
                    data: {
                        variantId: input.variantId,
                        deviceId: device.deviceId,
                        toLocationId: input.locationId,
                        movementType: "STOCK_RECEIVED",
                        quantity: 1,
                        referenceNumber: input.referenceNumber ?? null,
                        note: input.note ?? null,
                        performedBy,
                        createdAt: now,
                    },
                });

                createdDevices.push(device);
            }

            const inventory = await tx.inventory.upsert({
                where: {
                    variantId_locationId: {
                        variantId: input.variantId,
                        locationId: input.locationId,
                    },
                },
                create: {
                    variantId: input.variantId,
                    locationId: input.locationId,
                    quantity: createdDevices.length,
                    reservedQuantity: 0,
                },
                update: {
                    quantity: {
                        increment: createdDevices.length,
                    },
                },
            });

            return {
                devices: createdDevices,
                inventory: {
                    ...inventory,
                    availableQuantity: Math.max(
                        0,
                        inventory.quantity - inventory.reservedQuantity
                    ),
                },
            };
        });
    } catch (error) {
        if (error instanceof AppError) {
            throw error;
        }

        const prismaError = error as { code?: string };

        if (prismaError.code === "P2002") {
            throw new AppError(
                "One or more IMEI or serial numbers already exist.",
                409
            );
        }

        throw error;
    }
};

// Admin: Mark an AVAILABLE serialized device DAMAGED or restore a DAMAGED device to AVAILABLE.
export const updateSerializedDeviceStatus = async (
    deviceId: bigint,
    input: UpdateSerializedDeviceStatusInput,
    performedBy: bigint
) => {
    return prisma.$transaction(async (tx) => {
        const device = await tx.serializedDevice.findUnique({
            where: { deviceId },
            include: {
                variant: {
                    select: {
                        variantId: true,
                        product: {
                            select: {
                                status: true,
                            },
                        },
                    },
                },
            },
        });

        if (!device) {
            throw new AppError("Serialized device not found.", 404);
        }

        if (device.variant.product.status === "ARCHIVED") {
            throw new AppError(
                "Serialized devices for an archived product cannot be modified.",
                409
            );
        }

        if (device.status === input.status) {
            throw new AppError(
                `Serialized device is already ${input.status}.`,
                409
            );
        }

        const isAllowedTransition =
            (device.status === "AVAILABLE" && input.status === "DAMAGED") ||
            (device.status === "DAMAGED" && input.status === "AVAILABLE");

        if (!isAllowedTransition) {
            throw new AppError(
                `Cannot change device status from ${device.status} to ${input.status}.`,
                409
            );
        }

        const now = new Date();

        if (input.status === "DAMAGED") {
            const inventory = await tx.inventory.findUnique({
                where: {
                    variantId_locationId: {
                        variantId: device.variantId,
                        locationId: device.locationId,
                    },
                },
            });

            if (
                !inventory ||
                inventory.quantity - 1 < inventory.reservedQuantity
            ) {
                throw new AppError(
                    "Insufficient unreserved stock to mark this device as damaged.",
                    409
                );
            }

            await tx.inventory.update({
                where: {
                    inventoryId: inventory.inventoryId,
                },
                data: {
                    quantity: {
                        decrement: 1,
                    },
                },
            });

            await tx.inventoryMovement.create({
                data: {
                    variantId: device.variantId,
                    deviceId: device.deviceId,
                    fromLocationId: device.locationId,
                    movementType: "DAMAGED",
                    quantity: 1,
                    referenceNumber: input.referenceNumber ?? null,
                    note: input.note ?? null,
                    performedBy,
                    createdAt: now,
                },
            });
        } else {
            await tx.inventory.upsert({
                where: {
                    variantId_locationId: {
                        variantId: device.variantId,
                        locationId: device.locationId,
                    },
                },
                create: {
                    variantId: device.variantId,
                    locationId: device.locationId,
                    quantity: 1,
                    reservedQuantity: 0,
                },
                update: {
                    quantity: {
                        increment: 1,
                    },
                },
            });

            await tx.inventoryMovement.create({
                data: {
                    variantId: device.variantId,
                    deviceId: device.deviceId,
                    toLocationId: device.locationId,
                    movementType: "STOCK_ADJUSTMENT",
                    quantity: 1,
                    referenceNumber: input.referenceNumber ?? null,
                    note: input.note ?? null,
                    performedBy,
                    createdAt: now,
                },
            });
        }

        return tx.serializedDevice.update({
            where: { deviceId },
            data: {
                status: input.status,
            },
        });
    });
};

// Admin: List inventory audit movements.
export const getInventoryMovements = async (
    query: InventoryMovementListQuery
) => {
    const {
        page,
        limit,
        variantId,
        locationId,
        deviceId,
        movementType,
    } = query;

    const where: Prisma.InventoryMovementWhereInput = {
        ...(variantId !== undefined ? { variantId } : {}),
        ...(deviceId !== undefined ? { deviceId } : {}),
        ...(movementType !== undefined ? { movementType } : {}),
        ...(locationId !== undefined
            ? {
                OR: [
                    { fromLocationId: locationId },
                    { toLocationId: locationId },
                ],
            }
            : {}),
    };

    const [movements, total] = await prisma.$transaction([
        prisma.inventoryMovement.findMany({
            where,
            skip: (page - 1) * limit,
            take: limit,
            orderBy: {
                movementId: "desc",
            },
            include: {
                variant: {
                    select: {
                        variantId: true,
                        sku: true,
                        product: {
                            select: {
                                productId: true,
                                name: true,
                            },
                        },
                    },
                },
                device: {
                    select: {
                        deviceId: true,
                        imei1: true,
                        status: true,
                    },
                },
                fromLocation: {
                    select: {
                        locationId: true,
                        name: true,
                    },
                },
                toLocation: {
                    select: {
                        locationId: true,
                        name: true,
                    },
                },
                performer: {
                    select: {
                        userId: true,
                        firstName: true,
                        lastName: true,
                    },
                },
            },
        }),
        prisma.inventoryMovement.count({ where }),
    ]);

    return {
        movements,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    };
};
