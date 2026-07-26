import { z } from "zod";

export const loginSchema = z.object({
  companySlug: z.string().trim().min(1),
  email: z.string().trim().email(),
  password: z.string().min(1),
});

export type LoginInput = z.infer<typeof loginSchema>;
