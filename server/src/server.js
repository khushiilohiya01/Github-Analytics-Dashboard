import app from "./app.js";
import {
  connectDatabase,
  describeConnectionError,
  disconnectDatabase,
  setDnsServers,
} from "./config/db.js";
import GithubCache from "./models/GithubCache.js";
import Scan from "./models/Scan.js";
import Task from "./models/Task.js";
import User from "./models/User.js";

const port = process.env.PORT || 5000;
const uri = process.env.MONGODB_URI;
const jwtSecret = process.env.JWT_SECRET;

if (!uri) {
  console.error("MONGODB_URI is missing. Add it to server/.env (see .env.example).");
  process.exit(1);
}

if (!jwtSecret || jwtSecret.length < 32) {
  console.error("JWT_SECRET must have at least 32 characters. Add it to server/.env (see .env.example).");
  process.exit(1);
}

if (!process.env.GITHUB_TOKEN) {
  console.error("GITHUB_TOKEN is missing. Add it to server/.env (see .env.example).");
  process.exit(1);
}

try {
  setDnsServers(process.env.DNS_SERVERS);
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

try {
  await connectDatabase(uri);
  // Wait until the database rules (unique emails and tasks, cache expiry) are ready before accepting requests
  await Promise.all([User.init(), GithubCache.init(), Scan.init(), Task.init()]);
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
