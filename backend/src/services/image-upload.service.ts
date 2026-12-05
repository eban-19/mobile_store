
import { fileTypeFromBuffer } from "file-type";
import cloudinary from "../config/cloudinary.js";
import { env } from "../config/env.js";
import AppError from "../utils/app-error.js";

const allowedImageTypes = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
} as const;

interface UploadProductImageInput {
    buffer: Buffer;
    mimetype: string;
}

interface UploadedProductImage {
    imageUrl: string;
    publicId: string;
}

const uploadToCloudinary = (
    buffer: Buffer
): Promise<UploadedProductImage> => {
    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            {
                folder: "mobile-store/products",
                resource_type: "image",
                allowed_formats: ["jpg", "png", "webp"],
                unique_filename: true,
                overwrite: false,
            },
            (error, result) => {
                if (error || !result) {
                    return reject(
                        new AppError("Image upload failed.", 502)
                    );
                }

                resolve({
                    imageUrl: result.secure_url,
                    publicId: result.public_id,
                });
            }
        );

        stream.end(buffer);
    });
};

export const uploadProductImage = async (
    input: UploadProductImageInput
): Promise<UploadedProductImage> => {
    const detectedType = await fileTypeFromBuffer(input.buffer);

    if (
        !detectedType ||
        !(detectedType.mime in allowedImageTypes) ||
        detectedType.mime !== input.mimetype
    ) {
        throw new AppError(
            "Invalid image content or file format.",
            400
        );
    }

    return uploadToCloudinary(input.buffer);
};

/**
 * Extracts a Cloudinary public ID from a stored image URL.
 * Only accepts URLs from this configured Cloudinary account
 * and the mobile-store/products folder.
 */
export const getCloudinaryPublicIdFromUrl = (
    imageUrl: string
): string => {
    try {
        const url = new URL(imageUrl);

        const expectedPrefix =
            `/${env.CLOUDINARY_CLOUD_NAME}/image/upload/`;

        if (
            url.hostname !== "res.cloudinary.com" ||
            !url.pathname.startsWith(expectedPrefix)
        ) {
            throw new Error("Unexpected Cloudinary URL.");
        }

        const assetPath = url.pathname.slice(
            expectedPrefix.length
        );

        const segments = assetPath
            .split("/")
            .map((segment) => decodeURIComponent(segment));

        // Remove the Cloudinary version segment, if present.
        if (segments[0]?.match(/^v\d+$/)) {
            segments.shift();
        }

        const fileName = segments.pop();

        if (!fileName) {
            throw new Error("Invalid Cloudinary asset path.");
        }

        const extensionIndex = fileName.lastIndexOf(".");

        if (extensionIndex <= 0) {
            throw new Error("Image extension is missing.");
        }

        const extension = fileName
            .slice(extensionIndex + 1)
            .toLowerCase();

        if (!["jpg", "jpeg", "png", "webp"].includes(extension)) {
            throw new Error("Unsupported image extension.");
        }

        segments.push(fileName.slice(0, extensionIndex));

        const publicId = segments.join("/");

        if (
            !publicId.startsWith("mobile-store/products/") ||
            segments.some(
                (segment) =>
                    !segment || segment === "." || segment === ".."
            )
        ) {
            throw new Error("Unexpected Cloudinary asset folder.");
        }

        return publicId;
    } catch {
        throw new AppError(
            "Unable to identify the stored Cloudinary image.",
            500
        );
    }
};
