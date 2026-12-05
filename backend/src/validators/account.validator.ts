import { z } from "zod";

export const addressIdParamSchema = z.object({
    addressId: z
        .string()
        .regex(/^[1-9]\d*$/, "Invalid address ID.")
        .transform((value) => BigInt(value)),
});

export const updateProfileSchema = z
    .object({
        firstName: z.string().trim().min(1).max(100).optional(),
        lastName: z.string().trim().min(1).max(100).optional(),
        phone: z
            .string()
            .trim()
            .min(7, "Phone number must be at least 7 characters.")
            .max(30, "Phone number must be 30 characters or fewer.")
            .optional(),
        email: z
            .string()
            .trim()
            .email("Invalid email address.")
            .max(150)
            .transform((value) => value.toLowerCase())
            .nullable()
            .optional(),
    })
    .refine(
        (data) => Object.keys(data).length > 0,
        "At least one field must be provided."
    );

export const changePasswordSchema = z
    .object({
        currentPassword: z
            .string()
            .min(1, "Current password is required.")
            .max(128),
        newPassword: z
            .string()
            .min(8, "New password must be at least 8 characters.")
            .max(128),
        confirmPassword: z.string().min(1, "Password confirmation is required."),
    })
    .refine(
        (data) => data.newPassword === data.confirmPassword,
        {
            message: "Password confirmation does not match.",
            path: ["confirmPassword"],
        }
    );

export const createAddressSchema = z.object({
    label: z.string().trim().min(1).max(50).nullable().optional(),
    recipientName: z.string().trim().min(1).max(150),
    phone: z.string().trim().min(7).max(30),
    region: z.string().trim().min(1).max(100).nullable().optional(),
    city: z.string().trim().min(1).max(100),
    subCity: z.string().trim().min(1).max(100).nullable().optional(),
    woreda: z.string().trim().min(1).max(100).nullable().optional(),
    specificAddress: z.string().trim().min(1).max(255).nullable().optional(),
    latitude: z.number().min(-90).max(90).nullable().optional(),
    longitude: z.number().min(-180).max(180).nullable().optional(),
    isDefault: z.boolean().default(false),
});

export const updateAddressSchema = z
    .object({
        label: z.string().trim().min(1).max(50).nullable().optional(),
        recipientName: z.string().trim().min(1).max(150).optional(),
        phone: z.string().trim().min(7).max(30).optional(),
        region: z.string().trim().min(1).max(100).nullable().optional(),
        city: z.string().trim().min(1).max(100).optional(),
        subCity: z.string().trim().min(1).max(100).nullable().optional(),
        woreda: z.string().trim().min(1).max(100).nullable().optional(),
        specificAddress: z.string().trim().min(1).max(255).nullable().optional(),
        latitude: z.number().min(-90).max(90).nullable().optional(),
        longitude: z.number().min(-180).max(180).nullable().optional(),
        isDefault: z.boolean().optional(),
    })
    .refine(
        (data) => Object.keys(data).length > 0,
        "At least one field must be provided."
    );

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type CreateAddressInput = z.infer<typeof createAddressSchema>;
export type UpdateAddressInput = z.infer<typeof updateAddressSchema>;
