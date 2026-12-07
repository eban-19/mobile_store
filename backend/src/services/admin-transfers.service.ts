import crypto from "node:crypto";
import { prisma } from "../config/prisma.js";
import AppError from "../utils/app-error.js";
import type {
    AdminTransferListQuery,
    CreateStockTransferInput,
} from "../validators/admin-transfer.validator.js";

const generateTransferNumber = (): string => {
    const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const randomPart = crypto.randomBytes(3).toString("hex").toUpperCase();
    return `TRF-${datePart}-${randomPart}`;
};

const transferInclude = {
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
    requester: {
        select: {
            userId: true,
            firstName: true,
            lastName: true,
        },
    },
    approver: {
        select: {
            userId: true,
            firstName: true,
            lastName: true,
        },
    },
    items: {
        include: {
            variant: {
                select: {
                    variantId: true,
                    sku: true,
                    product: {
                        select: {
                            productId: true,
                            name: true,
                            inventoryTrackingType: true,
                        },
                    },
                },
            },
            devices: {
                include: {
                    device: {
                        select: {
                            deviceId: true,
                            imei1: true,
                            serialNumber: true,
                            status: true,
                        },
                    },
                },
            },
        },
    },
} as const;

export const listStockTransfers = async (query: AdminTransferListQuery) => {
    const { page, limit, status } = query;
    const where = status ? { status } : {};

    const [transfers, total] = await prisma.$transaction([
        prisma.stockTransfer.findMany({
            where,
            skip: (page - 1) * limit,
            take: limit,
            orderBy: { createdAt: "desc" },
            include: transferInclude,
        }),
        prisma.stockTransfer.count({ where }),
    ]);

    return {
        transfers,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    };
};

export const createStockTransfer = async (
    adminUserId: bigint,
    input: CreateStockTransferInput
) => {
    return prisma.$transaction(async (tx) => {
        const now = new Date();

        const [fromLoc, toLoc] = await Promise.all([
            tx.storeLocation.findUnique({
                where: { locationId: input.fromLocationId },
            }),
            tx.storeLocation.findUnique({
                where: { locationId: input.toLocationId },
            }),
        ]);

        if (!fromLoc || !fromLoc.isActive) {
            throw new AppError(
                "Source branch not found or inactive.",
                400
            );
        }

        if (!toLoc || !toLoc.isActive) {
            throw new AppError(
                "Destination branch not found or inactive.",
                400
            );
        }

        const seenVariantIds = new Set<bigint>();
        const preparedItems: Array<{
            variantId: bigint;
            quantity: number;
            deviceIds: bigint[];
        }> = [];

        for (const item of input.items) {
            if (seenVariantIds.has(item.variantId)) {
                throw new AppError(
                    "Duplicate variant in transfer request.",
                    400
                );
            }
            seenVariantIds.add(item.variantId);

            const variant = await tx.productVariant.findUnique({
                where: { variantId: item.variantId },
                include: {
                    product: {
                        select: {
                            name: true,
                            inventoryTrackingType: true,
                        },
                    },
                },
            });

            if (!variant) {
                throw new AppError("Product variant not found.", 404);
            }

            const trackingType = variant.product.inventoryTrackingType;
            const uniqueDeviceIds = Array.from(new Set(item.deviceIds ?? []));
            const qty =
                trackingType === "IMEI"
                    ? uniqueDeviceIds.length
                    : (item.quantity ?? 0);

            if (trackingType === "IMEI" && uniqueDeviceIds.length === 0) {
                throw new AppError(
                    `Select at least one IMEI device to transfer for SKU "${variant.sku}".`,
                    400
                );
            }

            if (qty < 1) {
                throw new AppError(
                    `Transfer quantity must be at least 1 for SKU "${variant.sku}".`,
                    400
                );
            }

            const inventory = await tx.inventory.findUnique({
                where: {
                    variantId_locationId: {
                        variantId: item.variantId,
                        locationId: input.fromLocationId,
                    },
                },
            });

            const available = inventory
                ? inventory.quantity - inventory.reservedQuantity
                : 0;

            if (available < qty) {
                throw new AppError(
                    `Insufficient available stock at "${fromLoc.name}" for SKU "${variant.sku}". Available: ${available}.`,
                    409
                );
            }

            if (trackingType === "IMEI") {
                const devices = await tx.serializedDevice.findMany({
                    where: {
                        deviceId: { in: uniqueDeviceIds },
                        variantId: item.variantId,
                        locationId: input.fromLocationId,
                        status: "AVAILABLE",
                    },
                    select: { deviceId: true },
                });

                if (devices.length !== uniqueDeviceIds.length) {
                    throw new AppError(
                        `One or more selected IMEI devices are not AVAILABLE at "${fromLoc.name}".`,
                        409
                    );
                }
            }

            preparedItems.push({
                variantId: item.variantId,
                quantity: qty,
                deviceIds: trackingType === "IMEI" ? uniqueDeviceIds : [],
            });
        }

        const transfer = await tx.stockTransfer.create({
            data: {
                transferNumber: generateTransferNumber(),
                fromLocationId: input.fromLocationId,
                toLocationId: input.toLocationId,
                status: "REQUESTED",
                requestedBy: adminUserId,
                note: input.note ?? null,
                createdAt: now,
                items: {
                    create: preparedItems.map((item) => ({
                        variantId: item.variantId,
                        quantity: item.quantity,
                        ...(item.deviceIds.length > 0
                            ? {
                                  devices: {
                                      create: item.deviceIds.map((deviceId) => ({
                                          deviceId,
                                      })),
                                  },
                              }
                            : {}),
                    })),
                },
            },
            include: transferInclude,
        });

        return transfer;
    });
};

