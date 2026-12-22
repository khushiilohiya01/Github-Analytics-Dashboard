import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import request from "supertest";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import app from "../src/app.js";
import { profileLimitStore, scanSaveLimitStore } from "../src/middleware/rateLimit.js";
import GithubCache from "../src/models/GithubCache.js";
import Scan from "../src/models/Scan.js";
import Task from "../src/models/Task.js";
import User from "../src/models/User.js";
import { COOKIE_NAME } from "../src/utils/authToken.js";
import { useTestDatabase } from "./helpers/database.js";
import { useFakeGithub } from "./helpers/fakeGithub.js";

const TEST_SECRET = "a-secret-that-is-only-used-in-tests";
const MISSING_ID = "0123456789abcdef01234567";

useTestDatabase(User, GithubCache, Scan, Task);
const github = useFakeGithub();

let ada;

beforeAll(() => {
  process.env.JWT_SECRET = TEST_SECRET;
});

beforeEach(async () => {
  await Promise.all([User, GithubCache, Scan, Task].map((model) => model.deleteMany()));
  await Promise.all([profileLimitStore.resetAll(), scanSaveLimitStore.resetAll()]);
  ada = await logIn("ada@example.com", "ada");
});

// Makes a user directly, because hashing a real password is slow
async function logIn(email, githubUsername) {
  const user = await User.create({ name: "Test", email, passwordHash: "not a real hash", githubUsername });
  const cookie = `${COOKIE_NAME}=${jwt.sign({}, TEST_SECRET, { subject: user.id })}`;
  const send = (method, path, body) => request(app)[method](path).set("Cookie", cookie).send(body);
  return {
    id: user.id,
    send,
    track: (username) => send("put", "/api/tracked-profile", { username }),
    scan: () => send("post", "/api/scans"),
    scans: async () => (await send("get", "/api/scans")).body.scans,
    tasks: async () => (await send("get", "/api/tasks")).body.tasks,
  };
}

const ageCache = (seconds) => GithubCache.updateMany({}, { fetchedAt: new Date(Date.now() - seconds * 1000) });

// Scans again with new GitHub data
async function rescan(user = ada) {
  await GithubCache.deleteMany();
  return user.scan();
}

describe("access", () => {
  it.each([
    ["put", "/api/tracked-profile"],
    ["post", "/api/scans"],
    ["get", "/api/scans"],
    ["get", `/api/scans/${MISSING_ID}`],
    ["get", "/api/tasks"],
  ])("%s %s needs a login", async (method, path) => {
    const res = await request(app)[method](path).send({ username: "ada" });

    expect(res.status).toBe(401);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("never shows another user's data, even when both track the same profile", async () => {
    github.profile.bio = null;
    const { scanId } = (await ada.scan()).body;
    const bob = await logIn("bob@example.com", "ada");
    const res = await bob.send("get", `/api/scans/${scanId}`);

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: { message: "Scan not found" } });
    expect(await bob.scans()).toEqual([]);
    expect(await bob.tasks()).toEqual([]);
    expect(await ada.tasks()).toHaveLength(1);
  });

  it("does not change another user's tasks", async () => {
    github.profile.bio = null;
    const bob = await logIn("bob@example.com", "ada");
    await ada.scan();
    await bob.scan();
    github.profile.bio = "Developer";
    await rescan(bob);

    expect((await bob.tasks())[0].status).toBe("completed");
    expect((await ada.tasks())[0].status).toBe("open");
  });
});

describe("tracked profile", () => {
  it("saves a profile that exists, in lowercase", async () => {
    const res = await ada.track("GRACE");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ githubUsername: "grace" });
    expect((await User.findById(ada.id)).githubUsername).toBe("grace");
    expect((await ada.send("get", "/api/auth/me")).body.user.githubUsername).toBe("grace");
  });

  it.each([undefined, "", "-ada", "a/b", { $gt: "" }, ["grace"]])("rejects %j without calling GitHub", async (name) => {
    const res = await ada.track(name);

    expect(res.status).toBe(400);
    expect(res.body.error.fields.username).toEqual(expect.any(String));
    expect(fetch).not.toHaveBeenCalled();
  });

  it.each([
    [404, 404],
    [500, 502],
  ])("keeps the old profile when GitHub answers %i", async (githubStatus, status) => {
    github.status = githubStatus;

    expect((await ada.track("grace")).status).toBe(status);
    expect((await User.findById(ada.id)).githubUsername).toBe("ada");
  });

  it("keeps the old history when the profile changes", async () => {
    github.profile.bio = null;
    await ada.scan();
    await ada.track("grace");
    expect(await ada.scans()).toEqual([]);
    expect(await ada.tasks()).toEqual([]);

    // The first scan of the new profile is not compared with the old profile
    expect((await ada.scan()).body.scoreChange).toBeNull();

    await ada.track("ada");
    expect(await ada.scans()).toHaveLength(1);
    expect(await ada.tasks()).toHaveLength(1);
  });
});

