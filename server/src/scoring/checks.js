import { calculateBreakdown, calculateScore } from "./score.js";

const NO_REPOS = "There are no original, unarchived public repos to check yet.";

function listNames(names) {
  if (names.length < 2) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

function describeActivity({ current, target, found, missing }) {
  if (current >= target) return `Pushed in the last 90 days: ${listNames(found)}.`;

  const needed = target - current;
  const examples = missing.length ? `, such as ${listNames(missing.slice(0, needed))}` : "";
  return `Pushed in the last 90 days: ${listNames(found) || "none"}. Push an update to ${needed} more${examples}.`;
}

// Advice for checks that every showcase repo should pass
function describeShowcase(done, todo) {
  return ({ found, missing }) => {
    if (missing.length) return `${todo}: ${listNames(missing)}.`;
    return found.length ? `${done}: ${listNames(found)}.` : NO_REPOS;
  };
}

function describeLiveLink({ found, missing }) {
  if (found.length) return `Live link found on: ${listNames(found)}.`;
  return missing.length ? `Add a website link to at least one of: ${listNames(missing)}.` : NO_REPOS;
}

const describeText = (done, todo) => ({ current }) => (current ? done : todo);

const CHECKS = [
  { id: "recent-activity", title: "Keep 3 repos active", describe: describeActivity },
  {
    id: "repo-descriptions",
    title: "Describe your recent repos",
    describe: describeShowcase("These repos have a description", "Add a description to"),
  },
  {
    id: "repo-readmes",
    title: "Write a useful README",
    describe: describeShowcase("These repos have a useful README", "Add a README of at least 300 bytes to"),
  },
  {
    id: "repo-licences",
    title: "Add a licence",
    describe: describeShowcase("These repos have a licence", "Add a licence to"),
  },
  {
    id: "repo-topics",
    title: "Tag repos with topics",
    describe: describeShowcase("These repos have topics", "Add topics to"),
  },
  { id: "live-link", title: "Link to a live project", describe: describeLiveLink },
  {
    id: "profile-name",
    title: "Show your name",
    describe: describeText("The profile shows a name.", "Add a name to the GitHub profile."),
  },
  {
    id: "profile-bio",
    title: "Write a bio",
    describe: describeText("The profile has a bio.", "Add a short bio to the GitHub profile."),
  },
];

export function buildChecks(measurements, audience) {
  const score = calculateScore(calculateBreakdown(measurements, audience));

  // Work out the score again as if only this check had passed
  const pointsFor = (id) => {
    const improved = { ...measurements, [id]: { current: 1, target: 1 } };
    return calculateScore(calculateBreakdown(improved, audience)) - score;
  };

  return CHECKS.map(({ id, title, describe }) => {
    const { current, target } = measurements[id];
    const passed = current >= target;
    return {
      id,
      title,
      detail: describe(measurements[id]),
      passed,
      current,
      target,
      pointsAvailable: passed ? 0 : pointsFor(id),
    };
  }).sort((a, b) => a.passed - b.passed || b.pointsAvailable - a.pointsAvailable);
}
