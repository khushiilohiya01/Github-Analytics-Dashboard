import Scan from "../models/Scan.js";
import { scanProfile } from "../services/profileScan.js";
import { syncTasks } from "../services/taskSync.js";
import { HttpError } from "../utils/httpError.js";
import { publicTask } from "./taskController.js";

const MAX_AGE_SECONDS = 60; // A fix on GitHub should show up in the next scan
const HISTORY_SIZE = 50;
const NEWEST_FIRST = { scannedAt: -1, _id: -1 };
const SCAN_ID = /^[a-f\d]{24}$/i;

export async function createScan(req, res) {
  const { _id: user, githubUsername: username } = req.user;
  if (!username) throw new HttpError(400, "Choose a GitHub profile to track first");

  // If GitHub fails, this throws before anything is saved
  const report = await scanProfile(username, { maxAgeSeconds: MAX_AGE_SECONDS });
  const { scoringVersion, score, level, breakdown, metrics, checks, scannedAt } = report;

  const previous = await Scan.findOne({ user, username }).sort(NEWEST_FIRST).lean();
  const scan = await Scan.create({
    user,
    username,
    scoringVersion,
    score,
    level,
    breakdown,
    metrics,
    checks,
    scannedAt,
  });
  const { completed, reopened } = await syncTasks(user, username, checks, scan.scannedAt);

  res.status(201).json({
    scanId: scan.id,
    report,
    // Scores from different scoring versions cannot be compared
    scoreChange: previous?.scoringVersion === scoringVersion ? score - previous.score : null,
    completedTasks: completed.map(publicTask),
    reopenedTasks: reopened.map(publicTask),
  });
}

export async function listScans(req, res) {
  const { _id: user, githubUsername: username } = req.user;
  if (!username) return res.json({ scans: [] });

  const scans = await Scan.find({ user, username })
    .sort(NEWEST_FIRST)
    .limit(HISTORY_SIZE)
    .select("scoringVersion score level breakdown scannedAt")
    .lean();
  res.json({
    scans: scans.map(({ _id, scoringVersion, score, level, breakdown, scannedAt }) => ({
      id: _id,
      scoringVersion,
      score,
      level,
      breakdown,
      scannedAt,
    })),
  });
}

export async function getScan(req, res) {
  if (!SCAN_ID.test(req.params.id)) throw new HttpError(400, "This scan id is not valid");

  // Someone else's scan gets the same answer as a missing one
  const scan = await Scan.findOne({ _id: req.params.id, user: req.user._id }).lean();
  if (!scan) throw new HttpError(404, "Scan not found");

  const { _id, username, scoringVersion, score, level, breakdown, metrics, checks, scannedAt } = scan;
  res.json({
    scan: { id: _id, username, scoringVersion, score, level, breakdown, metrics, checks, scannedAt },
  });
}
