import { prisma } from "../config/prisma.js";
import cloudinary from "../config/cloudinary.js";
import AppError from "../utils/app-error.js";
import {
    getCloudinaryPublicIdFromUrl,
    uploadProductImage,
} from "./image-upload.service.js";
import {
    getCloudinaryRawPublicIdFromUrl,
    uploadProductModelFile,
} from "./model-upload.service.js";
import type { UpdateStorefrontSettingsInput } from "../validators/storefront.validator.js";

const STOREFRONT_FOLDER = "mobile-store/storefront";
const STOREFRONT_PREFIX = "mobile-store/storefront/";

const DEFAULT_STOREFRONT = {
    heroBadge: "Official Smartphones & Accessories",
    heroTitle: "Flagship phones & genuine gear, built for everyday life.",
    heroSubtitle:
        "Explore Samsung, Apple, Xiaomi, Tecno, Infinix, and Google Pixel devices with live branch stock, interactive 3D previews, and fast Chapa or cash checkout.",
    primaryCtaLabel: "Browse Catalog",
    primaryCtaHref: "/products",
    secondaryCtaLabel: "All Accessories",
    secondaryCtaHref: "/products?sortBy=name&sortOrder=asc",
    heroVisualMode: "PROCEDURAL_3D" as const,
    heroModelUrl: null as string | null,
    heroImageUrl: null as string | null,
    backgroundTheme: "AURORA_BLUE" as const,
    enableParticles: true,
    scrollRotationSpeed: "1.45",
};

const cleanupOldImage = async (imageUrl: string | null) => {
    if (!imageUrl) return;
    try {
        const publicId = getCloudinaryPublicIdFromUrl(
            imageUrl,
            STOREFRONT_PREFIX
        );
        await cloudinary.uploader.destroy(publicId, {
            resource_type: "image",
        });
    } catch (error) {
        console.error("Failed to cleanup old storefront hero image:", error);
    }
};

const cleanupOldModel = async (modelUrl: string | null) => {
    if (!modelUrl) return;
    try {
        const publicId = getCloudinaryRawPublicIdFromUrl(
            modelUrl,
            STOREFRONT_PREFIX
        );
        await cloudinary.uploader.destroy(publicId, {
            resource_type: "raw",
        });
    } catch (error) {
        console.error("Failed to cleanup old storefront 3D model:", error);
    }
};

const getOrCreateSettingsRecord = async () => {
    const existing = await prisma.storefrontSetting.findFirst({
        orderBy: { settingId: "asc" },
    });

    if (existing) {
        return existing;
    }

    return prisma.storefrontSetting.create({
        data: {
            ...DEFAULT_STOREFRONT,
            createdAt: new Date(),
        },
    });
};

// Public + Admin: Retrieve current storefront hero & background settings.
export const getStorefrontSettings = async () => {
    return getOrCreateSettingsRecord();
};

// Admin: Update storefront hero text, theme, animation, and mode.
export const updateStorefrontSettings = async (
    input: UpdateStorefrontSettingsInput,
    adminUserId: bigint
) => {
    const current = await getOrCreateSettingsRecord();

    if (
        input.heroVisualMode === "CUSTOM_MODEL_3D" &&
        !current.heroModelUrl
    ) {
        throw new AppError(
            "Please upload a custom 3D model before selecting Custom 3D Model mode.",
            400
        );
    }

    if (input.heroVisualMode === "IMAGE" && !current.heroImageUrl) {
        throw new AppError(
            "Please upload a hero image before selecting Image mode.",
            400
        );
    }

    return prisma.storefrontSetting.update({
        where: { settingId: current.settingId },
        data: {
            ...(input.heroBadge !== undefined
                ? { heroBadge: input.heroBadge }
                : {}),
            ...(input.heroTitle !== undefined
                ? { heroTitle: input.heroTitle }
                : {}),
            ...(input.heroSubtitle !== undefined
                ? { heroSubtitle: input.heroSubtitle }
                : {}),
            ...(input.primaryCtaLabel !== undefined
                ? { primaryCtaLabel: input.primaryCtaLabel }
                : {}),
            ...(input.primaryCtaHref !== undefined
                ? { primaryCtaHref: input.primaryCtaHref }
                : {}),
            ...(input.secondaryCtaLabel !== undefined
                ? { secondaryCtaLabel: input.secondaryCtaLabel }
                : {}),
            ...(input.secondaryCtaHref !== undefined
                ? { secondaryCtaHref: input.secondaryCtaHref }
                : {}),
            ...(input.heroVisualMode !== undefined
                ? { heroVisualMode: input.heroVisualMode }
                : {}),
            ...(input.backgroundTheme !== undefined
                ? { backgroundTheme: input.backgroundTheme }
                : {}),
            ...(input.enableParticles !== undefined
                ? { enableParticles: input.enableParticles }
                : {}),
            ...(input.scrollRotationSpeed !== undefined
                ? { scrollRotationSpeed: input.scrollRotationSpeed.toFixed(2) }
                : {}),
            updatedBy: adminUserId,
        },
    });
};

