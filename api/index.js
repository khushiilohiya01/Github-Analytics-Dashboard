// Vercel runs this file as one function for every /api request (see "rewrites" in vercel.json).
// It reuses the Express app from server/; the database connects on the first request.
import app from "../server/src/app.js";
import { findSettingProblems } from "../server/src/config/settings.js";

// Shown in the Vercel logs when a function starts, if a setting is missing or too weak
for (const problem of findSettingProblems(process.env)) console.error(`${problem} Add it in the Vercel project settings.`);

export default app;
