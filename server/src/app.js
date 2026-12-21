import express from "express";
import { isDatabaseConnected } from "./config/db.js";
import { errorHandler, notFound } from "./middleware/errors.js";

const app = express();

app.use(express.json());

app.get("/api/health", (req, res) => {
  if (!isDatabaseConnected()) {
    return res.status(503).json({ status: "error", database: "disconnected" });
  }

  res.json({ status: "ok", database: "connected" });
});

// These must stay last: they handle anything the routes above did not
app.use(notFound);
app.use(errorHandler);

export default app;
