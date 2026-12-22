# DevScope

DevScope scores a public GitHub profile out of 100 and lists what would improve it. I built it because I wanted to get my own GitHub profile ready for internship applications and could not tell how it came across. It is for developers who want to improve their profile and track their progress, and for anyone who wants a quick, explained look at someone else's public GitHub work.

## Quick look

**Live demo:** https://devscope-mauve.vercel.app

The first request after a quiet period can take a few seconds while the server starts.

- Search any GitHub username to see its score, what it is based on, and which fixes are worth the most points.
- Sign up to track a profile and save each scan.
- Fix something on GitHub, scan again, and watch tasks complete and the score history change.

## Features

**Public profile report** (no account needed)
- Enter any GitHub username to get a score out of 100, a level (from "Getting started" to "Standout") and a breakdown into four parts.
- Eight checks, failed ones first, each showing how many points fixing it would add.
- The language mix, the six most recently pushed repos with their README, licence, topic and live-link status, and the full repo list, which can be sorted and filtered by language.
- Shareable links: `/?user=name` opens a report.
- Light and dark themes. The layout works on phones.

**Account and tracking**
- Sign up and log in with a name, email and password. A login lasts 7 days.
- Track one GitHub profile, either from the dashboard or with "Track this profile" on any report. You can switch profiles later; the scans and tasks of the earlier profile are kept.
- The dashboard is only open to logged-in users. A visitor who is sent to log in comes back to the page they asked for.

**Scans, tasks and history**
- "Scan now" scans the tracked profile again and saves the result.
- Every failed check becomes a task. There is no button to complete a task: a later scan completes it when the check passes, and reopens it if the check fails again. The dashboard says which tasks the last scan completed or reopened, and how the score changed.
- A score history chart and a scan history table show the latest 50 scans, with the change from one scan to the next. If the scoring rules changed between scans, the change is shown as "Unknown" instead of a wrong number.

## Technologies

| Technology | What it is for |
|---|---|
| Node.js 24 | Runs the server |
| Express 5 | The API server and its routes |
| MongoDB Atlas with Mongoose 9 | Stores users, scans, tasks and cached GitHub data |
| bcryptjs | Hashes passwords |
| jsonwebtoken | Signs the login token kept in a cookie |
| cookie-parser | Reads the login cookie |
| express-rate-limit | Limits sign-up, login, report and scan requests |
| helmet | Adds security headers to API responses |
| GitHub REST API | Source of the public profile and repo data |
| React 19 | The user interface |
| React Router 7 | Pages and links in the browser |
| Vite 8 | The local development server and the production build |
| Google Fonts | The fonts on the page |
| Vercel | Hosting for the built site and the API |
| Vitest | Runs the server and client tests |
| Supertest | Sends requests to the Express app in server tests |
| mongodb-memory-server | A temporary in-memory MongoDB for server tests |
| React Testing Library and jsdom | Renders and uses the React pages in client tests |
| ESLint | Checks the client code, including the rules for React hooks |

## Architecture

```
api/index.js      Vercel entry point: exports the Express app from server/
client/           React site (Vite)
  src/pages/        Home (search and report), Login, Register, Dashboard
  src/components/   report, dashboard, forms, layout and shared pieces
  src/api/client.js All requests to the API
server/           Express API
  src/routes/       URL to controller
  src/controllers/  Request handling
  src/services/     GitHub requests, scans, task updates
  src/scoring/      Measurements, score and checks
  src/models/       Mongoose models
  src/middleware/   Login, validation, rate limits, database and errors
vercel.json       Build settings, rewrites and page security headers
```

### How a scan works

```mermaid
flowchart LR
  A[Dashboard: Scan now] -->|POST /api/scans with login cookie| B[Express]
  B --> C[Connect to MongoDB if needed]
  C --> D[Check login and rate limit]
  D --> E{GitHub data cached in the last 60 s?}
  E -->|yes| G[Build report]
  E -->|no| F[GitHub API: profile, up to 3 pages of repos, READMEs of 6 newest repos]
  F -->|save to GithubCache| G
  G --> H[Save Scan]
  H --> I[Update Tasks]
  I -->|report, score change, completed and reopened tasks| A
```

