import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    // select: false leaves the hash out of query results unless we ask for it
    passwordHash: { type: String, required: true, select: false },
    // The one GitHub profile this user tracks, if they have chosen one
    githubUsername: { type: String, trim: true, lowercase: true },
  },
  { timestamps: true },
);

export default mongoose.model("User", userSchema);
