import { Router } from "express";
import type { AuthenticatedRequest } from "../../middleware/auth.middleware";
import { register, login } from "./auth.controller";

import {
  registerRateLimiter,
  loginRateLimiter,
} from "../../middleware/rateLimiter";

import { authenticate } from "../../middleware/auth.middleware";

const router = Router();

router.post("/register", registerRateLimiter, register);
router.post("/login", loginRateLimiter, login);

// Temporary JWT middleware test
router.get("/verify", authenticate, (req, res) => {
  const authenticatedReq = req as AuthenticatedRequest;

  res.status(200).json({
    success: true,
    message: "Authentication successful",
    userId: authenticatedReq.userId,
  });
});
export default router;