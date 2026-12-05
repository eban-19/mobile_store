import { RequestHandler } from "express";

import {
    getAdminCustomers,
    getAdminCustomerById,
    updateAdminCustomerStatus,
} from "../services/admin-customers.service.js";

import { jsonSafe } from "../utils/json-serializer.js";

import type {
    AdminCustomerListQuery,
    UpdateCustomerStatusInput,
} from "../validators/admin-customer.validator.js";

interface AuthContext {
    userId: bigint;
    roles: string[];
}

export const listAdminCustomersController: RequestHandler = async (
    _req,
    res
) => {
    const query = res.locals.validatedQuery as AdminCustomerListQuery;

    const result = await getAdminCustomers(query);

    res.status(200).json({
        success: true,
        message: "Customers retrieved successfully.",
        data: jsonSafe(result.customers),
        pagination: result.pagination,
    });
};

export const getAdminCustomerController: RequestHandler = async (
    _req,
    res
) => {
    const { customerId } = res.locals.validatedParams as {
        customerId: bigint;
    };

    const customer = await getAdminCustomerById(customerId);

    res.status(200).json({
        success: true,
        message: "Customer retrieved successfully.",
        data: jsonSafe(customer),
    });
};

export const updateAdminCustomerStatusController: RequestHandler = async (
    _req,
    res
) => {
    const authUser = res.locals.authUser as AuthContext;
    const { customerId } = res.locals.validatedParams as {
        customerId: bigint;
    };
    const input = res.locals.validatedBody as UpdateCustomerStatusInput;

    const customer = await updateAdminCustomerStatus(
        customerId,
        input,
        authUser.userId
    );

    res.status(200).json({
        success: true,
        message: "Customer status updated successfully.",
        data: jsonSafe(customer),
    });
};
