const mongoose = require("mongoose");

const candidateSchema = new mongoose.Schema(
  {
    candidateName: { type: String, required: true, trim: true, maxlength: 120 },
    partyName: { type: String, required: true, trim: true, maxlength: 120 },
    partyNameKey: { type: String, required: true, trim: true, lowercase: true, maxlength: 140, index: true },
    partyLogoPath: { type: String },
    candidateImagePath: { type: String },
    state: { type: String, required: true, trim: true, index: true },
    electionId: { type: mongoose.Schema.Types.ObjectId, ref: "Election", required: true, index: true },
    voteCount: { type: Number, default: 0, min: 0 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

candidateSchema.index({ electionId: 1, state: 1 });
candidateSchema.index({ electionId: 1, partyNameKey: 1 }, { unique: true });

candidateSchema.pre("validate", function ensureKeys(next) {
  if (!this.partyNameKey && this.partyName) this.partyNameKey = String(this.partyName).trim().toLowerCase();
  if (this.partyNameKey) this.partyNameKey = String(this.partyNameKey).trim().toLowerCase();
  next();
});

const Candidate = mongoose.model("Candidate", candidateSchema);

module.exports = { Candidate };

