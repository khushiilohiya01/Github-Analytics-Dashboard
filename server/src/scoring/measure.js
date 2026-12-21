// Turns profile data into plain counts. The score and the checks both use these counts,
// so the advice can never disagree with the score.

const DAY_MS = 24 * 60 * 60 * 1000;
const RECENT_DAYS = 90;
const RECENT_REPOS_TARGET = 3;
const SHOWCASE_SIZE = 6;
const MIN_README_BYTES = 300;

// Forks are someone else's work, and archived repos are finished on purpose
export function selectEligible(repos) {
  return repos.filter((repo) => !repo.isFork && !repo.isArchived);
}

function newestFirst(repos) {
  return [...repos].sort((a, b) => new Date(b.pushedAt) - new Date(a.pushedAt));
}

export function selectShowcase(repos) {
  return newestFirst(selectEligible(repos)).slice(0, SHOWCASE_SIZE);
}

export function hasReadme(repo) {
  return repo.readmeBytes >= MIN_README_BYTES;
}

const names = (repos) => repos.map((repo) => repo.name);

// "found" and "missing" are repo names, used to write the advice
function measureRepos(repos, target, test) {
  const found = repos.filter(test);
  return {
    current: found.length,
    target,
    found: names(found),
    missing: names(repos.filter((repo) => !test(repo))),
  };
}

function measureText(value) {
  return { current: value?.trim() ? 1 : 0, target: 1 };
}

// Returns one measurement for each check id
export function measureProfile(profile, repos, now) {
  const eligible = newestFirst(selectEligible(repos));
  const showcase = selectShowcase(repos);
  const oldestRecentPush = now.getTime() - RECENT_DAYS * DAY_MS;

  // Every showcase repo should pass. With no repos the target is 1, so the check still fails.
  const measureShowcase = (test) => measureRepos(showcase, showcase.length || 1, test);

  return {
    "recent-activity": measureRepos(
      eligible,
      RECENT_REPOS_TARGET,
      (repo) => new Date(repo.pushedAt) >= oldestRecentPush,
    ),
    "repo-descriptions": measureShowcase((repo) => Boolean(repo.description?.trim())),
    "repo-readmes": measureShowcase(hasReadme),
    "repo-licences": measureShowcase((repo) => Boolean(repo.licence)),
    "repo-topics": measureShowcase((repo) => repo.topics.length > 0),
    "live-link": measureRepos(showcase, 1, (repo) => Boolean(repo.liveUrl)),
    "profile-name": measureText(profile.name),
    "profile-bio": measureText(profile.bio),
  };
}
