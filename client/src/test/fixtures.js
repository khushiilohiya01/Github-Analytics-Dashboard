// Data in the shapes the server sends
import { ok } from "./fakeServer.js";

const BREAKDOWN = { activity: 50, documentation: 50, presentation: 50, popularity: 50 };

export function makeUser(details = {}) {
  return { id: "user-1", name: "Ada Lovelace", email: "ada@example.com", ...details };
}

export function makeReport(username, { score = 72, name = null, scoringVersion = 1 } = {}) {
  return {
    scoringVersion,
    score,
    level: "Developing",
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

export function makeScan(id, score, scannedAt = "2026-12-01T10:00:00.000Z") {
  return { id, score, level: "Developing", breakdown: BREAKDOWN, scannedAt };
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

// The answers the dashboard loads. Every scan uses scoring version 1 unless "versions" says otherwise.
export function serveDashboard(server, { user, scans = [], tasks = [], versions = {} }) {
  server.on("GET /api/auth/me", ok({ user }));
  server.on("GET /api/scans", ok({ scans }));
  server.on("GET /api/tasks", ok({ tasks }));
  for (const { id } of scans) {
    server.on(`GET /api/scans/${id}`, ok({ scan: { id, scoringVersion: versions[id] ?? 1 } }));
  }
}