// Admin: Upload a storefront hero background/featured image to Cloudinary.
export const uploadStorefrontHeroImage = async (
    file: Express.Multer.File | undefined,
    adminUserId: bigint
) => {
    if (!file) {
        throw new AppError("Please select an image file.", 400);
    }

    const current = await getOrCreateSettingsRecord();

    const uploaded = await uploadProductImage({
        buffer: file.buffer,
        mimetype: file.mimetype,
        folder: STOREFRONT_FOLDER,
    });

    try {
        const updated = await prisma.storefrontSetting.update({
            where: { settingId: current.settingId },
            data: {
                heroImageUrl: uploaded.imageUrl,
                heroVisualMode: "IMAGE",
                updatedBy: adminUserId,
            },
        });

        await cleanupOldImage(current.heroImageUrl);

        return updated;
    } catch (error) {
        await cloudinary.uploader
            .destroy(uploaded.publicId, { resource_type: "image" })
            .catch(() => {});
        throw error;
    }
};

// Admin: Remove custom storefront hero image.
export const deleteStorefrontHeroImage = async (adminUserId: bigint) => {
    const current = await getOrCreateSettingsRecord();

    if (!current.heroImageUrl) {
        return current;
    }

    const previousUrl = current.heroImageUrl;

    const updated = await prisma.storefrontSetting.update({
        where: { settingId: current.settingId },
        data: {
            heroImageUrl: null,
            ...(current.heroVisualMode === "IMAGE"
                ? { heroVisualMode: "PROCEDURAL_3D" }
                : {}),
            updatedBy: adminUserId,
        },
    });

    await cleanupOldImage(previousUrl);

    return updated;
};

// Admin: Upload a storefront hero 3D model (.glb / .gltf) to Cloudinary.
export const uploadStorefrontHeroModel = async (
    file: Express.Multer.File | undefined,
    adminUserId: bigint
) => {
    if (!file) {
        throw new AppError("Please select a .glb or .gltf 3D model file.", 400);
    }

    const current = await getOrCreateSettingsRecord();

    const uploaded = await uploadProductModelFile({
        buffer: file.buffer,
        originalname: file.originalname,
        folder: STOREFRONT_FOLDER,
    });

    try {
        const updated = await prisma.storefrontSetting.update({
            where: { settingId: current.settingId },
            data: {
                heroModelUrl: uploaded.modelUrl,
                heroVisualMode: "CUSTOM_MODEL_3D",
                updatedBy: adminUserId,
            },
        });

        await cleanupOldModel(current.heroModelUrl);

        return updated;
    } catch (error) {
        await cloudinary.uploader
            .destroy(uploaded.publicId, { resource_type: "raw" })
            .catch(() => {});
        throw error;
    }
};

// Admin: Remove custom storefront hero 3D model.
export const deleteStorefrontHeroModel = async (adminUserId: bigint) => {
    const current = await getOrCreateSettingsRecord();

    if (!current.heroModelUrl) {
        return current;
    }

    const previousUrl = current.heroModelUrl;

    const updated = await prisma.storefrontSetting.update({
        where: { settingId: current.settingId },
        data: {
            heroModelUrl: null,
            ...(current.heroVisualMode === "CUSTOM_MODEL_3D"
                ? { heroVisualMode: "PROCEDURAL_3D" }
                : {}),
            updatedBy: adminUserId,
        },
    });

    await cleanupOldModel(previousUrl);

    return updated;
};
