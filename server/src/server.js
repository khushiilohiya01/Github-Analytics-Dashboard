// Runs the API on your own computer. On Vercel, api/index.js runs the same app instead.
import app from "./app.js";
import { connectOnce, describeConnectionError, disconnectDatabase } from "./config/db.js";
import { findSettingProblems } from "./config/settings.js";

const port = process.env.PORT || 5000;

const problems = findSettingProblems(process.env);
if (problems.length) {
  for (const problem of problems) console.error(`${problem} Add it to server/.env (see .env.example).`);
  process.exit(1);
}

// Connect before accepting requests, so a wrong setting shows up straight away
try {
  await connectOnce();
  console.log("Database connected");
} catch (error) {
  console.error(`Could not connect to the database. ${describeConnectionError(error)}`);
  process.exit(1);
}

const server = app.listen(port, (error) => {
  // Express passes startup problems here, such as the port already being in use
  if (error) throw error;
  console.log(`Server running at http://localhost:${port}`);
});

function shutDown() {
  console.log("Shutting down...");
  // Finish any open requests first, then close the database
  server.close(async () => {
    await disconnectDatabase();
    console.log("Server and database closed");
  });
}

// SIGINT is Ctrl+C; SIGTERM is how hosting services ask an app to stop
process.once("SIGINT", shutDown);
process.once("SIGTERM", shutDown);
