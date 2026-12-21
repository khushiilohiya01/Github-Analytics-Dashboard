import bcrypt from "bcryptjs";
import User from "../models/User.js";
import { clearAuthCookie, setAuthCookie } from "../utils/authToken.js";
import { HttpError } from "../utils/httpError.js";
import { DUPLICATE_KEY } from "../utils/mongoErrors.js";

const HASH_ROUNDS = 12;

// Compared against when the email is unknown, so both kinds of failed login take
// the same time and nobody can use the delay to find out which emails exist
const UNKNOWN_USER_HASH = bcrypt.hashSync("no such user", HASH_ROUNDS);

// The only user details that may leave the server
function publicUser(user) {
  // "githubUsername" is left out of the JSON until the user tracks a profile
  return { id: user.id, name: user.name, email: user.email, githubUsername: user.githubUsername };
}

export async function register(req, res) {
  const { name, email, password } = req.body;
  const passwordHash = await bcrypt.hash(password, HASH_ROUNDS);

  let user;
  try {
    user = await User.create({ name, email, passwordHash });
  } catch (error) {
    // The database enforces unique emails, so this also covers two requests at once
    if (error.code !== DUPLICATE_KEY) throw error;
    const message = "This email is already in use";
    throw new HttpError(409, message, { email: message });
  }

  setAuthCookie(res, user.id);
  res.status(201).json({ user: publicUser(user) });
}

export async function login(req, res) {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select("+passwordHash");
  const passwordMatches = await bcrypt.compare(password, user?.passwordHash ?? UNKNOWN_USER_HASH);
  if (!user || !passwordMatches) throw new HttpError(401, "Incorrect email or password");

  setAuthCookie(res, user.id);
  res.json({ user: publicUser(user) });
}

export function logout(req, res) {
  clearAuthCookie(res);
  res.status(204).end();
}

export function getMe(req, res) {
  res.json({ user: publicUser(req.user) });
}
