import User from "../models/User.js";
import { COOKIE_NAME, readUserId } from "../utils/authToken.js";
import { HttpError } from "../utils/httpError.js";

// Put this before any route that needs a logged-in user; it sets req.user
export async function requireAuth(req, res, next) {
  const userId = readUserId(req.cookies[COOKIE_NAME]);
  // The account may have been deleted since the token was made, so always look it up
  const user = userId && (await User.findById(userId));
  if (!user) throw new HttpError(401, "Please log in");

  req.user = user;
  next();
}
