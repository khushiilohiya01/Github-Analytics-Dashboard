import { HttpError } from "../utils/httpError.js";

// GitHub's rules: letters, digits and single hyphens, with no hyphen at the start or end
const USERNAME = /^[a-z\d]+(-[a-z\d]+)*$/i;
const MAX_LENGTH = 39;

const MESSAGE = "Enter a valid GitHub username";

// The typeof test rejects objects such as {"$gt": ""}, which could change a database query
function isValidUsername(value) {
  return typeof value === "string" && value.length <= MAX_LENGTH && USERNAME.test(value);
}

// For a username in the address, such as /api/profiles/ada
export function validateUsername(req, res, next) {
  if (!isValidUsername(req.params.username)) throw new HttpError(400, MESSAGE);
  next();
}

// For a username sent in the request body
export function validateTrackedProfile(req, res, next) {
  if (!isValidUsername(req.body?.username)) throw new HttpError(400, MESSAGE, { username: MESSAGE });
  next();
}
