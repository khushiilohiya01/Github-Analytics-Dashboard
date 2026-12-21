import mongoose from "mongoose";

const { Mixed, ObjectId } = mongoose.Schema.Types;

const scanSchema = new mongoose.Schema({
  user: { type: ObjectId, ref: "User", required: true },
  username: { type: String, required: true, lowercase: true },
  scoringVersion: { type: Number, required: true },
  score: { type: Number, required: true },
  level: { type: String, required: true },
  breakdown: { type: Mixed, required: true },
  metrics: { type: Mixed, required: true },
  checks: { type: [Mixed], required: true },
  scannedAt: { type: Date, required: true },
});

// For reading a user's history, newest first. Scans that reuse the same GitHub data
// share a date, so _id decides their order.
scanSchema.index({ user: 1, username: 1, scannedAt: -1, _id: -1 });

export default mongoose.model("Scan", scanSchema);
