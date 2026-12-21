import { useState } from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";

export default function AccountMenu() {
  const { status, user, logout } = useAuth();
  const [error, setError] = useState("");

  async function handleLogout() {
    setError("");
    try {
      await logout();
    } catch {
      setError("Could not log out. Please try again.");
    }
  }

  // Show nothing until we know, so the wrong links never flash up
  if (status === "loading") return <div className="account" />;

  if (!user) {
    return (
      <div className="account">
        <NavLink className="nav-link" to="/login">
          Log in
        </NavLink>
        <NavLink className="nav-link" to="/register">
          Sign up
        </NavLink>
      </div>
    );
  }

  return (
    <div className="account">
      {error && (
        <p className="header-error" role="alert">
          {error}
        </p>
      )}
      <span className="account-name">{user.name}</span>
      <button type="button" className="nav-link" onClick={handleLogout}>
        Log out
      </button>
    </div>
  );
}
