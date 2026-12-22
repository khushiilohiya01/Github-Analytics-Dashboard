import dns from "node:dns";
import mongoose from "mongoose";
import GithubCache from "../models/GithubCache.js";
import Scan from "../models/Scan.js";
import Task from "../models/Task.js";
import User from "../models/User.js";

const MISSING_URI = "MONGODB_URI_MISSING";
const INVALID_DNS = "DNS_SERVERS_INVALID";

// Some computers have a DNS setup that cannot look up Atlas addresses.
// DNS_SERVERS lets us choose other DNS servers; without it, Node's default is kept.
export function setDnsServers(list) {
  if (!list) return;

  try {
    dns.setServers(list.split(",").map((server) => server.trim()));
  } catch {
    const message = "DNS_SERVERS is not valid. Use IP addresses separated by commas, such as 8.8.8.8,1.1.1.1.";
    throw Object.assign(new Error(message), { code: INVALID_DNS });
  }
}

export async function connectDatabase(uri) {
  // Give up after 10 seconds if no database server can be reached
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
}

export function isDatabaseConnected() {
  return mongoose.connection.readyState === mongoose.ConnectionStates.connected;
}

async function openConnection() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw Object.assign(new Error("MONGODB_URI is missing"), { code: MISSING_URI });

  setDnsServers(process.env.DNS_SERVERS);
  await connectDatabase(uri);
  // The unique emails and tasks, and the cache expiry, rely on these indexes
  await Promise.all([User, GithubCache, Scan, Task].map((model) => model.init()));
}

let connecting = null;

// Connects the first time the database is needed, then reuses that connection. On Vercel each
// function instance starts without one, so this runs on its first request instead of at startup.
// Requests that arrive while it is connecting all wait for the same attempt.
export function connectOnce() {
  if (isDatabaseConnected()) return Promise.resolve();

  connecting ??= openConnection().catch(async (error) => {
    connecting = null; // Let the next request try again
    await mongoose.disconnect(); // So that the next try also creates the indexes
    throw error;
  });
  return connecting;
}

// Returns true when the database can be used. A failure is logged, not thrown.
export async function tryToConnect() {
  try {
    await connectOnce();
  } catch (error) {
    console.error(`Could not connect to the database. ${describeConnectionError(error)}`);
  }
  return isDatabaseConnected();
}

// Explains a failed connection. Never include error.message here: it can contain
// parts of the connection string.
export function describeConnectionError(error) {
  if (error.code === MISSING_URI) return "MONGODB_URI is missing.";
  // This message names the setting but not its value, so it is safe to show
  if (error.code === INVALID_DNS) return error.message;

  // Node's DNS lookups fail with a syscall such as "querySrv"
  if (error.syscall?.startsWith("query")) {
    return `DNS problem (${error.code}): the database address could not be looked up. Check the host name in MONGODB_URI, your internet connection, or try setting DNS_SERVERS.`;
  }

  // 18 is MongoDB's "authentication failed"; Atlas uses 8000 for the same problem
  if (error.code === 18 || error.code === 8000) {
    return `Login problem (${error.name}): check the username and password in MONGODB_URI.`;
  }

  if (error.name === "MongooseServerSelectionError") {
    return `Network problem (${error.name}): no database server answered. Check that your IP address is on the Atlas IP access list and that the cluster is running.`;
  }

  if (["MongoParseError", "MongoAPIError", "MongoInvalidArgumentError"].includes(error.name)) {
    return `Format problem (${error.name}): MONGODB_URI is not written correctly. Compare it with .env.example and URL-encode any symbols in the password.`;
  }

  return `Unexpected problem (${error.name}).`;
}
