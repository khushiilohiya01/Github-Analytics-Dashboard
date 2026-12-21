import { buildChecks } from "./checks.js";
import { hasReadme, measureProfile, selectEligible, selectShowcase } from "./measure.js";
import { calculateBreakdown, calculateScore, getLevel, SCORING_VERSION } from "./score.js";

const sum = (repos, field) => repos.reduce((total, repo) => total + repo[field], 0);

function countLanguages(repos) {
  const counts = new Map();
  for (const { language } of repos) {
    const name = language ?? "No language";
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return [...counts]
    .map(([name, count]) => ({ name, count, percent: Math.round((count / repos.length) * 100) }))
    .sort((a, b) => b.count - a.count);
}

function roundValues(breakdown) {
  return Object.fromEntries(Object.entries(breakdown).map(([part, value]) => [part, Math.round(value)]));
}

function publicRepo({ name, url, description, language, stars, forks, topics, licence, liveUrl, pushedAt }) {
  return { name, url, description, language, stars, forks, topics, licence, liveUrl, pushedAt };
}

// Builds the full scan result. The same data and date always give the same report.
export function buildReport({ profile, repos, truncated }, now) {
  const eligible = selectEligible(repos);
  const measurements = measureProfile(profile, repos, now);
  const stars = sum(eligible, "stars");
  const audience = stars + profile.followers;
  const breakdown = calculateBreakdown(measurements, audience);
  const score = calculateScore(breakdown);

  return {
    scoringVersion: SCORING_VERSION,
    scannedAt: now.toISOString(),
    profile,
    score,
    level: getLevel(score),
    // Rounded for display only; the score above uses the exact values
    breakdown: roundValues(breakdown),
    metrics: {
      followers: profile.followers,
      publicRepos: profile.publicRepos,
      loadedRepos: repos.length,
      scoredRepos: eligible.length,
      forkedRepos: repos.filter((repo) => repo.isFork).length,
      archivedRepos: repos.filter((repo) => repo.isArchived).length,
      stars,
      forks: sum(eligible, "forks"),
      recentlyPushedRepos: measurements["recent-activity"].current,
    },
    checks: buildChecks(measurements, audience),
    languages: countLanguages(eligible),
    showcaseRepos: selectShowcase(repos).map((repo) => ({ ...publicRepo(repo), hasReadme: hasReadme(repo) })),
    repos: repos.map((repo) => ({ ...publicRepo(repo), isFork: repo.isFork, isArchived: repo.isArchived })),
    truncated,
  };
}
