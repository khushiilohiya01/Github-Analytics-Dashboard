import { screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { fakeServer, ok, reply } from "./fakeServer.js";
import { makeScan, makeTask, makeUser, serveDashboard } from "./fixtures.js";
import { renderApp } from "./renderApp.jsx";

const ada = makeUser({ id: "ada", name: "Ada Lovelace", githubUsername: "ada-dev" });
const grace = makeUser({ id: "grace", name: "Grace Hopper", githubUsername: "grace-dev" });

it("removes the previous user's data on logout", async () => {
  const server = fakeServer();
  serveDashboard(server, { user: ada, scans: [makeScan("ada-scan", 61)], tasks: [makeTask("t1", "Add Ada's topics")] });
  server.on("POST /api/auth/logout", reply(204));
  const user = await renderApp("/dashboard");
  await screen.findByRole("heading", { name: "Add Ada's topics" });

  await user.click(screen.getByRole("button", { name: "Log out" }));

  expect(await screen.findByRole("heading", { level: 1, name: "Welcome back" })).toBeTruthy();
  expect(window.location.pathname).toBe("/login");
  expect(screen.queryByText("Ada Lovelace")).toBeNull();
  expect(screen.queryByText(/ada-dev/)).toBeNull();
  expect(screen.queryByText("Add Ada's topics")).toBeNull();
  const nav = within(screen.getByRole("banner"));
  expect(nav.queryByRole("link", { name: "Dashboard" })).toBeNull();
  expect(nav.getByRole("link", { name: "Log in" })).toBeTruthy();

  // Someone else logs in on the same page, and sees only their own data
  server.on("POST /api/auth/login", ok({ user: grace }));
  serveDashboard(server, { user: grace, scans: [makeScan("grace-scan", 33)], tasks: [makeTask("t2", "Add Grace's README")] });
  await user.type(screen.getByLabelText("Email"), "grace@example.com");
  await user.type(screen.getByLabelText("Password"), "correct horse");
  await user.click(screen.getByRole("button", { name: "Log in" }));

  expect(await screen.findByRole("heading", { name: "Add Grace's README" })).toBeTruthy();
  expect(screen.getByRole("heading", { level: 2, name: "@grace-dev" })).toBeTruthy();
  expect(screen.queryByText("Ada Lovelace")).toBeNull();
  expect(screen.queryByText(/ada-dev/)).toBeNull();
  expect(screen.queryByText("Add Ada's topics")).toBeNull();
  expect(screen.queryByRole("cell", { name: "61" })).toBeNull();
});
