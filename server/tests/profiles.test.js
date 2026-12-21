import request from "supertest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import app from "../src/app.js";
import { profileLimitStore } from "../src/middleware/rateLimit.js";
import GithubCache from "../src/models/GithubCache.js";
import { useTestDatabase } from "./helpers/database.js";

const TOKEN = "token-only-used-in-tests";

useTestDatabase(GithubCache);

// A pretend GitHub. Each test can change these answers.
let github;

const reply = (status, body, headers) => new Response(JSON.stringify(body), { status, headers });

function makeRepo(number, changes) {
  return {
    name: `repo-${number}`,
    full_name: `Ada/repo-${number}`,
    html_url: `https://github.com/Ada/repo-${number}`,
    description: "A project",
    language: "JavaScript",
    stargazers_count: 1,
    forks_count: 0,
    topics: ["web"],
    license: { name: "MIT License" },
    homepage: "example.com",
    pushed_at: new Date(Date.now() - number * 60000).toISOString(),
    fork: false,
    archived: false,
    unwanted_detail: "should not be returned",
    ...changes,
  };
}

function setRepos(count) {
  github.repos = Array.from({ length: count }, (_, i) => makeRepo(i + 1));
}

function answer(url) {
  const { pathname, searchParams } = new URL(url);
  if (pathname.endsWith("/readme")) return github.readme(pathname);
  if (pathname.endsWith("/repos")) {
    const start = (searchParams.get("page") - 1) * 100;
    return reply(200, github.repos.slice(start, start + 100));
  }
  return github.profile();
}

