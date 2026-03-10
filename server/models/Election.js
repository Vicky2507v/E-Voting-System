const mongoose = require("mongoose");

const electionSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    titleKey: { type: String, required: true, trim: true, lowercase: true, maxlength: 220, index: true },
    state: { type: String, required: true, trim: true, index: true },
    startDate: { type: Date, required: true, index: true },
    endDate: { type: Date, required: true, index: true },
    status: { type: String, enum: ["upcoming", "active", "paused", "closed"], default: "upcoming", index: true },
    isPaused: { type: Boolean, default: false },
    isEndedEarly: { type: Boolean, default: false },
    isReady: { type: Boolean, default: false },
    locked: { type: Boolean, default: false, index: true },
    isDeleted: { type: Boolean, default: false, index: true },
    deletedAt: { type: Date },
    deletedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

electionSchema.index({ state: 1, status: 1 });
electionSchema.index({ titleKey: 1 }, { unique: true });

electionSchema.pre("validate", function ensureKeys(next) {
  if (!this.titleKey && this.title) this.titleKey = String(this.title).trim().toLowerCase();
  if (this.titleKey) this.titleKey = String(this.titleKey).trim().toLowerCase();
  next();
});

const Election = mongoose.model("Election", electionSchema);

module.exports = { Election };
