import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { formatDateTime } from "../../utils/format.js";
import ErrorMessage from "../common/ErrorMessage.jsx";
import RetryButton from "../common/RetryButton.jsx";
import ScoreRing from "../report/ScoreRing.jsx";
import ScanResult from "./ScanResult.jsx";
import TrackForm from "./TrackForm.jsx";

// The tracked profile with its latest score, and everything to do with starting a scan
export default function ScanPanel({
  username,
  latest,
  lastScan,
  error,
  isScanning,
  onScan,
  onReload,
  onTracked,
}) {
  const buttonRef = useRef(null);
  const wasScanning = useRef(false);

  // A disabled button loses keyboard focus, so give it back when the scan ends
  useEffect(() => {
    if (wasScanning.current && !isScanning && document.activeElement === document.body) {
      buttonRef.current.focus({ preventScroll: true });
    }
    wasScanning.current = isScanning;
  }, [isScanning]);

  return (
    <section className="summary" aria-labelledby="tracked-title">
      <div className="scan-panel">
        <p className="caps-label">Tracked profile</p>
        <h2 id="tracked-title">@{username}</h2>
        {latest ? (
          <p>Last scan: {formatDateTime(latest.scannedAt)}</p>
        ) : (
          <p>
            <strong>No scans yet.</strong> Run your first scan to get a score and a list of things to improve.
          </p>
        )}

        <button type="button" className="button" ref={buttonRef} onClick={onScan} disabled={isScanning}>
          {isScanning ? "Scanning…" : "Scan now"}
        </button>
        <p className="field-hint">A very recent change on GitHub can take up to a minute to appear in a scan.</p>

        {/* Always on the page, because screen readers only announce changes to it */}
        <div role="status">
          {isScanning && <p className="visually-hidden">Scanning @{username}</p>}
          {lastScan && <ScanResult scan={lastScan} />}
        </div>
        {error && (
          <div className="scan-error">
            {/* A result and an error together mean that only the refresh afterwards failed */}
            {lastScan && <p>Your scan was saved, but the rest of this page could not be updated.</p>}
            <ErrorMessage error={error} />
            {lastScan && error.status !== 401 && <RetryButton onRetry={onReload} />}
          </div>
        )}

        <p>
          <Link className="text-link" to={`/?user=${username}`}>
            See the full public report
          </Link>
        </p>
        <details>
          <summary className="text-link">Change profile</summary>
          <p>Your scans and tasks for @{username} are kept. Switch back at any time to see them again.</p>
          <TrackForm submitLabel="Change profile" onTracked={onTracked} />
        </details>
      </div>

      {latest && <ScoreRing score={latest.score} level={latest.level} />}
    </section>
  );
}