beforeEach(async () => {
  github = {
    repos: [],
    readme: () => reply(200, { size: 500 }),
    profile: () =>
      reply(200, {
        login: "Ada",
        name: "Ada",
        bio: "Developer",
        type: "User",
        avatar_url: "https://avatars.githubusercontent.com/u/1",
        html_url: "https://github.com/Ada",
        blog: "",
        location: null,
        company: null,
        followers: 9,
        public_repos: github.repos.length,
        created_at: "2020-01-01T00:00:00Z",
        unwanted_detail: "should not be returned",
      }),
  };
  setRepos(3);
  process.env.GITHUB_TOKEN = TOKEN;
  vi.stubGlobal("fetch", vi.fn(async (url) => answer(url)));
  vi.spyOn(console, "error").mockImplementation(() => {});
  await GithubCache.deleteMany();
  await profileLimitStore.resetAll();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const scan = (username = "ada") => request(app).get(`/api/profiles/${username}`);
const requestedUrls = () => fetch.mock.calls.map(([url]) => url);

describe("successful scan", () => {
  it("returns the whole report without raw GitHub data or the token", async () => {
    const res = await scan();

    expect(res.status).toBe(200);
    expect(Object.keys(res.body)).toEqual([
      "scoringVersion",
      "scannedAt",
      "profile",
      "score",
      "level",
      "breakdown",
      "metrics",
      "checks",
      "languages",
      "showcaseRepos",
      "repos",
      "truncated",
    ]);
    expect(res.body).toMatchObject({ scoringVersion: 2, truncated: false, profile: { username: "Ada" } });
    expect(res.body.showcaseRepos[0]).toMatchObject({ hasReadme: true, liveUrl: "https://example.com/" });
    expect(res.text).not.toContain("unwanted_detail");
    expect(res.text).not.toContain(TOKEN);
  });

  it("sends the token only to GitHub's API", async () => {
    await scan();

    for (const [url, options] of fetch.mock.calls) {
      expect(url.startsWith("https://api.github.com/")).toBe(true);
      expect(options.headers.Authorization).toBe(`Bearer ${TOKEN}`);
    }
  });

  it("does not treat an email address or other text as a live link", async () => {
    const homepages = ["me@example.com", "javascript:alert(1)", "not a link", " "];
    github.repos = homepages.map((homepage, i) => makeRepo(i, { homepage }));
    const res = await scan();

    expect(res.body.repos.map((repo) => repo.liveUrl)).toEqual([null, null, null, null]);
  });

  it("works for an account without repos", async () => {
    setRepos(0);
    const res = await scan();

    expect(res.status).toBe(200);
    expect(res.body.repos).toEqual([]);
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});

describe("pagination", () => {
  it.each([
    [100, 1, 100, false],
    [101, 2, 101, false],
    [300, 3, 300, false],
    [301, 3, 300, true],
  ])("%i repos need %i page(s)", async (count, pages, loaded, truncated) => {
    setRepos(count);
    const res = await scan();

    expect(requestedUrls().filter((url) => url.includes("/repos?"))).toHaveLength(pages);
    expect(res.body.repos).toHaveLength(loaded);
    expect(res.body.truncated).toBe(truncated);
  });
});

describe("READMEs", () => {
  it("asks only for the 6 showcase repos, skipping forks and archived repos", async () => {
    setRepos(10);
    github.repos[0].fork = true;
    github.repos[1].archived = true;
    await scan();

    const readmes = requestedUrls().filter((url) => url.endsWith("/readme"));
    expect(readmes.map((url) => Number(url.match(/repo-(\d+)/)[1])).sort()).toEqual([3, 4, 5, 6, 7, 8]);
  });

  it("treats a 404 as no README", async () => {
    github.readme = (path) => (path.includes("repo-2") ? reply(404, {}) : reply(200, { size: 500 }));
    const res = await scan();
    const check = res.body.checks.find(({ id }) => id === "repo-readmes");

    expect(res.status).toBe(200);
    expect(check).toMatchObject({ passed: false, current: 2, target: 3 });
    expect(check.detail).toContain("repo-2");
  });

  it("fails the scan on any other README problem, and does not cache it", async () => {
    github.readme = (path) => (path.includes("repo-2") ? reply(500, {}) : reply(200, { size: 500 }));
    const res = await scan();

    expect(res.status).toBe(502);
    expect(res.body.score).toBeUndefined();
    expect(await GithubCache.countDocuments()).toBe(0);
  });
});

describe("GitHub failures", () => {
  it.each([
    ["an unknown user", () => reply(404, {}), 404, "not found"],
    ["status 429", () => reply(429, {}), 503, "limit"],
    ["no requests left", () => reply(403, {}, { "x-ratelimit-remaining": "0" }), 503, "limit"],
    ["a retry-after header", () => reply(403, {}, { "retry-after": "60" }), 503, "limit"],
    ["a rate limit message", () => reply(403, { message: "Secondary rate limit" }), 503, "limit"],
    ["another 403", () => reply(403, { message: "Forbidden" }), 502, "Could not get data"],
    ["a rejected token", () => reply(401, { message: "Bad credentials" }), 502, "Could not get data"],
    ["an error page", () => new Response("<html>", { status: 503 }), 502, "Could not get data"],
    ["a broken success reply", () => new Response("<html>"), 502, "Could not get data"],
    ["a network failure", () => Promise.reject(new TypeError(TOKEN)), 502, "Could not get data"],
  ])("handles %s", async (_, profile, status, message) => {
    github.profile = profile;
    const res = await scan();

    expect(res.status).toBe(status);
    expect(res.body).toEqual({ error: { message: expect.stringContaining(message) } });
    expect(JSON.stringify(console.error.mock.calls)).not.toContain(TOKEN);
  });

  it("gives up after 10 seconds", async () => {
    // Shorten the wait for the test, but check which time was asked for
    const realTimeout = AbortSignal.timeout.bind(AbortSignal);
    const timeout = vi.spyOn(AbortSignal, "timeout").mockImplementation(() => realTimeout(20));
    fetch.mockImplementation(
      (_, { signal }) =>
        new Promise((_, reject) => signal.addEventListener("abort", () => reject(signal.reason))),
    );
    const res = await scan();

    expect(timeout).toHaveBeenCalledWith(10000);
    expect(res.status).toBe(504);
    expect(res.body.error.message).toContain("too long");
  });
});

describe("usernames", () => {
  it.each(["-ada", "ada-", "a--b", "a_b", "a.b", "a%2Fb", "%2E%2E", "a%20b", "%C3%A9", "a".repeat(40)])(
    "rejects %s without calling GitHub",
    async (username) => {
      const res = await scan(username);

      expect(res.status).toBe(400);
      expect(fetch).not.toHaveBeenCalled();
    },
  );

  it.each(["a", "A-1-b", "a".repeat(39)])("accepts %s", async (username) => {
    expect((await scan(username)).status).toBe(200);
  });
});

describe("cache", () => {
  it("reuses the data for the same username in any letter case", async () => {
    const first = await scan("ada");
    const calls = fetch.mock.calls.length;
    const second = await scan("ADA");

    expect(fetch).toHaveBeenCalledTimes(calls);
    expect(second.body).toEqual(first.body);
  });

  it("ignores an entry older than 10 minutes that MongoDB has not deleted yet", async () => {
    await scan();
    const calls = fetch.mock.calls.length;
    const old = new Date(Date.now() - 10 * 60 * 1000 - 1);
    await GithubCache.updateOne({ username: "ada" }, { fetchedAt: old });
    const res = await scan();

    expect(fetch).toHaveBeenCalledTimes(calls * 2);
    expect(new Date(res.body.scannedAt).getTime()).toBeGreaterThan(old.getTime());
    expect(await GithubCache.countDocuments()).toBe(1);
  });

  it("asks MongoDB to delete entries after 10 minutes", async () => {
    const indexes = await GithubCache.collection.indexes();
    expect(indexes.find((index) => index.key.fetchedAt).expireAfterSeconds).toBe(600);
  });
});

describe("our own rate limit", () => {
  it("blocks the 31st request", async () => {
    // Invalid usernames count too, and are quick
    for (let i = 0; i < 30; i++) expect((await scan("-")).status).toBe(400);
    const res = await scan();

    expect(res.status).toBe(429);
    expect(res.body.error.message).toContain("Too many scans");
  });
});
