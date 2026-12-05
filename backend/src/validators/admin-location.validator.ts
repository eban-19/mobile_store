import { z } from "zod";

export const locationIdParamSchema = z.object({
    locationId: z
        .string()
        .regex(/^[1-9]\d*$/, "Invalid location ID.")
        .transform((value) => BigInt(value)),
});

export const locationListQuerySchema = z.object({
    isActive: z
        .enum(["true", "false"])
        .transform((value) => value === "true")
        .optional(),
});

export const createLocationSchema = z.object({
    name: z.string().trim().min(1).max(150),
    address: z.string().trim().min(1).max(255),
    phone: z.string().trim().min(1).max(30).nullable().optional(),
    isActive: z.boolean().default(true),
});

export const updateLocationSchema = z
    .object({
        name: z.string().trim().min(1).max(150).optional(),
        address: z.string().trim().min(1).max(255).optional(),
        phone: z.string().trim().min(1).max(30).nullable().optional(),
        isActive: z.boolean().optional(),
    })
    .refine(
        (data) => Object.keys(data).length > 0,
        "At least one field must be provided."
    );

export type LocationListQuery = z.infer<typeof locationListQuerySchema>;
export type CreateLocationInput = z.infer<typeof createLocationSchema>;
export type UpdateLocationInput = z.infer<typeof updateLocationSchema>;
