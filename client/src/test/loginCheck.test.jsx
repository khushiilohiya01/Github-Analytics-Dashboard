import { screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { fail, fakeServer, ok, unreachable } from "./fakeServer.js";
import { makeUser } from "./fixtures.js";
import { renderApp } from "./renderApp.jsx";

const ada = makeUser({ id: "ada", name: "Ada Lovelace" });
const ME = "GET /api/auth/me";
// Long enough for the automatic second try, which waits a second (RETRY_DELAY_MS)
const AFTER_RETRY = { timeout: 3000 };

const header = () => within(screen.getByRole("banner"));

// Gives each answer in turn, then keeps giving the last one
function sequence(...handlers) {
  let calls = 0;
  return () => handlers[Math.min(calls++, handlers.length - 1)]();
}

it("tries again by itself after a server error, and shows the user", async () => {
  const server = fakeServer();
  // React's StrictMode starts the check twice, so two answers fail before the retries
  const unavailable = fail(503, "The database is not available");
  server.on(ME, sequence(unavailable, unavailable, ok({ user: ada })));
  await renderApp("/");

  expect(await header().findByText("Ada Lovelace", {}, AFTER_RETRY)).toBeTruthy();
  expect(header().queryByText("Can't check your login")).toBeNull();
});

it("tries again by itself when the server cannot be reached", async () => {
  const server = fakeServer();
  server.on(ME, sequence(unreachable, unreachable, ok({ user: ada })));
  await renderApp("/");

  expect(await header().findByText("Ada Lovelace", {}, AFTER_RETRY)).toBeTruthy();
});

it("treats a 401 as logged out at once, with no second try", async () => {
  const server = fakeServer();
  server.on(ME, fail(401, "Please log in"));
  await renderApp("/");

  expect(await header().findByRole("link", { name: "Log in" })).toBeTruthy();
  expect(header().queryByText("Can't check your login")).toBeNull();
  // One request for each of StrictMode's two starts, and no retries
  expect(server.sent(ME)).toHaveLength(2);
});

it("shows the problem only after the second try fails, and Try again starts a fresh check", async () => {
  const server = fakeServer();
  server.on(ME, fail(500, "Something went wrong"));
  const user = await renderApp("/");

  expect(await header().findByText("Can't check your login", {}, AFTER_RETRY)).toBeTruthy();
  // Two starts, each with one automatic retry
  expect(server.sent(ME)).toHaveLength(4);

  server.on(ME, fail(401, "Please log in"));
  await user.click(header().getByRole("button", { name: "Try again" }));

  expect(await header().findByRole("link", { name: "Log in" })).toBeTruthy();
  expect(server.sent(ME)).toHaveLength(5);
});
