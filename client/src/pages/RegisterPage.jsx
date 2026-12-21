import { Link, Navigate, useSearchParams } from "react-router-dom";
import AuthForm from "../components/forms/AuthForm.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { usePageTitle } from "../hooks/usePageTitle.js";
import { readReturnPath } from "../utils/returnPath.js";

const FIELDS = [
  { name: "name", label: "Name", autoComplete: "name" },
  { name: "email", label: "Email", type: "email", autoComplete: "email" },
  {
    name: "password",
    label: "Password",
    type: "password",
    autoComplete: "new-password",
    hint: "At least 8 characters",
  },
];

export default function RegisterPage() {
  usePageTitle("Sign up");
  const { user, register } = useAuth();
  const [searchParams] = useSearchParams();

  // Also runs right after a successful sign up
  if (user) return <Navigate to={readReturnPath(searchParams)} replace />;

  return (
    <div className="form-page">
      <h1 className="display-title">
        Create your <em>account</em>
      </h1>
      <AuthForm fields={FIELDS} submitLabel="Sign up" sendingLabel="Creating account…" onSubmit={register} />
      <p>
        Already have an account?{" "}
        <Link className="text-link" to={{ pathname: "/login", search: searchParams.toString() }}>
          Log in
        </Link>
      </p>
    </div>
  );
}
