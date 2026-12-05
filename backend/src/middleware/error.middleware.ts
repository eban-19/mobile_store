import { ErrorRequestHandler } from "express";
import { MulterError } from "multer";

import AppError from "../utils/app-error.js";
import { env } from "../config/env.js";

const errorMiddleware: ErrorRequestHandler = (
    error: Error,
    _req,
    res,
    _next
) => {
    const isMulterError = error instanceof MulterError;

    let statusCode = 500;
    let message = "An unexpected error occurred.";

    if (error instanceof AppError) {
        statusCode = error.statusCode;
        message = error.message;
    } else if (isMulterError) {
        switch (error.code) {
            case "LIMIT_FILE_SIZE":
                statusCode = 413;
                message = "Uploaded file exceeds the permitted size limit.";
                break;

            case "LIMIT_FILE_COUNT":
                statusCode = 400;
                message = "You can upload a maximum of 10 images at a time.";
                break;

            case "LIMIT_UNEXPECTED_FILE":
                statusCode = 400;
                message = "Unexpected upload field or too many images.";
                break;

            default:
                statusCode = 400;
                message = "Invalid image upload request.";
        }
    } else if (!env.NODE_ENV || env.NODE_ENV !== "production") {
        message = error.message;
    }

    console.error(error);

    const isProduction = env.NODE_ENV === "production";

    res.status(statusCode).json({
        success: false,
        message,

        ...(error instanceof AppError && error.details
            ? { errors: error.details }
            : {}),

        ...(isProduction ? {} : { stack: error.stack }),
    });
};

export default errorMiddleware;