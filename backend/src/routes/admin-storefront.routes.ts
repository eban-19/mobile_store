import { Router } from "express";

import {
    authenticate,
    authorizeRoles,
} from "../middleware/auth.middleware.js";
import validate from "../middleware/validate.middleware.js";
import { uploadSingleImage } from "../middleware/upload.middleware.js";
import { uploadProductModel } from "../middleware/upload-model.middleware.js";

import { updateStorefrontSettingsSchema } from "../validators/storefront.validator.js";
import {
    getAdminStorefrontController,
    updateAdminStorefrontController,
    uploadStorefrontHeroImageController,
    deleteStorefrontHeroImageController,
    uploadStorefrontHeroModelController,
    deleteStorefrontHeroModelController,
} from "../controllers/storefront.controller.js";

const router = Router();

router.use(authenticate);
router.use(authorizeRoles("ADMIN"));

router.get("/", getAdminStorefrontController);

router.patch(
    "/",
    validate(updateStorefrontSettingsSchema, "body"),
    updateAdminStorefrontController
);

router.post(
    "/hero-image",
    uploadSingleImage,
    uploadStorefrontHeroImageController
);

router.delete("/hero-image", deleteStorefrontHeroImageController);

router.post(
    "/hero-model",
    uploadProductModel,
    uploadStorefrontHeroModelController
);

router.delete("/hero-model", deleteStorefrontHeroModelController);

export default router;
