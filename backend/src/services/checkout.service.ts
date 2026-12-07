import crypto from "node:crypto";
import { prisma } from "../config/prisma.js";
import { env } from "../config/env.js";
import AppError from "../utils/app-error.js";
import { releaseOrderReservationInTx } from "./inventory-reservation.service.js";
import {
    assertChapaConfigured,
    initializeChapaTransaction,
} from "./chapa.service.js";
import {
    computePromotionUnitDiscountCents,
    evaluateCouponInTx,
} from "./coupons.service.js";
import type { CheckoutInput } from "../validators/checkout.validator.js";
import type { CartActor } from "./cart.service.js";

const hashCartSessionToken = (token: string): string =>
    crypto.createHash("sha256").update(token).digest("hex");

const formatCents = (cents: number): string => (cents / 100).toFixed(2);

const generateReferenceCode = (prefix: string): string => {
    const datePart = new Date()
        .toISOString()
        .slice(0, 10)
        .replace(/-/g, "");
    const randomPart = crypto.randomBytes(3).toString("hex").toUpperCase();
    return `${prefix}-${datePart}-${randomPart}`;
};

const splitCustomerName = (
    fullName: string
): { firstName: string; lastName: string } => {
    const parts = fullName.trim().split(/\s+/);
    const firstName = parts[0] || "Customer";
    const lastName = parts.slice(1).join(" ") || firstName;
    return { firstName, lastName };
};

