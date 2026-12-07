import cloudinary from "../config/cloudinary.js";
import AppError from "../utils/app-error.js";
import { env } from "../config/env.js";

interface UploadedModel {
    modelUrl: string;
    publicId: string;
    format: "GLB" | "GLTF";
}

interface UploadModelInput {
    buffer: Buffer;
    originalname: string;
    folder?: string;
}

const validateModelFile = (
    buffer: Buffer,
    originalname: string
): "GLB" | "GLTF" => {
    const extension = originalname
        .split(".")
        .pop()
        ?.toLowerCase();

    if (extension === "glb") {
        // GLB header is 12 bytes.
        if (buffer.length < 12) {
            throw new AppError("Invalid GLB file.", 400);
        }

        const magic = buffer.toString("ascii", 0, 4);
        const version = buffer.readUInt32LE(4);
        const declaredLength = buffer.readUInt32LE(8);

        if (
            magic !== "glTF" ||
            version !== 2 ||
            declaredLength !== buffer.length
        ) {
            throw new AppError(
                "Invalid or unsupported GLB file.",
                400
            );
        }

        return "GLB";
    }

    if (extension === "gltf") {
        let document: unknown;

        try {
            document = JSON.parse(buffer.toString("utf8"));
        } catch {
            throw new AppError(
                "The GLTF file does not contain valid JSON.",
                400
            );
        }

        if (
            typeof document !== "object" ||
            document === null ||
            !("asset" in document) ||
            typeof document.asset !== "object" ||
            document.asset === null ||
            !("version" in document.asset) ||
            document.asset.version !== "2.0"
        ) {
            throw new AppError(
                "Invalid or unsupported GLTF document.",
                400
            );
        }

        // External files are not supported by this single-file upload.
        // Buffers and textures must be embedded as data URIs.
        const resources = [
            ...("buffers" in document && Array.isArray(document.buffers)
                ? document.buffers
                : []),
            ...("images" in document && Array.isArray(document.images)
                ? document.images
                : []),
        ];

        for (const resource of resources) {
            if (
                typeof resource !== "object" ||
                resource === null ||
                !("uri" in resource)
            ) {
                continue;
            }

            if (
                typeof resource.uri !== "string" ||
                !resource.uri.startsWith("data:")
            ) {
                throw new AppError(
                    "GLTF models must embed their buffers and textures. External file references are not supported.",
                    400
                );
            }
        }

        return "GLTF";
    }

    throw new AppError(
        "Only GLB and GLTF files are supported.",
        400
    );
};

const uploadToCloudinary = (
    buffer: Buffer,
    format: "GLB" | "GLTF",
    folder: string
): Promise<UploadedModel> => {
    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            {
                folder,
                resource_type: "raw",
                use_filename: true,
                unique_filename: true,
                overwrite: false,
            },
            (error, result) => {
                if (error || !result) {
                    console.error("Cloudinary 3D model upload error:", error);

                    const cloudinaryError = error as
                        | { message?: string; http_code?: number }
                        | undefined;
                    const rawMessage = cloudinaryError?.message ?? "";

                    if (
                        rawMessage.toLowerCase().includes("file size too large") ||
                        rawMessage.toLowerCase().includes("maximum is")
                    ) {
                        return reject(
                            new AppError(
                                `3D model exceeds Cloudinary's file size limit: ${rawMessage}`,
                                413
                            )
                        );
                    }

                    return reject(
                        new AppError(
                            rawMessage
                                ? `3D model upload failed: ${rawMessage}`
                                : "3D model upload failed.",
                            502
                        )
                    );
                }

                resolve({
                    modelUrl: result.secure_url,
                    publicId: result.public_id,
                    format,
                });
            }
        );

        stream.end(buffer);
    });
};

export const uploadProductModelFile = async (
    input: UploadModelInput
): Promise<UploadedModel> => {
    const format = validateModelFile(
        input.buffer,
        input.originalname
    );

    return uploadToCloudinary(
        input.buffer,
        format,
        input.folder ?? "mobile-store/models"
    );
};

export const getCloudinaryRawPublicIdFromUrl = (
    modelUrl: string,
    allowedPrefix: string = "mobile-store/models/"
): string => {
    try {
        const url = new URL(modelUrl);

        const expectedPrefix =
            `/${env.CLOUDINARY_CLOUD_NAME}/raw/upload/`;

        if (
            url.hostname !== "res.cloudinary.com" ||
            !url.pathname.startsWith(expectedPrefix)
        ) {
            throw new Error("Unexpected Cloudinary raw URL.");
        }

        const assetPath = url.pathname.slice(
            expectedPrefix.length
        );

        const segments = assetPath
            .split("/")
            .map((segment) => decodeURIComponent(segment));

        if (segments[0]?.match(/^v\d+$/)) {
            segments.shift();
        }

        const publicId = segments.join("/");

        if (
            !publicId.startsWith(allowedPrefix) ||
            segments.some(
                (segment) =>
                    !segment ||
                    segment === "." ||
                    segment === ".."
            )
        ) {
            throw new Error("Invalid Cloudinary public ID.");
        }

        return publicId;
    } catch {
        throw new AppError(
            "Unable to identify the stored Cloudinary 3D model.",
            500
        );
    }
};