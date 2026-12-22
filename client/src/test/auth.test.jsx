import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { fail, fakeServer, hold, ok } from "./fakeServer.js";
import { makeUser } from "./fixtures.js";
import { renderApp } from "./renderApp.jsx";

let server;

beforeEach(() => {
  server = fakeServer().on("GET /api/auth/me", fail(401, "You are not logged in"));
});

// The text a screen reader reads out with the field: its hint and its error
function descriptionOf(input) {
  const ids = input.getAttribute("aria-describedby")?.split(" ") ?? [];
  return ids.map((id) => document.getElementById(id).textContent).join(" ");
}

async function fillIn(user, values) {
  for (const [label, value] of Object.entries(values)) {
    await user.type(screen.getByLabelText(label), value);
  }
}

describe("logging in and signing up", () => {
  it("logs in and opens the dashboard", async () => {
    server.on("POST /api/auth/login", ok({ user: makeUser() }));
    const user = await renderApp("/login");

    await fillIn(user, { Email: "ada@example.com", Password: "correct horse" });
    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(await screen.findByRole("heading", { level: 1, name: "Your dashboard" })).toBeTruthy();
    expect(window.location.pathname).toBe("/dashboard");
    expect(screen.getByText("Ada Lovelace")).toBeTruthy();
    expect(server.sent("POST /api/auth/login")[0].body).toEqual({
      email: "ada@example.com",
      password: "correct horse",
    });
  });

  it("signs up and opens the dashboard", async () => {
    server.on("POST /api/auth/register", ok({ user: makeUser({ name: "Grace Hopper" }) }));
    const user = await renderApp("/register");

    await fillIn(user, { Name: "Grace Hopper", Email: "grace@example.com", Password: "long enough" });
    await user.click(screen.getByRole("button", { name: "Sign up" }));

    expect(await screen.findByRole("heading", { level: 1, name: "Your dashboard" })).toBeTruthy();
    expect(window.location.pathname).toBe("/dashboard");
    expect(screen.getByText("Grace Hopper")).toBeTruthy();
  });

  it("shows the server's field errors beside each field", async () => {
    server.on(
      "POST /api/auth/register",
      fail(400, "Please check the highlighted fields", {
        email: "This email is already registered",
        password: "Use at least 8 characters",
      }),
    );
    const user = await renderApp("/register");

    await fillIn(user, { Name: "Grace", Email: "grace@example.com", Password: "short" });
    await user.click(screen.getByRole("button", { name: "Sign up" }));

    expect((await screen.findByRole("alert")).textContent).toBe("Please check the highlighted fields");
    const email = screen.getByLabelText("Email");
    const password = screen.getByLabelText("Password");
    expect(descriptionOf(email)).toBe("This email is already registered");
    expect(descriptionOf(password)).toBe("At least 8 characters Use at least 8 characters");
    expect(email.getAttribute("aria-invalid")).toBe("true");
    expect(screen.getByLabelText("Name").getAttribute("aria-invalid")).toBe("false");
    expect(document.activeElement).toBe(email);
    expect(window.location.pathname).toBe("/register");
  });

  it("disables the button while the details are being sent", async () => {
    const answer = hold();
    server.on("POST /api/auth/login", answer.handler);
    const user = await renderApp("/login");

    await fillIn(user, { Email: "ada@example.com", Password: "correct horse" });
    await user.click(screen.getByRole("button", { name: "Log in" }));

    const button = await screen.findByRole("button", { name: "Logging in…" });
    expect(button.disabled).toBe(true);
    await user.click(button);
    expect(server.sent("POST /api/auth/login")).toHaveLength(1);

    answer.release(ok({ user: makeUser() }));
    expect(await screen.findByRole("heading", { level: 1, name: "Your dashboard" })).toBeTruthy();
  });
});
