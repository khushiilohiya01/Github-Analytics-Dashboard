// Data in the shapes the server sends
import { ok } from "./fakeServer.js";

const BREAKDOWN = { activity: 50, documentation: 50, presentation: 50, popularity: 50 };
const SCORING_VERSION = 2; // The server's current version

// The same levels as the server's getLevel()
function levelFor(score) {
  if (score >= 85) return "Standout";
  if (score >= 70) return "Strong";
  if (score >= 55) return "Rising";
  if (score >= 35) return "Growing";
  return "Getting started";
}

export function makeUser(details = {}) {
  return { id: "user-1", name: "Ada Lovelace", email: "ada@example.com", ...details };
}

export function makeReport(username, { score = 72, name = null } = {}) {
  return {
    scoringVersion: SCORING_VERSION,
    score,
    level: levelFor(score),
    scannedAt: "2026-12-01T10:00:00.000Z",
    truncated: false,
    profile: {
      username,
      name,
      avatarUrl: `https://avatars.example/${username}.png`,
      url: `https://github.com/${username}`,
      bio: null,
      type: "User",
      createdAt: "2020-01-01T00:00:00.000Z",
    },
    metrics: { publicRepos: 3, stars: 10, forks: 2, followers: 5, scoredRepos: 3, loadedRepos: 3 },
    breakdown: BREAKDOWN,
    checks: [],
    languages: [],
    showcaseRepos: [],
    repos: [],
  };
}

export function makeScan(id, score, scannedAt = "2026-12-01T10:00:00.000Z", scoringVersion = SCORING_VERSION) {
  return { id, scoringVersion, score, level: levelFor(score), breakdown: BREAKDOWN, scannedAt };
}

export function makeTask(id, title, status = "open") {
  return {
    id,
    username: "octocat",
    checkId: id,
    title,
    detail: `How to ${title.toLowerCase()}`,
    current: status === "open" ? 0 : 1,
    target: 1,
    pointsAvailable: 5,
    status,
    completedAt: status === "completed" ? "2026-12-01T10:00:00.000Z" : null,
  };
}

// The answers the dashboard loads
export function serveDashboard(server, { user, scans = [], tasks = [] }) {
  server.on("GET /api/auth/me", ok({ user }));
  server.on("GET /api/scans", ok({ scans }));
  server.on("GET /api/tasks", ok({ tasks }));
}
