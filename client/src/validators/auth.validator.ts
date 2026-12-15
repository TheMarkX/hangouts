
import { z } from "zod";

const emailSchema = z
  .string()
  .trim()
  .pipe(
    z.email({
      error: "Enter a valid email address.",
    })
  );

export const loginFormSchema = z.object({
  email: emailSchema,

  password: z
    .string()
    .min(1, "Password is required."),
});

export const registerFormSchema = z
  .object({
    email: emailSchema,

    password: z
      .string()
      .min(12, "Password must contain at least 12 characters.")
      .max(128, "Password cannot exceed 128 characters.")
      .regex(/[a-z]/, "Include a lowercase letter.")
      .regex(/[A-Z]/, "Include an uppercase letter.")
      .regex(/\d/, "Include a number."),

    confirmPassword: z
      .string()
      .min(1, "Please confirm your password."),
  })
  .refine(
    (data) => data.password === data.confirmPassword,
    {
      message: "Passwords do not match.",
      path: ["confirmPassword"],
    }
  );
