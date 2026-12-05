
import { z } from "zod";

export const loginSchema = z.object({
    identifier: z
        .string()
        .trim()
        .min(1, "Phone number or email is required.")
        .max(150, "Identifier is too long."),

    password: z
        .string()
        .min(1, "Password is required.")
        .max(128, "Password is too long."),
});

export const registerSchema = z.object({
    firstName: z
        .string()
        .trim()
        .min(1, "First name is required.")
        .max(100, "First name must be 100 characters or fewer."),

    lastName: z
        .string()
        .trim()
        .min(1, "Last name is required.")
        .max(100, "Last name must be 100 characters or fewer."),

    phone: z
        .string()
        .trim()
        .min(7, "Phone number must be at least 7 characters.")
        .max(30, "Phone number must be 30 characters or fewer."),

    email: z
        .string()
        .trim()
        .email("Invalid email address.")
        .max(150, "Email must be 150 characters or fewer.")
        .transform((value) => value.toLowerCase())
        .nullable()
        .optional(),

    password: z
        .string()
        .min(8, "Password must be at least 8 characters.")
        .max(128, "Password must be 128 characters or fewer."),
});

export type RegisterInput = z.infer<typeof registerSchema>;
