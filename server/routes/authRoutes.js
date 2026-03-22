const express = require("express");
const { z } = require("zod");

const { validate } = require("../middleware/validate");
const { authLimiter, otpRequestLimiter, passwordResetLimiter } = require("../middleware/rateLimits");
const { authRequired } = require("../middleware/auth");
const { asyncHandler } = require("../utils/asyncHandler");
const {
  login,
  me,
  requestRegistrationOtp,
  completeRegistration,
  forgotPassword,
  resetPassword,
} = require("../controllers/authController");

const router = express.Router();

const loginSchema = z.object({
  body: z.object({
    identifier: z.string().min(2).max(120),
    password: z.string().min(6).max(200),
  }),
  params: z.object({}).optional(),
  query: z.object({}).optional(),
});

const requestOtpSchema = z.object({
  body: z.object({
    email: z.string().email().max(200),
  }),
  params: z.object({}).optional(),
  query: z.object({}).optional(),
});

const completeRegisterSchema = z.object({
  body: z
    .object({
      fullName: z.string().min(2).max(120),
      email: z.string().email().max(200),
      password: z.string().min(8).max(200),
      confirmPassword: z.string().min(8).max(200),
      voterId: z.string().min(3).max(50),
      state: z.string().min(2).max(80),
      code: z.string().regex(/^\d{6}$/, "Enter the 6-digit code from your email"),
    })
    .refine((v) => v.password === v.confirmPassword, { message: "Passwords do not match", path: ["confirmPassword"] }),
  params: z.object({}).optional(),
  query: z.object({}).optional(),
});

const forgotSchema = z.object({
  body: z.object({
    email: z.string().email().max(200),
  }),
  params: z.object({}).optional(),
  query: z.object({}).optional(),
});

const resetSchema = z.object({
  body: z
    .object({
      token: z.string().min(10).max(200),
      password: z.string().min(8).max(200),
      confirmPassword: z.string().min(8).max(200),
    })
    .refine((v) => v.password === v.confirmPassword, { message: "Passwords do not match", path: ["confirmPassword"] }),
  params: z.object({}).optional(),
  query: z.object({}).optional(),
});

router.post("/login", authLimiter, validate(loginSchema), asyncHandler(login));
router.post("/register/request-otp", authLimiter, otpRequestLimiter, validate(requestOtpSchema), asyncHandler(requestRegistrationOtp));
router.post("/register/complete", authLimiter, validate(completeRegisterSchema), asyncHandler(completeRegistration));
router.post("/forgot-password", authLimiter, passwordResetLimiter, validate(forgotSchema), asyncHandler(forgotPassword));
router.post("/reset-password", authLimiter, validate(resetSchema), asyncHandler(resetPassword));
router.get("/me", authRequired, asyncHandler(me));

module.exports = { authRoutes: router };
