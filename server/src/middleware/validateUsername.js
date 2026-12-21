import { HttpError } from "../utils/httpError.js";

// GitHub's rules: letters, digits and single hyphens, with no hyphen at the start or end
const USERNAME = /^[a-z\d]+(-[a-z\d]+)*$/i;
const MAX_LENGTH = 39;

export function validateUsername(req, res, next) {
  const { username } = req.params;
  if (username.length > MAX_LENGTH || !USERNAME.test(username)) {
    throw new HttpError(400, "Enter a valid GitHub username");
  }
  next();
}
