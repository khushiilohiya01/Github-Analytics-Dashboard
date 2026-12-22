import Breakdown from "../common/Breakdown.jsx";
import CheckList from "./CheckList.jsx";
import Languages from "./Languages.jsx";
import ProfileSummary from "./ProfileSummary.jsx";
import RepoList from "./RepoList.jsx";
import ShowcaseRepos from "./ShowcaseRepos.jsx";
import TrackPrompt from "./TrackPrompt.jsx";

export default function Report({ report }) {
  const { metrics } = report;

  return (
    <article>
      <ProfileSummary report={report} />
      {report.truncated && (
        <p className="notice">
          <strong>This report is incomplete.</strong> {report.profile.username} has{" "}
          {metrics.publicRepos.toLocaleString()} public repos, but only the {metrics.loadedRepos} most recently
          pushed ones were loaded. Stars, forks and languages leave out the rest.
        </p>
      )}
      <TrackPrompt username={report.profile.username} />
      <Breakdown breakdown={report.breakdown} />
      <CheckList checks={report.checks} />
      <Languages languages={report.languages} />
      <ShowcaseRepos repos={report.showcaseRepos} />
      <RepoList repos={report.repos} />
    </article>
  );
}
