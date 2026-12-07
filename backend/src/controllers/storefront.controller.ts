import { RequestHandler } from "express";

import {
    getStorefrontSettings,
    updateStorefrontSettings,
    uploadStorefrontHeroImage,
    deleteStorefrontHeroImage,
    uploadStorefrontHeroModel,
    deleteStorefrontHeroModel,
} from "../services/storefront.service.js";
import { jsonSafe } from "../utils/json-serializer.js";
import type { UpdateStorefrontSettingsInput } from "../validators/storefront.validator.js";

interface AuthContext {
    userId: bigint;
    roles: string[];
}

export const getPublicStorefrontController: RequestHandler = async (
    _req,
    res
) => {
    const settings = await getStorefrontSettings();

    res.status(200).json({
        success: true,
        message: "Storefront settings retrieved successfully.",
        data: jsonSafe(settings),
    });
};

export const getAdminStorefrontController: RequestHandler = async (
    _req,
    res
) => {
    const settings = await getStorefrontSettings();

    res.status(200).json({
        success: true,
        message: "Storefront settings retrieved successfully.",
        data: jsonSafe(settings),
    });
};

export const updateAdminStorefrontController: RequestHandler = async (
    _req,
    res
) => {
    const authUser = res.locals.authUser as AuthContext;
    const input = res.locals.validatedBody as UpdateStorefrontSettingsInput;

    const settings = await updateStorefrontSettings(input, authUser.userId);

    res.status(200).json({
        success: true,
        message: "Storefront settings updated successfully.",
        data: jsonSafe(settings),
    });
};

export const uploadStorefrontHeroImageController: RequestHandler = async (
    req,
    res
) => {
    const authUser = res.locals.authUser as AuthContext;
    const settings = await uploadStorefrontHeroImage(
        req.file,
        authUser.userId
    );

    res.status(200).json({
        success: true,
        message: "Storefront hero image uploaded successfully.",
        data: jsonSafe(settings),
    });
};

export const deleteStorefrontHeroImageController: RequestHandler = async (
    _req,
    res
) => {
    const authUser = res.locals.authUser as AuthContext;
    const settings = await deleteStorefrontHeroImage(authUser.userId);

    res.status(200).json({
        success: true,
        message: "Storefront hero image removed successfully.",
        data: jsonSafe(settings),
    });
};

export const uploadStorefrontHeroModelController: RequestHandler = async (
    req,
    res
) => {
    const authUser = res.locals.authUser as AuthContext;
    const settings = await uploadStorefrontHeroModel(
        req.file,
        authUser.userId
    );

    res.status(200).json({
        success: true,
        message: "Storefront 3D hero model uploaded successfully.",
        data: jsonSafe(settings),
    });
};

export const deleteStorefrontHeroModelController: RequestHandler = async (
    _req,
    res
) => {
    const authUser = res.locals.authUser as AuthContext;
    const settings = await deleteStorefrontHeroModel(authUser.userId);

    res.status(200).json({
        success: true,
        message: "Storefront 3D hero model removed successfully.",
        data: jsonSafe(settings),
    });
};
