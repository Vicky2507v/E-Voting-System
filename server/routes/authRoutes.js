const express = require("express");
const { z } = require("zod");

const { validate } = require("../middleware/validate");
const { authLimiter } = require("../middleware/rateLimits");
const { authRequired } = require("../middleware/auth");
const { makeUploader } = require("../middleware/upload");
const { asyncHandler } = require("../utils/asyncHandler");
const {
  login,
  requestRegistrationOtp,
  registerVoter,
  registerSuperAdmin,
  forgotPassword,
  resetPassword,
  changePassword,
  updateProfile,
  me,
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

const registerSchema = z.object({
  body: z
    .object({
      fullName: z.string().min(2).max(120),
      email: z.string().email().max(200),
      password: z.string().min(8).max(200),
      confirmPassword: z.string().min(8).max(200),
      voterId: z.string().min(3).max(50),
      state: z.string().min(2).max(80),
      otp: z.string().regex(/^\d{5}$/, "OTP must be 5 digits"),
    })
    .refine((v) => v.password === v.confirmPassword, { message: "Passwords do not match", path: ["confirmPassword"] }),
  params: z.object({}).optional(),
  query: z.object({}).optional(),
});

const idProofUpload = makeUploader({ subdir: "idproof", allowPdf: true });

router.post("/login", authLimiter, validate(loginSchema), asyncHandler(login));
router.post(
  "/register/request-otp",
  authLimiter,
  validate(
    z.object({
      body: z.object({ email: z.string().email().max(200) }),
      params: z.object({}).optional(),
      query: z.object({}).optional(),
    })
  ),
  asyncHandler(requestRegistrationOtp)
);
router.post("/register", authLimiter, idProofUpload.single("idProof"), validate(registerSchema), asyncHandler(registerVoter));
router.post(
  "/register-super-admin",
  authLimiter,
  validate(
    z.object({
      body: z
        .object({
          fullName: z.string().min(2).max(120),
          email: z.string().email().max(200),
          password: z.string().min(8).max(200),
          confirmPassword: z.string().min(8).max(200),
        })
        .refine((v) => v.password === v.confirmPassword, { message: "Passwords do not match", path: ["confirmPassword"] }),
      params: z.object({}).optional(),
      query: z.object({}).optional(),
    })
  ),
  asyncHandler(registerSuperAdmin)
);
router.post(
  "/forgot-password",
  authLimiter,
  validate(
    z.object({
      body: z.object({ identifier: z.string().min(2).max(120) }),
      params: z.object({}).optional(),
      query: z.object({}).optional(),
    })
  ),
  asyncHandler(forgotPassword)
);
router.post(
  "/reset-password",
  authLimiter,
  validate(
    z.object({
      body: z
        .object({
          token: z.string().min(10).max(200),
          password: z.string().min(8).max(200),
          confirmPassword: z.string().min(8).max(200),
        })
        .refine((v) => v.password === v.confirmPassword, { message: "Passwords do not match", path: ["confirmPassword"] }),
      params: z.object({}).optional(),
      query: z.object({}).optional(),
    })
  ),
  asyncHandler(resetPassword)
);
router.get("/me", authRequired, asyncHandler(me));
router.post(
  "/change-password",
  authRequired,
  validate(
    z.object({
      body: z
        .object({
          currentPassword: z.string().min(6).max(200),
          newPassword: z.string().min(8).max(200),
          confirmPassword: z.string().min(8).max(200),
        })
        .refine((v) => v.newPassword === v.confirmPassword, { message: "Passwords do not match", path: ["confirmPassword"] }),
      params: z.object({}).optional(),
      query: z.object({}).optional(),
    })
  ),
  asyncHandler(changePassword)
);
router.patch(
  "/profile",
  authRequired,
  validate(
    z.object({
      body: z.object({
        fullName: z.string().min(2).max(120).optional(),
        email: z.string().email().max(200).optional(),
        username: z.string().min(3).max(120).optional(),
        state: z.string().min(2).max(80).optional(),
      }),
      params: z.object({}).optional(),
      query: z.object({}).optional(),
    })
  ),
  asyncHandler(updateProfile)
);

module.exports = { authRoutes: router };
