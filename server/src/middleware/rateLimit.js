import { MemoryStore, rateLimit } from "express-rate-limit";

// Exported so that tests can reset the count
export const authLimitStore = new MemoryStore();

// Slows down password guessing: register and login share 20 tries per IP address
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  store: authLimitStore,
  message: { error: { message: "Too many attempts. Please try again in 15 minutes." } },
});
