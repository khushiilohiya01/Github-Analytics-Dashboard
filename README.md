# DevScope

DevScope gives any public GitHub profile a score out of 100 and tells you what would raise it. I built it because I was getting my own GitHub ready for internship applications and couldn't tell how it looked to someone else. You can also sign up, track a profile and watch your score change as you fix things.

Live demo: https://devscope-mauve.vercel.app

The first request after a quiet period can take a few seconds while the server starts.

## Screenshots

![Home page](docs/screenshots/home.png)
The home page. Type a username and press Analyze.

![Profile report](docs/screenshots/report.png)
The public report for my own profile, at 65 out of 100 after I added a bio.

![Dashboard](docs/screenshots/dashboard.png)
The dashboard for the profile I track, with the latest score and its breakdown.

![Tasks completed by a scan](docs/screenshots/tasks-completed.png)
After I added a bio on GitHub, the next scan gave 65 and completed "Write a bio" by itself.

![Score history chart](docs/screenshots/history-chart.png)
The score history: 60, 60, then 65.

## Features

- A score out of 100 for any public profile, a level from "Getting started" to "Standout", and a breakdown into activity, documentation, presentation and popularity.
- Eight checks, failed ones first, each showing how many points fixing it would add.
- The language mix, the six most recently pushed repos, and the full repo list with sorting and a language filter.
- Sign up, log in and log out. The login is a cookie that lasts 7 days.
- Track one GitHub profile and press "Scan now" whenever you like. Every scan is saved.
- Each failed check becomes a task. A later scan completes it when the check passes, or reopens it if it fails again.
- A score history chart and table for the latest 50 scans.
- Shareable report links (`/?user=name`), light and dark themes, and a layout that works on phones.

## Tech stack

| Technology | What it does |
|---|---|
| React 19 and React Router 7 | The pages and links in the browser |
| Vite 8 | Local development server and production build |
| Node.js 24 and Express 5 | The API |
| MongoDB Atlas with Mongoose 9 | Stores users, scans, tasks and cached GitHub data |
| bcryptjs, jsonwebtoken, cookie-parser, helmet, express-rate-limit | Password hashing, the login cookie, security headers and rate limits |
| GitHub REST API | Where the profile and repo data comes from |
| Vercel | Hosting for the site and the API |

Testing uses Vitest, Supertest, mongodb-memory-server, React Testing Library and jsdom. ESLint checks the client code.

## How it works

```mermaid
flowchart LR
  A[Dashboard: Scan now] -->|POST /api/scans with login cookie| B[Express]
  B --> D[Connect to MongoDB if needed, check login and rate limit]
  D --> E{GitHub data cached in the last 60 s?}
  E -->|yes| G[Build report]
  E -->|no| F[GitHub API: profile, up to 3 pages of repos, READMEs of 6 newest repos]
  F -->|save to GithubCache| G
  G --> H[Save Scan]
  H --> I[Update Tasks]
  I -->|report, score change, completed and reopened tasks| A
```

When you press "Scan now", the React page sends `POST /api/scans` with the login cookie. Express connects to MongoDB if it needs to, checks the login and a per-user rate limit, then gets the profile, up to 300 repos and the README sizes of the six newest repos from GitHub. That data is kept for 60 seconds, so scanning twice in a row doesn't ask GitHub again. The scoring code turns it into four part scores, a total and eight checks, then the scan is saved and each check opens, completes or reopens its task. A public report uses the same scoring but saves nothing.

```
api/index.js   Vercel entry point, reuses the Express app
client/        React site (pages, components, API calls, tests)
server/        Express API (routes, controllers, services, scoring, models, tests)
docs/          Screenshots and Code0 session screenshots
vercel.json    Build settings, rewrites, region and page headers
```

## Running it locally

You'll need Node.js 24, a MongoDB Atlas cluster, and a GitHub token that can read public data (a fine-grained token with public repository read-only access, or a classic token with no scopes).

```bash
git clone https://github.com/khushiilohiya01/Github-Analytics-Dashboard.git
cd Github-Analytics-Dashboard/server
npm install
cp .env.example .env
cd ../client
npm install
```

On Windows, use `copy .env.example .env` instead of `cp`. Then fill in `server/.env`, and never commit it.

| Setting | What it is |
|---|---|
| `PORT` | Optional, defaults to 5000. Keep 5000, because the client's development proxy sends `/api` there. |
| `MONGODB_URI` | Your MongoDB Atlas connection string |
| `JWT_SECRET` | Random text of at least 32 characters, used to sign login tokens |
| `GITHUB_TOKEN` | Your GitHub token, only used to read public data |
| `DNS_SERVERS` | Optional. DNS servers to use if the database address can't be looked up, such as `8.8.8.8,1.1.1.1` |

