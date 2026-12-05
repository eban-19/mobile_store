import { z } from "zod";

const positiveInteger = z.coerce.number().int().min(1);

export const customerIdParamSchema = z.object({
    customerId: z
        .string()
        .regex(/^[1-9]\d*$/, "Invalid customer ID.")
        .transform((value) => BigInt(value)),
});

export const adminCustomerListQuerySchema = z.object({
    page: positiveInteger.default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    status: z.enum(["ACTIVE", "INACTIVE", "SUSPENDED"]).optional(),
    search: z.string().trim().min(1).max(100).optional(),
});

export const updateCustomerStatusSchema = z.object({
    status: z.enum(["ACTIVE", "INACTIVE", "SUSPENDED"]),
});

export type AdminCustomerListQuery = z.infer<
    typeof adminCustomerListQuerySchema
>;
export type UpdateCustomerStatusInput = z.infer<
    typeof updateCustomerStatusSchema
>;
