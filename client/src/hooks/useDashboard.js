import { useCallback, useEffect, useRef, useState } from "react";
import { createScan, getDashboard } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";

// Loads and scans the tracked profile. The data lives only in the component that uses this
// hook, so it is gone from memory as soon as the user logs out or changes the profile.
export function useDashboard() {
  const { updateUser } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [isScanning, setIsScanning] = useState(false);
  const [lastScan, setLastScan] = useState(null);
  const controllerRef = useRef(null);

  // Returns the new data, or null if it failed or is no longer needed
  const load = useCallback(async () => {
    const { signal } = controllerRef.current;
    try {
      const { user, ...newData } = await getDashboard(signal);
      if (signal.aborted) return null;
      updateUser(user);
      setData(newData);
      setError(null);
      return newData;
    } catch (failure) {
      // The old data stays on screen
      if (!signal.aborted) setError(failure);
      return null;
    }
  }, [updateUser]);

  useEffect(() => {
    const controller = new AbortController();
    controllerRef.current = controller;
    load();
    return () => controller.abort();
  }, [load]);

  async function scan() {
    const { signal } = controllerRef.current;
    setIsScanning(true);
    setError(null);
    setLastScan(null);

    try {
      const saved = await createScan();
      if (signal.aborted) return;
      // If this fails, the scan is still saved, so its result is shown either way
      const newData = await load();
      if (signal.aborted) return;
      const isFirst = newData ? newData.scans.length === 1 : data.scans.length === 0;
      setLastScan({ ...saved, isFirst });
    } catch (failure) {
      if (!signal.aborted) setError(failure);
    }
    setIsScanning(false);
  }

  return { data, error, isScanning, lastScan, load, scan };
}
