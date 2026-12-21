import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import AccountMenu from "./AccountMenu.jsx";
import ThemeButton from "./ThemeButton.jsx";

export default function Header() {
  const { user } = useAuth();

  return (
    <header className="masthead">
      <div className="wrap masthead-inner">
        <Link className="wordmark" to="/" aria-label="DevScope home">
          Dev<em>Scope</em>
        </Link>
        <nav className="main-nav" aria-label="Main">
          <NavLink className="nav-link" to="/">
            Analyze
          </NavLink>
          {user && (
            <NavLink className="nav-link" to="/dashboard">
              Dashboard
            </NavLink>
          )}
        </nav>
        <AccountMenu />
        <ThemeButton />
      </div>
    </header>
  );
}
