import crypto from "node:crypto";
import type { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../config/prisma.js";
import AppError from "../utils/app-error.js";
import type {
    AdminReturnListQuery,
    CreateReturnRequestInput,
    UpdateReturnStatusInput,
} from "../validators/return.validator.js";

const generateReturnNumber = (): string => {
    const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const randomPart = crypto.randomBytes(3).toString("hex").toUpperCase();
    return `RET-${datePart}-${randomPart}`;
};

const ALLOWED_RETURN_TRANSITIONS: Record<string, string[]> = {
    REQUESTED: ["APPROVED", "REJECTED"],
    APPROVED: ["RECEIVED", "REFUNDED", "CLOSED"],
    RECEIVED: ["REFUNDED", "CLOSED"],
    REFUNDED: ["CLOSED"],
    REJECTED: ["CLOSED"],
    CLOSED: [],
};

const returnInclude = {
    order: {
        select: {
            orderId: true,
            orderNumber: true,
            orderStatus: true,
            paymentStatus: true,
            totalAmount: true,
            customerName: true,
            customerPhone: true,
            fulfillment: {
                select: {
                    locationId: true,
                    fulfillmentType: true,
                    location: {
                        select: {
                            locationId: true,
                            name: true,
                        },
                    },
                },
            },
        },
    },
    user: {
        select: {
            userId: true,
            firstName: true,
            lastName: true,
            phone: true,
        },
    },
    reviewer: {
        select: {
            userId: true,
            firstName: true,
            lastName: true,
        },
    },
    items: {
        include: {
            orderItem: {
                select: {
                    orderItemId: true,
                    variantId: true,
                    productName: true,
                    sku: true,
                    quantity: true,
                    lineTotal: true,
                },
            },
            orderItemDevice: {
                include: {
                    device: {
                        select: {
                            deviceId: true,
                            imei1: true,
                            status: true,
                        },
                    },
                },
            },
        },
    },
} as const;

// Customer: List own return requests.
export const listCustomerReturns = async (userId: bigint) => {
    return prisma.returnRequest.findMany({
        where: { userId },
        orderBy: { requestedAt: "desc" },
        include: returnInclude,
    });
};

// Customer: Submit a return request for a DELIVERED / COMPLETED order.
export const createCustomerReturn = async (
    userId: bigint,
    input: CreateReturnRequestInput
) => {
    return prisma.$transaction(async (tx) => {
        const now = new Date();
        const order = await tx.order.findFirst({
            where: {
                orderNumber: input.orderNumber,
                userId,
            },
            include: {
                items: {
                    include: {
                        returnItems: {
                            where: {
                                returnRequest: {
                                    status: { not: "REJECTED" },
                                },
                            },
                            select: {
                                quantity: true,
                                orderItemDeviceId: true,
                            },
                        },
                    },
                },
            },
        });

        if (!order) {
            throw new AppError("Order not found.", 404);
        }

        if (
            order.orderStatus !== "DELIVERED" &&
            order.orderStatus !== "COMPLETED" &&
            order.orderStatus !== "PARTIALLY_RETURNED"
        ) {
            throw new AppError(
                "Returns can only be requested for DELIVERED or COMPLETED orders.",
                409
            );
        }

        const itemMap = new Map(order.items.map((i) => [i.orderItemId, i]));
        const seenItems = new Set<string>();
        const preparedItems: Array<{
            orderItemId: bigint;
            orderItemDeviceId: bigint | null;
            quantity: number;
            refundAmount: string;
        }> = [];

        for (const reqItem of input.items) {
            const key = `${reqItem.orderItemId}:${reqItem.orderItemDeviceId ?? ""}`;
            if (seenItems.has(key)) {
                throw new AppError("Duplicate item in return request.", 400);
            }
            seenItems.add(key);

            const orderItem = itemMap.get(reqItem.orderItemId);
            if (!orderItem) {
                throw new AppError(
                    "One or more selected items do not belong to this order.",
                    400
                );
            }

            const alreadyReturnedQty = orderItem.returnItems.reduce(
                (sum, r) => sum + r.quantity,
                0
            );
            const remainingQty = orderItem.quantity - alreadyReturnedQty;

            if (reqItem.quantity > remainingQty) {
                throw new AppError(
                    `Requested return quantity exceeds remaining returnable quantity (${remainingQty}) for "${orderItem.productName}".`,
                    409
                );
            }

            const perUnitCents = Math.round(
                (Number(orderItem.lineTotal) / Math.max(1, orderItem.quantity)) *
                    100
            );
            const refundCents = perUnitCents * reqItem.quantity;

            preparedItems.push({
                orderItemId: orderItem.orderItemId,
                orderItemDeviceId: reqItem.orderItemDeviceId ?? null,
                quantity: reqItem.quantity,
                refundAmount: (refundCents / 100).toFixed(2),
            });
        }

        return tx.returnRequest.create({
            data: {
                orderId: order.orderId,
                userId,
                returnNumber: generateReturnNumber(),
                reason: input.reason,
                description: input.description ?? null,
                status: "REQUESTED",
                requestedAt: now,
                items: {
                    create: preparedItems,
                },
            },
            include: returnInclude,
        });
    });
};

// Admin: List all return requests with moderation status counts.
export const listAdminReturns = async (query: AdminReturnListQuery) => {
    const { page, limit, status, search } = query;

    const where: Prisma.ReturnRequestWhereInput = {
        ...(status ? { status } : {}),
        ...(search
            ? {
                  OR: [
                      { returnNumber: { contains: search } },
                      { reason: { contains: search } },
                      {
                          order: {
                              is: { orderNumber: { contains: search } },
                          },
                      },
                      {
                          order: {
                              is: { customerName: { contains: search } },
                          },
                      },
                  ],
              }
            : {}),
    };

    const [returns, total, requestedCount, approvedCount, receivedCount, refundedCount] =
        await prisma.$transaction([
            prisma.returnRequest.findMany({
                where,
                skip: (page - 1) * limit,
                take: limit,
                orderBy: { requestedAt: "desc" },
                include: returnInclude,
            }),
            prisma.returnRequest.count({ where }),
            prisma.returnRequest.count({ where: { status: "REQUESTED" } }),
            prisma.returnRequest.count({ where: { status: "APPROVED" } }),
            prisma.returnRequest.count({ where: { status: "RECEIVED" } }),
            prisma.returnRequest.count({ where: { status: "REFUNDED" } }),
        ]);

    return {
        returns,
        counts: {
            requested: requestedCount,
            approved: approvedCount,
            received: receivedCount,
            refunded: refundedCount,
            total: await prisma.returnRequest.count(),
        },
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    };
};

// Admin: Progress return status (approve, reject, receive inventory, issue refund, or close).
export const updateAdminReturnStatus = async (
    returnId: bigint,
    adminUserId: bigint,
    input: UpdateReturnStatusInput
) => {
    return prisma.$transaction(async (tx) => {
        const now = new Date();
        const existing = await tx.returnRequest.findUnique({
            where: { returnId },
            include: {
                ...returnInclude,
                order: {
                    include: {
                        fulfillment: true,
                        items: {
                            include: {
                                devices: true,
                            },
                        },
                        payments: {
                            orderBy: { createdAt: "desc" },
                        },
                    },
                },
            },
        });

        if (!existing) {
            throw new AppError("Return request not found.", 404);
        }

        const allowed = ALLOWED_RETURN_TRANSITIONS[existing.status] ?? [];
        if (!allowed.includes(input.status)) {
            throw new AppError(
                `Cannot transition return from ${existing.status} to ${input.status}.`,
                409
            );
        }

        if (
            (input.condition !== undefined ||
                input.inspectionNote !== undefined) &&
            existing.items.length > 0
        ) {
            await tx.returnItem.updateMany({
                where: { returnId },
                data: {
                    ...(input.condition !== undefined
                        ? { condition: input.condition }
                        : {}),
                    ...(input.inspectionNote !== undefined
                        ? { inspectionNote: input.inspectionNote }
                        : {}),
                },
            });
        }

        // Restock returned items at fulfillment branch when marked RECEIVED.
        if (input.status === "RECEIVED" && input.restockItems !== false) {
            const locationId = existing.order.fulfillment?.locationId;
            if (locationId) {
                for (const item of existing.items) {
                    const variantId = item.orderItem.variantId;
                    if (!variantId) continue;

                    await tx.inventory.upsert({
                        where: {
                            variantId_locationId: {
                                variantId,
                                locationId,
                            },
                        },
                        create: {
                            variantId,
                            locationId,
                            quantity: item.quantity,
                            reservedQuantity: 0,
                        },
                        update: {
                            quantity: { increment: item.quantity },
                        },
                    });

                    if (item.orderItemDevice?.deviceId) {
                        await tx.serializedDevice.update({
                            where: { deviceId: item.orderItemDevice.deviceId },
                            data: {
                                status: "RETURNED",
                                locationId,
                            },
                        });
                    }

                    await tx.inventoryMovement.create({
                        data: {
                            variantId,
                            deviceId: item.orderItemDevice?.deviceId ?? null,
                            toLocationId: locationId,
                            orderId: existing.orderId,
                            movementType: "RETURN_RECEIVED",
                            quantity: item.quantity,
                            referenceNumber: existing.returnNumber,
                            note:
                                input.inspectionNote ??
                                `Returned under ${existing.returnNumber}`,
                            performedBy: adminUserId,
                            createdAt: now,
                        },
                    });
                }
            }
        }

        // Record refund on Payment and update Order status when marked REFUNDED.
        if (input.status === "REFUNDED") {
            const totalRefundCents = existing.items.reduce(
                (sum, item) =>
                    sum + Math.round(Number(item.refundAmount ?? 0) * 100),
                0
            );
            const orderTotalCents = Math.round(
                Number(existing.order.totalAmount) * 100
            );

            const isFullRefund =
                totalRefundCents > 0 && totalRefundCents >= orderTotalCents;

            const latestSuccessPayment = existing.order.payments.find(
                (p) =>
                    p.paymentStatus === "SUCCESS" ||
                    p.paymentStatus === "PARTIALLY_REFUNDED"
            );

            if (latestSuccessPayment) {
                const prevRefundedCents = Math.round(
                    Number(latestSuccessPayment.refundedAmount) * 100
                );
                const nextRefundedCents = prevRefundedCents + totalRefundCents;
                const paymentTotalCents = Math.round(
                    Number(latestSuccessPayment.amount) * 100
                );
                const fullPayRefund = nextRefundedCents >= paymentTotalCents;

                await tx.payment.update({
                    where: { paymentId: latestSuccessPayment.paymentId },
                    data: {
                        refundedAmount: (nextRefundedCents / 100).toFixed(2),
                        paymentStatus: fullPayRefund
                            ? "REFUNDED"
                            : "PARTIALLY_REFUNDED",
                    },
                });
            }

            await tx.order.update({
                where: { orderId: existing.orderId },
                data: {
                    paymentStatus: isFullRefund
                        ? "REFUNDED"
                        : "PARTIALLY_REFUNDED",
                    orderStatus: isFullRefund
                        ? "RETURNED"
                        : "PARTIALLY_RETURNED",
                },
            });

            await tx.orderStatusHistory.create({
                data: {
                    orderId: existing.orderId,
                    oldStatus: existing.order.orderStatus,
                    newStatus: isFullRefund ? "RETURNED" : "PARTIALLY_RETURNED",
                    changedBy: adminUserId,
                    note: `Refund processed for ${existing.returnNumber}`,
                    createdAt: now,
                },
            });
        }

        const reviewFields =
            input.status === "APPROVED" || input.status === "REJECTED"
                ? {
                      reviewedAt: now,
                      reviewedBy: adminUserId,
                  }
                : {};

        return tx.returnRequest.update({
            where: { returnId },
            data: {
                status: input.status,
                ...reviewFields,
            },
            include: returnInclude,
        });
    });
};
