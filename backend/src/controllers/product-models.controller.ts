import { Request, Response, NextFunction } from "express";
import AppError from "../utils/app-error.js";
import { saveProductModel3D } from "../services/product-models.service.js";

import {
    updateProductModel3DStatus,
    deleteProductModel3D,
} from "../services/product-models.service.js";

export const uploadProductModel3DController = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const params = res.locals.validatedParams as
            | { productId: bigint }
            | undefined;

        const metadata = res.locals.validatedBody;

        if (!params || !metadata) {
            throw new AppError(
                "Invalid product model parameters.",
                400
            );
        }

        if (!req.file) {
            throw new AppError(
                "Please select a 3D model file.",
                400
            );
        }

        const model = await saveProductModel3D({
            productId: params.productId,
            file: req.file,
            metadata,
        });

        res.status(201).json({
            success: true,
            message: "3D model uploaded successfully.",
            data: {
                modelId: model.modelId.toString(),
                productId: model.productId.toString(),
                variantId: model.variantId?.toString() ?? null,
                modelUrl: model.modelUrl,
                format: model.format,
                posterImageUrl: model.posterImageUrl,
                isActive: model.isActive,
                createdAt: model.createdAt,
            },
        });
    } catch (error) {
        next(error);
    }
};

export const updateProductModel3DStatusController = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const params = res.locals.validatedParams as
            | { productId: bigint; modelId: bigint }
            | undefined;

        const body = res.locals.validatedBody as
            | { isActive: boolean }
            | undefined;

        if (!params || !body) {
            throw new AppError(
                "Invalid 3D model status parameters.",
                400
            );
        }

        const model = await updateProductModel3DStatus({
            productId: params.productId,
            modelId: params.modelId,
            isActive: body.isActive,
        });

        res.status(200).json({
            success: true,
            message: body.isActive
                ? "3D model activated successfully."
                : "3D model deactivated successfully.",
            data: {
                modelId: model.modelId.toString(),
                productId: model.productId.toString(),
                variantId: model.variantId?.toString() ?? null,
                format: model.format,
                isActive: model.isActive,
            },
        });
    } catch (error) {
        next(error);
    }
};

export const deleteProductModel3DController = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const params = res.locals.validatedParams as
            | { productId: bigint; modelId: bigint }
            | undefined;

        if (!params) {
            throw new AppError(
                "Invalid 3D model parameters.",
                400
            );
        }

        const result = await deleteProductModel3D({
            productId: params.productId,
            modelId: params.modelId,
        });

        res.status(200).json({
            success: true,
            message: "3D model deleted successfully.",
            data: {
                modelId: result.modelId.toString(),
                productId: result.productId.toString(),
            },
        });
    } catch (error) {
        next(error);
    }
};