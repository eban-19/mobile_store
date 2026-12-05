import { Router } from "express";

import { authenticate } from "../middleware/auth.middleware.js";
import validate from "../middleware/validate.middleware.js";

import {
    addressIdParamSchema,
    updateProfileSchema,
    changePasswordSchema,
    createAddressSchema,
    updateAddressSchema,
} from "../validators/account.validator.js";

import {
    getAccountProfileController,
    updateAccountProfileController,
    changeAccountPasswordController,
    listAccountAddressesController,
    createAccountAddressController,
    updateAccountAddressController,
    setDefaultAccountAddressController,
    deleteAccountAddressController,
} from "../controllers/account.controller.js";

const router = Router();

router.use(authenticate);

// Profile and password.
router.get("/profile", getAccountProfileController);

router.patch(
    "/profile",
    validate(updateProfileSchema, "body"),
    updateAccountProfileController
);

router.patch(
    "/password",
    validate(changePasswordSchema, "body"),
    changeAccountPasswordController
);

// Saved delivery addresses.
router.get("/addresses", listAccountAddressesController);

router.post(
    "/addresses",
    validate(createAddressSchema, "body"),
    createAccountAddressController
);

router.patch(
    "/addresses/:addressId",
    validate(addressIdParamSchema, "params"),
    validate(updateAddressSchema, "body"),
    updateAccountAddressController
);

router.patch(
    "/addresses/:addressId/default",
    validate(addressIdParamSchema, "params"),
    setDefaultAccountAddressController
);

router.delete(
    "/addresses/:addressId",
    validate(addressIdParamSchema, "params"),
    deleteAccountAddressController
);

export default router;
