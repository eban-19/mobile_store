import { Router } from "express";
import { authenticate, authorizeRoles } from "../middleware/auth.middleware.js";
import validate from "../middleware/validate.middleware.js";
import {
    adminTransferListQuerySchema,
    createStockTransferSchema,
    transferIdParamSchema,
} from "../validators/admin-transfer.validator.js";
import {
    cancelStockTransferController,
    createStockTransferController,
    dispatchStockTransferController,
    listStockTransfersController,
    receiveStockTransferController,
} from "../controllers/admin-transfers.controller.js";

const router = Router();

router.use(authenticate);
router.use(authorizeRoles("ADMIN"));

router.get(
    "/",
    validate(adminTransferListQuerySchema, "query"),
    listStockTransfersController
);

router.post(
    "/",
    validate(createStockTransferSchema, "body"),
    createStockTransferController
);

router.patch(
    "/:transferId/dispatch",
    validate(transferIdParamSchema, "params"),
    dispatchStockTransferController
);

router.patch(
    "/:transferId/receive",
    validate(transferIdParamSchema, "params"),
    receiveStockTransferController
);

router.patch(
    "/:transferId/cancel",
    validate(transferIdParamSchema, "params"),
    cancelStockTransferController
);

export default router;
