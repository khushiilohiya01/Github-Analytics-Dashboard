import GithubCache, { CACHE_SECONDS } from "../models/GithubCache.js";
import { buildReport } from "../scoring/report.js";
import { fetchGitHubData } from "./github.js";

// Cached GitHub data is reused only if it is younger than maxAgeSeconds
export async function scanProfile(username, { maxAgeSeconds = CACHE_SECONDS } = {}) {
  const key = username.toLowerCase();

  // MongoDB can be late deleting old entries, so check the age here too
  const oldestAllowed = new Date(Date.now() - maxAgeSeconds * 1000);
  const cached = await GithubCache.findOne({ username: key, fetchedAt: { $gt: oldestAllowed } }).lean();
  if (cached) return buildReport(cached.data, cached.fetchedAt);

  const data = await fetchGitHubData(key);
  const fetchedAt = new Date();
  await GithubCache.updateOne({ username: key }, { data, fetchedAt }, { upsert: true });
  return buildReport(data, fetchedAt);
}
