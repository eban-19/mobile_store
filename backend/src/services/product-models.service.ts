import { prisma } from "../config/prisma.js";
import cloudinary from "../config/cloudinary.js";
import { uploadProductModelFile, getCloudinaryRawPublicIdFromUrl } from "./model-upload.service.js";
import AppError from "../utils/app-error.js";
import type { CreateProductModel3DInput } from "../validators/product-model.validator.js";

interface SaveProductModel3DInput {
    productId: bigint;
    file: Express.Multer.File;
    metadata: CreateProductModel3DInput;
}

export const saveProductModel3D = async (
    input: SaveProductModel3DInput
) => {
    if (!input.file) {
        throw new AppError(
            "Please upload a 3D model file.",
            400
        );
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
            "Models cannot be uploaded to an archived product.",
            409
        );
    }

    console.log("3D model upload metadata:", {
        productId: input.productId.toString(),
        variantId: input.metadata.variantId?.toString(),
        variantIdType: typeof input.metadata.variantId,
    });

    // 2. Verify variant ownership and activity.
    if (input.metadata.variantId !== undefined) {
        console.log("Incoming IDs:", {
            productId: input.productId.toString(),
            variantId: input.metadata.variantId.toString(),
            productIdType: typeof input.productId,
            variantIdType: typeof input.metadata.variantId,
        });

        const allVariants = await prisma.productVariant.findMany({
            where: {
                productId: input.productId,
            },
            select: {
                productId: true,
                variantId: true,
                sku: true,
                isActive: true,
            },
        });

        console.log("Variants found for product:", allVariants.map((variant) => ({
            productId: variant.productId.toString(),
            variantId: variant.variantId.toString(),
            sku: variant.sku,
            isActive: variant.isActive,
        })));

        const variant = await prisma.productVariant.findUnique({
            where: {
                productId_variantId: {
                    productId: input.productId,
                    variantId: input.metadata.variantId,
                },
            },
            select: {
                productId: true,
                variantId: true,
                isActive: true,
            },
        });

        console.log("Exact variant lookup:", variant);

        if (!variant || !variant.isActive) {
            throw new AppError(
                "The selected variant does not exist, is inactive, or does not belong to this product.",
                400
            );
        }
    }

    // 3. Upload the model to Cloudinary.
    const uploaded = await uploadProductModelFile({
        buffer: input.file.buffer,
        originalname: input.file.originalname,
    });

    try {
        // 4. Save model metadata in MySQL.
        return await prisma.productModel3D.create({
            data: {
                productId: input.productId,
                variantId: input.metadata.variantId ?? null,
                modelUrl: uploaded.modelUrl,
                format: uploaded.format,
                posterImageUrl:
                    input.metadata.posterImageUrl ?? null,
                isActive: true,
                createdAt: new Date(),
            },
        });
    } catch (error) {
        // 5. Remove the uploaded Cloudinary asset if DB save fails.
        try {
            await cloudinary.uploader.destroy(
                uploaded.publicId,
                { resource_type: "raw" }
            );
        } catch (cleanupError) {
            console.error(
                "Failed to clean up uploaded 3D model:",
                uploaded.publicId,
                cleanupError
            );
        }

        throw error;
    }
};

interface UpdateProductModel3DStatusInput {
    productId: bigint;
    modelId: bigint;
    isActive: boolean;
}

export const updateProductModel3DStatus = async (
    input: UpdateProductModel3DStatusInput
) => {
    const model = await prisma.productModel3D.findFirst({
        where: {
            modelId: input.modelId,
            productId: input.productId,
        },
        select: {
            modelId: true,
        },
    });

    if (!model) {
        throw new AppError("3D model not found.", 404);
    }

    return prisma.productModel3D.update({
        where: {
            modelId: input.modelId,
        },
        data: {
            isActive: input.isActive,
        },
        select: {
            modelId: true,
            productId: true,
            variantId: true,
            format: true,
            isActive: true,
        },
    });
};

interface DeleteProductModel3DInput {
    productId: bigint;
    modelId: bigint;
}

export const deleteProductModel3D = async (
    input: DeleteProductModel3DInput
) => {
    const deletedModel = await prisma.$transaction(
        async (tx) => {
            const model = await tx.productModel3D.findFirst({
                where: {
                    modelId: input.modelId,
                    productId: input.productId,
                },
                select: {
                    modelId: true,
                    productId: true,
                    modelUrl: true,
                },
            });

            if (!model) {
                throw new AppError("3D model not found.", 404);
            }

            await tx.productModel3D.delete({
                where: {
                    modelId: input.modelId,
                },
            });

            return model;
        }
    );

    const publicId = getCloudinaryRawPublicIdFromUrl(
        deletedModel.modelUrl
    );

    try {
        const result = await cloudinary.uploader.destroy(
            publicId,
            {
                resource_type: "raw",
            }
        );

        if (
            result.result !== "ok" &&
            result.result !== "not found"
        ) {
            console.error(
                "Cloudinary 3D model cleanup was unsuccessful:",
                publicId,
                result
            );
        }
    } catch (error) {
        console.error(
            "Cloudinary 3D model cleanup failed:",
            publicId,
            error
        );
    }

    return {
        modelId: deletedModel.modelId,
        productId: deletedModel.productId,
    };
};