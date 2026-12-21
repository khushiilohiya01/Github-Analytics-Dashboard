import { useEffect, useState } from "react";
import { getProfileReport } from "../api/client.js";

// Loads the report for a username. searchId is different for every search, so searching
// for the same name again asks the server again.
export function useProfileReport(username, searchId) {
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!username) return;
    const controller = new AbortController();

    // After a newer search starts, this one is cancelled and its answer is ignored
    const finish = (outcome) => {
      if (!controller.signal.aborted) setResult({ searchId, ...outcome });
    };

    getProfileReport(username, controller.signal).then(
      (report) => finish({ status: "success", report }),
      (error) => finish({ status: "error", error }),
    );
    return () => controller.abort();
  }, [username, searchId]);

  if (!username) return { status: "idle" };
  // A result from an earlier search does not count, so no old report or error stays behind
  return result?.searchId === searchId ? result : { status: "loading" };
}
