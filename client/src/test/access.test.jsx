import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { fail, fakeServer, ok } from "./fakeServer.js";
import { makeUser } from "./fixtures.js";
import { renderApp } from "./renderApp.jsx";

beforeEach(() => {
  fakeServer()
    .on("GET /api/auth/me", fail(401, "You are not logged in"))
    .on("POST /api/auth/login", ok({ user: makeUser() }));
});

async function logIn(user) {
  await user.type(screen.getByLabelText("Email"), "ada@example.com");
  await user.type(screen.getByLabelText("Password"), "correct horse");
  await user.click(screen.getByRole("button", { name: "Log in" }));
  await screen.findByRole("heading", { level: 1, name: "Your dashboard" });
}

describe("pages that need a login", () => {
  it("sends a logged-out visitor to log in, then back to the page they asked for", async () => {
    const user = await renderApp("/dashboard?from=email");

    expect(await screen.findByRole("heading", { level: 1, name: "Welcome back" })).toBeTruthy();
    expect(window.location.pathname).toBe("/login");
    expect(new URLSearchParams(window.location.search).get("next")).toBe("/dashboard?from=email");

    await logIn(user);
    expect(window.location.pathname).toBe("/dashboard");
    expect(window.location.search).toBe("?from=email");
  });

  it.each(["//evil.example", "https://evil.example/steal"])(
    "ignores a return link to another website (%s)",
    async (next) => {
      const { origin } = window.location;
      const user = await renderApp(`/login?next=${encodeURIComponent(next)}`);
      await screen.findByRole("heading", { level: 1, name: "Welcome back" });

      await logIn(user);
      expect(window.location.origin).toBe(origin);
      expect(window.location.pathname).toBe("/dashboard");
      expect(window.location.search).toBe("");
    },
  );
});
