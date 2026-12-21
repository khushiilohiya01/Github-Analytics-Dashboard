import { useState } from "react";

// onRetry must return a promise. If it works, the page changes and this button disappears.
export default function RetryButton({ onRetry, className = "button" }) {
  const [status, setStatus] = useState("idle");

  async function handleClick() {
    if (status === "trying") return;
    setStatus("trying");
    await onRetry();
    setStatus("failed");
  }

  // aria-disabled, unlike disabled, lets the button keep keyboard focus
  return (
    <>
      <button type="button" className={className} onClick={handleClick} aria-disabled={status === "trying"}>
        {status === "trying" ? "Trying…" : "Try again"}
      </button>
      <span className="visually-hidden" role="status">
        {status === "failed" && "That did not work."}
      </span>
    </>
  );
}
