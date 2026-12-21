import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import { loginPathFor } from "../../utils/returnPath.js";
import RetryButton from "../common/RetryButton.jsx";

// Wraps the pages that only logged-in users may see
export default function RequireAuth() {
  const { status, user, retry } = useAuth();
  const location = useLocation();

  if (user) return <Outlet />;
  if (status === "ready") return <Navigate to={loginPathFor(location)} replace />;

  if (status === "loading") {
    return (
      <div className="message-page">
        <h1 className="display-title">One moment…</h1>
        <p role="status">Checking your login.</p>
      </div>
    );
  }

  return (
    <div className="message-page">
      <h1 className="display-title">Can&apos;t reach the server</h1>
      <p role="alert">We couldn&apos;t check whether you are logged in. Please try again in a moment.</p>
      <RetryButton onRetry={retry} />
    </div>
  );
}
