import mongoose from "mongoose";

export const CACHE_SECONDS = 10 * 60;

const githubCacheSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true, lowercase: true },
  data: { type: mongoose.Schema.Types.Mixed, required: true },
  // "expires" makes a TTL index: MongoDB deletes the entry some time after this many seconds
  fetchedAt: { type: Date, required: true, expires: CACHE_SECONDS },
});

export default mongoose.model("GithubCache", githubCacheSchema);
