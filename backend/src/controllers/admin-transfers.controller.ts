import { RequestHandler } from "express";
import {
    cancelStockTransfer,
    createStockTransfer,
    dispatchStockTransfer,
    listStockTransfers,
    receiveStockTransfer,
} from "../services/admin-transfers.service.js";
import { jsonSafe } from "../utils/json-serializer.js";
import type {
    AdminTransferListQuery,
    CreateStockTransferInput,
} from "../validators/admin-transfer.validator.js";

export const listStockTransfersController: RequestHandler = async (
    _req,
    res
) => {
    const query = res.locals.validatedQuery as AdminTransferListQuery;
    const result = await listStockTransfers(query);

    res.status(200).json({
        success: true,
        message: "Stock transfers retrieved successfully.",
        data: jsonSafe(result.transfers),
        pagination: result.pagination,
    });
};

export const createStockTransferController: RequestHandler = async (
    _req,
    res
) => {
    const authUser = res.locals.authUser as { userId: bigint };
    const input = res.locals.validatedBody as CreateStockTransferInput;

    const transfer = await createStockTransfer(authUser.userId, input);

    res.status(201).json({
        success: true,
        message: "Stock transfer created.",
        data: jsonSafe(transfer),
    });
};

export const dispatchStockTransferController: RequestHandler = async (
    _req,
    res
) => {
    const authUser = res.locals.authUser as { userId: bigint };
    const { transferId } = res.locals.validatedParams as { transferId: bigint };

    const transfer = await dispatchStockTransfer(transferId, authUser.userId);

    res.status(200).json({
        success: true,
        message: "Stock transfer dispatched and is now in transit.",
        data: jsonSafe(transfer),
    });
};

export const receiveStockTransferController: RequestHandler = async (
    _req,
    res
) => {
    const authUser = res.locals.authUser as { userId: bigint };
    const { transferId } = res.locals.validatedParams as { transferId: bigint };

    const transfer = await receiveStockTransfer(transferId, authUser.userId);

    res.status(200).json({
        success: true,
        message: "Stock transfer received at destination branch.",
        data: jsonSafe(transfer),
    });
};

export const cancelStockTransferController: RequestHandler = async (
    _req,
    res
) => {
    const authUser = res.locals.authUser as { userId: bigint };
    const { transferId } = res.locals.validatedParams as { transferId: bigint };

    const transfer = await cancelStockTransfer(transferId, authUser.userId);

    res.status(200).json({
        success: true,
        message: "Stock transfer cancelled.",
        data: jsonSafe(transfer),
    });
};
