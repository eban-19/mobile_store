import { RequestHandler } from "express";

import {
    getCustomerOrders,
    getCustomerOrderByNumber,
    cancelCustomerOrder,
    getAdminOrders,
    getAdminOrderById,
    updateAdminOrderStatus,
    markAdminCashPaymentPaid,
} from "../services/orders.service.js";

import { jsonSafe } from "../utils/json-serializer.js";

import type {
    CustomerOrderListQuery,
    CancelOrderInput,
    AdminOrderListQuery,
    AdminUpdateOrderStatusInput,
    AdminMarkCashPaymentInput,
} from "../validators/orders.validator.js";

interface AuthContext {
    userId: bigint;
    roles: string[];
}

export const listCustomerOrdersController: RequestHandler = async (
    _req,
    res
) => {
    const authUser = res.locals.authUser as AuthContext;
    const query = res.locals.validatedQuery as CustomerOrderListQuery;

    const result = await getCustomerOrders(authUser.userId, query);

    res.status(200).json({
        success: true,
        message: "Orders retrieved successfully.",
        data: jsonSafe(result.orders),
        pagination: result.pagination,
    });
};

export const getCustomerOrderController: RequestHandler = async (
    _req,
    res
) => {
    const authUser = res.locals.authUser as AuthContext;
    const { orderNumber } = res.locals.validatedParams as {
        orderNumber: string;
    };

    const order = await getCustomerOrderByNumber(
        authUser.userId,
        orderNumber
    );

    res.status(200).json({
        success: true,
        message: "Order retrieved successfully.",
        data: jsonSafe(order),
    });
};

export const cancelCustomerOrderController: RequestHandler = async (
    _req,
    res
) => {
    const authUser = res.locals.authUser as AuthContext;
    const { orderNumber } = res.locals.validatedParams as {
        orderNumber: string;
    };
    const input = res.locals.validatedBody as CancelOrderInput;

    const order = await cancelCustomerOrder(
        authUser.userId,
        orderNumber,
        input
    );

    res.status(200).json({
        success: true,
        message: "Order cancelled successfully.",
        data: jsonSafe(order),
    });
};

export const listAdminOrdersController: RequestHandler = async (
    _req,
    res
) => {
    const query = res.locals.validatedQuery as AdminOrderListQuery;

    const result = await getAdminOrders(query);

    res.status(200).json({
        success: true,
        message: "Admin orders retrieved successfully.",
        data: jsonSafe(result.orders),
        pagination: result.pagination,
    });
};

export const getAdminOrderController: RequestHandler = async (_req, res) => {
    const { orderId } = res.locals.validatedParams as { orderId: bigint };

    const order = await getAdminOrderById(orderId);

    res.status(200).json({
        success: true,
        message: "Admin order retrieved successfully.",
        data: jsonSafe(order),
    });
};

export const updateAdminOrderStatusController: RequestHandler = async (
    _req,
    res
) => {
    const authUser = res.locals.authUser as AuthContext;
    const { orderId } = res.locals.validatedParams as { orderId: bigint };
    const input = res.locals.validatedBody as AdminUpdateOrderStatusInput;

    const order = await updateAdminOrderStatus(
        orderId,
        input,
        authUser.userId
    );

    res.status(200).json({
        success: true,
        message: "Order status updated successfully.",
        data: jsonSafe(order),
    });
};

export const markAdminCashPaymentPaidController: RequestHandler = async (
    _req,
    res
) => {
    const authUser = res.locals.authUser as AuthContext;
    const { orderId } = res.locals.validatedParams as { orderId: bigint };
    const input = res.locals.validatedBody as AdminMarkCashPaymentInput;

    const order = await markAdminCashPaymentPaid(
        orderId,
        input,
        authUser.userId
    );

    res.status(200).json({
        success: true,
        message: "Cash payment marked as paid.",
        data: jsonSafe(order),
    });
};
