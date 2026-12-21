import dns from "node:dns";
import mongoose from "mongoose";

// Some computers have a DNS setup that cannot look up Atlas addresses.
// DNS_SERVERS lets us choose other DNS servers; without it, Node's default is kept.
export function setDnsServers(list) {
  if (!list) return;

  try {
    dns.setServers(list.split(",").map((server) => server.trim()));
  } catch {
    throw new Error("DNS_SERVERS is not valid. Use IP addresses separated by commas, such as 8.8.8.8,1.1.1.1.");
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

// Explains a failed connection. Never include error.message here: it can contain
// parts of the connection string.
export function describeConnectionError(error) {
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
