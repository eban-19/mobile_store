import { RequestHandler } from "express";
import {
    getBrands,
    getCategories,
    getPublicLocations,
} from "../services/catalog.service.js";
import { jsonSafe } from "../utils/json-serializer.js";

export const listBrands: RequestHandler = async (_req, res) => {
    const brands = await getBrands();

    res.status(200).json({
        success: true,
        message: "Brands retrieved successfully",
        data: jsonSafe(brands),
    });
};

export const listCategories: RequestHandler = async (_req, res) => {
    const categories = await getCategories();

    res.status(200).json({
        success: true,
        message: "Categories retrieved successfully",
        data: jsonSafe(categories),
    });
};

export const listPublicLocations: RequestHandler = async (_req, res) => {
    const locations = await getPublicLocations();

    res.status(200).json({
        success: true,
        message: "Store locations retrieved successfully",
        data: jsonSafe(locations),
    });
};