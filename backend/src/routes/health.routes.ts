
import { Router } from "express";
import { prisma } from "../config/prisma.js";
import validate from "../middleware/validate.middleware.js";
import { healthTestSchema } from "../validators/health.validator.js";

const router = Router();

router.post(
    "/validate",
    validate(healthTestSchema),
    (req, res) => {
        res.status(200).json({
            success: true,
            message: "Request validation successful",
            data: res.locals.validatedData,
        });
    }
);

router.get("/db", async (_req, res) => {
    try {
        const result = await prisma.$queryRaw`SELECT VERSION() AS version`;

        res.status(200).json({
            success: true,
            message: "Database connection successful",
            database: result,
        });
    } catch (error) {
        console.error("Database connection failed:", error);

        res.status(500).json({
            success: false,
            message: "Database connection failed",
        });
    }
});

export default router;
