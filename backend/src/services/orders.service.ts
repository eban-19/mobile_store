import type { OrderStatus, Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../config/prisma.js";
import AppError from "../utils/app-error.js";
import {
    fulfillOrderReservationInTx,
    releaseOrderReservationInTx,
} from "./inventory-reservation.service.js";
import type {
    CustomerOrderListQuery,
    CancelOrderInput,
    AdminOrderListQuery,
    AdminUpdateOrderStatusInput,
    AdminMarkCashPaymentInput,
} from "../validators/orders.validator.js";

const ALLOWED_STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
    PENDING: ["CONFIRMED", "CANCELLED"],
    CONFIRMED: ["PROCESSING", "READY_FOR_PICKUP", "SHIPPED", "CANCELLED"],
    PROCESSING: ["READY_FOR_PICKUP", "SHIPPED", "CANCELLED"],
    READY_FOR_PICKUP: ["DELIVERED", "COMPLETED", "CANCELLED"],
    SHIPPED: ["DELIVERED", "COMPLETED"],
    DELIVERED: ["COMPLETED"],
    COMPLETED: [],
    CANCELLED: [],
    PARTIALLY_RETURNED: [],
    RETURNED: [],
};

// Customer: List own orders.
export const getCustomerOrders = async (
    userId: bigint,
    query: CustomerOrderListQuery
) => {
    const { page, limit, orderStatus } = query;

    const where: Prisma.OrderWhereInput = {
        userId,
        ...(orderStatus !== undefined ? { orderStatus } : {}),
    };

    const [orders, total] = await prisma.$transaction([
        prisma.order.findMany({
            where,
            skip: (page - 1) * limit,
            take: limit,
            orderBy: {
                placedAt: "desc",
            },
            include: {
                items: true,
                fulfillment: {
                    include: {
                        location: {
                            select: {
                                locationId: true,
                                name: true,
                            },
                        },
                    },
                },
                payments: {
                    orderBy: { createdAt: "desc" },
                    take: 1,
                },
            },
        }),
        prisma.order.count({ where }),
    ]);

    return {
        orders,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    };
};

// Customer: Get single order detail by orderNumber.
export const getCustomerOrderByNumber = async (
    userId: bigint,
    orderNumber: string
) => {
    const order = await prisma.order.findFirst({
        where: {
            userId,
            orderNumber,
        },
        include: {
            items: {
                include: {
                    devices: {
                        include: {
                            device: {
                                select: {
                                    deviceId: true,
                                    imei1: true,
                                    serialNumber: true,
                                },
                            },
                        },
                    },
                },
            },
            address: true,
            fulfillment: {
                include: {
                    location: {
                        select: {
                            locationId: true,
                            name: true,
                            address: true,
                            phone: true,
                        },
                    },
                },
            },
            payments: {
                orderBy: { createdAt: "desc" },
            },
            statusHistory: {
                orderBy: { createdAt: "asc" },
            },
        },
    });

    if (!order) {
        throw new AppError("Order not found.", 404);
    }

    return order;
};

// Customer: Cancel own PENDING order before payment/processing.
export const cancelCustomerOrder = async (
    userId: bigint,
    orderNumber: string,
    input: CancelOrderInput
) => {
    return prisma.$transaction(async (tx) => {
        const order = await tx.order.findFirst({
            where: {
                userId,
                orderNumber,
            },
        });

        if (!order) {
            throw new AppError("Order not found.", 404);
        }

        if (order.orderStatus !== "PENDING") {
            throw new AppError(
                `Orders in ${order.orderStatus} status cannot be cancelled by the customer.`,
                409
            );
        }

        if (order.paymentStatus === "PAID") {
            throw new AppError(
                "Paid orders cannot be cancelled directly. Please contact support.",
                409
            );
        }

        const now = new Date();
        const reason = input.reason ?? "Cancelled by customer.";

        await releaseOrderReservationInTx(
            tx,
            order.orderId,
            userId,
            reason
        );

        await tx.payment.updateMany({
            where: {
                orderId: order.orderId,
                paymentStatus: "PENDING",
            },
            data: {
                paymentStatus: "CANCELLED",
            },
        });

        const updated = await tx.order.update({
            where: { orderId: order.orderId },
            data: {
                orderStatus: "CANCELLED",
                cancelledAt: now,
                cancellationReason: reason,
                cancelledBy: userId,
            },
        });

        await tx.orderStatusHistory.create({
            data: {
                orderId: order.orderId,
                oldStatus: order.orderStatus,
                newStatus: "CANCELLED",
                changedBy: userId,
                note: reason,
                createdAt: now,
            },
        });

        return updated;
    });
};

