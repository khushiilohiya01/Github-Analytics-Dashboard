import { useState } from "react";

export default function SearchForm({ username, onSearch }) {
  const [text, setText] = useState(username);
  const [error, setError] = useState("");
  const [shownUsername, setShownUsername] = useState(username);

  // Back, Forward and shared links change the username, so keep the box in step
  if (username !== shownUsername) {
    setShownUsername(username);
    setText(username);
    setError("");
  }

  function handleSubmit(event) {
    event.preventDefault();
    // People often copy names with the @ sign
    const name = text.trim().replace(/^@/, "");
    setError(name ? "" : "Enter a GitHub username");
    if (name) onSearch(name);
  }

  return (
    <form className="search" role="search" onSubmit={handleSubmit}>
      <label className="caps-label" htmlFor="username">
        GitHub username
      </label>
      <div className="search-line">
        <span className="search-at" aria-hidden="true">
          @
        </span>
        <input
          id="username"
          value={text}
          onChange={(event) => setText(event.target.value)}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck="false"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "username-error" : undefined}
        />
        <button type="submit" className="button">
          Analyze
        </button>
      </div>
      {error && (
        <p className="field-error" id="username-error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