// Dispatch a REQUESTED or APPROVED transfer (moves stock out of source branch into IN_TRANSIT).
export const dispatchStockTransfer = async (
    transferId: bigint,
    adminUserId: bigint
) => {
    return prisma.$transaction(async (tx) => {
        const now = new Date();
        const transfer = await tx.stockTransfer.findUnique({
            where: { transferId },
            include: transferInclude,
        });

        if (!transfer) {
            throw new AppError("Stock transfer not found.", 404);
        }

        if (
            transfer.status !== "REQUESTED" &&
            transfer.status !== "APPROVED"
        ) {
            throw new AppError(
                `Cannot dispatch a transfer in status "${transfer.status}".`,
                409
            );
        }

        for (const item of transfer.items) {
            const inv = await tx.inventory.findUnique({
                where: {
                    variantId_locationId: {
                        variantId: item.variantId,
                        locationId: transfer.fromLocationId,
                    },
                },
            });

            const available = inv ? inv.quantity - inv.reservedQuantity : 0;
            if (!inv || available < item.quantity) {
                throw new AppError(
                    `Insufficient stock at "${transfer.fromLocation.name}" for SKU "${item.variant.sku}".`,
                    409
                );
            }

            await tx.inventory.update({
                where: { inventoryId: inv.inventoryId },
                data: {
                    quantity: { decrement: item.quantity },
                },
            });

            if (item.devices.length > 0) {
                const deviceIds = item.devices.map((d) => d.deviceId);
                const updatedDevices = await tx.serializedDevice.updateMany({
                    where: {
                        deviceId: { in: deviceIds },
                        locationId: transfer.fromLocationId,
                        status: "AVAILABLE",
                    },
                    data: {
                        status: "IN_TRANSIT",
                    },
                });

                if (updatedDevices.count !== deviceIds.length) {
                    throw new AppError(
                        `One or more IMEI devices for SKU "${item.variant.sku}" are no longer available at "${transfer.fromLocation.name}".`,
                        409
                    );
                }

                for (const d of item.devices) {
                    await tx.inventoryMovement.create({
                        data: {
                            variantId: item.variantId,
                            deviceId: d.deviceId,
                            fromLocationId: transfer.fromLocationId,
                            toLocationId: transfer.toLocationId,
                            transferId: transfer.transferId,
                            movementType: "TRANSFER_SENT",
                            quantity: 1,
                            referenceNumber: transfer.transferNumber,
                            note: `Dispatched to ${transfer.toLocation.name}`,
                            performedBy: adminUserId,
                            createdAt: now,
                        },
                    });
                }
            } else {
                await tx.inventoryMovement.create({
                    data: {
                        variantId: item.variantId,
                        fromLocationId: transfer.fromLocationId,
                        toLocationId: transfer.toLocationId,
                        transferId: transfer.transferId,
                        movementType: "TRANSFER_SENT",
                        quantity: item.quantity,
                        referenceNumber: transfer.transferNumber,
                        note: `Dispatched to ${transfer.toLocation.name}`,
                        performedBy: adminUserId,
                        createdAt: now,
                    },
                });
            }
        }

        return tx.stockTransfer.update({
            where: { transferId },
            data: {
                status: "IN_TRANSIT",
                approvedBy: adminUserId,
                dispatchedAt: now,
            },
            include: transferInclude,
        });
    });
};

