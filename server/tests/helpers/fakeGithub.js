import { afterEach, beforeEach, vi } from "vitest";

const reply = (status, body) => new Response(JSON.stringify(body), { status });

function makeRepo(number) {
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
  };
}

// Replaces fetch with a pretend GitHub, so the real one is never used. The profile passes
// every check until a test changes it. Set "status" to make GitHub fail.
export function useFakeGithub() {
  const github = {};

  function answer(url) {
    const { origin, pathname } = new URL(url);
    if (origin !== "https://api.github.com") throw new Error(`Unexpected request to ${origin}`);
    if (github.status !== 200) return reply(github.status, {});
    if (pathname.endsWith("/readme")) return reply(200, { size: 500 });
    if (pathname.endsWith("/repos")) return reply(200, github.repos);
    // GitHub answers with its own spelling of the name, such as "Ada" for "ada"
    const login = pathname.split("/").at(-1);
    return reply(200, {
      login: login[0].toUpperCase() + login.slice(1),
      type: "User",
      followers: 9,
      public_repos: github.repos.length,
      ...github.profile,
    });
  }

  beforeEach(() => {
    github.status = 200;
    github.profile = { name: "Ada", bio: "Developer" };
    github.repos = [1, 2, 3].map(makeRepo);
    process.env.GITHUB_TOKEN = "token-only-used-in-tests";
    vi.stubGlobal("fetch", vi.fn(async (url) => answer(url)));
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  return github;
}
