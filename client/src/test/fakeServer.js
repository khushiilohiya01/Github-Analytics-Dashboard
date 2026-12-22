// Stands in for the network. Each test lists the answers it expects; any other request
// fails the test, so nothing can ever reach the real server, GitHub or the database.
import { vi } from "vitest";

let unexpected = [];

export function fakeServer() {
  const routes = new Map();
  const requests = [];
  unexpected = [];

  vi.stubGlobal("fetch", async (url, { method = "GET", body } = {}) => {
    const key = `${method} ${url}`;
    const sent = body ? JSON.parse(body) : undefined;
    requests.push({ key, body: sent });
    const handler = routes.get(key);
    if (!handler) {
      unexpected.push(key);
      throw new Error(`No fake answer for ${key}`);
    }
    return handler(sent);
  });

  return {
    requests,
    // "handler" returns a Response, or a promise of one. A later call replaces an earlier one.
    on(key, handler) {
      routes.set(key, handler);
      return this;
    },
    sent: (key) => requests.filter((request) => request.key === key),
  };
}

// Called after every test by setup.js
export function takeUnexpectedRequests() {
  const list = unexpected;
  unexpected = [];
  return list;
}

// A fresh Response for every call, because a body can only be read once
export const reply = (status, body) => () =>
  new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: body === undefined ? {} : { "Content-Type": "application/json" },
  });

export const ok = (body) => reply(200, body);

// The server's own error shape
export const fail = (status, message, fields) => reply(status, { error: { message, fields } });

// What fetch does when the server is down
export const unreachable = () => {
  throw new TypeError("Failed to fetch");
};

// Holds the answer back until the test calls release() with a handler such as ok(...)
export function hold() {
  let release;
  const answer = new Promise((resolve) => {
    release = resolve;
  });
  return { handler: () => answer.then((handler) => handler()), release };
}
