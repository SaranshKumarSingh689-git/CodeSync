import { z } from "zod";

// Password validation shared by registration and password updates
const passwordSchema = z
  .string()
  .min(12, "Password must contain at least 12 characters")
  .max(72, "Password cannot exceed 72 characters")
  .regex(/[a-z]/, "Must contain a lowercase letter")
  .regex(/[A-Z]/, "Must contain an uppercase letter")
  .regex(/[0-9]/, "Must contain a number")
  .regex(/[^A-Za-z0-9]/, "Must contain a special character")
  .refine(
    (password: string) => !/\s/.test(password),
    "Password cannot contain spaces"
  )
  .refine(
    (password: string) => Buffer.byteLength(password, "utf8") <= 72,
    "Password cannot exceed 72 bytes"
  );

// Registration schema
export const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must contain at least 2 characters")
      .max(50, "Name cannot exceed 50 characters")
      .regex(
        /^[\p{L}\p{M}]+(?:[ '-][\p{L}\p{M}]+)*$/u,
        "Name contains invalid characters"
      ),

    email: z
      .string()
      .trim()
      .toLowerCase()
      .email("Invalid email address")
      .max(254, "Email cannot exceed 254 characters"),

    password: passwordSchema,
  })
  .strict();

// Login schema
export const loginSchema = z
  .object({
    email: z
      .string()
      .trim()
      .toLowerCase()
      .email("Invalid email address")
      .max(254, "Email cannot exceed 254 characters"),

    password: z
      .string()
      .min(1, "Password is required")
      .max(72, "Invalid password"),
  })
  .strict();

// Inferred TypeScript types
export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