// Admin: List all orders with filters.
export const getAdminOrders = async (query: AdminOrderListQuery) => {
    const {
        page,
        limit,
        orderStatus,
        paymentStatus,
        fulfillmentType,
        search,
    } = query;

    const where: Prisma.OrderWhereInput = {
        ...(orderStatus !== undefined ? { orderStatus } : {}),
        ...(paymentStatus !== undefined ? { paymentStatus } : {}),
        ...(fulfillmentType !== undefined
            ? {
                fulfillment: {
                    is: { fulfillmentType },
                },
            }
            : {}),
        ...(search
            ? {
                OR: [
                    { orderNumber: { contains: search } },
                    { customerName: { contains: search } },
                    { customerPhone: { contains: search } },
                    { customerEmail: { contains: search } },
                ],
            }
            : {}),
    };

    const [orders, total] = await prisma.$transaction([
        prisma.order.findMany({
            where,
            skip: (page - 1) * limit,
            take: limit,
            orderBy: {
                placedAt: "desc",
            },
            include: {
                user: {
                    select: {
                        userId: true,
                        firstName: true,
                        lastName: true,
                        phone: true,
                    },
                },
                fulfillment: {
                    include: {
                        location: {
                            select: {
                                locationId: true,
                                name: true,
                            },
                        },
                    },
                },
                payments: {
                    orderBy: { createdAt: "desc" },
                    take: 1,
                },
                _count: {
                    select: { items: true },
                },
            },
        }),
        prisma.order.count({ where }),
    ]);

    return {
        orders,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    };
};

// Admin: Get full details of a single order.
export const getAdminOrderById = async (orderId: bigint) => {
    const order = await prisma.order.findUnique({
        where: { orderId },
        include: {
            user: {
                select: {
                    userId: true,
                    firstName: true,
                    lastName: true,
                    email: true,
                    phone: true,
                },
            },
            items: {
                include: {
                    devices: {
                        include: {
                            device: {
                                select: {
                                    deviceId: true,
                                    imei1: true,
                                    imei2: true,
                                    serialNumber: true,
                                    status: true,
                                },
                            },
                        },
                    },
                },
            },
            address: true,
            fulfillment: {
                include: {
                    location: {
                        select: {
                            locationId: true,
                            name: true,
                            address: true,
                            phone: true,
                        },
                    },
                },
            },
            payments: {
                include: {
                    events: {
                        orderBy: { receivedAt: "desc" },
                    },
                },
                orderBy: { createdAt: "desc" },
            },
            reservation: {
                include: {
                    items: {
                        include: {
                            devices: true,
                        },
                    },
                },
            },
            statusHistory: {
                include: {
                    changedByUser: {
                        select: {
                            userId: true,
                            firstName: true,
                            lastName: true,
                        },
                    },
                },
                orderBy: { createdAt: "asc" },
            },
        },
    });

    if (!order) {
        throw new AppError("Order not found.", 404);
    }

    return order;
};

