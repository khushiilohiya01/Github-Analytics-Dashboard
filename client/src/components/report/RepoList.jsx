import { useState } from "react";
import RepoItem from "./RepoItem.jsx";
import Section from "../common/Section.jsx";

const NO_LANGUAGE = "No language";
const languageOf = (repo) => repo.language ?? NO_LANGUAGE;

const SORTS = {
  pushed: { label: "Recently pushed", compare: (a, b) => new Date(b.pushedAt) - new Date(a.pushedAt) },
  stars: { label: "Most stars", compare: (a, b) => b.stars - a.stars },
  forks: { label: "Most forks", compare: (a, b) => b.forks - a.forks },
  name: { label: "Name A–Z", compare: (a, b) => a.name.localeCompare(b.name) },
};

export default function RepoList({ repos }) {
  const [sort, setSort] = useState("pushed");
  const [language, setLanguage] = useState("");

  const languages = [...new Set(repos.map(languageOf))].sort();
  const shown = repos
    .filter((repo) => !language || languageOf(repo) === language)
    .sort(SORTS[sort].compare);

  return (
    <Section number="05" title="All repositories">
      {repos.length === 0 ? (
        <p className="empty">This account has no public repos yet.</p>
      ) : (
        <>
          <div className="repo-toolbar">
            <label>
              <span className="caps-label">Sort</span>
              <select value={sort} onChange={(event) => setSort(event.target.value)}>
                {Object.entries(SORTS).map(([value, { label }]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className="caps-label">Language</span>
              <select value={language} onChange={(event) => setLanguage(event.target.value)}>
                <option value="">All languages</option>
                {languages.map((name) => (
                  <option key={name}>{name}</option>
                ))}
              </select>
            </label>
            <p className="repo-count" role="status">
              Showing {shown.length} of {repos.length}
            </p>
          </div>
          <ul className="repo-list">
            {shown.map((repo) => (
              <RepoItem key={repo.name} repo={repo} />
            ))}
          </ul>
        </>
      )}
    </Section>
  );
}
