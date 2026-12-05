import { z } from "zod";

const bigIntId = (label: string) =>
    z
        .string()
        .regex(/^[1-9]\d*$/, `Invalid ${label} ID.`)
        .transform((value) => BigInt(value));

const positiveInteger = z.coerce.number().int().min(1);

const imeiSchema = z
    .string()
    .trim()
    .min(8, "IMEI must be at least 8 characters.")
    .max(20, "IMEI must be 20 characters or fewer.")
    .regex(
        /^[A-Za-z0-9-]+$/,
        "IMEI may only contain letters, numbers, and hyphens."
    );

export const deviceIdParamSchema = z.object({
    deviceId: bigIntId("device"),
});

export const inventoryListQuerySchema = z.object({
    page: positiveInteger.default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    locationId: bigIntId("location").optional(),
    productId: bigIntId("product").optional(),
    variantId: bigIntId("variant").optional(),
    inStockOnly: z
        .enum(["true", "false"])
        .transform((value) => value === "true")
        .optional(),
    search: z.string().trim().min(1).max(100).optional(),
});

export const receiveQuantityInventorySchema = z.object({
    variantId: bigIntId("variant"),
    locationId: bigIntId("location"),
    quantity: z
        .number()
        .int("Quantity must be an integer.")
        .min(1, "Quantity must be at least 1.")
        .max(100000),
    referenceNumber: z.string().trim().min(1).max(100).nullable().optional(),
    note: z.string().trim().max(2000).nullable().optional(),
});

export const adjustQuantityInventorySchema = z
    .object({
        variantId: bigIntId("variant"),
        locationId: bigIntId("location"),
        direction: z.enum(["INCREASE", "DECREASE"]),
        reason: z
            .enum(["STOCK_ADJUSTMENT", "DAMAGED"])
            .default("STOCK_ADJUSTMENT"),
        quantity: z
            .number()
            .int("Quantity must be an integer.")
            .min(1, "Quantity must be at least 1.")
            .max(100000),
        referenceNumber: z
            .string()
            .trim()
            .min(1)
            .max(100)
            .nullable()
            .optional(),
        note: z.string().trim().max(2000).nullable().optional(),
    })
    .refine(
        (data) => !(data.reason === "DAMAGED" && data.direction === "INCREASE"),
        "DAMAGED adjustments must use direction DECREASE."
    );

export const serializedDeviceListQuerySchema = z.object({
    page: positiveInteger.default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    locationId: bigIntId("location").optional(),
    productId: bigIntId("product").optional(),
    variantId: bigIntId("variant").optional(),
    status: z
        .enum([
            "AVAILABLE",
            "RESERVED",
            "SOLD",
            "DAMAGED",
            "RETURNED",
            "IN_TRANSIT",
        ])
        .optional(),
    search: z.string().trim().min(1).max(100).optional(),
});

export const receiveSerializedDevicesSchema = z
    .object({
        variantId: bigIntId("variant"),
        locationId: bigIntId("location"),
        referenceNumber: z
            .string()
            .trim()
            .min(1)
            .max(100)
            .nullable()
            .optional(),
        note: z.string().trim().max(2000).nullable().optional(),
        devices: z
            .array(
                z.object({
                    imei1: imeiSchema,
                    imei2: imeiSchema.nullable().optional(),
                    serialNumber: z
                        .string()
                        .trim()
                        .min(1)
                        .max(100)
                        .nullable()
                        .optional(),
                })
            )
            .min(1, "At least one serialized device must be provided.")
            .max(100, "A maximum of 100 devices can be received at once."),
    })
    .superRefine((data, ctx) => {
        const seenImeis = new Set<string>();
        const seenSerials = new Set<string>();

        data.devices.forEach((device, index) => {
            if (seenImeis.has(device.imei1)) {
                ctx.addIssue({
                    code: "custom",
                    message: `Duplicate IMEI "${device.imei1}" in request.`,
                    path: ["devices", index, "imei1"],
                });
            }
            seenImeis.add(device.imei1);

            if (device.imei2) {
                if (device.imei2 === device.imei1) {
                    ctx.addIssue({
                        code: "custom",
                        message: "imei2 must differ from imei1.",
                        path: ["devices", index, "imei2"],
                    });
                } else if (seenImeis.has(device.imei2)) {
                    ctx.addIssue({
                        code: "custom",
                        message: `Duplicate IMEI "${device.imei2}" in request.`,
                        path: ["devices", index, "imei2"],
                    });
                }
                seenImeis.add(device.imei2);
            }

            if (device.serialNumber) {
                if (seenSerials.has(device.serialNumber)) {
                    ctx.addIssue({
                        code: "custom",
                        message: `Duplicate serial number "${device.serialNumber}" in request.`,
                        path: ["devices", index, "serialNumber"],
                    });
                }
                seenSerials.add(device.serialNumber);
            }
        });
    });

export const updateSerializedDeviceStatusSchema = z.object({
    status: z.enum(["AVAILABLE", "DAMAGED"]),
    note: z.string().trim().max(2000).nullable().optional(),
    referenceNumber: z
        .string()
        .trim()
        .min(1)
        .max(100)
        .nullable()
        .optional(),
});

export const inventoryMovementListQuerySchema = z.object({
    page: positiveInteger.default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    variantId: bigIntId("variant").optional(),
    locationId: bigIntId("location").optional(),
    deviceId: bigIntId("device").optional(),
    movementType: z
        .enum([
            "STOCK_RECEIVED",
            "ORDER_RESERVED",
            "ORDER_RELEASED",
            "ORDER_SOLD",
            "RETURN_RECEIVED",
            "STOCK_ADJUSTMENT",
            "DAMAGED",
            "TRANSFER_SENT",
            "TRANSFER_RECEIVED",
        ])
        .optional(),
});

export type InventoryListQuery = z.infer<typeof inventoryListQuerySchema>;
export type ReceiveQuantityInventoryInput = z.infer<
    typeof receiveQuantityInventorySchema
>;
export type AdjustQuantityInventoryInput = z.infer<
    typeof adjustQuantityInventorySchema
>;
export type SerializedDeviceListQuery = z.infer<
    typeof serializedDeviceListQuerySchema
>;
export type ReceiveSerializedDevicesInput = z.infer<
    typeof receiveSerializedDevicesSchema
>;
export type UpdateSerializedDeviceStatusInput = z.infer<
    typeof updateSerializedDeviceStatusSchema
>;
export type InventoryMovementListQuery = z.infer<
    typeof inventoryMovementListQuerySchema
>;
