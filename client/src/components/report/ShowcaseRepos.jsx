import RepoItem from "./RepoItem.jsx";
import Section from "../common/Section.jsx";

function getQualities(repo) {
  const qualities = [
    ["description", repo.description?.trim()],
    ["README", repo.hasReadme],
    ["licence", repo.licence],
    ["topics", repo.topics.length > 0],
    ["live link", repo.liveUrl],
  ];
  const list = (wanted) =>
    qualities
      .filter(([, present]) => Boolean(present) === wanted)
      .map(([name]) => name)
      .join(", ");
  return { has: list(true), missing: list(false) };
}

export default function ShowcaseRepos({ repos }) {
  return (
    <Section number="04" title="Showcase repos" note="The most recently pushed repos, used for scoring">
      {repos.length === 0 ? (
        <p className="empty">There are no original, unarchived public repos to show.</p>
      ) : (
        <ul className="repo-list">
          {repos.map((repo) => {
            const { has, missing } = getQualities(repo);
            return (
              <RepoItem key={repo.name} repo={repo}>
                {has && <p className="repo-has">Has: {has}</p>}
                {missing && <p className="repo-missing">Missing: {missing}</p>}
              </RepoItem>
            );
          })}
        </ul>
      )}
    </Section>
  );
}