// Receive an IN_TRANSIT transfer at destination branch.
export const receiveStockTransfer = async (
    transferId: bigint,
    adminUserId: bigint
) => {
    return prisma.$transaction(async (tx) => {
        const now = new Date();
        const transfer = await tx.stockTransfer.findUnique({
            where: { transferId },
            include: transferInclude,
        });

        if (!transfer) {
            throw new AppError("Stock transfer not found.", 404);
        }

        if (transfer.status !== "IN_TRANSIT") {
            throw new AppError(
                `Only IN_TRANSIT transfers can be received (current: ${transfer.status}).`,
                409
            );
        }

        for (const item of transfer.items) {
            await tx.inventory.upsert({
                where: {
                    variantId_locationId: {
                        variantId: item.variantId,
                        locationId: transfer.toLocationId,
                    },
                },
                create: {
                    variantId: item.variantId,
                    locationId: transfer.toLocationId,
                    quantity: item.quantity,
                    reservedQuantity: 0,
                },
                update: {
                    quantity: { increment: item.quantity },
                },
            });

            await tx.stockTransferItem.update({
                where: { transferItemId: item.transferItemId },
                data: { receivedQuantity: item.quantity },
            });

            if (item.devices.length > 0) {
                const deviceIds = item.devices.map((d) => d.deviceId);
                await tx.serializedDevice.updateMany({
                    where: {
                        deviceId: { in: deviceIds },
                        status: "IN_TRANSIT",
                    },
                    data: {
                        locationId: transfer.toLocationId,
                        status: "AVAILABLE",
                    },
                });

                for (const d of item.devices) {
                    await tx.inventoryMovement.create({
                        data: {
                            variantId: item.variantId,
                            deviceId: d.deviceId,
                            fromLocationId: transfer.fromLocationId,
                            toLocationId: transfer.toLocationId,
                            transferId: transfer.transferId,
                            movementType: "TRANSFER_RECEIVED",
                            quantity: 1,
                            referenceNumber: transfer.transferNumber,
                            note: `Received from ${transfer.fromLocation.name}`,
                            performedBy: adminUserId,
                            createdAt: now,
                        },
                    });
                }
            } else {
                await tx.inventoryMovement.create({
                    data: {
                        variantId: item.variantId,
                        fromLocationId: transfer.fromLocationId,
                        toLocationId: transfer.toLocationId,
                        transferId: transfer.transferId,
                        movementType: "TRANSFER_RECEIVED",
                        quantity: item.quantity,
                        referenceNumber: transfer.transferNumber,
                        note: `Received from ${transfer.fromLocation.name}`,
                        performedBy: adminUserId,
                        createdAt: now,
                    },
                });
            }
        }

        return tx.stockTransfer.update({
            where: { transferId },
            data: {
                status: "RECEIVED",
                receivedAt: now,
            },
            include: transferInclude,
        });
    });
};

// Cancel a transfer (restoring source branch stock if it was IN_TRANSIT).
export const cancelStockTransfer = async (
    transferId: bigint,
    adminUserId: bigint
) => {
    return prisma.$transaction(async (tx) => {
        const now = new Date();
        const transfer = await tx.stockTransfer.findUnique({
            where: { transferId },
            include: transferInclude,
        });

        if (!transfer) {
            throw new AppError("Stock transfer not found.", 404);
        }

        if (transfer.status === "RECEIVED" || transfer.status === "CANCELLED") {
            throw new AppError(
                `Cannot cancel a transfer in status "${transfer.status}".`,
                409
            );
        }

        if (transfer.status === "IN_TRANSIT") {
            for (const item of transfer.items) {
                await tx.inventory.upsert({
                    where: {
                        variantId_locationId: {
                            variantId: item.variantId,
                            locationId: transfer.fromLocationId,
                        },
                    },
                    create: {
                        variantId: item.variantId,
                        locationId: transfer.fromLocationId,
                        quantity: item.quantity,
                        reservedQuantity: 0,
                    },
                    update: {
                        quantity: { increment: item.quantity },
                    },
                });

                if (item.devices.length > 0) {
                    const deviceIds = item.devices.map((d) => d.deviceId);
                    await tx.serializedDevice.updateMany({
                        where: {
                            deviceId: { in: deviceIds },
                            status: "IN_TRANSIT",
                        },
                        data: {
                            status: "AVAILABLE",
                        },
                    });
                }

                await tx.inventoryMovement.create({
                    data: {
                        variantId: item.variantId,
                        fromLocationId: transfer.toLocationId,
                        toLocationId: transfer.fromLocationId,
                        transferId: transfer.transferId,
                        movementType: "STOCK_ADJUSTMENT",
                        quantity: item.quantity,
                        referenceNumber: transfer.transferNumber,
                        note: "Transfer cancelled; stock returned to source branch",
                        performedBy: adminUserId,
                        createdAt: now,
                    },
                });
            }
        }

        return tx.stockTransfer.update({
            where: { transferId },
            data: { status: "CANCELLED" },
            include: transferInclude,
        });
    });
};
