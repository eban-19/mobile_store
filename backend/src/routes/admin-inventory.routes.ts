import { Router } from "express";

import {
    authenticate,
    authorizeRoles,
} from "../middleware/auth.middleware.js";
import validate from "../middleware/validate.middleware.js";

import {
    deviceIdParamSchema,
    inventoryListQuerySchema,
    receiveQuantityInventorySchema,
    adjustQuantityInventorySchema,
    serializedDeviceListQuerySchema,
    receiveSerializedDevicesSchema,
    updateSerializedDeviceStatusSchema,
    inventoryMovementListQuerySchema,
} from "../validators/admin-inventory.validator.js";

import {
    listAdminInventoryController,
    receiveQuantityInventoryController,
    adjustQuantityInventoryController,
    listSerializedDevicesController,
    receiveSerializedDevicesController,
    updateSerializedDeviceStatusController,
    listInventoryMovementsController,
} from "../controllers/admin-inventory.controller.js";

const router = Router();

router.use(authenticate);
router.use(authorizeRoles("ADMIN"));

router.get(
    "/",
    validate(inventoryListQuerySchema, "query"),
    listAdminInventoryController
);

router.post(
    "/receive",
    validate(receiveQuantityInventorySchema, "body"),
    receiveQuantityInventoryController
);

router.post(
    "/adjust",
    validate(adjustQuantityInventorySchema, "body"),
    adjustQuantityInventoryController
);

router.get(
    "/movements",
    validate(inventoryMovementListQuerySchema, "query"),
    listInventoryMovementsController
);

router.get(
    "/devices",
    validate(serializedDeviceListQuerySchema, "query"),
    listSerializedDevicesController
);

router.post(
    "/devices",
    validate(receiveSerializedDevicesSchema, "body"),
    receiveSerializedDevicesController
);

router.patch(
    "/devices/:deviceId/status",
    validate(deviceIdParamSchema, "params"),
    validate(updateSerializedDeviceStatusSchema, "body"),
    updateSerializedDeviceStatusController
);

export default router;
