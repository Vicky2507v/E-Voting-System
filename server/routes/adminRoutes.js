const express = require("express");
const { z } = require("zod");

const { authRequired } = require("../middleware/auth");
const { roleRequired } = require("../middleware/roles");
const { validate } = require("../middleware/validate");
const { asyncHandler } = require("../utils/asyncHandler");
const { listAdmins, createAdmin, deleteAdmin, listVoters, updateVoter, deleteVoter } = require("../controllers/adminController");

const router = express.Router();

router.use(authRequired);

router.get("/", roleRequired("SUPER_ADMIN"), asyncHandler(listAdmins));

router.post(
  "/",
  roleRequired("SUPER_ADMIN"),
  validate(
    z.object({
      body: z.object({
        fullName: z.string().min(2).max(120),
        email: z.string().email().max(200),
        password: z.string().min(8).max(200),
        state: z.string().min(2).max(80),
      }),
      params: z.object({}).optional(),
      query: z.object({}).optional(),
    })
  ),
  asyncHandler(createAdmin)
);

router.delete(
  "/:id",
  roleRequired("SUPER_ADMIN"),
  validate(
    z.object({
      body: z.object({}).optional(),
      params: z.object({ id: z.string().min(1) }),
      query: z.object({}).optional(),
    })
  ),
  asyncHandler(deleteAdmin)
);

router.get("/voters", roleRequired("ADMIN", "SUPER_ADMIN"), asyncHandler(listVoters));

router.put(
  "/voters/:id",
  roleRequired("ADMIN", "SUPER_ADMIN"),
  validate(
    z.object({
      body: z.object({
        fullName: z.string().min(2).max(120).optional(),
        email: z.string().email().max(200).optional(),
        voterId: z.string().min(3).max(50).optional(),
        state: z.string().min(2).max(80).optional(),
        isActive: z.boolean().optional(),
      }),
      params: z.object({ id: z.string().min(1) }),
      query: z.object({}).optional(),
    })
  ),
  asyncHandler(updateVoter)
);

router.delete(
  "/voters/:id",
  roleRequired("ADMIN", "SUPER_ADMIN"),
  validate(
    z.object({
      body: z.object({}).optional(),
      params: z.object({ id: z.string().min(1) }),
      query: z.object({}).optional(),
    })
  ),
  asyncHandler(deleteVoter)
);

module.exports = { adminRoutes: router };