describe("saving a scan", () => {
  it("returns the full report and saves the scan", async () => {
    const res = await ada.scan();
    const { scanId, report } = res.body;

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ scoreChange: null, completedTasks: [], reopenedTasks: [] });
    expect(report).toMatchObject({ profile: { username: "Ada" }, repos: expect.any(Array), scoringVersion: 2 });

    const { scoringVersion, score, level, breakdown, metrics, checks, scannedAt } = report;
    expect((await ada.send("get", `/api/scans/${scanId}`)).body).toEqual({
      scan: { id: scanId, username: "ada", scoringVersion, score, level, breakdown, metrics, checks, scannedAt },
    });
  });

  it("needs a tracked profile", async () => {
    const bob = await logIn("bob@example.com");
    const res = await bob.scan();

    expect(res.status).toBe(400);
    expect(res.body.error.message).toContain("track");
    expect(await bob.scans()).toEqual([]);
    expect(await bob.tasks()).toEqual([]);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("returns the score change since the previous scan", async () => {
    await ada.scan();
    github.profile.bio = null; // A bio is worth 5 points
    expect((await rescan()).body.scoreChange).toBe(-5);
    expect((await rescan()).body.scoreChange).toBe(0);
    github.profile.bio = "Developer";
    expect((await rescan()).body.scoreChange).toBe(5);
  });

  it("does not compare scores from different scoring versions", async () => {
    await ada.scan();
    await Scan.updateMany({}, { scoringVersion: 1 });

    expect((await rescan()).body.scoreChange).toBeNull();
  });

  it("saves nothing and changes no tasks when GitHub fails", async () => {
    github.profile.bio = null;
    await ada.scan();
    const before = await Task.find().lean();
    github.profile.bio = "Developer";
    github.status = 500;

    expect((await rescan()).status).toBe(502);
    expect(await Scan.countDocuments()).toBe(1);
    expect(await Task.find().lean()).toEqual(before);
  });

  it("allows each user 20 scans every 15 minutes", async () => {
    const bob = await logIn("bob@example.com", "ada");
    for (let i = 0; i < 20; i++) expect((await ada.scan()).status).toBe(201);
    const res = await ada.scan();

    expect(res.status).toBe(429);
    expect(res.body.error.message).toContain("Too many saved scans");
    expect(await Scan.countDocuments({ user: ada.id })).toBe(20);
    expect((await bob.scan()).status).toBe(201);
  });
});

describe("freshness", () => {
  it("reuses GitHub data that is under 60 seconds old", async () => {
    await ada.scan();
    const calls = fetch.mock.calls.length;
    await ageCache(30);
    await ada.scan();

    expect(fetch).toHaveBeenCalledTimes(calls);
  });

  it("gets new data after 60 seconds, while the public route keeps its 10 minutes", async () => {
    await ada.scan();
    const calls = fetch.mock.calls.length;

    await ageCache(5 * 60);
    expect((await request(app).get("/api/profiles/ada")).status).toBe(200);
    expect(fetch).toHaveBeenCalledTimes(calls);

    await ageCache(61);
    await ada.scan();
    expect(fetch).toHaveBeenCalledTimes(calls * 2);
  });
});

describe("history", () => {
  const savedScan = (minute) => ({
    user: ada.id,
    username: "ada",
    scoringVersion: 2,
    score: minute,
    level: "Growing",
    breakdown: { activity: 1 },
    metrics: { stars: 1 },
    checks: [],
    scannedAt: new Date(Date.UTC(2026, 0, 1, 0, minute)),
  });

  it("lists the newest 50 scans first, without the details", async () => {
    await Scan.insertMany(Array.from({ length: 51 }, (_, i) => savedScan(i)));
    const scans = await ada.scans();

    expect(scans.map((scan) => scan.score)).toEqual(Array.from({ length: 50 }, (_, i) => 50 - i));
    expect(Object.keys(scans[0])).toEqual(["id", "scoringVersion", "score", "level", "breakdown", "scannedAt"]);
  });

  it("includes the scoring version of each scan, so the client can tell which scores compare", async () => {
    await Scan.insertMany([savedScan(1), { ...savedScan(2), scoringVersion: 3 }]);

    expect((await ada.scans()).map((scan) => [scan.score, scan.scoringVersion])).toEqual([
      [2, 3],
      [1, 2],
    ]);
  });

  it.each(["1", "twelve-chars", "z".repeat(24), `${MISSING_ID}0`])("rejects the id %s", async (id) => {
    expect((await ada.send("get", `/api/scans/${id}`)).status).toBe(400);
  });

  it("answers 404 for a scan that does not exist", async () => {
    expect((await ada.send("get", `/api/scans/${MISSING_ID}`)).status).toBe(404);
  });
});

