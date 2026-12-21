import { useRef, useState } from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import ErrorMessage from "../common/ErrorMessage.jsx";
import FormField from "../forms/FormField.jsx";

export default function TrackForm({ submitLabel, onTracked }) {
  const { user, trackProfile } = useAuth();
  const inputRef = useRef(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);

  function showError(failure) {
    setError(failure);
    inputRef.current.focus();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (sending) return;
    setError(null);

    // People often copy names with the @ sign
    const username = inputRef.current.value.trim().replace(/^@/, "");
    if (!username) return showError({ message: "Enter a GitHub username" });
    if (username.toLowerCase() === user.githubUsername) {
      return showError({ message: "You already track this profile" });
    }

    setSending(true);
    try {
      await trackProfile(username);
      onTracked(username);
    } catch (failure) {
      showError(failure);
    }
    setSending(false);
  }

  const isExpired = error?.status === 401;

  return (
    <form className="track-form" onSubmit={handleSubmit} noValidate>
      {isExpired && <ErrorMessage error={error} />}
      <FormField
        ref={inputRef}
        name="username"
        label="GitHub username"
        error={isExpired ? undefined : error?.message}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck="false"
      />
      <button type="submit" className="button" disabled={sending}>
        {sending ? "Saving…" : submitLabel}
      </button>
    </form>
  );
}