Start the API and the site in two terminals, then open http://localhost:5173:

```bash
cd server && npm run dev   # first terminal: the API on port 5000
cd client && npm run dev   # second terminal: the site on port 5173
```

To run the tests, use `npm test` in `server/` and in `client/`. In `client/` there's also `npm run lint` and `npm run build`. The first server test run downloads MongoDB for the in-memory test database, so it's slower.

## Deployment

The app runs on Vercel as one project. Vercel builds the React site into `client/dist` and serves it as static files, and every `/api` request goes to one function, `api/index.js`, which runs the same Express app as on my laptop. The function runs in the Mumbai region (`bom1`) so it sits next to my database. Atlas has to allow `0.0.0.0/0` under Network Access, because Vercel functions don't have fixed IP addresses. On Vercel, set the environment variables MONGODB_URI, JWT_SECRET and GITHUB_TOKEN.

## Testing

There are 184 server tests and 31 client tests, all run with Vitest. The server tests use a temporary in-memory MongoDB and a fake GitHub, so they never touch my real database or GitHub's API. In the client tests, `fetch` is replaced by a fake server: each test lists the answers it expects, and any other request makes the test fail.

## Challenges and what I learned

At the start, MongoDB wouldn't connect from my laptop at all. It turned out Node was asking a local DNS server (127.0.0.1) to look up the Atlas address, and that lookup failed. Pointing the app at Google and Cloudflare DNS fixed it, so I turned that into an optional `DNS_SERVERS` setting instead of hard-coding it.

After deploying, the header sometimes said "Can't check your login" when the site had been idle. The function was running in Washington while my database is in Mumbai, and the first reconnect after a quiet spell failed. I moved the function to the Mumbai region and made the login check try once more by itself before giving up. A 401 still means logged out straight away.

I also wanted the tasks to be honest. There's no button to tick a task off. Only a new scan can complete it, so a completed task means GitHub really changed. The most satisfying moment was testing that on my own profile. I added a bio on GitHub, scanned again, and watched my score go from 60 to 65 while the "Write a bio" task completed itself.

## AI development experience

I planned each step, used AI coding tools to implement it, and reviewed, tested and checked the results myself. Code0 was used for the four tasks below, and Claude Code for the other implementation steps.

**Understanding the scan flow.** I wanted to understand how a scan works from the route to the score, so I asked Code0 to explain it, and it traced the files in order. I then read `server/src/scoring/score.js` myself and confirmed the weights 0.30, 0.35, 0.20 and 0.15 and the Standout threshold of 85. That way I understood the flow before changing it.

**Saved scans and auto-verified tasks (backend API, MongoDB models, task rules).** The goal was to save each scan and keep a task list that scans complete. Code0 wrote a plan, which I reviewed and approved. It then built the Scan and Task models, the task sync, five routes and 43 tests. It also ran a check against the real database with a temporary user and deleted that user afterwards, its review agents found no blockers, and it added an `_id` index fix. I checked it by tracking my own profile and scanning it: I saw a score of 60 with four open tasks.

**Score history chart (React component).** I wanted to show the score over time. After I reviewed and approved its plan, Code0 built an SVG chart with no new packages, a separate pure calculation function and a summary for screen readers. Its browser check found that the dots touched at 375px wide with 50 scans, and it fixed that. With my real data, two scans at 60 showed as a flat line, with "First scan" and then "No change" in the table. The result is the chart on the dashboard.

**Client workflow tests.** This was about testing the main user workflows in the React app. Code0 added Vitest, React Testing Library and jsdom, and 26 tests with a fake network. To prove the tests work, it removed the logout line on purpose, the logout test failed, and the line was put back. I reviewed and approved the plan, then ran the client tests myself: all 27 passed. No app bugs were found.

Screenshots of each Code0 session: [code0-1.png](docs/code0/code0-1.png), [code0-2.png](docs/code0/code0-2.png), [code0-3.png](docs/code0/code0-3.png) and [code0-4.png](docs/code0/code0-4.png).

## Known limitations

- Rate limits are kept in memory, so on Vercel each function instance counts on its own.
- Only the 300 most recently pushed repos are loaded.
- A README counts if it's at least 300 bytes. The app can't tell whether it's any good.
- Live links are checked by format only. The app never visits them.
- Logging out clears the cookie, but a copied token keeps working until it expires after 7 days.
- Emails aren't verified, and there's no password reset.

## Future improvements

- Keep rate-limit counts in a shared store such as Redis, so they hold across Vercel instances.
- Sign in with GitHub, which would also prove who owns a tracked profile.
- Email verification and password reset.
- A clean-up policy for old scans, such as keeping a set number per profile.