1. The dashboard sends `POST /api/scans`. The browser sends the login cookie with it.
2. Express connects to MongoDB if it is not connected yet. It then checks the login and the per-user scan limit.
3. The server reuses GitHub data saved in the last 60 seconds. Otherwise it fetches the profile, up to 300 repos and the README sizes of the six most recently pushed repos, and caches the result.
4. The scoring code turns the data into counts, the four part scores, the total, the level and the eight checks.
5. The scan is saved, and each check opens, completes or reopens its task.
6. The response holds the report, the score change and the tasks that changed. The dashboard then reloads the scans and tasks.

A public report (`GET /api/profiles/:username`) follows steps 3 and 4 only. It can reuse cached data for up to 10 minutes and saves nothing.

### Data models

| Model | What it holds |
|---|---|
| User | Name, email (unique), password hash, and the tracked GitHub username |
| Scan | One saved scan: user, GitHub username, scoring version, score, level, breakdown, numbers and checks, date |
| Task | One task per user, profile and check: its text, progress, points available, and status (open or completed) |
| GithubCache | GitHub data per username, deleted by MongoDB after about 10 minutes |

### API routes

| Method | Route | Login | What it does |
|---|---|---|---|
| GET | `/api/health` | No | Reports whether the database is connected |
| POST | `/api/auth/register` | No | Creates an account and logs in |
| POST | `/api/auth/login` | No | Logs in |
| POST | `/api/auth/logout` | No | Clears the login cookie |
| GET | `/api/auth/me` | Yes | Returns the logged-in user |
| GET | `/api/profiles/:username` | No | Builds a public report |
| PUT | `/api/tracked-profile` | Yes | Sets the GitHub profile to track |
| POST | `/api/scans` | Yes | Scans the tracked profile, saves it and updates tasks |
| GET | `/api/scans` | Yes | Lists the latest 50 scans of the tracked profile |
| GET | `/api/scans/:id` | Yes | Returns one of your own saved scans |
| GET | `/api/tasks` | Yes | Lists tasks for the tracked profile |

Any other `/api` route returns a JSON 404. If the database cannot be reached, routes that need it return a JSON 503.

### Running on Vercel

Vercel serves the built React site from `client/dist` as static files. Every `/api/*` request goes to one function, `api/index.js`, which runs the same Express app as local development. Any other path loads `index.html`, so refreshing a page such as `/dashboard` works. The function connects to MongoDB on its first request and reuses that connection. It runs in the Mumbai region (`bom1`, set in `vercel.json`) to sit next to the database.

## How scoring works

The score uses the profile, followers and the user's own repos. Forks and archived repos are left out. The six most recently pushed of the remaining repos are the "showcase" repos.

| Part | Weight | How it is worked out (each part is 0 to 100) |
|---|---|---|
| Activity | 30% | Share of 3 repos pushed in the last 90 days |
| Documentation | 35% | 30 × share of showcase repos with a description, + 50 × share with a README of at least 300 bytes, + 20 × share with a licence |
| Presentation | 20% | 15 for a profile name, + 25 for a bio, + 30 × share of showcase repos with topics, + 30 if at least one showcase repo has a website link |
| Popularity | 15% | 25 × log10(1 + stars + followers), at most 100. Stars come from the scored repos. |

The total is the weighted sum, rounded to a whole number.

| Score | Level |
|---|---|
| 85 to 100 | Standout |
| 70 to 84 | Strong |
| 55 to 69 | Rising |
| 35 to 54 | Growing |
| 0 to 34 | Getting started |

The eight checks:

| Check | Passes when |
|---|---|
| Keep 3 repos active | 3 repos were pushed in the last 90 days |
| Describe your recent repos | Every showcase repo has a description |
| Write a useful README | Every showcase repo has a README of at least 300 bytes |
| Add a licence | Every showcase repo has a licence |
| Tag repos with topics | Every showcase repo has at least one topic |
| Link to a live project | At least one showcase repo has a website link |
| Show your name | The profile has a name |
| Write a bio | The profile has a bio |

Each failed check shows the points that fixing only that check would add, worked out by scoring the profile again as if the check had passed. Popularity has no check. Each saved scan stores the scoring version (currently 2), so scores from different rules are never compared.

## Setup

You need:
- Node.js 24
- A MongoDB Atlas cluster and its connection string
- A GitHub token that can read public data: a fine-grained token with public repository read-only access, or a classic token with no scopes

```bash
git clone https://github.com/khushiilohiya01/Github-Analytics-Dashboard.git
cd Github-Analytics-Dashboard
cd server
npm install
cp .env.example .env
cd ../client
npm install
```

On Windows, use `copy .env.example .env` instead of `cp`. Then put your own values in `server/.env`. Never commit that file.

