import { formatDate } from "../../utils/format.js";

const count = (number, word) => `${number.toLocaleString()} ${number === 1 ? word : `${word}s`}`;

export default function RepoItem({ repo, children }) {
  return (
    <li className="repo">
      <div className="repo-head">
        <h3>
          <a href={repo.url} target="_blank" rel="noopener noreferrer">
            {repo.name}
          </a>
        </h3>
        {repo.isFork && <span className="badge">Fork</span>}
        {repo.isArchived && <span className="badge">Archived</span>}
      </div>
      <p className="repo-description">{repo.description || "No description yet."}</p>
      <ul className="facts">
        <li>{repo.language ?? "No language"}</li>
        <li>{count(repo.stars, "star")}</li>
        <li>{count(repo.forks, "fork")}</li>
        <li>Pushed {formatDate(repo.pushedAt)}</li>
        {repo.liveUrl && (
          <li>
            <a className="text-link" href={repo.liveUrl} target="_blank" rel="noopener noreferrer">
              Live site<span className="visually-hidden"> of {repo.name}</span>
            </a>
          </li>
        )}
      </ul>
      {children}
    </li>
  );
}
