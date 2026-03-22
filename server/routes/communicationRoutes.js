const express = require("express");
const { z } = require("zod");

const { authRequired } = require("../middleware/auth");
const { roleRequired } = require("../middleware/roles");
const { validate } = require("../middleware/validate");
const { asyncHandler } = require("../utils/asyncHandler");
const { searchUsers, sendCommunications, listCommunicationHistory } = require("../controllers/communicationController");

const router = express.Router();
router.use(authRequired, roleRequired("ADMIN", "SUPER_ADMIN"));

const searchSchema = z.object({
  body: z.object({}).optional(),
  params: z.object({}).optional(),
  query: z.object({
    q: z.string().max(80).optional(),
    roleFilter: z.enum(["ADMIN", "VOTER"]).optional(),
  }),
});

const sendSchema = z.object({
  body: z
    .object({
      audience: z.enum(["SINGLE_USER", "ALL_VOTERS", "ALL_ADMINS", "ALL_ADMINS_AND_VOTERS"]),
      targetUserId: z.string().optional(),
      title: z.string().min(2).max(120),
      message: z.string().min(2).max(2000),
      channels: z
        .object({
          inApp: z.boolean().optional(),
          email: z.boolean().optional(),
        })
        .optional(),
    })
    .superRefine((val, ctx) => {
      if (val.audience === "SINGLE_USER" && !val.targetUserId) {
        ctx.addIssue({ code: "custom", message: "targetUserId is required", path: ["targetUserId"] });
      }
    }),
  params: z.object({}).optional(),
  query: z.object({}).optional(),
});

router.get("/users/search", validate(searchSchema), asyncHandler(searchUsers));
router.post("/send", validate(sendSchema), asyncHandler(sendCommunications));
router.get("/history", asyncHandler(listCommunicationHistory));

module.exports = { communicationRoutes: router };
