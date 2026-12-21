import { Link, Navigate, useSearchParams } from "react-router-dom";
import AuthForm from "../components/forms/AuthForm.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { usePageTitle } from "../hooks/usePageTitle.js";
import { readReturnPath } from "../utils/returnPath.js";

const FIELDS = [
  { name: "email", label: "Email", type: "email", autoComplete: "email" },
  { name: "password", label: "Password", type: "password", autoComplete: "current-password" },
];

export default function LoginPage() {
  usePageTitle("Log in");
  const { user, login } = useAuth();
  const [searchParams] = useSearchParams();

  // Also runs right after a successful login
  if (user) return <Navigate to={readReturnPath(searchParams)} replace />;

  return (
    <div className="form-page">
      <h1 className="display-title">
        Welcome <em>back</em>
      </h1>
      <AuthForm fields={FIELDS} submitLabel="Log in" sendingLabel="Logging in…" onSubmit={login} />
      <p>
        New here?{" "}
        <Link className="text-link" to={{ pathname: "/register", search: searchParams.toString() }}>
          Create an account
        </Link>
      </p>
    </div>
  );
}
