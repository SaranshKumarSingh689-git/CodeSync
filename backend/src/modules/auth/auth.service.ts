import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

import prisma from "../../config/database";
import { authConfig } from "../../config/auth";

import type {
  RegisterInput,
  LoginInput,
} from "./auth.validation";

// ------------------------------
// REGISTER USER
// ------------------------------

export const registerUser = async (input: RegisterInput) => {
  const existingUser = await prisma.user.findUnique({
    where: {
      email: input.email,
    },
  });

  if (existingUser) {
    throw new Error("EMAIL_ALREADY_EXISTS");
  }

  const hashedPassword = await bcrypt.hash(input.password, 12);

  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      password: hashedPassword,
    },
    select: {
      id: true,
      name: true,
      email: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  return user;
};

// ------------------------------
// LOGIN USER
// ------------------------------

export const loginUser = async (input: LoginInput) => {
  // 1. Find user by email
  const user = await prisma.user.findUnique({
    where: {
      email: input.email,
    },
  });

  if (!user) {
    throw new Error("INVALID_CREDENTIALS");
  }

  // 2. Compare entered password with stored hash
  const isPasswordValid = await bcrypt.compare(
    input.password,
    user.password
  );

  if (!isPasswordValid) {
    throw new Error("INVALID_CREDENTIALS");
  }

  // 3. Generate JWT
  const token = jwt.sign(
    {
      sub: user.id,
    },
    authConfig.jwtSecret,
    {
      expiresIn: authConfig.jwtExpiresIn,
    }
  );

  // 4. Return token and safe user information
  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      createdAt: user.createdAt,
    },
  };
};