import { useId } from "react";
import { formatDate } from "../../utils/format.js";
import { getScoreHistory } from "../../utils/scoreHistory.js";

const GUIDES = [0, 25, 50, 75, 100];
const LABELED_GUIDES = [0, 50, 100];
const MANY_SCANS = 20; // From here on, smaller dots keep the points apart on a phone

export default function ScoreHistoryChart({ scans, isComparable }) {
  const titleId = useId();
  const history = getScoreHistory(scans, isComparable);
  if (!history) return null;

  const { points, lines, summary } = history;
  const first = points[0];
  const newest = points.at(-1);
  const isSingle = points.length === 1;

  return (
    <figure className="score-chart" aria-labelledby={titleId}>
      <h3 id={titleId}>Score by scan</h3>
      {/* Positions are percentages, so the chart fits any width and its text keeps its size */}
      <svg role="img" aria-label={summary}>
        {GUIDES.map((score) => (
          <line
            key={score}
            className="score-chart-guide"
            x1="0%"
            y1={`${100 - score}%`}
            x2="100%"
            y2={`${100 - score}%`}
          />
        ))}
        {LABELED_GUIDES.map((score) => (
          <text key={score} className="score-chart-scale" x="0%" y={`${100 - score}%`} dx="-12" dy="0.35em">
            {score}
          </text>
        ))}
        {lines.map(({ from, to }) => (
          <line
            key={to.id}
            className="score-chart-line"
            x1={`${from.x}%`}
            y1={`${from.y}%`}
            x2={`${to.x}%`}
            y2={`${to.y}%`}
          />
        ))}
        {points.map(({ id, x, y }) => (
          <circle
            key={id}
            className="score-chart-point"
            cx={`${x}%`}
            cy={`${y}%`}
            r={id === newest.id ? 5 : points.length >= MANY_SCANS ? 2 : 4}
          />
        ))}
        <text className="score-chart-newest" x={`${newest.x}%`} y={`${newest.y}%`} dx="12" dy="0.32em">
          {newest.score}
        </text>
      </svg>
      <p className={isSingle ? "score-chart-dates score-chart-dates-single" : "score-chart-dates"}>
        <time dateTime={first.scannedAt}>{formatDate(first.scannedAt)}</time>
        {!isSingle && <time dateTime={newest.scannedAt}>{formatDate(newest.scannedAt)}</time>}
      </p>
      <figcaption>
        {isSingle ? "Scan again later to see your progress" : "Points are spaced by scan, not by time."}
      </figcaption>
    </figure>
  );
}
