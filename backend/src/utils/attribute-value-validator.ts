import type { AttributeDataType } from "../../generated/prisma/client.js";
import AppError from "./app-error.js";

// Validate an attribute or specification string value against its AttributeDataType.
export const validateValueForAttributeDataType = (
    dataType: AttributeDataType,
    value: string,
    attributeId: bigint,
    attributeName: string
): void => {
    if (dataType === "TEXT") {
        if (value.trim().length === 0) {
            throw new AppError(
                `Value for "${attributeName}" cannot be empty.`,
                400,
                true,
                {
                    attributeId: attributeId.toString(),
                    dataType,
                }
            );
        }

        return;
    }

    if (dataType === "NUMBER") {
        const isValidNumber =
            /^-?\d+(?:\.\d+)?$/.test(value) &&
            Number.isFinite(Number(value));

        if (!isValidNumber) {
            throw new AppError(
                `Value for "${attributeName}" must be a valid numeric string.`,
                400,
                true,
                {
                    attributeId: attributeId.toString(),
                    dataType,
                }
            );
        }

        return;
    }

    if (dataType === "BOOLEAN") {
        if (value !== "true" && value !== "false") {
            throw new AppError(
                `Value for "${attributeName}" must be "true" or "false".`,
                400,
                true,
                {
                    attributeId: attributeId.toString(),
                    dataType,
                }
            );
        }
    }
};
