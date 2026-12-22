import { formatDate, formatPoints } from "../../utils/format.js";
import Section from "../common/Section.jsx";

// Only shown once there is a scan. The server sends open tasks first, with the most points at the top.
export default function TaskList({ tasks }) {
  const open = tasks.filter((task) => task.status === "open");
  const completed = tasks.filter((task) => task.status === "completed");

  return (
    <Section number="02" title="Tasks" note={`${open.length} open, ${completed.length} completed`}>
      <p className="section-intro">
        Make the change on GitHub, then scan again. A task completes itself when a scan confirms the fix.
      </p>

      {open.length === 0 ? (
        <p className="empty">All checks passed. Nice work!</p>
      ) : (
        <ul>
          {open.map(({ id, title, detail, current, target, pointsAvailable }) => (
            <li key={id} className="check">
              <p className="check-result">{formatPoints(pointsAvailable)}</p>
              <div>
                <h3>{title}</h3>
                <p>{detail}</p>
                <p className="check-progress">
                  {current} of {target} done
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}

      {completed.length > 0 && (
        <>
          <h3 className="completed-title">Completed</h3>
          <ul>
            {completed.map(({ id, title, completedAt }) => (
              <li key={id} className="check check-passed">
                <p className="check-result">Done</p>
                <div>
                  <h4>{title}</h4>
                  <p className="check-progress">Completed {formatDate(completedAt)}</p>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </Section>
  );
}
