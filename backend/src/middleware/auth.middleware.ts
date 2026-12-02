import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

import { authConfig } from "../config/auth";

// Extended Express Request interface
export interface AuthenticatedRequest extends Request {
  userId: string;
}

export const authenticate = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  try {
    // 1. Extract Authorization header
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      res.status(401).json({
        success: false,
        message: "Authentication token is required",
      });
      return;
    }

    // 2. Extract token
    const token = authHeader.slice(7).trim();

    if (!token) {
      res.status(401).json({
        success: false,
        message: "Authentication token is missing",
      });
      return;
    }

    // 3. Verify JWT
    const decoded = jwt.verify(token, authConfig.jwtSecret);

    // 4. Validate JWT payload
    if (
      typeof decoded === "string" ||
      typeof decoded.sub !== "string" ||
      decoded.sub.length === 0
    ) {
      res.status(401).json({
        success: false,
        message: "Invalid authentication token",
      });
      return;
    }

    // 5. Attach authenticated user ID
    (req as AuthenticatedRequest).userId = decoded.sub;

    // 6. Pass control to the next middleware/controller
    next();

  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      res.status(401).json({
        success: false,
        message: "Authentication token has expired",
      });
      return;
    }

    res.status(401).json({
      success: false,
      message: "Invalid authentication token",
    });
  }
};
