import { formatChange } from "../../utils/format.js";

function describeChange({ isFirst, scoreChange }) {
  if (isFirst) return "First scan";
  // The server also sends null for a first scan, which is handled above.
  // Here it means that the two scores were made with different scoring rules.
  if (scoreChange === null) return "The scoring rules have changed, so this can't be compared with your last scan";
  return formatChange(scoreChange);
}

const listTitles = (tasks) => tasks.map((task) => task.title).join(", ");

// What the scan that just finished has changed
export default function ScanResult({ scan }) {
  const { report, completedTasks, reopenedTasks } = scan;

  return (
    <div className="scan-result">
      <p>
        <strong>Scan finished: {report.score} out of 100.</strong> {describeChange(scan)}.
      </p>
      {completedTasks.length > 0 && <p>Completed: {listTitles(completedTasks)}.</p>}
      {reopenedTasks.length > 0 && <p>Needs work again: {listTitles(reopenedTasks)}.</p>}
    </div>
  );
}
