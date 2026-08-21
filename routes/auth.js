import express from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { register, login, me } from "../controllers/auth.js";
import auth from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: {
    message: "Too many authentication attempts"
  }
});

const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(8).max(100)
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1)
});

router.post(
  "/register",
  authLimiter,
  validate(registerSchema),
  register
);

router.post(
  "/login",
  authLimiter,
  validate(loginSchema),
  login
);

router.get("/me", auth, me);

export default router;