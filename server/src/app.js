import cookieParser from "cookie-parser";
import express from "express";
import { isDatabaseConnected } from "./config/db.js";
import { errorHandler, notFound } from "./middleware/errors.js";
import authRoutes from "./routes/authRoutes.js";
import profileRoutes from "./routes/profileRoutes.js";
import scanRoutes from "./routes/scanRoutes.js";
import taskRoutes from "./routes/taskRoutes.js";
import trackedProfileRoutes from "./routes/trackedProfileRoutes.js";

const app = express();

app.use(express.json());
app.use(cookieParser());

app.get("/api/health", (req, res) => {
  if (!isDatabaseConnected()) {
    return res.status(503).json({ status: "error", database: "disconnected" });
  }

  res.json({ status: "ok", database: "connected" });
});

app.use("/api/auth", authRoutes);
app.use("/api/profiles", profileRoutes);
app.use("/api/tracked-profile", trackedProfileRoutes);
app.use("/api/scans", scanRoutes);
app.use("/api/tasks", taskRoutes);

// These must stay last: they handle anything the routes above did not
app.use(notFound);
app.use(errorHandler);

export default app;
