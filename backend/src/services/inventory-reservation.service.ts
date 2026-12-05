import type { Prisma } from "../../generated/prisma/client.js";
import AppError from "../utils/app-error.js";

// Release an ACTIVE or COMMITTED inventory reservation back to available stock.
export const releaseOrderReservationInTx = async (
    tx: Prisma.TransactionClient,
    orderId: bigint,
    performedBy: bigint | null,
    note: string
): Promise<void> => {
    const reservation = await tx.inventoryReservation.findUnique({
        where: { orderId },
        include: {
            items: {
                include: {
                    devices: true,
                },
            },
        },
    });

    if (!reservation) {
        return;
    }

    if (
        reservation.status === "RELEASED" ||
        reservation.status === "EXPIRED"
    ) {
        return;
    }

    if (reservation.status === "FULFILLED") {
        throw new AppError(
            "Cannot release a reservation that has already been fulfilled.",
            409
        );
    }

    const now = new Date();

    for (const item of reservation.items) {
        const inventory = await tx.inventory.findUnique({
            where: {
                variantId_locationId: {
                    variantId: item.variantId,
                    locationId: reservation.locationId,
                },
            },
        });

        if (inventory) {
            const decrementAmount = Math.min(
                inventory.reservedQuantity,
                item.quantity
            );

            if (decrementAmount > 0) {
                await tx.inventory.update({
                    where: { inventoryId: inventory.inventoryId },
                    data: {
                        reservedQuantity: {
                            decrement: decrementAmount,
                        },
                    },
                });
            }
        }

        if (item.devices.length > 0) {
            const deviceIds = item.devices.map((d) => d.deviceId);

            await tx.serializedDevice.updateMany({
                where: {
                    deviceId: { in: deviceIds },
                    status: "RESERVED",
                },
                data: {
                    status: "AVAILABLE",
                },
            });

            for (const reservedDevice of item.devices) {
                await tx.inventoryMovement.create({
                    data: {
                        variantId: item.variantId,
                        deviceId: reservedDevice.deviceId,
                        toLocationId: reservation.locationId,
                        orderId,
                        reservationId: reservation.reservationId,
                        movementType: "ORDER_RELEASED",
                        quantity: 1,
                        note,
                        performedBy,
                        createdAt: now,
                    },
                });
            }
        } else {
            await tx.inventoryMovement.create({
                data: {
                    variantId: item.variantId,
                    toLocationId: reservation.locationId,
                    orderId,
                    reservationId: reservation.reservationId,
                    movementType: "ORDER_RELEASED",
                    quantity: item.quantity,
                    note,
                    performedBy,
                    createdAt: now,
                },
            });
        }
    }

    await tx.inventoryReservation.update({
        where: { reservationId: reservation.reservationId },
        data: {
            status: "RELEASED",
            releasedAt: now,
        },
    });
};

// Fulfill an ACTIVE or COMMITTED reservation when stock leaves the store (SHIPPED/DELIVERED/COMPLETED).
export const fulfillOrderReservationInTx = async (
    tx: Prisma.TransactionClient,
    orderId: bigint,
    performedBy: bigint | null,
    note: string
): Promise<void> => {
    const reservation = await tx.inventoryReservation.findUnique({
        where: { orderId },
        include: {
            items: {
                include: {
                    devices: true,
                },
            },
        },
    });

    if (!reservation || reservation.status === "FULFILLED") {
        return;
    }

    if (
        reservation.status === "RELEASED" ||
        reservation.status === "EXPIRED"
    ) {
        throw new AppError(
            "Cannot fulfill an order whose inventory reservation was released or expired.",
            409
        );
    }

    const orderItems = await tx.orderItem.findMany({
        where: { orderId },
        select: {
            orderItemId: true,
            variantId: true,
        },
    });

    const orderItemByVariant = new Map<string, bigint>();
    for (const oi of orderItems) {
        if (oi.variantId !== null) {
            orderItemByVariant.set(oi.variantId.toString(), oi.orderItemId);
        }
    }

    const now = new Date();

    for (const item of reservation.items) {
        const inventory = await tx.inventory.findUnique({
            where: {
                variantId_locationId: {
                    variantId: item.variantId,
                    locationId: reservation.locationId,
                },
            },
        });

        if (
            !inventory ||
            inventory.quantity < item.quantity ||
            inventory.reservedQuantity < item.quantity
        ) {
            throw new AppError(
                "Inventory mismatch while fulfilling reservation.",
                409
            );
        }

        await tx.inventory.update({
            where: { inventoryId: inventory.inventoryId },
            data: {
                quantity: { decrement: item.quantity },
                reservedQuantity: { decrement: item.quantity },
            },
        });

        if (item.devices.length > 0) {
            const deviceIds = item.devices.map((d) => d.deviceId);

            await tx.serializedDevice.updateMany({
                where: {
                    deviceId: { in: deviceIds },
                    status: "RESERVED",
                },
                data: {
                    status: "SOLD",
                    soldAt: now,
                },
            });

            const orderItemId = orderItemByVariant.get(
                item.variantId.toString()
            );

            for (const reservedDevice of item.devices) {
                if (orderItemId !== undefined) {
                    await tx.orderItemDevice.create({
                        data: {
                            orderItemId,
                            deviceId: reservedDevice.deviceId,
                            variantId: item.variantId,
                            assignedAt: now,
                        },
                    });
                }

                await tx.inventoryMovement.create({
                    data: {
                        variantId: item.variantId,
                        deviceId: reservedDevice.deviceId,
                        fromLocationId: reservation.locationId,
                        orderId,
                        reservationId: reservation.reservationId,
                        movementType: "ORDER_SOLD",
                        quantity: 1,
                        note,
                        performedBy,
                        createdAt: now,
                    },
                });
            }
        } else {
            await tx.inventoryMovement.create({
                data: {
                    variantId: item.variantId,
                    fromLocationId: reservation.locationId,
                    orderId,
                    reservationId: reservation.reservationId,
                    movementType: "ORDER_SOLD",
                    quantity: item.quantity,
                    note,
                    performedBy,
                    createdAt: now,
                },
            });
        }
    }

    await tx.inventoryReservation.update({
        where: { reservationId: reservation.reservationId },
        data: {
            status: "FULFILLED",
        },
    });
};
