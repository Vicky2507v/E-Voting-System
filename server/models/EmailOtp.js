const mongoose = require("mongoose");

const purposes = ["REGISTER"];

const emailOtpSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    purpose: { type: String, enum: purposes, required: true },
    codeHash: { type: String, required: true },
    expiresAt: { type: Date, required: true, index: true },
    attempts: { type: Number, default: 0, max: 10 },
  },
  { timestamps: true }
);

emailOtpSchema.index({ email: 1, purpose: 1, createdAt: -1 });

const EmailOtp = mongoose.model("EmailOtp", emailOtpSchema);

module.exports = { EmailOtp, otpPurposes: purposes };
