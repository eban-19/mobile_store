
import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
    NODE_ENV: z
        .enum(["development", "test", "production"])
        .default("development"),

    PORT: z.coerce
        .number()
        .int()
        .min(1)
        .max(65535)
        .default(5000),

    FRONTEND_URL: z
        .string()
        .url()
        .default("http://localhost:3000"),

    DATABASE_HOST: z.string().min(1),
    DATABASE_PORT: z.coerce
        .number()
        .int()
        .min(1)
        .max(65535)
        .default(3307),

    DATABASE_NAME: z.string().min(1),
    DATABASE_USER: z.string().min(1),
    DATABASE_PASSWORD: z.string().min(1),

    // Authentication configuration
    JWT_SECRET: z.string().min(32),
    JWT_EXPIRES_IN: z.string().default("15m"),
    AUTH_COOKIE_NAME: z.string().min(1).default("mobile_store_token"),

    // Cloudinary configuration
    CLOUDINARY_CLOUD_NAME: z.string().min(1),
    CLOUDINARY_API_KEY: z.string().min(1),
    CLOUDINARY_API_SECRET: z.string().min(1),

    // Chapa payment configuration (optional until Chapa checkout is used)
    CHAPA_SECRET_KEY: z.string().min(1).optional(),
    CHAPA_WEBHOOK_SECRET: z.string().min(1).optional(),
    CHAPA_BASE_URL: z
        .string()
        .url()
        .default("https://api.chapa.co/v1"),
    BACKEND_URL: z
        .string()
        .url()
        .default("http://localhost:5000"),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
    console.error(
        "Invalid environment configuration:\n",
        parsedEnv.error.issues.map((issue) => ({
            field: issue.path.join("."),
            message: issue.message,
        }))
    );

    process.exit(1);
}

export const env = parsedEnv.data;
