
import { SignJWT, jwtVerify } from "jose";
import { env } from "../config/env.js";

const secret = new TextEncoder().encode(env.JWT_SECRET);

export const generateToken = async (userId: bigint): Promise<string> => {
    return new SignJWT({})
        .setProtectedHeader({ alg: "HS256" })
        .setSubject(userId.toString())
        .setIssuedAt()
        .setExpirationTime(env.JWT_EXPIRES_IN)
        .sign(secret);
};

export const verifyToken = async (token: string): Promise<string> => {
    const { payload } = await jwtVerify(token, secret, {
        algorithms: ["HS256"],
    });

    if (!payload.sub) {
        throw new Error("Invalid authentication token.");
    }

    return payload.sub;
};
