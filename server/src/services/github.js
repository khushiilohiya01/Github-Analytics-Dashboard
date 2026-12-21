import { selectShowcase } from "../scoring/measure.js";
import { HttpError } from "../utils/httpError.js";

const API_URL = "https://api.github.com";
const TIMEOUT_MS = 10_000;
const REPOS_PER_PAGE = 100;
const MAX_PAGES = 3;

// GitHub also uses 403 for some rate limits, so the status alone is not enough
function isRateLimited(res, body) {
  if (res.status === 429) return true;
  if (res.status !== 403) return false;
  return (
    res.headers.get("x-ratelimit-remaining") === "0" ||
    res.headers.has("retry-after") ||
    /rate limit/i.test(body?.message ?? "")
  );
}

// Returns the JSON body, or null when GitHub answers 404
async function getFromGitHub(path) {
  let res;
  let body;
  try {
    res = await fetch(`${API_URL}${path}`, {
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
        "X-GitHub-Api-Version": "2022-11-28",
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    body = await res.json();
  } catch (error) {
    if (error.name === "TimeoutError") {
      throw new HttpError(504, "GitHub took too long to answer. Please try again.");
    }
    // An error reply without a JSON body is handled below. Never log the error itself:
    // its message could contain the token.
    if (!res || res.ok) {
      console.error(`GitHub request failed (${error.name})`);
      throw new HttpError(502, "Could not get data from GitHub. Please try again.");
    }
  }

  if (res.ok) return body;
  if (res.status === 404) return null;
  if (isRateLimited(res, body)) {
    throw new HttpError(503, "GitHub's request limit has been reached. Please try again later.");
  }

  console.error(`GitHub answered with status ${res.status}`);
  throw new HttpError(502, "Could not get data from GitHub. Please try again.");
}

// People often leave out "https://", so add it. Returns null for anything that is not a web address.
function toWebUrl(value) {
  const text = value?.trim();
  if (!text) return null;
  try {
    const url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
    // "me@example.com" would otherwise be read as a link with a username
    return url.hostname.includes(".") && !url.username ? url.href : null;
  } catch {
    return null;
  }
}

function trimProfile(profile) {
  return {
    username: profile.login,
    name: profile.name,
    bio: profile.bio,
    type: profile.type,
    avatarUrl: profile.avatar_url,
    url: profile.html_url,
    websiteUrl: toWebUrl(profile.blog),
    location: profile.location,
    company: profile.company,
    followers: profile.followers,
    publicRepos: profile.public_repos,
    createdAt: profile.created_at,
  };
}

function trimRepo(repo) {
  return {
    name: repo.name,
    fullName: repo.full_name,
    url: repo.html_url,
    description: repo.description,
    language: repo.language,
    stars: repo.stargazers_count,
    forks: repo.forks_count,
    topics: repo.topics ?? [],
    licence: repo.license?.name ?? null,
    liveUrl: toWebUrl(repo.homepage),
    pushedAt: repo.pushed_at,
    isFork: repo.fork,
    isArchived: repo.archived,
  };
}

async function fetchRepos(username, publicRepos) {
  const pageCount = Math.min(MAX_PAGES, Math.ceil(publicRepos / REPOS_PER_PAGE));
  const pages = await Promise.all(
    Array.from({ length: pageCount }, (_, i) =>
      getFromGitHub(`/users/${username}/repos?sort=pushed&per_page=${REPOS_PER_PAGE}&page=${i + 1}`),
    ),
  );
  // A page is null only if the account disappeared after its profile was loaded
  if (pages.includes(null)) throw new HttpError(404, "GitHub user not found");
  return pages.flat().map(trimRepo);
}

async function addReadmeSize(repo) {
  const readme = await getFromGitHub(`/repos/${repo.fullName}/readme`);
  repo.readmeBytes = readme?.size ?? 0;
}

// Returns GitHub's own details for a user, or fails with a 404 if there is no such user
export async function findGitHubUser(username) {
  const profile = await getFromGitHub(`/users/${username}`);
  if (!profile) throw new HttpError(404, "GitHub user not found");
  return profile;
}

// Collects everything a scan needs. If any request fails, the whole scan fails,
// because missing data would unfairly lower the score.
export async function fetchGitHubData(username) {
  const profile = await findGitHubUser(username);
  const repos = await fetchRepos(username, profile.public_repos);
  await Promise.all(selectShowcase(repos).map(addReadmeSize));

  return {
    profile: trimProfile(profile),
    repos,
    truncated: profile.public_repos > MAX_PAGES * REPOS_PER_PAGE,
  };
}
