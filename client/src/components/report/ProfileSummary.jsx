import { formatDate, formatDateTime } from "../../utils/format.js";
import ScoreRing from "../common/ScoreRing.jsx";

export default function ProfileSummary({ report }) {
  const { profile, metrics } = report;
  const figures = [
    ["Public repos", metrics.publicRepos],
    ["Stars", metrics.stars],
    ["Forks", metrics.forks],
    ["Followers", metrics.followers],
  ];

  return (
    <section className="summary">
      <div className="byline">
        <div className="avatar-frame">
          <img src={profile.avatarUrl} alt="" width="124" height="124" />
        </div>
        <div className="byline-text">
          <p className="caps-label">{profile.type === "Organization" ? "Organization" : "Developer"}</p>
          <h1 className="display-title">{profile.name || profile.username}</h1>
          <a className="text-link" href={profile.url} target="_blank" rel="noopener noreferrer">
            @{profile.username} on GitHub
          </a>
          <p className="bio">{profile.bio || "No bio on GitHub yet."}</p>
          <ul className="facts">
            {profile.location && <li>Based in {profile.location}</li>}
            {profile.company && <li>Works at {profile.company}</li>}
            <li>Joined {formatDate(profile.createdAt)}</li>
            {profile.websiteUrl && (
              <li>
                <a className="text-link" href={profile.websiteUrl} target="_blank" rel="noopener noreferrer">
                  Website
                </a>
              </li>
            )}
          </ul>
        </div>
      </div>

      <ScoreRing score={report.score} level={report.level} />

      <dl className="figures">
        {figures.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value.toLocaleString()}</dd>
          </div>
        ))}
      </dl>
      <p className="summary-note">
        Scored on {metrics.scoredRepos} original repos. Forks and archived repos don&apos;t count. Scanned{" "}
        {formatDateTime(report.scannedAt)}.
      </p>
    </section>
  );
}
