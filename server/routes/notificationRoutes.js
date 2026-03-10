const express = require("express");
const { z } = require("zod");

const { authRequired } = require("../middleware/auth");
const { roleRequired } = require("../middleware/roles");
const { validate } = require("../middleware/validate");
const { asyncHandler } = require("../utils/asyncHandler");
const { listNotifications, markRead, broadcast } = require("../controllers/notificationController");

const router = express.Router();
router.use(authRequired);

router.get("/", asyncHandler(listNotifications));

router.post(
  "/broadcast",
  roleRequired("SUPER_ADMIN"),
  validate(
    z.object({
      body: z.object({
        mode: z.enum(["role", "user"]),
        role: z.enum(["ADMIN", "VOTER"]).optional(),
        userId: z.string().min(1).optional(),
        channel: z.enum(["notification", "email", "both"]),
        title: z.string().min(2).max(120),
        message: z.string().min(2).max(500),
      }),
      params: z.object({}).optional(),
      query: z.object({}).optional(),
    }).refine((v) => (v.body.mode === "role" ? Boolean(v.body.role) : Boolean(v.body.userId)), {
      message: "Role or userId is required based on mode",
      path: ["body", "mode"],
    })
  ),
  asyncHandler(broadcast)
);

router.post(
  "/:id/read",
  validate(
    z.object({
      body: z.object({}).optional(),
      params: z.object({ id: z.string().min(1) }),
      query: z.object({}).optional(),
    })
  ),
  asyncHandler(markRead)
);

module.exports = { notificationRoutes: router };
