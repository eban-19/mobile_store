import { Request, Response, NextFunction } from "express";
import AppError from "../utils/app-error.js";

import {
    saveProductImages,
    setPrimaryProductImage,
    deleteProductImage,
} from "../services/product-images.service.js";

export const uploadProductImagesController = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const productId = res.locals.validatedParams?.productId as
            | bigint
            | undefined;

        const metadata = res.locals.validatedBody;

        const files = req.files as Express.Multer.File[] | undefined;

        if (productId === undefined) {
            throw new AppError("Invalid product ID.", 400);
        }

        if (!metadata) {
            throw new AppError("Invalid image metadata.", 400);
        }

        const images = await saveProductImages({
            productId,
            files: files ?? [],
            metadata,
        });

        res.status(201).json({
            success: true,
            message: "Product images uploaded successfully.",
            data: images.map((image) => ({
                imageId: image.imageId.toString(),
                productId: image.productId.toString(),
                variantId: image.variantId?.toString() ?? null,
                imageUrl: image.imageUrl,
                altText: image.altText,
                isPrimary: image.isPrimary,
                displayOrder: image.displayOrder,
                createdAt: image.createdAt,
            })),
        });
    } catch (error) {
        next(error);
    }
};

export const setPrimaryProductImageController = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const params = res.locals.validatedParams as
            | { productId: bigint; imageId: bigint }
            | undefined;

        if (!params) {
            throw new AppError("Invalid image parameters.", 400);
        }

        const image = await setPrimaryProductImage({
            productId: params.productId,
            imageId: params.imageId,
        });

        res.status(200).json({
            success: true,
            message: "Primary product image updated successfully.",
            data: {
                imageId: image.imageId.toString(),
                productId: image.productId.toString(),
                variantId: image.variantId?.toString() ?? null,
                imageUrl: image.imageUrl,
                altText: image.altText,
                isPrimary: image.isPrimary,
                displayOrder: image.displayOrder,
                createdAt: image.createdAt,
            },
        });
    } catch (error) {
        next(error);
    }
};


export const deleteProductImageController = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const params = res.locals.validatedParams as
            | { productId: bigint; imageId: bigint }
            | undefined;

        if (!params) {
            throw new AppError(
                "Invalid image parameters.",
                400
            );
        }

        const deletedImage = await deleteProductImage({
            productId: params.productId,
            imageId: params.imageId,
        });

        res.status(200).json({
            success: true,
            message: "Product image deleted successfully.",
            data: {
                imageId: deletedImage.imageId.toString(),
                productId: deletedImage.productId.toString(),
            },
        });
    } catch (error) {
        next(error);
    }
};
