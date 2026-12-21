import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";

export default function SignupPrompt() {
  const { status, user } = useAuth();
  // Only invite people who are certainly logged out
  if (status !== "ready" || user) return null;

  return (
    <p className="signup-prompt">
      Want to track your progress?{" "}
      <Link className="text-link" to="/register">
        Sign up for free
      </Link>
    </p>
  );
}