// Admin: Transition order status and manage reservation/inventory fulfillment.
export const updateAdminOrderStatus = async (
    orderId: bigint,
    input: AdminUpdateOrderStatusInput,
    adminUserId: bigint
) => {
    return prisma.$transaction(async (tx) => {
        const order = await tx.order.findUnique({
            where: { orderId },
            include: {
                fulfillment: true,
            },
        });

        if (!order) {
            throw new AppError("Order not found.", 404);
        }

        const allowedNext = ALLOWED_STATUS_TRANSITIONS[order.orderStatus];

        if (!allowedNext.includes(input.orderStatus)) {
            throw new AppError(
                `Cannot transition order from ${order.orderStatus} to ${input.orderStatus}.`,
                409
            );
        }

        const now = new Date();

        if (input.orderStatus === "CANCELLED") {
            const reason = input.note ?? "Cancelled by administrator.";

            await releaseOrderReservationInTx(
                tx,
                order.orderId,
                adminUserId,
                reason
            );

            await tx.payment.updateMany({
                where: {
                    orderId: order.orderId,
                    paymentStatus: "PENDING",
                },
                data: {
                    paymentStatus: "CANCELLED",
                },
            });

            await tx.order.update({
                where: { orderId: order.orderId },
                data: {
                    orderStatus: "CANCELLED",
                    cancelledAt: now,
                    cancellationReason: reason,
                    cancelledBy: adminUserId,
                },
            });
        } else {
            const shouldFulfillStock =
                input.orderStatus === "SHIPPED" ||
                input.orderStatus === "DELIVERED" ||
                input.orderStatus === "COMPLETED";

            if (shouldFulfillStock) {
                await fulfillOrderReservationInTx(
                    tx,
                    order.orderId,
                    adminUserId,
                    `Fulfilled on status ${input.orderStatus} for order ${order.orderNumber}`
                );
            }

            if (order.fulfillment) {
                const isDeliveredOrCollected =
                    input.orderStatus === "DELIVERED" ||
                    input.orderStatus === "COMPLETED";

                await tx.orderFulfillment.update({
                    where: { fulfillmentId: order.fulfillment.fulfillmentId },
                    data: {
                        ...(input.deliveryProvider !== undefined
                            ? { deliveryProvider: input.deliveryProvider }
                            : {}),
                        ...(input.trackingNumber !== undefined
                            ? { trackingNumber: input.trackingNumber }
                            : {}),
                        ...(input.orderStatus === "SHIPPED" &&
                        !order.fulfillment.shippedAt
                            ? { shippedAt: now }
                            : {}),
                        ...(isDeliveredOrCollected &&
                        !order.fulfillment.deliveredOrCollectedAt
                            ? { deliveredOrCollectedAt: now }
                            : {}),
                    },
                });
            }

            await tx.order.update({
                where: { orderId: order.orderId },
                data: {
                    orderStatus: input.orderStatus,
                },
            });
        }

        await tx.orderStatusHistory.create({
            data: {
                orderId: order.orderId,
                oldStatus: order.orderStatus,
                newStatus: input.orderStatus,
                changedBy: adminUserId,
                note: input.note ?? null,
                createdAt: now,
            },
        });

        return getAdminOrderByIdInTx(tx, order.orderId);
    });
};

const getAdminOrderByIdInTx = async (
    tx: Prisma.TransactionClient,
    orderId: bigint
) => {
    return tx.order.findUnique({
        where: { orderId },
        include: {
            items: true,
            address: true,
            fulfillment: true,
            payments: true,
            statusHistory: {
                orderBy: { createdAt: "asc" },
            },
        },
    });
};

// Admin: Mark a CASH_ON_DELIVERY or CASH_AT_PICKUP payment as PAID.
export const markAdminCashPaymentPaid = async (
    orderId: bigint,
    input: AdminMarkCashPaymentInput,
    adminUserId: bigint
) => {
    return prisma.$transaction(async (tx) => {
        const order = await tx.order.findUnique({
            where: { orderId },
            include: {
                payments: {
                    orderBy: { createdAt: "desc" },
                    take: 1,
                },
            },
        });

        if (!order) {
            throw new AppError("Order not found.", 404);
        }

        if (order.orderStatus === "CANCELLED") {
            throw new AppError(
                "Cannot mark payment as paid for a cancelled order.",
                409
            );
        }

        const latestPayment = order.payments[0];

        if (!latestPayment) {
            throw new AppError("No payment record found for this order.", 404);
        }

        if (
            latestPayment.paymentMethod !== "CASH_ON_DELIVERY" &&
            latestPayment.paymentMethod !== "CASH_AT_PICKUP"
        ) {
            throw new AppError(
                "Only cash payments can be manually marked as paid.",
                400
            );
        }

        if (latestPayment.paymentStatus === "SUCCESS") {
            throw new AppError("Payment is already marked as paid.", 409);
        }

        const now = new Date();

        await tx.payment.update({
            where: { paymentId: latestPayment.paymentId },
            data: {
                paymentStatus: "SUCCESS",
                paidAt: now,
            },
        });

        await tx.paymentEvent.create({
            data: {
                paymentId: latestPayment.paymentId,
                eventType: "cash.collected",
                payload: {
                    recordedBy: adminUserId.toString(),
                    note: input.note ?? null,
                },
                processingStatus: "PROCESSED",
                receivedAt: now,
                processedAt: now,
            },
        });

        await tx.inventoryReservation.updateMany({
            where: {
                orderId: order.orderId,
                status: "ACTIVE",
            },
            data: {
                status: "COMMITTED",
            },
        });

        return tx.order.update({
            where: { orderId: order.orderId },
            data: {
                paymentStatus: "PAID",
            },
            include: {
                payments: true,
            },
        });
    });
};
