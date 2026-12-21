import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import { loginPathFor } from "../../utils/returnPath.js";

// Shows an error from the server. When the login has expired, it also offers a way back in.
export default function ErrorMessage({ error }) {
  const { endSession } = useAuth();
  const location = useLocation();

  return (
    <p className="form-error" role="alert">
      {error.status === 401 ? (
        <>
          Your login has expired.{" "}
          <Link to={loginPathFor(location)} onClick={endSession}>
            Log in again
          </Link>
        </>
      ) : (
        error.message
      )}
    </p>
  );
}
