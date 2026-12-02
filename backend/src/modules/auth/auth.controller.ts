import type { Request, Response } from "express";

import { registerSchema } from "./auth.validation";
import { registerUser } from "./auth.service";
import { loginSchema } from "./auth.validation";
import { loginUser } from "./auth.service";

export const register = async (
  req: Request,
  res: Response
): Promise<void> => {
  // 1. Validate incoming request
  const validationResult = registerSchema.safeParse(req.body);

  if (!validationResult.success) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: validationResult.error.flatten().fieldErrors,
    });
    return;
  }

  try {
    // 2. Call registration service
    const user = await registerUser(validationResult.data);

    // 3. Return successful response
    res.status(201).json({
      success: true,
      message: "User registered successfully",
      data: {
        user,
      },
    });
  } catch (error: unknown) {
    // 4. Handle duplicate email
    if (
      error instanceof Error &&
      error.message === "EMAIL_ALREADY_EXISTS"
    ) {
      res.status(409).json({
        success: false,
        message: "Email is already registered",
      });
      return;
    }

    // 5. Handle concurrent duplicate registration
    const errorCode =
      typeof error === "object" &&
      error !== null &&
      "code" in error
        ? error.code
        : undefined;

    if (errorCode === "P2002") {
      res.status(409).json({
        success: false,
        message: "Email is already registered",
      });
      return;
    }

    // 6. Handle unexpected errors
    console.error("Registration error:", error);

    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
export const login = async (
  req: Request,
  res: Response
): Promise<void> => {
  // 1. Validate request body
  const validationResult = loginSchema.safeParse(req.body);

  if (!validationResult.success) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: validationResult.error.flatten().fieldErrors,
    });
    return;
  }

  try {
    // 2. Authenticate user
    const result = await loginUser(validationResult.data);

    // 3. Return JWT and user information
    res.status(200).json({
      success: true,
      message: "Login successful",
      data: result,
    });
  } catch (error: unknown) {
    if (
      error instanceof Error &&
      error.message === "INVALID_CREDENTIALS"
    ) {
      res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
      return;
    }

    console.error("Login error:", error);

    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};