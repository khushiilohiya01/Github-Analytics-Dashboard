import User from "../models/User.js";
import { findGitHubUser } from "../services/github.js";

// Scans and tasks of an earlier profile are kept, and show again if the user switches back
export async function setTrackedProfile(req, res) {
  const profile = await findGitHubUser(req.body.username);
  const githubUsername = profile.login.toLowerCase();

  await User.updateOne({ _id: req.user._id }, { githubUsername });
  res.json({ githubUsername });
}
