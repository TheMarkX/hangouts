import { z } from "zod";

export const registerSchema = z.object({
  email: z
    .email("Please provide a valid email address.")
    .trim()
    .max(254)
    .transform((email) => email.toLowerCase()),

  password: z
    .string()
    .min(12, "Password must contain at least 12 characters.")
    .max(128, "Password cannot exceed 128 characters.")
    .regex(/[a-z]/, "Password must contain a lowercase letter.")
    .regex(/[A-Z]/, "Password must contain an uppercase letter.")
    .regex(/\d/, "Password must contain a number."),
});

export const loginSchema = z.object({
  email: z
    .email("Please provide a valid email address.")
    .trim()
    .max(254)
    .transform((email) => email.toLowerCase()),

  password: z
    .string()
    .min(1, "Password is required.")
    .max(128),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
