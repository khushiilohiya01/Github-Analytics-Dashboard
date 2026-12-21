import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import ErrorMessage from "../common/ErrorMessage.jsx";

// Invites visitors to sign up, and lets logged-in users track the profile in this report
export default function TrackPrompt({ username }) {
  const { status, user, trackProfile } = useAuth();
  const navigate = useNavigate();
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);

  // Say nothing until we know whether someone is logged in
  if (status !== "ready") return null;

  if (!user) {
    return (
      <p className="track-prompt">
        Want to track your progress?{" "}
        <Link className="text-link" to="/register">
          Sign up for free
        </Link>
      </p>
    );
  }

  if (user.githubUsername === username.toLowerCase()) {
    return (
      <p className="track-prompt">
        You track this profile.{" "}
        <Link className="text-link" to="/dashboard">
          Open your dashboard
        </Link>
      </p>
    );
  }

  async function handleTrack() {
    setSending(true);
    setError(null);
    try {
      await trackProfile(username);
      navigate("/dashboard");
    } catch (failure) {
      setError(failure);
      setSending(false);
    }
  }

  return (
    <div className="track-prompt">
      <p>
        {user.githubUsername
          ? `You track @${user.githubUsername} now. Its history is kept if you switch.`
          : "Save this profile's scores and see your progress over time."}
      </p>
      <button type="button" className="button" onClick={handleTrack} disabled={sending}>
        {sending ? "Saving…" : "Track this profile"}
      </button>
      {error && <ErrorMessage error={error} />}
    </div>
  );
}
