import { RequestHandler } from "express";
import {
    addProductToWishlist,
    getUserWishlist,
    removeProductFromWishlist,
    toggleProductInWishlist,
} from "../services/wishlist.service.js";
import { jsonSafe } from "../utils/json-serializer.js";

export const getWishlistController: RequestHandler = async (_req, res) => {
    const authUser = res.locals.authUser as { userId: bigint };
    const wishlist = await getUserWishlist(authUser.userId);

    res.status(200).json({
        success: true,
        message: "Wishlist retrieved successfully.",
        data: jsonSafe(wishlist),
    });
};

export const addWishlistItemController: RequestHandler = async (_req, res) => {
    const authUser = res.locals.authUser as { userId: bigint };
    const { productId } = res.locals.validatedParams as { productId: bigint };

    const wishlist = await addProductToWishlist(authUser.userId, productId);

    res.status(200).json({
        success: true,
        message: "Product added to wishlist.",
        data: jsonSafe(wishlist),
    });
};

export const removeWishlistItemController: RequestHandler = async (
    _req,
    res
) => {
    const authUser = res.locals.authUser as { userId: bigint };
    const { productId } = res.locals.validatedParams as { productId: bigint };

    const wishlist = await removeProductFromWishlist(authUser.userId, productId);

    res.status(200).json({
        success: true,
        message: "Product removed from wishlist.",
        data: jsonSafe(wishlist),
    });
};

export const toggleWishlistItemController: RequestHandler = async (
    _req,
    res
) => {
    const authUser = res.locals.authUser as { userId: bigint };
    const { productId } = res.locals.validatedParams as { productId: bigint };

    const result = await toggleProductInWishlist(authUser.userId, productId);

    res.status(200).json({
        success: true,
        message: result.saved
            ? "Product saved to wishlist."
            : "Product removed from wishlist.",
        data: jsonSafe(result),
    });
};
