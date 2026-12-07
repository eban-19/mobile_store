import { z } from "zod";

const linkHrefSchema = z
    .string()
    .trim()
    .min(1)
    .max(255)
    .regex(
        /^(\/[a-zA-Z0-9\-._~/?=&%#]*|https?:\/\/.+)$/,
        "Link must start with '/' or 'http(s)://'."
    );

export const updateStorefrontSettingsSchema = z
    .object({
        heroBadge: z.string().trim().min(1).max(120).optional(),
        heroTitle: z.string().trim().min(2).max(255).optional(),
        heroSubtitle: z.string().trim().min(2).max(2000).optional(),
        primaryCtaLabel: z.string().trim().min(1).max(60).optional(),
        primaryCtaHref: linkHrefSchema.optional(),
        secondaryCtaLabel: z.string().trim().min(1).max(60).nullable().optional(),
        secondaryCtaHref: linkHrefSchema.nullable().optional(),
        heroVisualMode: z
            .enum(["PROCEDURAL_3D", "CUSTOM_MODEL_3D", "IMAGE", "NONE"])
            .optional(),
        backgroundTheme: z
            .enum([
                "AURORA_BLUE",
                "EMERALD_TECH",
                "SUNSET_GOLD",
                "MIDNIGHT_PURPLE",
            ])
            .optional(),
        enableParticles: z.boolean().optional(),
        scrollRotationSpeed: z.number().min(0).max(5).optional(),
    })
    .refine(
        (data) => Object.keys(data).length > 0,
        "At least one field must be provided."
    );

export type UpdateStorefrontSettingsInput = z.infer<
    typeof updateStorefrontSettingsSchema
>;
