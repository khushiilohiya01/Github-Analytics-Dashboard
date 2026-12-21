import { useRef, useState } from "react";
import TrackedProfile from "../components/dashboard/TrackedProfile.jsx";
import TrackForm from "../components/dashboard/TrackForm.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { usePageTitle } from "../hooks/usePageTitle.js";

export default function DashboardPage() {
  usePageTitle("Dashboard");
  const { user } = useAuth();
  const [message, setMessage] = useState("");
  const headingRef = useRef(null);

  // The form disappears after it is used, so move keyboard focus somewhere sensible
  function handleTracked(username) {
    setMessage(`You now track @${username}.`);
    headingRef.current.focus();
  }

  return (
    <div className="dashboard">
      <h1 className="display-title" ref={headingRef} tabIndex={-1}>
        Your <em>dashboard</em>
      </h1>
      <p className="visually-hidden" role="status">
        {message}
      </p>

      {user.githubUsername ? (
        // The key gives each user and profile a fresh start, with nothing left from the last one
        <TrackedProfile
          key={`${user.id}/${user.githubUsername}`}
          username={user.githubUsername}
          onTracked={handleTracked}
        />
      ) : (
        <section className="dashboard-intro" aria-labelledby="choose-title">
          <h2 id="choose-title">Choose a profile to track</h2>
          <p>
            Pick one GitHub profile, usually your own. Each scan saves its score, so you can see your progress
            and get a list of things to improve.
          </p>
          <TrackForm submitLabel="Track profile" onTracked={handleTracked} />
        </section>
      )}
    </div>
  );
}
