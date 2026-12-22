import { useDashboard } from "../../hooks/useDashboard.js";
import ErrorMessage from "../common/ErrorMessage.jsx";
import RetryButton from "../common/RetryButton.jsx";
import Breakdown from "../common/Breakdown.jsx";
import ScanHistory from "./ScanHistory.jsx";
import ScanPanel from "./ScanPanel.jsx";
import TaskList from "./TaskList.jsx";

export default function TrackedProfile({ username, onTracked }) {
  const { data, error, isScanning, lastScan, load, scan } = useDashboard();

  if (!data) {
    return error ? (
      <div className="dashboard-intro">
        <ErrorMessage error={error} />
        {error.status !== 401 && <RetryButton onRetry={load} />}
      </div>
    ) : (
      <p className="dashboard-intro" role="status">
        Loading your scans and tasks…
      </p>
    );
  }

  const { scans, tasks, isComparable } = data;

  return (
    <>
      <ScanPanel
        username={username}
        latest={scans[0]}
        lastScan={lastScan}
        error={error}
        isScanning={isScanning}
        onScan={scan}
        onReload={load}
        onTracked={onTracked}
      />
      {scans.length > 0 && (
        <>
          <Breakdown breakdown={scans[0].breakdown} />
          <TaskList tasks={tasks} />
          <ScanHistory scans={scans} isComparable={isComparable} />
        </>
      )}
    </>
  );
}
