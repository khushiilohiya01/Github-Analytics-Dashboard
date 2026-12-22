import { act, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { fail, fakeServer, hold, ok, unreachable } from "./fakeServer.js";
import { makeReport } from "./fixtures.js";
import { renderApp } from "./renderApp.jsx";

let server;

beforeEach(() => {
  server = fakeServer().on("GET /api/auth/me", fail(401, "You are not logged in"));
});

async function search(user, name) {
  const box = screen.getByLabelText("GitHub username");
  await user.clear(box);
  await user.type(box, name);
  await user.click(screen.getByRole("button", { name: "Analyze" }));
}

describe("searching for a profile", () => {
  it("shows the report for a known user", async () => {
    server.on("GET /api/profiles/octocat", ok(makeReport("octocat", { score: 72, name: "The Octocat" })));
    const user = await renderApp("/");

    await search(user, "@octocat");

    expect(await screen.findByRole("heading", { level: 1, name: "The Octocat" })).toBeTruthy();
    expect(screen.getByText("Report loaded. octocat scores 72 out of 100.")).toBeTruthy();
    expect(window.location.search).toBe("?user=octocat");
  });

  it("explains when the user does not exist", async () => {
    server.on("GET /api/profiles/ghost", fail(404, "There is no GitHub user called ghost"));
    const user = await renderApp("/");

    await search(user, "ghost");

    expect((await screen.findByRole("alert")).textContent).toBe("There is no GitHub user called ghost");
    expect(screen.getByRole("heading", { name: "No report to show" })).toBeTruthy();
  });

  it("explains when the server cannot be reached", async () => {
    server.on("GET /api/profiles/octocat", unreachable);
    const user = await renderApp("/");

    await search(user, "octocat");

    expect((await screen.findByRole("alert")).textContent).toBe(
      "The server can't be reached right now. Please try again in a moment.",
    );
  });

  it("removes an old error once a search works", async () => {
    server
      .on("GET /api/profiles/ghost", fail(404, "There is no GitHub user called ghost"))
      .on("GET /api/profiles/octocat", ok(makeReport("octocat", { name: "The Octocat" })));
    const user = await renderApp("/");

    await search(user, "ghost");
    await screen.findByRole("alert");
    await search(user, "octocat");

    expect(await screen.findByRole("heading", { level: 1, name: "The Octocat" })).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByText("No report to show")).toBeNull();
  });

  it("does not let a slow older search replace a newer one", async () => {
    const slow = hold();
    server
      .on("GET /api/profiles/slowuser", slow.handler)
      .on("GET /api/profiles/fastuser", ok(makeReport("fastuser", { name: "Fast Person" })));
    const user = await renderApp("/");

    await search(user, "slowuser");
    await screen.findByRole("heading", { name: "Checking slowuser…" });
    await search(user, "fastuser");
    await screen.findByRole("heading", { level: 1, name: "Fast Person" });

    // The older answer arrives last
    await act(async () => {
      slow.release(ok(makeReport("slowuser", { name: "Slow Person" })));
      await new Promise((resolve) => setTimeout(resolve, 50));
    });

    expect(screen.getByRole("heading", { level: 1, name: "Fast Person" })).toBeTruthy();
    expect(screen.queryByText("Slow Person")).toBeNull();
    expect(screen.queryByText(/Checking/)).toBeNull();
  });
});
