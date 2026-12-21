import { describe, expect, it } from "vitest";
import { buildReport } from "../src/scoring/report.js";
import { getLevel } from "../src/scoring/score.js";

const NOW = new Date("2026-06-30T12:00:00Z");
const daysAgo = (days) => new Date(NOW - days * 24 * 60 * 60 * 1000).toISOString();

const goodRepo = {
  name: "good",
  description: "A project",
  language: "JavaScript",
  stars: 0,
  forks: 0,
  topics: ["web"],
  licence: "MIT License",
  liveUrl: "https://example.com/",
  pushedAt: daysAgo(1),
  readmeBytes: 300,
  isFork: false,
  isArchived: false,
};
const bareRepo = {
  ...goodRepo,
  name: "bare",
  description: null,
  topics: [],
  licence: null,
  liveUrl: null,
  pushedAt: daysAgo(200),
  readmeBytes: 0,
};

// Makes numbered copies of a repo: good-1, good-2, ...
const copies = (count, repo) =>
  Array.from({ length: count }, (_, i) => ({ ...repo, name: `${repo.name}-${i + 1}` }));

const goodProfile = { username: "ada", name: "Ada", bio: "Developer", followers: 0, publicRepos: 0 };
const emptyProfile = { ...goodProfile, name: null, bio: null };

const report = (repos, profile = goodProfile) => buildReport({ profile, repos, truncated: false }, NOW);
const findCheck = (result, id) => result.checks.find((check) => check.id === id);

describe("score parts", () => {
  it.each([
    [0, 0],
    [1, 33],
    [2, 67],
    [3, 100],
    [5, 100],
  ])("activity: %i recently pushed repos give %i", (count, expected) => {
    const repos = [...copies(count, goodRepo), ...copies(2, bareRepo)];
    expect(report(repos).breakdown.activity).toBe(expected);
  });

  it("activity: counts a push exactly 90 days ago, but not a moment earlier", () => {
    const atLimit = { ...goodRepo, pushedAt: daysAgo(90) };
    const justOver = { ...goodRepo, pushedAt: new Date(new Date(daysAgo(90)) - 1).toISOString() };

    expect(report([atLimit]).metrics.recentlyPushedRepos).toBe(1);
    expect(report([justOver]).metrics.recentlyPushedRepos).toBe(0);
  });

  it.each([
    ["description", { description: "Hi" }, 30],
    ["blank description", { description: "  " }, 0],
    ["README of 300 bytes", { readmeBytes: 300 }, 50],
    ["README of 299 bytes", { readmeBytes: 299 }, 0],
    ["licence", { licence: "MIT License" }, 20],
  ])("documentation: a %s gives the right marks", (_, change, expected) => {
    expect(report([{ ...bareRepo, ...change }]).breakdown.documentation).toBe(expected);
  });

  it("documentation: averages the showcase repos", () => {
    expect(report([goodRepo, bareRepo]).breakdown.documentation).toBe(50);
  });

  it.each([
    ["name", { name: "Ada" }, {}, 15],
    ["bio", { bio: "Developer" }, {}, 25],
    ["topic", {}, { topics: ["web"] }, 30],
    ["live link", {}, { liveUrl: "https://example.com/" }, 30],
  ])("presentation: a %s gives the right marks", (_, profileChange, repoChange, expected) => {
    const result = report([{ ...bareRepo, ...repoChange }], { ...emptyProfile, ...profileChange });
    expect(result.breakdown.presentation).toBe(expected);
  });

  it("presentation: shares out topics marks, but needs only one live link", () => {
    expect(report([goodRepo, bareRepo], emptyProfile).breakdown.presentation).toBe(15 + 30);
  });

  it.each([
    [0, 0, 0],
    [4, 5, 25],
    [50, 49, 50],
    [99999, 0, 100],
  ])("popularity: %i stars and %i followers give %i", (stars, followers, expected) => {
    const result = report([{ ...goodRepo, stars }], { ...goodProfile, followers });
    expect(result.breakdown.popularity).toBe(expected);
  });

  it("only looks at the 6 most recently pushed repos for documentation", () => {
    const result = report([...copies(3, bareRepo), ...copies(6, goodRepo)]);

    expect(result.showcaseRepos).toHaveLength(6);
    expect(result.showcaseRepos.every((repo) => repo.name.startsWith("good"))).toBe(true);
    expect(result.breakdown.documentation).toBe(100);
  });
});

