
import { z } from "zod";

export const healthTestSchema = z.object({
    name: z.string().min(2, "Name must contain at least 2 characters"),
    email: z.email("Please provide a valid email address"),
});
