import cookieParser from "cookie-parser";
import express from "express";
import helmet from "helmet";
import { tryToConnect } from "./config/db.js";
import { isProduction } from "./config/settings.js";
import { errorHandler, notFound } from "./middleware/errors.js";
import { requireDatabase } from "./middleware/requireDatabase.js";
import authRoutes from "./routes/authRoutes.js";
import profileRoutes from "./routes/profileRoutes.js";
import scanRoutes from "./routes/scanRoutes.js";
import taskRoutes from "./routes/taskRoutes.js";
import trackedProfileRoutes from "./routes/trackedProfileRoutes.js";

const app = express();

// On the live site a proxy (Vercel's) passes on each request and puts the visitor's IP address in
// X-Forwarded-For. Trusting that one proxy lets the rate limits count each visitor separately.
if (isProduction()) app.set("trust proxy", 1);

// Safer default headers for every API answer, such as "nosniff" and no "X-Powered-By".
// The pages themselves get their headers from vercel.json, because Express does not serve them.
app.use(helmet());
app.use(express.json());
app.use(cookieParser());

app.get("/api/health", async (req, res) => {
  if (!(await tryToConnect())) {
    return res.status(503).json({ status: "error", database: "disconnected" });
  }

  res.json({ status: "ok", database: "connected" });
});

app.use("/api/auth", requireDatabase, authRoutes);
app.use("/api/profiles", requireDatabase, profileRoutes);
app.use("/api/tracked-profile", requireDatabase, trackedProfileRoutes);
app.use("/api/scans", requireDatabase, scanRoutes);
app.use("/api/tasks", requireDatabase, taskRoutes);

// These must stay last: they handle anything the routes above did not
app.use(notFound);
app.use(errorHandler);

export default app;
