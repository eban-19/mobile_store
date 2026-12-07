import { Router } from "express";
import { getPublicStorefrontController } from "../controllers/storefront.controller.js";

const router = Router();

router.get("/", getPublicStorefrontController);

export default router;
