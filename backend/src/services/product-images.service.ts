import { prisma } from "../config/prisma.js";
import cloudinary from "../config/cloudinary.js";
import {
    uploadProductImage,
    getCloudinaryPublicIdFromUrl,
} from "./image-upload.service.js";
import AppError from "../utils/app-error.js";
import type { UploadProductImagesInput } from "../validators/product-image.validator.js";

interface SaveProductImagesInput {
    productId: bigint;
    files: Express.Multer.File[];
    metadata: UploadProductImagesInput;
}

export const saveProductImages = async (
    input: SaveProductImagesInput
) => {
    if (input.files.length === 0) {
        throw new AppError("Please upload at least one image.", 400);
    }

    // 1. Verify that the product exists and is not archived.
    const product = await prisma.product.findUnique({
        where: {
            productId: input.productId,
        },
        select: {
            productId: true,
            status: true,
        },
    });

    if (!product) {
        throw new AppError("Product not found.", 404);
    }

    if (product.status === "ARCHIVED") {
        throw new AppError(
            "Images cannot be uploaded to an archived product.",
            409
        );
    }

    // 2. Verify variant ownership and status when variantId is supplied.
    if (input.metadata.variantId !== undefined) {
        const variant = await prisma.productVariant.findFirst({
            where: {
                productId: input.productId,
                variantId: input.metadata.variantId,
                isActive: true,
            },
            select: {
                variantId: true,
            },
        });

        if (!variant) {
            throw new AppError(
                "The selected variant does not exist, is inactive, or does not belong to this product.",
                400
            );
        }
    }

    const variantId = input.metadata.variantId ?? null;

    // 3. Upload images and keep their Cloudinary public IDs
    // for cleanup if the database operation fails.
    const uploadedImages: Array<{
        imageUrl: string;
        publicId: string;
    }> = [];

    try {
        for (const file of input.files) {
            const uploaded = await uploadProductImage({
                buffer: file.buffer,
                mimetype: file.mimetype,
            });

            uploadedImages.push(uploaded);
        }

        // 4. Save image records in one database transaction.
        return await prisma.$transaction(async (tx) => {
            const existingImages = await tx.productImage.findMany({
                where: {
                    productId: input.productId,
                    variantId,
                },
                select: {
                    imageId: true,
                },
            });

            const shouldSetPrimary =
                input.metadata.isPrimary ||
                existingImages.length === 0;

            if (shouldSetPrimary) {
                await tx.productImage.updateMany({
                    where: {
                        productId: input.productId,
                        variantId,
                        isPrimary: true,
                    },
                    data: {
                        isPrimary: false,
                    },
                });
            }

            const highestOrder = await tx.productImage.aggregate({
                where: {
                    productId: input.productId,
                    variantId,
                },
                _max: {
                    displayOrder: true,
                },
            });

            const startingOrder =
                (highestOrder._max.displayOrder ?? -1) + 1;

            const now = new Date();

            const savedImages = [];

            for (const [index, uploaded] of uploadedImages.entries()) {
                const image = await tx.productImage.create({
                    data: {
                        productId: input.productId,
                        variantId,
                        imageUrl: uploaded.imageUrl,
                        altText: input.metadata.altText ?? null,
                        isPrimary: shouldSetPrimary && index === 0,
                        displayOrder: startingOrder + index,
                        createdAt: now,
                    },
                });

                savedImages.push(image);
            }

            return savedImages;
        });
    } catch (error) {
        // 5. Remove uploaded Cloudinary assets if anything fails.
        await Promise.allSettled(
            uploadedImages.map((uploaded) =>
                cloudinary.uploader.destroy(uploaded.publicId, {
                    resource_type: "image",
                })
            )
        );

        throw error;
    }
};

interface SetPrimaryProductImageInput {
    productId: bigint;
    imageId: bigint;
}

export const setPrimaryProductImage = async (
    input: SetPrimaryProductImageInput
) => {
    return prisma.$transaction(async (tx) => {
        // 1. Find the image and verify product ownership.
        const image = await tx.productImage.findFirst({
            where: {
                imageId: input.imageId,
                productId: input.productId,
            },
            select: {
                imageId: true,
                productId: true,
                variantId: true,
            },
        });

        if (!image) {
            throw new AppError(
                "Product image not found.",
                404
            );
        }

        // 2. Clear the primary flag only within the same image group.
        await tx.productImage.updateMany({
            where: {
                productId: input.productId,
                variantId: image.variantId,
                isPrimary: true,
            },
            data: {
                isPrimary: false,
            },
        });

        // 3. Set the selected image as primary.
        return tx.productImage.update({
            where: {
                imageId: input.imageId,
            },
            data: {
                isPrimary: true,
            },
        });
    });
};


interface DeleteProductImageInput {
    productId: bigint;
    imageId: bigint;
}

export const deleteProductImage = async (
    input: DeleteProductImageInput
) => {
    const deletedImage = await prisma.$transaction(async (tx) => {
        // 1. Find the image and verify product ownership.
        const image = await tx.productImage.findFirst({
            where: {
                imageId: input.imageId,
                productId: input.productId,
            },
            select: {
                imageId: true,
                productId: true,
                variantId: true,
                imageUrl: true,
                isPrimary: true,
            },
        });

        if (!image) {
            throw new AppError("Product image not found.", 404);
        }

        // 2. Delete the selected image from the database.
        await tx.productImage.delete({
            where: {
                imageId: input.imageId,
            },
        });

        // 3. If it was primary, promote the next image
        // in the same product/variant image group.
        if (image.isPrimary) {
            const nextImage = await tx.productImage.findFirst({
                where: {
                    productId: input.productId,
                    variantId: image.variantId,
                },
                orderBy: [
                    { displayOrder: "asc" },
                    { imageId: "asc" },
                ],
                select: {
                    imageId: true,
                },
            });

            if (nextImage) {
                await tx.productImage.update({
                    where: {
                        imageId: nextImage.imageId,
                    },
                    data: {
                        isPrimary: true,
                    },
                });
            }
        }

        return {
            imageId: image.imageId,
            productId: image.productId,
            imageUrl: image.imageUrl,
        };
    });

    // 4. Remove the image asset from Cloudinary.
    const publicId = getCloudinaryPublicIdFromUrl(
        deletedImage.imageUrl
    );

    try {
        const result = await cloudinary.uploader.destroy(
            publicId,
            { resource_type: "image" }
        );

        if (result.result !== "ok" && result.result !== "not found") {
            console.error(
                "Cloudinary image cleanup was unsuccessful:",
                publicId,
                result
            );
        }
    } catch (error) {
        console.error(
            "Cloudinary image cleanup failed:",
            publicId,
            error
        );
    }

    return {
        imageId: deletedImage.imageId,
        productId: deletedImage.productId,
    };
};
