import { Link, NavLink } from "react-router-dom";
import AccountMenu from "./AccountMenu.jsx";
import ThemeButton from "./ThemeButton.jsx";

export default function Header() {
  return (
    <header className="masthead">
      <div className="wrap masthead-inner">
        <Link className="wordmark" to="/" aria-label="DevScope home">
          Dev<em>Scope</em>
        </Link>
        <nav aria-label="Main">
          <NavLink className="nav-link" to="/">
            Analyze
          </NavLink>
        </nav>
        <AccountMenu />
        <ThemeButton />
      </div>
    </header>
  );
}
