import { tryToConnect } from "../config/db.js";
import { HttpError } from "../utils/httpError.js";

// Put this before any route that uses the database. It connects on first use.
export async function requireDatabase(req, res, next) {
  if (!(await tryToConnect())) {
    throw new HttpError(503, "The database is not available right now. Please try again in a moment.");
  }
  next();
}
