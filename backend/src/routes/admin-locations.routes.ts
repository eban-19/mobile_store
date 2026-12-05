import { Router } from "express";

import {
    authenticate,
    authorizeRoles,
} from "../middleware/auth.middleware.js";
import validate from "../middleware/validate.middleware.js";

import {
    locationIdParamSchema,
    locationListQuerySchema,
    createLocationSchema,
    updateLocationSchema,
} from "../validators/admin-location.validator.js";

import {
    listAdminLocationsController,
    getAdminLocationController,
    createLocationController,
    updateLocationController,
} from "../controllers/admin-locations.controller.js";

const router = Router();

router.use(authenticate);
router.use(authorizeRoles("ADMIN"));

router.get(
    "/",
    validate(locationListQuerySchema, "query"),
    listAdminLocationsController
);

router.get(
    "/:locationId",
    validate(locationIdParamSchema, "params"),
    getAdminLocationController
);

router.post(
    "/",
    validate(createLocationSchema, "body"),
    createLocationController
);

router.patch(
    "/:locationId",
    validate(locationIdParamSchema, "params"),
    validate(updateLocationSchema, "body"),
    updateLocationController
);

export default router;
