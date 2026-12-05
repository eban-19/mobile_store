import type { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../config/prisma.js";
import AppError from "../utils/app-error.js";
import {
    verifyChapaTransaction,
    verifyChapaWebhookSignature,
} from "./chapa.service.js";
import { releaseOrderReservationInTx } from "./inventory-reservation.service.js";
import type { ChapaWebhookBody } from "../validators/payment.validator.js";

const reconcileChapaPayment = async (
    txRef: string,
    eventType: string,
    webhookPayload?: unknown
) => {
    const payment = await prisma.payment.findUnique({
        where: { transactionReference: txRef },
        include: {
            order: {
                select: {
                    orderId: true,
                    orderNumber: true,
                    orderStatus: true,
                    paymentStatus: true,
                },
            },
        },
    });

    if (!payment) {
        throw new AppError("Payment transaction not found.", 404);
    }

    if (payment.paymentMethod !== "CHAPA") {
        throw new AppError(
            "This transaction is not a Chapa payment.",
            400
        );
    }

    if (payment.paymentStatus === "SUCCESS") {
        return {
            orderNumber: payment.order.orderNumber,
            orderStatus: payment.order.orderStatus,
            paymentStatus: payment.paymentStatus,
            transactionReference: payment.transactionReference,
            amount: payment.amount,
            currency: payment.currency,
        };
    }

    const verification = await verifyChapaTransaction(txRef);
    const chapaStatus = verification.data?.status?.toLowerCase() ?? "";
    const providerReference = verification.data?.reference ?? null;

    const paidCents = Math.round(
        Number(verification.data?.amount ?? 0) * 100
    );
    const expectedCents = Math.round(Number(payment.amount) * 100);
    const currencyMatches =
        (verification.data?.currency ?? "").toUpperCase() ===
        payment.currency.toUpperCase();

    const isVerifiedSuccess =
        verification.status === "success" &&
        chapaStatus === "success" &&
        currencyMatches &&
        paidCents >= expectedCents;

    const isVerifiedFailure =
        chapaStatus === "failed" || chapaStatus === "cancelled";

    return prisma.$transaction(async (tx) => {
        const freshPayment = await tx.payment.findUnique({
            where: { paymentId: payment.paymentId },
            include: {
                order: {
                    select: {
                        orderId: true,
                        orderNumber: true,
                        orderStatus: true,
                        paymentStatus: true,
                    },
                },
            },
        });

        if (!freshPayment) {
            throw new AppError("Payment transaction not found.", 404);
        }

        if (freshPayment.paymentStatus === "SUCCESS") {
            return {
                orderNumber: freshPayment.order.orderNumber,
                orderStatus: freshPayment.order.orderStatus,
                paymentStatus: freshPayment.paymentStatus,
                transactionReference: freshPayment.transactionReference,
                amount: freshPayment.amount,
                currency: freshPayment.currency,
            };
        }

        const now = new Date();
        const providerEventId = providerReference
            ? `${eventType}:${providerReference}:${chapaStatus}`
            : null;

        if (providerEventId) {
            const existingEvent = await tx.paymentEvent.findUnique({
                where: { providerEventId },
                select: { eventId: true },
            });

            if (!existingEvent) {
                await tx.paymentEvent.create({
                    data: {
                        paymentId: freshPayment.paymentId,
                        providerEventId,
                        eventType,
                        payload: (webhookPayload ?? verification) as Prisma.InputJsonValue,
                        processingStatus: "PROCESSED",
                        receivedAt: now,
                        processedAt: now,
                    },
                });
            }
        } else {
            await tx.paymentEvent.create({
                data: {
                    paymentId: freshPayment.paymentId,
                    eventType,
                    payload: (webhookPayload ?? verification) as Prisma.InputJsonValue,
                    processingStatus: "PROCESSED",
                    receivedAt: now,
                    processedAt: now,
                },
            });
        }

        if (isVerifiedSuccess) {
            await tx.payment.update({
                where: { paymentId: freshPayment.paymentId },
                data: {
                    paymentStatus: "SUCCESS",
                    providerTransactionId: providerReference,
                    paidAt: now,
                },
            });

            const nextOrderStatus =
                freshPayment.order.orderStatus === "PENDING"
                    ? "CONFIRMED"
                    : freshPayment.order.orderStatus;

            await tx.order.update({
                where: { orderId: freshPayment.order.orderId },
                data: {
                    paymentStatus: "PAID",
                    orderStatus: nextOrderStatus,
                },
            });

            if (freshPayment.order.orderStatus === "PENDING") {
                await tx.orderStatusHistory.create({
                    data: {
                        orderId: freshPayment.order.orderId,
                        oldStatus: "PENDING",
                        newStatus: "CONFIRMED",
                        note: "Payment confirmed via Chapa.",
                        createdAt: now,
                    },
                });
            }

            await tx.inventoryReservation.updateMany({
                where: {
                    orderId: freshPayment.order.orderId,
                    status: "ACTIVE",
                },
                data: {
                    status: "COMMITTED",
                },
            });

            return {
                orderNumber: freshPayment.order.orderNumber,
                orderStatus: nextOrderStatus,
                paymentStatus: "SUCCESS" as const,
                transactionReference: freshPayment.transactionReference,
                amount: freshPayment.amount,
                currency: freshPayment.currency,
            };
        }

        if (isVerifiedFailure) {
            await tx.payment.update({
                where: { paymentId: freshPayment.paymentId },
                data: {
                    paymentStatus: "FAILED",
                    providerTransactionId: providerReference,
                },
            });

            if (freshPayment.order.orderStatus === "PENDING") {
                await releaseOrderReservationInTx(
                    tx,
                    freshPayment.order.orderId,
                    null,
                    "Released after failed Chapa payment"
                );

                await tx.order.update({
                    where: { orderId: freshPayment.order.orderId },
                    data: {
                        orderStatus: "CANCELLED",
                        paymentStatus: "FAILED",
                        cancelledAt: now,
                        cancellationReason: "Chapa payment failed or was cancelled.",
                    },
                });

                await tx.orderStatusHistory.create({
                    data: {
                        orderId: freshPayment.order.orderId,
                        oldStatus: "PENDING",
                        newStatus: "CANCELLED",
                        note: "Order cancelled after Chapa payment failure.",
                        createdAt: now,
                    },
                });
            }

            return {
                orderNumber: freshPayment.order.orderNumber,
                orderStatus:
                    freshPayment.order.orderStatus === "PENDING"
                        ? "CANCELLED"
                        : freshPayment.order.orderStatus,
                paymentStatus: "FAILED" as const,
                transactionReference: freshPayment.transactionReference,
                amount: freshPayment.amount,
                currency: freshPayment.currency,
            };
        }

        return {
            orderNumber: freshPayment.order.orderNumber,
            orderStatus: freshPayment.order.orderStatus,
            paymentStatus: freshPayment.paymentStatus,
            transactionReference: freshPayment.transactionReference,
            amount: freshPayment.amount,
            currency: freshPayment.currency,
        };
    });
};

export const verifyChapaPaymentByTxRef = async (txRef: string) => {
    return reconcileChapaPayment(txRef, "chapa.verify");
};

export const handleChapaWebhook = async (
    rawBody: Buffer | undefined,
    signatureHeader: string | undefined,
    body: ChapaWebhookBody
) => {
    const isValidSignature = verifyChapaWebhookSignature(
        rawBody,
        signatureHeader
    );

    if (!isValidSignature) {
        throw new AppError("Invalid Chapa webhook signature.", 401);
    }

    const txRef = body.tx_ref ?? body.trx_ref;

    if (!txRef) {
        throw new AppError(
            "Webhook payload is missing transaction reference.",
            400
        );
    }

    return reconcileChapaPayment(txRef, body.event || "chapa.webhook", body);
};
