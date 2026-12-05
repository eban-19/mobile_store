import { RequestHandler } from "express";

import {
    getAdminInventory,
    receiveQuantityInventory,
    adjustQuantityInventory,
    getSerializedDevices,
    receiveSerializedDevices,
    updateSerializedDeviceStatus,
    getInventoryMovements,
} from "../services/admin-inventory.service.js";

import { jsonSafe } from "../utils/json-serializer.js";

import type {
    InventoryListQuery,
    ReceiveQuantityInventoryInput,
    AdjustQuantityInventoryInput,
    SerializedDeviceListQuery,
    ReceiveSerializedDevicesInput,
    UpdateSerializedDeviceStatusInput,
    InventoryMovementListQuery,
} from "../validators/admin-inventory.validator.js";

interface AuthContext {
    userId: bigint;
    roles: string[];
}

// List inventory across locations.
export const listAdminInventoryController: RequestHandler = async (
    _req,
    res
) => {
    const query = res.locals.validatedQuery as InventoryListQuery;

    const result = await getAdminInventory(query);

    res.status(200).json({
        success: true,
        message: "Inventory retrieved successfully.",
        data: jsonSafe(result.items),
        pagination: result.pagination,
    });
};

// Receive quantity-tracked inventory.
export const receiveQuantityInventoryController: RequestHandler = async (
    _req,
    res
) => {
    const authUser = res.locals.authUser as AuthContext;
    const input = res.locals
        .validatedBody as ReceiveQuantityInventoryInput;

    const result = await receiveQuantityInventory(input, authUser.userId);

    res.status(201).json({
        success: true,
        message: "Stock received successfully.",
        data: jsonSafe(result),
    });
};

// Adjust quantity-tracked inventory.
export const adjustQuantityInventoryController: RequestHandler = async (
    _req,
    res
) => {
    const authUser = res.locals.authUser as AuthContext;
    const input = res.locals
        .validatedBody as AdjustQuantityInventoryInput;

    const result = await adjustQuantityInventory(input, authUser.userId);

    res.status(200).json({
        success: true,
        message: "Inventory adjusted successfully.",
        data: jsonSafe(result),
    });
};

// List serialized devices.
export const listSerializedDevicesController: RequestHandler = async (
    _req,
    res
) => {
    const query = res.locals.validatedQuery as SerializedDeviceListQuery;

    const result = await getSerializedDevices(query);

    res.status(200).json({
        success: true,
        message: "Serialized devices retrieved successfully.",
        data: jsonSafe(result.devices),
        pagination: result.pagination,
    });
};

// Receive serialized IMEI devices.
export const receiveSerializedDevicesController: RequestHandler = async (
    _req,
    res
) => {
    const authUser = res.locals.authUser as AuthContext;
    const input = res.locals
        .validatedBody as ReceiveSerializedDevicesInput;

    const result = await receiveSerializedDevices(input, authUser.userId);

    res.status(201).json({
        success: true,
        message: "Serialized devices received successfully.",
        data: jsonSafe(result),
    });
};

// Update serialized device status (AVAILABLE <-> DAMAGED).
export const updateSerializedDeviceStatusController: RequestHandler =
    async (_req, res) => {
        const authUser = res.locals.authUser as AuthContext;
        const { deviceId } = res.locals.validatedParams as {
            deviceId: bigint;
        };
        const input = res.locals
            .validatedBody as UpdateSerializedDeviceStatusInput;

        const device = await updateSerializedDeviceStatus(
            deviceId,
            input,
            authUser.userId
        );

        res.status(200).json({
            success: true,
            message: "Serialized device status updated successfully.",
            data: jsonSafe(device),
        });
    };

// List inventory movements.
export const listInventoryMovementsController: RequestHandler = async (
    _req,
    res
) => {
    const query = res.locals.validatedQuery as InventoryMovementListQuery;

    const result = await getInventoryMovements(query);

    res.status(200).json({
        success: true,
        message: "Inventory movements retrieved successfully.",
        data: jsonSafe(result.movements),
        pagination: result.pagination,
    });
};
