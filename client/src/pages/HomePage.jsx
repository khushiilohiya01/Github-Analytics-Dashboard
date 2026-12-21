import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import Report from "../components/report/Report.jsx";
import SearchForm from "../components/search/SearchForm.jsx";
import { usePageTitle } from "../hooks/usePageTitle.js";
import { useProfileReport } from "../hooks/useProfileReport.js";

const TITLES = {
  idle: () => "GitHub profile checker",
  loading: (username) => `Loading ${username}`,
  error: () => "Report not loaded",
  success: (username) => `${username}'s report`,
};

// The address is the only place that remembers which profile is shown.
// That makes shared links, Back and Forward work.
export default function HomePage() {
  const [searchParams] = useSearchParams();
  const username = searchParams.get("user")?.trim() ?? "";
  const { key } = useLocation(); // Changes with every search, even for the same name
  const navigate = useNavigate();
  const { status, report, error } = useProfileReport(username, key);
  usePageTitle(TITLES[status](username));

  function handleSearch(name) {
    // Repeating the same search should not add another step to the Back button
    navigate(`/?user=${encodeURIComponent(name)}`, { replace: name === username });
  }

  const isIdle = status === "idle";

  return (
    <>
      {/* The search box keeps its place here, so it does not lose focus when a search starts */}
      <section className={isIdle ? "hero" : undefined}>
        {isIdle && <Intro />}
        <SearchForm username={username} onSearch={handleSearch} />
        {isIdle && <IntroPoints />}
      </section>

      {/* Always on the page, because screen readers only announce changes to it */}
      <p className="visually-hidden" role="status">
        {status === "loading" && `Loading the report for ${username}`}
        {status === "success" && `Report loaded. ${username} scores ${report.score} out of 100.`}
      </p>

      {status === "loading" && (
        <div className="message-page">
          <h1 className="display-title">Checking {username}…</h1>
          <p>Reading public data from GitHub. This can take a few seconds.</p>
        </div>
      )}
      {status === "error" && (
        <div className="message-page">
          <h1 className="display-title">No report to show</h1>
          <p role="alert">{error.message}</p>
        </div>
      )}
      {status === "success" && <Report report={report} />}
    </>
  );
}

function Intro() {
  return (
    <>
      <p className="kicker">GitHub profile checker</p>
      <h1 className="display-title">
        See what a GitHub profile <em>really shows.</em>
      </h1>
      <p className="hero-text">
        For developers tidying up their own profile and recruiters looking at someone else&apos;s. Enter a
        username for a score out of 100 and clear steps to improve it.
      </p>
    </>
  );
}

function IntroPoints() {
  return (
    <ol className="hero-points">
      <li>A score out of 100, and what&apos;s behind it</li>
      <li>What to improve, with the points each fix is worth</li>
      <li>Languages, best recent repos and the full repo list</li>
    </ol>
  );
}
