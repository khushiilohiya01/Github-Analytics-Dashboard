import { formatPoints } from "../../utils/format.js";
import Section from "../common/Section.jsx";

const MAX_DETAIL_LENGTH = 240;

// A busy account can have a hundred active repos, and the server names every one of them
function shorten(text) {
  if (text.length <= MAX_DETAIL_LENGTH) return text;
  const lastComma = text.lastIndexOf(",", MAX_DETAIL_LENGTH);
  return `${text.slice(0, lastComma)} and more.`;
}

// The server already puts failed checks first, with the most points at the top
export default function CheckList({ checks }) {
  const passedCount = checks.filter((check) => check.passed).length;

  return (
    <Section
      number="02"
      title="What to improve"
      note={`${passedCount} of ${checks.length} checks passed`}
    >
      <ol className="checks">
        {checks.map(({ id, title, detail, passed, current, target, pointsAvailable }) => (
          <li key={id} className={passed ? "check check-passed" : "check"}>
            <p className="check-result">
              {passed ? "Passed" : formatPoints(pointsAvailable)}
            </p>
            <div>
              <h3>{title}</h3>
              <p>{shorten(detail)}</p>
              {!passed && (
                <p className="check-progress">
                  {current} of {target} done
                </p>
              )}
            </div>
          </li>
        ))}
      </ol>
    </Section>
  );
}
