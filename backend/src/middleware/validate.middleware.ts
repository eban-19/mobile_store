import { Request, Response, NextFunction } from "express";
import { ZodType } from "zod";
import AppError from "../utils/app-error.js";

type RequestSource = "body" | "query" | "params";

const validate = (schema: ZodType, source: RequestSource = "body") => {
    return (req: Request, res: Response, next: NextFunction): void => {
        const input = source === "body" ? (req.body ?? {}) : req[source];
        const result = schema.safeParse(input);

        if (!result.success) {
            return next(
                new AppError(
                    "Request validation failed",
                    400,
                    true,
                    result.error.issues
                )
            );
        }

        // Preserve compatibility with existing controllers.
        res.locals.validatedData = result.data;

        // Store each request source separately when needed.
        if (source === "params") {
            res.locals.validatedParams = result.data;
        } else if (source === "body") {
            res.locals.validatedBody = result.data;
        } else {
            res.locals.validatedQuery = result.data;
        }

        next();
    };
};

export default validate;

