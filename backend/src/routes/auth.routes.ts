
import { Router } from "express";
import rateLimit from "express-rate-limit";

import {
    login,
    logout,
    getMe,
    register,
} from "../controllers/auth.controller.js";

import { authenticate } from "../middleware/auth.middleware.js";
import validate from "../middleware/validate.middleware.js";
import { loginSchema, registerSchema } from "../validators/auth.validator.js";

const router = Router();

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many login attempts. Please try again later.",
    },
});

const registerLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many registration attempts. Please try again later.",
    },
});

router.post(
    "/register",
    registerLimiter,
    validate(registerSchema, "body"),
    register
);

router.post(
    "/login",
    loginLimiter,
    validate(loginSchema),
    login
);

router.post("/logout", logout);

router.get("/me", authenticate, getMe);

export default router;