| Setting | What it is |
|---|---|
| `PORT` | Port for the API. Optional; defaults to 5000. Keep 5000, because the client's development proxy sends `/api` there. |
| `MONGODB_URI` | Your MongoDB Atlas connection string |
| `JWT_SECRET` | Random text of at least 32 characters, used to sign login tokens |
| `GITHUB_TOKEN` | Your GitHub token, used only to read public data |
| `DNS_SERVERS` | Optional. DNS servers to use if the database address cannot be looked up (`querySrv` errors), such as `8.8.8.8,1.1.1.1` |

The server stops with a message if `MONGODB_URI`, `JWT_SECRET` or `GITHUB_TOKEN` is missing, or if `JWT_SECRET` is too short.

## Running locally

Start the API and the site in two terminals:

```bash
cd server
npm run dev
```

```bash
cd client
npm run dev
```

Open http://localhost:5173. The site's development server passes `/api` requests to the API on port 5000.

Tests, lint and build:

```bash
cd server
npm test
```

```bash
cd client
npm test
npm run lint
npm run build
```

The first server test run downloads a MongoDB binary for the in-memory test database, so it is slower.

## Deploying on Vercel

Import the repository as one Vercel project:

| Setting | Value |
|---|---|
| Framework preset | Other |
| Root directory | The repository root (leave empty) |
| Install command | `cd client && npm ci && cd ../server && npm ci --omit=dev` (set in `vercel.json`) |
| Build command | `cd client && npm run build` (set in `vercel.json`) |
| Output directory | `client/dist` (set in `vercel.json`) |
| Node.js version | 24.x, from the root `package.json` |

Environment variables: `MONGODB_URI`, `JWT_SECRET` and `GITHUB_TOKEN`. `PORT` and `DNS_SERVERS` are not needed. Keep "Automatically expose System Environment Variables" turned on, so the app can see `VERCEL_ENV` and use secure cookies.

`vercel.json` also sends `/api/*` to the Express function, sends every other path to `index.html`, and adds security headers to the pages. Those headers allow only Google Fonts and GitHub avatars from other sites.

MongoDB Atlas: Vercel functions have no fixed IP addresses, so the cluster's Network Access list must allow `0.0.0.0/0`. Use a strong database password.

## Screenshots and demo

**Live demo:** https://devscope-mauve.vercel.app

The first request after a quiet period can take a few seconds while the server starts.

| | |
|---|---|
| Home | ![Home page](docs/screenshots/home.png) |
| Report | ![Profile report](docs/screenshots/report.png) |
| Dashboard | ![Dashboard](docs/screenshots/dashboard.png) |
| Completed tasks | ![Tasks completed by a scan](docs/screenshots/tasks-completed.png) |
| History chart | ![Score history chart](docs/screenshots/history-chart.png) |

A short demo path:
1. Open the live demo and search for any public GitHub username. Read the score, the breakdown and the checks.
2. Choose "Sign up for free" and create an account. Any email address works, because emails are not verified.
3. Track a profile you can change, such as your own, and press "Scan now". The failed checks become open tasks.
4. On GitHub, fix one small thing, such as adding a bio.
5. Wait about a minute and press "Scan now" again. The task is marked completed, and the score change appears in the history chart and table.

## Testing

**Server (Vitest and Supertest):** 184 tests in 7 files. They cover:
- the health route, JSON 404s, invalid JSON, hidden error details, security headers and production detection
- sign-up, login, logout, input validation, rejected tokens and cookie settings
- connecting to the database only when a request needs it, and the 503 when it cannot be reached
- connection error messages that never contain the connection string
- tracking a profile, saving scans, scan history and access to other users' scans
- tasks being opened, completed and reopened only by scans
- GitHub errors, rate limits, timeouts and paging
- every scoring rule, level and points calculation

**Client (Vitest, React Testing Library and jsdom):** 31 tests in 7 files. They cover:
- search, including errors and a slow older search
- login and sign-up, field errors and safe return links
- the dashboard: tracking, scans, completed and reopened tasks, failed scans and mixed scoring versions
- logout
- the login check retrying once after a server error, while a 401 still means logged out
- the score history chart's calculations

**What is faked:**
- **Database:** each server test file gets its own temporary MongoDB in memory, so the real database is never used. The connection tests also make `mongoose.connect` fail on purpose, to check the 503.
- **GitHub:** `fetch` is replaced by a pretend GitHub that fails any request to another address.
- **Network in the client:** `fetch` is replaced in every test. Each test lists the answers it expects, and any other request fails the test.