export const createCheckoutOrder = async (
    actor: CartActor,
    input: CheckoutInput
) => {
    if (input.paymentMethod === "CHAPA") {
        assertChapaConfigured();
    }

    const result = await prisma.$transaction(async (tx) => {
        const now = new Date();

        // 1. Resolve active cart.
        let cart = null;

        if (actor.userId !== undefined) {
            cart = await tx.cart.findFirst({
                where: {
                    userId: actor.userId,
                    status: "ACTIVE",
                },
                orderBy: { cartId: "desc" },
                include: {
                    items: {
                        orderBy: { cartItemId: "asc" },
                        include: {
                            variant: {
                                include: {
                                    product: {
                                        select: {
                                            productId: true,
                                            name: true,
                                            status: true,
                                            inventoryTrackingType: true,
                                            brand: {
                                                select: {
                                                    isActive: true,
                                                },
                                            },
                                        },
                                    },
                                    attributeValues: {
                                        include: {
                                            attributeValue: {
                                                include: {
                                                    attribute: {
                                                        select: {
                                                            name: true,
                                                        },
                                                    },
                                                },
                                            },
                                        },
                                    },
                                },
                            },
                        },
                    },
                },
            });
        } else if (actor.guestToken) {
            cart = await tx.cart.findFirst({
                where: {
                    sessionTokenHash: hashCartSessionToken(actor.guestToken),
                    status: "ACTIVE",
                },
                include: {
                    items: {
                        orderBy: { cartItemId: "asc" },
                        include: {
                            variant: {
                                include: {
                                    product: {
                                        select: {
                                            productId: true,
                                            name: true,
                                            status: true,
                                            inventoryTrackingType: true,
                                            brand: {
                                                select: {
                                                    isActive: true,
                                                },
                                            },
                                        },
                                    },
                                    attributeValues: {
                                        include: {
                                            attributeValue: {
                                                include: {
                                                    attribute: {
                                                        select: {
                                                            name: true,
                                                        },
                                                    },
                                                },
                                            },
                                        },
                                    },
                                },
                            },
                        },
                    },
                },
            });
        }

        if (!cart || cart.items.length === 0) {
            throw new AppError("Your shopping cart is empty.", 400);
        }

        // 2. Verify active store location.
        const location = await tx.storeLocation.findUnique({
            where: { locationId: input.locationId },
        });

        if (!location) {
            throw new AppError("Store location not found.", 404);
        }

        if (!location.isActive) {
            throw new AppError(
                "Selected store location is currently inactive.",
                400
            );
        }

        // 3. Resolve delivery address if DELIVERY.
        let resolvedAddress: {
            recipientName: string;
            phone: string;
            region: string | null;
            city: string;
            subCity: string | null;
            woreda: string | null;
            specificAddress: string | null;
            latitude: number | string | null;
            longitude: number | string | null;
        } | null = null;

        if (input.fulfillmentType === "DELIVERY") {
            if (input.addressId !== undefined) {
                if (actor.userId === undefined) {
                    throw new AppError(
                        "You must be logged in to use a saved address.",
                        401
                    );
                }

                const savedAddress = await tx.address.findFirst({
                    where: {
                        addressId: input.addressId,
                        userId: actor.userId,
                    },
                });

                if (!savedAddress) {
                    throw new AppError("Saved address not found.", 404);
                }

                resolvedAddress = {
                    recipientName: savedAddress.recipientName,
                    phone: savedAddress.phone,
                    region: savedAddress.region,
                    city: savedAddress.city,
                    subCity: savedAddress.subCity,
                    woreda: savedAddress.woreda,
                    specificAddress: savedAddress.specificAddress,
                    latitude:
                        savedAddress.latitude !== null
                            ? savedAddress.latitude.toString()
                            : null,
                    longitude:
                        savedAddress.longitude !== null
                            ? savedAddress.longitude.toString()
                            : null,
                };
            } else if (input.address) {
                resolvedAddress = {
                    recipientName: input.address.recipientName,
                    phone: input.address.phone,
                    region: input.address.region ?? null,
                    city: input.address.city,
                    subCity: input.address.subCity ?? null,
                    woreda: input.address.woreda ?? null,
                    specificAddress: input.address.specificAddress ?? null,
                    latitude: input.address.latitude ?? null,
                    longitude: input.address.longitude ?? null,
                };
            }
        }

        // 4. Validate purchasability, apply active promotions + optional coupon, and compute totals.
        const productIds = Array.from(
            new Set(cart.items.map((item) => item.variant.product.productId))
        );

        const activePromotions = await tx.promotion.findMany({
            where: {
                isActive: true,
                startsAt: { lte: now },
                expiresAt: { gte: now },
                products: {
                    some: {
                        productId: { in: productIds },
                    },
                },
            },
            include: {
                products: {
                    select: { productId: true },
                },
            },
        });

        let subtotalCents = 0;
        let promoDiscountCents = 0;

        const preparedItems = cart.items.map((item) => {
            if (
                !item.variant.isActive ||
                item.variant.product.status !== "ACTIVE" ||
                !item.variant.product.brand.isActive
            ) {
                throw new AppError(
                    `Variant "${item.variant.sku}" is no longer available for purchase.`,
                    409
                );
            }

            const unitPriceCents = Math.round(Number(item.variant.price) * 100);
            const rawLineCents = unitPriceCents * item.quantity;
            subtotalCents += rawLineCents;

            const matchingPromos = activePromotions.filter((p) =>
                p.products.some(
                    (pp) => pp.productId === item.variant.product.productId
                )
            );
            const unitPromoCents = computePromotionUnitDiscountCents(
                unitPriceCents,
                matchingPromos
            );
            const itemDiscountCents = unitPromoCents * item.quantity;
            promoDiscountCents += itemDiscountCents;
            const lineTotalCents = Math.max(0, rawLineCents - itemDiscountCents);

            const variantDescription =
                item.variant.attributeValues.length > 0
                    ? item.variant.attributeValues
                          .map(
                              (av) =>
                                  `${av.attributeValue.attribute.name}: ${av.attributeValue.value}`
                          )
                          .join(", ")
                    : null;

            return {
                variantId: item.variantId,
                sku: item.variant.sku,
                productName: item.variant.product.name,
                variantDescription,
                inventoryTrackingType:
                    item.variant.product.inventoryTrackingType,
                quantity: item.quantity,
                unitPrice: formatCents(unitPriceCents),
                discountAmount: formatCents(itemDiscountCents),
                lineTotal: formatCents(lineTotalCents),
            };
        });

        const afterPromoCents = Math.max(0, subtotalCents - promoDiscountCents);
        const appliedCoupon = input.couponCode
            ? await evaluateCouponInTx(
                  tx,
                  input.couponCode,
                  afterPromoCents,
                  actor.userId
              )
            : null;

        const couponDiscountCents = appliedCoupon?.discountCents ?? 0;
        const totalDiscountCents = promoDiscountCents + couponDiscountCents;
        const totalAmountCents = Math.max(
            0,
            subtotalCents - totalDiscountCents
        );

        const subtotal = formatCents(subtotalCents);
        const discountAmount = formatCents(totalDiscountCents);
        const deliveryFee = "0.00";
        const totalAmount = formatCents(totalAmountCents);

        const orderNumber = generateReferenceCode("ORD");
        const reservationNumber = generateReferenceCode("RES");
        const transactionReference = generateReferenceCode("MS");

        const paymentDeadline =
            input.paymentMethod === "CHAPA"
                ? new Date(now.getTime() + 30 * 60 * 1000)
                : null;

        // 5. Create Order + OrderItems + Address + Fulfillment + StatusHistory.
        const order = await tx.order.create({
            data: {
                orderNumber,
                userId: actor.userId ?? null,
                orderStatus: "PENDING",
                paymentStatus: "PENDING",
                subtotal,
                discountAmount,
                deliveryFee,
                totalAmount,
                customerName: input.customerName,
                customerEmail: input.customerEmail ?? null,
                customerPhone: input.customerPhone,
                customerNote: input.customerNote ?? null,
                paymentDeadline,
                placedAt: now,
                items: {
                    create: preparedItems.map((item) => ({
                        variantId: item.variantId,
                        productName: item.productName,
                        variantDescription: item.variantDescription,
                        sku: item.sku,
                        quantity: item.quantity,
                        unitPrice: item.unitPrice,
                        discountAmount: item.discountAmount,
                        lineTotal: item.lineTotal,
                    })),
                },
                ...(resolvedAddress
                    ? {
                        address: {
                            create: resolvedAddress,
                        },
                    }
                    : {}),
                fulfillment: {
                    create: {
                        locationId: location.locationId,
                        fulfillmentType: input.fulfillmentType,
                        pickupLocationName:
                            input.fulfillmentType === "PICKUP"
                                ? location.name
                                : null,
                        pickupLocationAddress:
                            input.fulfillmentType === "PICKUP"
                                ? location.address
                                : null,
                    },
                },
                statusHistory: {
                    create: {
                        oldStatus: null,
                        newStatus: "PENDING",
                        changedBy: actor.userId ?? null,
                        note: "Order placed.",
                        createdAt: now,
                    },
                },
            },
            include: {
                items: true,
                address: true,
                fulfillment: true,
            },
        });

        if (appliedCoupon) {
            await tx.couponUsage.create({
                data: {
                    couponId: appliedCoupon.coupon.couponId,
                    orderId: order.orderId,
                    userId: actor.userId ?? null,
                    discountAmount: appliedCoupon.discountAmount,
                    usedAt: now,
                },
            });
        }

        // 6. Create InventoryReservation and reserve inventory at chosen location.
        const reservation = await tx.inventoryReservation.create({
            data: {
                reservationNumber,
                userId: actor.userId ?? null,
                sessionTokenHash:
                    actor.userId === undefined && actor.guestToken
                        ? hashCartSessionToken(actor.guestToken)
                        : null,
                orderId: order.orderId,
                locationId: location.locationId,
                status: "ACTIVE",
                expiresAt: paymentDeadline,
                reservedAt: now,
                createdAt: now,
            },
        });

        for (const item of preparedItems) {
            const inventory = await tx.inventory.findUnique({
                where: {
                    variantId_locationId: {
                        variantId: item.variantId,
                        locationId: location.locationId,
                    },
                },
            });

            const availableAtLocation = inventory
                ? inventory.quantity - inventory.reservedQuantity
                : 0;

            if (!inventory || availableAtLocation < item.quantity) {
                throw new AppError(
                    `Insufficient stock for SKU "${item.sku}" at "${location.name}".`,
                    409,
                    true,
                    {
                        sku: item.sku,
                        requestedQuantity: item.quantity,
                        availableAtLocation: Math.max(0, availableAtLocation),
                    }
                );
            }

            await tx.inventory.update({
                where: { inventoryId: inventory.inventoryId },
                data: {
                    reservedQuantity: {
                        increment: item.quantity,
                    },
                },
            });

            const reservationItem = await tx.inventoryReservationItem.create({
                data: {
                    reservationId: reservation.reservationId,
                    variantId: item.variantId,
                    quantity: item.quantity,
                    createdAt: now,
                },
            });

            if (item.inventoryTrackingType === "IMEI") {
                const availableDevices = await tx.serializedDevice.findMany({
                    where: {
                        variantId: item.variantId,
                        locationId: location.locationId,
                        status: "AVAILABLE",
                    },
                    orderBy: { deviceId: "asc" },
                    take: item.quantity,
                    select: { deviceId: true },
                });

                if (availableDevices.length < item.quantity) {
                    throw new AppError(
                        `Insufficient serialized devices available for SKU "${item.sku}" at "${location.name}".`,
                        409
                    );
                }

                const deviceIds = availableDevices.map((d) => d.deviceId);

                await tx.serializedDevice.updateMany({
                    where: { deviceId: { in: deviceIds } },
                    data: { status: "RESERVED" },
                });

                await tx.inventoryReservationDevice.createMany({
                    data: deviceIds.map((deviceId) => ({
                        reservationItemId: reservationItem.reservationItemId,
                        deviceId,
                        variantId: item.variantId,
                    })),
                });

                for (const deviceId of deviceIds) {
                    await tx.inventoryMovement.create({
                        data: {
                            variantId: item.variantId,
                            deviceId,
                            fromLocationId: location.locationId,
                            orderId: order.orderId,
                            reservationId: reservation.reservationId,
                            movementType: "ORDER_RESERVED",
                            quantity: 1,
                            note: `Reserved for order ${orderNumber}`,
                            performedBy: actor.userId ?? null,
                            createdAt: now,
                        },
                    });
                }
            } else {
                await tx.inventoryMovement.create({
                    data: {
                        variantId: item.variantId,
                        fromLocationId: location.locationId,
                        orderId: order.orderId,
                        reservationId: reservation.reservationId,
                        movementType: "ORDER_RESERVED",
                        quantity: item.quantity,
                        note: `Reserved for order ${orderNumber}`,
                        performedBy: actor.userId ?? null,
                        createdAt: now,
                    },
                });
            }
        }

        // 7. Create Payment record.
        const payment = await tx.payment.create({
            data: {
                orderId: order.orderId,
                paymentMethod: input.paymentMethod,
                paymentProvider:
                    input.paymentMethod === "CHAPA" ? "CHAPA" : null,
                transactionReference,
                amount: totalAmount,
                currency: "ETB",
                paymentStatus: "PENDING",
                refundedAmount: "0.00",
                createdAt: now,
            },
        });

        // 8. Mark Cart as CONVERTED.
        await tx.cart.update({
            where: { cartId: cart.cartId },
            data: {
                status: "CONVERTED",
                sessionTokenHash: null,
            },
        });

        return { order, payment };
    });

    // 9. Initialize Chapa payment if paymentMethod === CHAPA.
    if (input.paymentMethod === "CHAPA") {
        const { firstName, lastName } = splitCustomerName(input.customerName);
        const returnUrl =
            input.returnUrl ||
            `${env.FRONTEND_URL}/checkout/complete?tx_ref=${encodeURIComponent(
                result.payment.transactionReference ?? ""
            )}`;
        const callbackUrl = `${env.BACKEND_URL}/api/payments/chapa/webhook`;

        try {
            const chapa = await initializeChapaTransaction({
                amount: result.order.totalAmount.toString(),
                currency: "ETB",
                email: input.customerEmail!,
                firstName,
                lastName,
                phoneNumber: input.customerPhone,
                txRef: result.payment.transactionReference!,
                callbackUrl,
                returnUrl,
                orderNumber: result.order.orderNumber,
            });

            return {
                order: result.order,
                payment: result.payment,
                chapa: {
                    checkoutUrl: chapa.checkoutUrl,
                    transactionReference: result.payment.transactionReference,
                },
            };
        } catch (error) {
            // Release reservation and cancel pending order if Chapa initialization fails.
            await prisma.$transaction(async (tx) => {
                const now = new Date();

                await releaseOrderReservationInTx(
                    tx,
                    result.order.orderId,
                    actor.userId ?? null,
                    "Released after Chapa initialization failure"
                );

                await tx.payment.update({
                    where: { paymentId: result.payment.paymentId },
                    data: { paymentStatus: "FAILED" },
                });

                await tx.order.update({
                    where: { orderId: result.order.orderId },
                    data: {
                        orderStatus: "CANCELLED",
                        paymentStatus: "FAILED",
                        cancelledAt: now,
                        cancellationReason: "Chapa payment initialization failed.",
                        cancelledBy: actor.userId ?? null,
                    },
                });

                await tx.orderStatusHistory.create({
                    data: {
                        orderId: result.order.orderId,
                        oldStatus: "PENDING",
                        newStatus: "CANCELLED",
                        changedBy: actor.userId ?? null,
                        note: "Order cancelled after Chapa payment initialization failure.",
                        createdAt: now,
                    },
                });
            });

            throw error;
        }
    }

    return {
        order: result.order,
        payment: result.payment,
        chapa: null,
    };
};