describe("tasks", () => {
  it("creates an open task for a failed check, and none for passed checks", async () => {
    github.profile.bio = null;
    await ada.scan();

    expect(await ada.tasks()).toEqual([
      {
        id: expect.any(String),
        username: "ada",
        checkId: "profile-bio",
        title: "Write a bio",
        detail: "Add a short bio to the GitHub profile.",
        current: 0,
        target: 1,
        pointsAvailable: 5,
        status: "open",
        completedAt: null,
      },
    ]);
  });

  it("updates the details of an open task", async () => {
    github.repos[0].description = null;
    github.repos[1].description = null;
    await ada.scan();
    const [before] = await ada.tasks();
    github.repos[0].description = "A project";
    const res = await rescan();
    const [after] = await ada.tasks();

    expect(before).toMatchObject({ checkId: "repo-descriptions", current: 1, target: 3 });
    expect(after).toMatchObject({ id: before.id, status: "open", current: 2 });
    expect(after.detail).toBe("Add a description to: repo-2.");
    expect(after.pointsAvailable).toBeLessThan(before.pointsAvailable);
    expect(res.body).toMatchObject({ completedTasks: [], reopenedTasks: [] });
  });

  it("completes a task when its check passes, and leaves it alone after that", async () => {
    github.profile.bio = null;
    await ada.scan();
    github.profile.bio = "Developer";
    const res = await rescan();
    const tasks = await ada.tasks();

    expect(tasks).toHaveLength(1);
    expect(tasks[0]).toMatchObject({ status: "completed", completedAt: res.body.report.scannedAt, current: 1 });
    expect(res.body.completedTasks).toEqual(tasks);
    expect(res.body.reopenedTasks).toEqual([]);

    expect((await rescan()).body.completedTasks).toEqual([]);
    expect(await ada.tasks()).toEqual(tasks);
  });

  it("reopens a completed task when its check fails again", async () => {
    github.profile.bio = null;
    await ada.scan();
    const [{ id }] = await ada.tasks();
    github.profile.bio = "Developer";
    await rescan();
    github.profile.bio = null;
    const res = await rescan();
    const tasks = await ada.tasks();

    expect(tasks).toHaveLength(1);
    expect(tasks[0]).toMatchObject({ id, status: "open", completedAt: null, current: 0, pointsAvailable: 5 });
    expect(res.body.reopenedTasks).toEqual(tasks);
    expect(res.body.completedTasks).toEqual([]);
  });

  it("lists open tasks by points, then completed tasks", async () => {
    // Worth 5 points, 3 points and 6 points
    github.profile = { name: null, bio: null };
    for (const repo of github.repos) repo.topics = [];
    await ada.scan();
    for (const repo of github.repos) repo.topics = ["web"];
    await rescan();

    expect((await ada.tasks()).map((task) => [task.checkId, task.status])).toEqual([
      ["profile-bio", "open"],
      ["profile-name", "open"],
      ["repo-topics", "completed"],
    ]);
  });

  it.each(["patch", "put", "post", "delete"])("cannot be changed by hand with %s", async (method) => {
    github.profile.bio = null;
    await ada.scan();
    const [task] = await ada.tasks();
    const res = await ada.send(method, `/api/tasks/${task.id}`, { status: "completed" });

    expect(res.status).toBe(404);
    expect(await ada.tasks()).toEqual([task]);
  });
});

describe("scans at the same time", () => {
  const scanTogether = (count) => Promise.all(Array.from({ length: count }, () => ada.scan()));

  it("never create duplicate tasks", async () => {
    github.profile = { name: null, bio: null };
    github.repos = [];
    const results = await scanTogether(5);

    expect(results.map((res) => res.status)).toEqual([201, 201, 201, 201, 201]);
    expect(await Scan.countDocuments()).toBe(5);
    const checkIds = (await ada.tasks()).map((task) => task.checkId);
    expect(checkIds).toHaveLength(8);
    expect(new Set(checkIds).size).toBe(8);
  });

  it("report a completed or reopened task only once", async () => {
    github.profile.bio = null;
    await ada.scan();

    github.profile.bio = "Developer";
    await GithubCache.deleteMany();
    const fixed = await scanTogether(3);
    expect(fixed.flatMap((res) => res.body.completedTasks)).toHaveLength(1);

    github.profile.bio = null;
    await GithubCache.deleteMany();
    const broken = await scanTogether(3);
    expect(broken.flatMap((res) => res.body.reopenedTasks)).toHaveLength(1);
    expect(await Task.countDocuments()).toBe(1);
  });

  it("are stopped by the database from saving the same task twice", async () => {
    const task = {
      user: new mongoose.Types.ObjectId(),
      username: "ada",
      checkId: "profile-bio",
      title: "Write a bio",
      detail: "Add a bio",
      current: 0,
      target: 1,
      pointsAvailable: 5,
      status: "open",
    };
    await Task.create(task);

    await expect(Task.create(task)).rejects.toMatchObject({ code: 11000 });
  });
});
