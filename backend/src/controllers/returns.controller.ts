import { RequestHandler } from "express";
import {
    createCustomerReturn,
    listAdminReturns,
    listCustomerReturns,
    updateAdminReturnStatus,
} from "../services/returns.service.js";
import { jsonSafe } from "../utils/json-serializer.js";
import type {
    AdminReturnListQuery,
    CreateReturnRequestInput,
    UpdateReturnStatusInput,
} from "../validators/return.validator.js";

export const listMyReturnsController: RequestHandler = async (_req, res) => {
    const authUser = res.locals.authUser as { userId: bigint };
    const returns = await listCustomerReturns(authUser.userId);

    res.status(200).json({
        success: true,
        message: "Return requests retrieved successfully.",
        data: jsonSafe(returns),
    });
};

export const createReturnController: RequestHandler = async (_req, res) => {
    const authUser = res.locals.authUser as { userId: bigint };
    const input = res.locals.validatedBody as CreateReturnRequestInput;

    const created = await createCustomerReturn(authUser.userId, input);

    res.status(201).json({
        success: true,
        message: "Return request submitted.",
        data: jsonSafe(created),
    });
};

export const listAdminReturnsController: RequestHandler = async (_req, res) => {
    const query = res.locals.validatedQuery as AdminReturnListQuery;
    const result = await listAdminReturns(query);

    res.status(200).json({
        success: true,
        message: "Admin return requests retrieved successfully.",
        data: jsonSafe({
            returns: result.returns,
            counts: result.counts,
        }),
        pagination: result.pagination,
    });
};

export const updateAdminReturnStatusController: RequestHandler = async (
    _req,
    res
) => {
    const authUser = res.locals.authUser as { userId: bigint };
    const { returnId } = res.locals.validatedParams as { returnId: bigint };
    const input = res.locals.validatedBody as UpdateReturnStatusInput;

    const updated = await updateAdminReturnStatus(
        returnId,
        authUser.userId,
        input
    );

    res.status(200).json({
        success: true,
        message: `Return request updated to ${updated.status}.`,
        data: jsonSafe(updated),
    });
};
