import "dotenv/config";
import type { SignOptions } from "jsonwebtoken";

const jwtSecret = process.env.JWT_SECRET;

if (!jwtSecret || jwtSecret.length < 32) {
  throw new Error("JWT_SECRET must be at least 32 characters long");
}

export const authConfig = {
  jwtSecret,
  jwtExpiresIn: "1d" as SignOptions["expiresIn"],
};