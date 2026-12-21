import { Link } from "react-router-dom";
import { usePageTitle } from "../hooks/usePageTitle.js";

export default function NotFoundPage() {
  usePageTitle("Page not found");

  return (
    <div className="message-page">
      <h1 className="display-title">Page not found</h1>
      <p>
        There is nothing at this address.{" "}
        <Link className="text-link" to="/">
          Analyze a profile instead
        </Link>
      </p>
    </div>
  );
}
