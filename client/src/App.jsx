import { useEffect, useState } from "react";

export default function App() {
  const [message, setMessage] = useState("Checking server...");

  useEffect(() => {
    // Lets us cancel the request if the page closes before it finishes
    const controller = new AbortController();

    async function checkServer() {
      try {
        const res = await fetch("/api/health", { signal: controller.signal });
        setMessage(res.ok ? "Server connected" : "Server unavailable");
      } catch {
        if (!controller.signal.aborted) setMessage("Server unavailable");
      }
    }

    checkServer();
    return () => controller.abort();
  }, []);

  return (
    <main>
      <h1>DevScope</h1>
      <p role="status">{message}</p>
    </main>
  );
}
