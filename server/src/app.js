import express from "express";
import { errorHandler, notFound } from "./middleware/errors.js";

const app = express();

app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

// These must stay last: they handle anything the routes above did not
app.use(notFound);
app.use(errorHandler);

export default app;
