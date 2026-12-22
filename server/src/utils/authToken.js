import jwt from "jsonwebtoken";
import { isProduction } from "../config/settings.js";

const SEVEN_DAYS_IN_SECONDS = 7 * 24 * 60 * 60;

export const COOKIE_NAME = "token";

function cookieOptions() {
  return {
    httpOnly: true, // JavaScript in the browser cannot read the cookie
    sameSite: "lax", // Other websites cannot send it with their POST requests
    secure: isProduction(), // Only sent over HTTPS. Local development uses plain http.
  };
}

export function setAuthCookie(res, userId) {
  const token = jwt.sign({}, process.env.JWT_SECRET, {
    subject: userId,
    expiresIn: SEVEN_DAYS_IN_SECONDS,
  });
  res.cookie(COOKIE_NAME, token, { ...cookieOptions(), maxAge: SEVEN_DAYS_IN_SECONDS * 1000 });
}

export function clearAuthCookie(res) {
  res.clearCookie(COOKIE_NAME, cookieOptions());
}

// Returns the user's id, or null if the token is missing, changed or expired
export function readUserId(token) {
  try {
    return jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] }).sub;
  } catch {
    return null;
  }
}
