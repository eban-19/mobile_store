import { RequestHandler } from "express";

import {
    getAccountProfile,
    updateAccountProfile,
    changeAccountPassword,
    getAccountAddresses,
    createAccountAddress,
    updateAccountAddress,
    setDefaultAccountAddress,
    deleteAccountAddress,
} from "../services/account.service.js";

import { jsonSafe } from "../utils/json-serializer.js";

import type {
    UpdateProfileInput,
    ChangePasswordInput,
    CreateAddressInput,
    UpdateAddressInput,
} from "../validators/account.validator.js";

interface AuthContext {
    userId: bigint;
    roles: string[];
}

export const getAccountProfileController: RequestHandler = async (
    _req,
    res
) => {
    const authUser = res.locals.authUser as AuthContext;
    const profile = await getAccountProfile(authUser.userId);

    res.status(200).json({
        success: true,
        message: "Profile retrieved successfully.",
        data: jsonSafe(profile),
    });
};

export const updateAccountProfileController: RequestHandler = async (
    _req,
    res
) => {
    const authUser = res.locals.authUser as AuthContext;
    const input = res.locals.validatedBody as UpdateProfileInput;

    const profile = await updateAccountProfile(authUser.userId, input);

    res.status(200).json({
        success: true,
        message: "Profile updated successfully.",
        data: jsonSafe(profile),
    });
};

export const changeAccountPasswordController: RequestHandler = async (
    _req,
    res
) => {
    const authUser = res.locals.authUser as AuthContext;
    const input = res.locals.validatedBody as ChangePasswordInput;

    await changeAccountPassword(authUser.userId, input);

    res.status(200).json({
        success: true,
        message: "Password updated successfully.",
    });
};

export const listAccountAddressesController: RequestHandler = async (
    _req,
    res
) => {
    const authUser = res.locals.authUser as AuthContext;
    const addresses = await getAccountAddresses(authUser.userId);

    res.status(200).json({
        success: true,
        message: "Addresses retrieved successfully.",
        data: jsonSafe(addresses),
    });
};

export const createAccountAddressController: RequestHandler = async (
    _req,
    res
) => {
    const authUser = res.locals.authUser as AuthContext;
    const input = res.locals.validatedBody as CreateAddressInput;

    const address = await createAccountAddress(authUser.userId, input);

    res.status(201).json({
        success: true,
        message: "Address created successfully.",
        data: jsonSafe(address),
    });
};

export const updateAccountAddressController: RequestHandler = async (
    _req,
    res
) => {
    const authUser = res.locals.authUser as AuthContext;
    const { addressId } = res.locals.validatedParams as {
        addressId: bigint;
    };
    const input = res.locals.validatedBody as UpdateAddressInput;

    const address = await updateAccountAddress(
        authUser.userId,
        addressId,
        input
    );

    res.status(200).json({
        success: true,
        message: "Address updated successfully.",
        data: jsonSafe(address),
    });
};

export const setDefaultAccountAddressController: RequestHandler = async (
    _req,
    res
) => {
    const authUser = res.locals.authUser as AuthContext;
    const { addressId } = res.locals.validatedParams as {
        addressId: bigint;
    };

    const address = await setDefaultAccountAddress(
        authUser.userId,
        addressId
    );

    res.status(200).json({
        success: true,
        message: "Default address updated successfully.",
        data: jsonSafe(address),
    });
};

export const deleteAccountAddressController: RequestHandler = async (
    _req,
    res
) => {
    const authUser = res.locals.authUser as AuthContext;
    const { addressId } = res.locals.validatedParams as {
        addressId: bigint;
    };

    const deleted = await deleteAccountAddress(authUser.userId, addressId);

    res.status(200).json({
        success: true,
        message: "Address deleted successfully.",
        data: jsonSafe(deleted),
    });
};