The counts above were made by reading the test files, counting each test and each row of each table test.

## Known limitations

- Rate limits are kept in memory. On Vercel, each function instance keeps its own counts, so the limits are weaker there.
- Only the 300 most recently pushed repos are loaded. The report says so when a profile has more.
- Descriptions, READMEs, licences, topics and live links are checked only on the six most recently pushed repos.
- A README counts if it is at least 300 bytes long. Its quality is not judged.
- Live links are checked by format only. The app does not visit them.
- Logout clears the cookie, but a token that was already copied stays valid until it expires after 7 days.
- Emails are not verified, and there is no password reset or account deletion.
- Saved scans are never deleted. The history shows the latest 50.
- If two scans overlap, a task can briefly show an older status until the next scan.
- GitHub data can be up to 60 seconds old in a dashboard scan and up to 10 minutes old in a public report.
- If any GitHub request fails, the whole scan fails, so a scan is never scored on missing data.
- Each account tracks one profile at a time.
- MongoDB Atlas must allow all IP addresses, because Vercel has no fixed addresses.
- On Windows, the server tests occasionally stop with a Vitest "Worker exited unexpectedly" error. Running them again passes.

## Development process

I first made a simpler version of DevScope that ran only in the browser. To add accounts and saved progress, I rebuilt it as a MERN app. I planned the work as a series of small steps, each with clear requirements, checks to pass and its own commit:

1. Set up the Express and React folders.
2. Built the backend first: the MongoDB connection, sign-up and login with a cookie, the GitHub scan and scoring, then saved scans and tasks that scans complete.
3. Built the React pages: search and report, login and sign-up, the dashboard, and the score history chart.
4. Added client workflow tests alongside the server tests, and checked every step in a browser with real data.
5. Reviewed the whole codebase, removed the old version and unused code, and made names and structure consistent.
6. Prepared it for Vercel: one Express function, a database connection made on first use, production cookie and proxy settings, security headers, and a check of the git history for secrets.

## AI development experience

I planned each step, used AI coding tools to implement it, and reviewed, tested and checked the results myself. Code0 was used for the four tasks below, and Claude Code for the other implementation steps.

**1. Understanding the scan flow**
- Task: understand how a scan works, from the route to the score.
- How Code0 helped: it traced the files in order.
- What I checked: I read `server/src/scoring/score.js` and confirmed the weights 0.30, 0.35, 0.20 and 0.15, and the Standout threshold of 85.
- Outcome: I understood the flow before changing it.

**2. Saved scans and auto-verified tasks (backend API, MongoDB models, task rules)**
- Task: save each scan and keep a task list that scans complete.
- How Code0 helped: it wrote a plan, which I reviewed and approved. It then built the Scan and Task models, the task sync, five routes and 43 tests. It also ran a check against the real database with a temporary user and deleted that user afterwards. Its review agents found no blockers, and it added an `_id` index fix.
- What I checked: I tracked my own profile, scanned it, and saw a score of 60 with four open tasks.
- Outcome: saved scans and tasks that only scans can complete.

**3. Score history chart (React component)**
- Task: show the score over time.
- How Code0 helped: after I reviewed and approved its plan, it built an SVG chart with no new packages, a separate pure calculation function and a summary for screen readers. Its browser check found that the dots touched at 375px wide with 50 scans, and it fixed that.
- What I checked: with my real data, two scans at 60 showed as a flat line, with "First scan" and then "No change" in the table.
- Outcome: the chart on the dashboard.

**4. Client workflow tests**
- Task: test the main user workflows in the React app.
- How Code0 helped: it added Vitest, React Testing Library and jsdom, and 26 tests with a fake network. To prove the tests work, it removed the logout line on purpose, the logout test failed, and the line was put back.
- What I checked: I reviewed and approved the plan, then ran the client tests myself: all 27 passed.
- Outcome: no app bugs were found.

Screenshots of each Code0 session are in `docs/code0/`: `code0-1.png`, `code0-2.png`, `code0-3.png` and `code0-4.png`.

## Future improvements

- Store rate-limit counts in a shared store such as Redis, so limits hold across Vercel instances.
- Sign in with GitHub, which would also confirm who owns a tracked profile.
- Email verification and password reset.
- A clean-up policy for old scans, such as keeping a set number per profile.
- A way to sign out a token before it expires, such as a token version stored on the user.
