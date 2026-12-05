import { RequestHandler } from "express";

import {
    getAdminLocations,
    getAdminLocationById,
    createLocation,
    updateLocation,
} from "../services/admin-locations.service.js";

import { jsonSafe } from "../utils/json-serializer.js";

import type {
    LocationListQuery,
    CreateLocationInput,
    UpdateLocationInput,
} from "../validators/admin-location.validator.js";

// List all store locations.
export const listAdminLocationsController: RequestHandler = async (
    _req,
    res
) => {
    const query = res.locals.validatedQuery as LocationListQuery;

    const locations = await getAdminLocations(query);

    res.status(200).json({
        success: true,
        message: "Store locations retrieved successfully.",
        data: jsonSafe(locations),
    });
};

// Get a single store location.
export const getAdminLocationController: RequestHandler = async (
    _req,
    res
) => {
    const { locationId } = res.locals.validatedParams as {
        locationId: bigint;
    };

    const location = await getAdminLocationById(locationId);

    res.status(200).json({
        success: true,
        message: "Store location retrieved successfully.",
        data: jsonSafe(location),
    });
};

// Create a store location.
export const createLocationController: RequestHandler = async (
    _req,
    res
) => {
    const input = res.locals.validatedBody as CreateLocationInput;

    const location = await createLocation(input);

    res.status(201).json({
        success: true,
        message: "Store location created successfully.",
        data: jsonSafe(location),
    });
};

// Update a store location.
export const updateLocationController: RequestHandler = async (
    _req,
    res
) => {
    const { locationId } = res.locals.validatedParams as {
        locationId: bigint;
    };

    const input = res.locals.validatedBody as UpdateLocationInput;

    const location = await updateLocation(locationId, input);

    res.status(200).json({
        success: true,
        message: "Store location updated successfully.",
        data: jsonSafe(location),
    });
};
