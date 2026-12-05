import { Router } from "express";
import {
    listBrands,
    listCategories,
    listPublicLocations,
} from "../controllers/catalog.controller.js";

const router = Router();

router.get("/brands", listBrands);
router.get("/categories", listCategories);
router.get("/locations", listPublicLocations);

export default router;