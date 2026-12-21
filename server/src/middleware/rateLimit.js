import { MemoryStore, rateLimit } from "express-rate-limit";

// Exported so that tests can reset the counts
export const authLimitStore = new MemoryStore();
export const profileLimitStore = new MemoryStore();
export const scanSaveLimitStore = new MemoryStore();

// Visitors are counted by IP address unless "options" says otherwise
function createLimiter(limit, store, message, options) {
  return rateLimit({
    ...options,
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

// Counts saved scans per user, so it must come after requireAuth
export const scanSaveLimiter = createLimiter(
  20,
  scanSaveLimitStore,
  "Too many saved scans. Please try again in 15 minutes.",
  { keyGenerator: (req) => req.user.id },
);
