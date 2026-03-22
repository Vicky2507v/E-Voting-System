const mongoose = require("mongoose");

const audiences = ["SINGLE_USER", "ALL_VOTERS", "ALL_ADMINS", "ALL_ADMINS_AND_VOTERS"];

const messageLogSchema = new mongoose.Schema(
  {
    senderId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    senderName: { type: String, required: true, trim: true },
    audience: { type: String, enum: audiences, required: true },
    targetUserId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    targetLabel: { type: String, trim: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    body: { type: String, required: true, trim: true, maxlength: 2000 },
    sendInApp: { type: Boolean, default: true },
    sendEmail: { type: Boolean, default: false },
    inAppCount: { type: Number, default: 0 },
    emailAttempted: { type: Number, default: 0 },
    emailSent: { type: Number, default: 0 },
    emailFailed: { type: Number, default: 0 },
    errors: [
      {
        email: { type: String, trim: true },
        message: { type: String, trim: true },
      },
    ],
  },
  { timestamps: true }
);

messageLogSchema.index({ createdAt: -1 });

const MessageLog = mongoose.model("MessageLog", messageLogSchema);

module.exports = { MessageLog, messageAudiences: audiences };
