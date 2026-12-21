import { MemoryStore, rateLimit } from "express-rate-limit";

// Exported so that tests can reset the counts
export const authLimitStore = new MemoryStore();
export const profileLimitStore = new MemoryStore();

function createLimiter(limit, store, message) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    store,
    message: { error: { message } },
  });
}

// Slows down password guessing: register and login share 20 tries per IP address
export const authLimiter = createLimiter(
  20,
  authLimitStore,
  "Too many attempts. Please try again in 15 minutes.",
);

// Stops one visitor from using up our GitHub request allowance
export const profileLimiter = createLimiter(
  30,
  profileLimitStore,
  "Too many scans. Please try again in 15 minutes.",
);