describe("whole profiles", () => {
  it("gives a beginner with good repos and no followers a high score", () => {
    const result = report(copies(3, goodRepo));

    expect(result.breakdown).toEqual({ activity: 100, documentation: 100, presentation: 100, popularity: 0 });
    expect(result.score).toBe(85);
    expect(result.level).toBe("Standout");
  });

  it("gives zero for every repo-based part when there are no repos", () => {
    const result = report([]);

    // Name and bio still count, because they do not depend on repos
    expect(result.breakdown).toEqual({ activity: 0, documentation: 0, presentation: 40, popularity: 0 });
    expect(result.score).toBe(8);
    expect(result.languages).toEqual([]);
  });

  it("ignores forks and archived repos, including their stars", () => {
    const result = report([
      { ...goodRepo, name: "fork", isFork: true, stars: 500 },
      { ...goodRepo, name: "archived", isArchived: true, stars: 500 },
    ]);

    expect(result.breakdown).toEqual(report([]).breakdown);
    expect(result.metrics).toMatchObject({ scoredRepos: 0, forkedRepos: 1, archivedRepos: 1, stars: 0 });
    expect(result.showcaseRepos).toEqual([]);
    expect(result.repos).toHaveLength(2);
  });

  it("counts languages, including repos without one", () => {
    const repos = [...copies(3, goodRepo), { ...bareRepo, language: null }];
    expect(report(repos).languages).toEqual([
      { name: "JavaScript", count: 3, percent: 75 },
      { name: "No language", count: 1, percent: 25 },
    ]);
  });

  it.each([
    [0, "Getting started"],
    [34, "Getting started"],
    [35, "Growing"],
    [55, "Rising"],
    [70, "Strong"],
    [84, "Strong"],
    [85, "Standout"],
  ])("a score of %i is called %s", (score, level) => {
    expect(getLevel(score)).toBe(level);
  });
});

describe("checks", () => {
  const ALL_IDS = [
    "live-link",
    "profile-bio",
    "profile-name",
    "recent-activity",
    "repo-descriptions",
    "repo-licences",
    "repo-readmes",
    "repo-topics",
  ];

  it("passes every check for a complete profile", () => {
    const { checks } = report(copies(6, goodRepo));

    expect(checks.map((check) => check.id).sort()).toEqual(ALL_IDS);
    expect(checks.every((check) => check.passed && check.pointsAvailable === 0)).toBe(true);
  });

  it("fails every check for a bare profile and names the affected repos", () => {
    const { checks } = report([bareRepo], emptyProfile);

    expect(checks.map((check) => check.id).sort()).toEqual(ALL_IDS);
    expect(checks.every((check) => !check.passed && check.pointsAvailable > 0)).toBe(true);
    for (const check of checks.filter(({ id }) => !id.startsWith("profile-"))) {
      expect(check.detail).toContain("bare");
    }
  });

  it("fails every repo check when there are no repos", () => {
    const failed = report([]).checks.filter((check) => !check.passed);
    expect(failed).toHaveLength(6);
  });

  it("names only the repos that need work", () => {
    const check = findCheck(report([goodRepo, bareRepo]), "repo-licences");

    expect(check).toMatchObject({ passed: false, current: 1, target: 2 });
    expect(check.detail).toContain("bare");
    expect(check.detail).not.toContain("good");
  });

  it("lists failed checks first, with the most points at the top", () => {
    const { checks } = report([goodRepo, bareRepo], { ...goodProfile, bio: null });
    const firstPassed = checks.findIndex((check) => check.passed);
    const points = checks.slice(0, firstPassed).map((check) => check.pointsAvailable);

    expect(firstPassed).toBeGreaterThan(1);
    expect(checks.slice(firstPassed).every((check) => check.passed)).toBe(true);
    expect(points).toEqual([...points].sort((a, b) => b - a));
  });

  // Fix one problem at a time and compare the promised points with the new score
  it.each([
    ["repo-descriptions", { description: "Hi" }, {}],
    ["repo-readmes", { readmeBytes: 300 }, {}],
    ["repo-licences", { licence: "MIT License" }, {}],
    ["repo-topics", { topics: ["web"] }, {}],
    ["live-link", { liveUrl: "https://example.com/" }, {}],
    ["recent-activity", { pushedAt: daysAgo(1) }, {}],
    ["profile-name", {}, { name: "Ada" }],
    ["profile-bio", {}, { bio: "Developer" }],
  ])("promises exactly the points gained by fixing %s", (id, repoFix, profileFix) => {
    const before = report(copies(3, bareRepo), emptyProfile);
    const after = report(copies(3, { ...bareRepo, ...repoFix }), { ...emptyProfile, ...profileFix });

    expect(findCheck(after, id).passed).toBe(true);
    expect(after.score - before.score).toBe(findCheck(before, id).pointsAvailable);
  });
});
