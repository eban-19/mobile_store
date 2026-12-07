import { z } from "zod";

const bigIntId = (label: string) =>
    z
        .string()
        .regex(/^[1-9]\d*$/, `Invalid ${label} ID.`)
        .transform((value) => BigInt(value));

const inlineAddressSchema = z.object({
    recipientName: z.string().trim().min(1).max(150),
    phone: z.string().trim().min(7).max(30),
    region: z.string().trim().min(1).max(100).nullable().optional(),
    city: z.string().trim().min(1).max(100),
    subCity: z.string().trim().min(1).max(100).nullable().optional(),
    woreda: z.string().trim().min(1).max(100).nullable().optional(),
    specificAddress: z.string().trim().min(1).max(255).nullable().optional(),
    latitude: z.number().min(-90).max(90).nullable().optional(),
    longitude: z.number().min(-180).max(180).nullable().optional(),
});

export const checkoutSchema = z
    .object({
        locationId: bigIntId("location"),
        fulfillmentType: z.enum(["DELIVERY", "PICKUP"]),
        paymentMethod: z.enum([
            "CHAPA",
            "CASH_ON_DELIVERY",
            "CASH_AT_PICKUP",
        ]),
        customerName: z.string().trim().min(1).max(150),
        customerPhone: z.string().trim().min(7).max(30),
        customerEmail: z
            .string()
            .trim()
            .email("Invalid email address.")
            .max(150)
            .transform((value) => value.toLowerCase())
            .nullable()
            .optional(),
        customerNote: z.string().trim().max(2000).nullable().optional(),
        couponCode: z.preprocess(
            (v) => (typeof v === "string" && v.trim() === "" ? null : v),
            z
                .string()
                .trim()
                .min(1)
                .max(100)
                .transform((value) => value.toUpperCase())
                .nullable()
                .optional()
        ),
        addressId: bigIntId("address").optional(),
        address: inlineAddressSchema.optional(),
        returnUrl: z.string().trim().url("Invalid return URL.").optional(),
    })
    .superRefine((data, ctx) => {
        if (
            data.paymentMethod === "CASH_AT_PICKUP" &&
            data.fulfillmentType !== "PICKUP"
        ) {
            ctx.addIssue({
                code: "custom",
                message:
                    "CASH_AT_PICKUP is only available for PICKUP orders.",
                path: ["paymentMethod"],
            });
        }

        if (
            data.paymentMethod === "CASH_ON_DELIVERY" &&
            data.fulfillmentType !== "DELIVERY"
        ) {
            ctx.addIssue({
                code: "custom",
                message:
                    "CASH_ON_DELIVERY is only available for DELIVERY orders.",
                path: ["paymentMethod"],
            });
        }

        if (
            data.fulfillmentType === "DELIVERY" &&
            !data.addressId &&
            !data.address
        ) {
            ctx.addIssue({
                code: "custom",
                message:
                    "A delivery address (addressId or address) is required for DELIVERY orders.",
                path: ["address"],
            });
        }

        if (data.paymentMethod === "CHAPA" && !data.customerEmail) {
            ctx.addIssue({
                code: "custom",
                message:
                    "Customer email is required when paying with Chapa.",
                path: ["customerEmail"],
            });
        }
    });

export type CheckoutInput = z.infer<typeof checkoutSchema>;
