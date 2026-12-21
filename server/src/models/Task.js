import mongoose from "mongoose";

const taskSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    username: { type: String, required: true, lowercase: true },
    checkId: { type: String, required: true },
    title: { type: String, required: true },
    detail: { type: String, required: true },
    current: { type: Number, required: true },
    target: { type: Number, required: true },
    pointsAvailable: { type: Number, required: true },
    status: { type: String, enum: ["open", "completed"], required: true },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

// One task per check, even when two scans run at the same time
taskSchema.index({ user: 1, username: 1, checkId: 1 }, { unique: true });

export default mongoose.model("Task", taskSchema);
