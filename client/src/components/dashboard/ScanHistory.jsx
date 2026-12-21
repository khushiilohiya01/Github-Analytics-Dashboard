import { formatChange, formatDateTime } from "../../utils/format.js";
import Section from "../report/Section.jsx";
import ScoreHistoryChart from "./ScoreHistoryChart.jsx";

const MAX_SCANS = 50; // The server sends at most this many

export default function ScanHistory({ scans, isComparable }) {
  const isFull = scans.length >= MAX_SCANS;

  // scans are newest first, so the scan before this one is the next in the list
  function describeChange(scan, index) {
    const previous = scans[index + 1];
    if (previous) return isComparable ? formatChange(scan.score - previous.score) : "Unknown";
    // With a full list, there may be an older scan that we cannot see
    return isFull ? "Unknown" : "First scan";
  }

  return (
    <Section number="03" title="Scan history" note={isFull ? `Your latest ${MAX_SCANS} scans` : undefined}>
      {!isComparable && (
        <p className="section-intro">
          The scoring rules changed during this time, so these scores can&apos;t be compared with each other.
        </p>
      )}
      <ScoreHistoryChart scans={scans} isComparable={isComparable} />
      <table className="history">
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Score</th>
            <th scope="col">Level</th>
            <th scope="col">Change</th>
          </tr>
        </thead>
        <tbody>
          {scans.map((scan, index) => (
            <tr key={scan.id}>
              <td>{formatDateTime(scan.scannedAt)}</td>
              <td className="history-score">{scan.score}</td>
              <td>{scan.level}</td>
              <td>{describeChange(scan, index)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Section>
  );
}
