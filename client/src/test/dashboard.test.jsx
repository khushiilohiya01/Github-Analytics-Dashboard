import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { fail, fakeServer, ok, reply } from "./fakeServer.js";
import { makeReport, makeScan, makeTask, makeUser, serveDashboard } from "./fixtures.js";
import { renderApp } from "./renderApp.jsx";

const tracker = makeUser({ githubUsername: "octocat" });
const bio = makeTask("bio", "Add a bio");
const readmes = makeTask("readmes", "Write READMEs");

let server;

beforeEach(() => {
  server = fakeServer();
});

// The scan's answer, in the server's shape
function scanAnswer(score, { scoreChange = null, completedTasks = [], reopenedTasks = [] } = {}) {
  return reply(201, {
    scanId: "new-scan",
    report: makeReport("octocat", { score }),
    scoreChange,
    completedTasks,
    reopenedTasks,
  });
}

// The line that sums up the scan that just finished, such as "Scan finished: 45 out of 100. +5 points."
async function findScanSummary(score) {
  const strong = await screen.findByText(`Scan finished: ${score} out of 100.`);
  return strong.parentElement.textContent;
}

const tasksSection = () => screen.getByRole("region", { name: "Tasks" });
const historySection = () => screen.getByRole("region", { name: "Scan history" });

async function openDashboard() {
  const user = await renderApp("/dashboard");
  await screen.findByRole("heading", { level: 2, name: "@octocat" });
  return user;
}

describe("the dashboard", () => {
  it("tracks a profile", async () => {
    server.on("GET /api/auth/me", ok({ user: makeUser() }));
    const user = await renderApp("/dashboard");
    await screen.findByRole("heading", { name: "Choose a profile to track" });

    server.on("PUT /api/tracked-profile", ok({ githubUsername: "octocat" }));
    serveDashboard(server, { user: tracker });
    await user.type(screen.getByLabelText("GitHub username"), "@OctoCat");
    await user.click(screen.getByRole("button", { name: "Track profile" }));

    expect(await screen.findByRole("heading", { level: 2, name: "@octocat" })).toBeTruthy();
    expect(server.sent("PUT /api/tracked-profile")[0].body).toEqual({ username: "OctoCat" });
    expect(await screen.findByText("No scans yet.")).toBeTruthy();
    expect(screen.getByText("You now track @OctoCat.")).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Choose a profile to track" })).toBeNull();
  });

  it("runs a first scan", async () => {
    serveDashboard(server, { user: tracker });
    const user = await openDashboard();
    await screen.findByText("No scans yet.");

    server.on("POST /api/scans", scanAnswer(40));
    serveDashboard(server, { user: tracker, scans: [makeScan("s1", 40)], tasks: [bio] });
    await user.click(screen.getByRole("button", { name: "Scan now" }));

    expect(await findScanSummary(40)).toBe("Scan finished: 40 out of 100. First scan.");
    expect(within(tasksSection()).getByRole("heading", { name: "Add a bio" })).toBeTruthy();
    expect(within(historySection()).getByRole("cell", { name: "40" })).toBeTruthy();
    expect(within(historySection()).getByRole("cell", { name: "First scan" })).toBeTruthy();
    expect(screen.queryByText("No scans yet.")).toBeNull();
    expect(screen.getByRole("button", { name: "Scan now" }).disabled).toBe(false);
  });

  it("shows a task completed by a scan, and the score change", async () => {
    serveDashboard(server, { user: tracker, scans: [makeScan("s1", 40)], tasks: [bio, readmes] });
    const user = await openDashboard();

    const doneBio = { ...bio, status: "completed", current: 1, completedAt: "2026-12-02T10:00:00.000Z" };
    server.on("POST /api/scans", scanAnswer(45, { scoreChange: 5, completedTasks: [doneBio] }));
    serveDashboard(server, {
      user: tracker,
      scans: [makeScan("s2", 45, "2026-12-02T10:00:00.000Z"), makeScan("s1", 40)],
      tasks: [readmes, doneBio],
    });
    await user.click(screen.getByRole("button", { name: "Scan now" }));

    expect(await findScanSummary(45)).toBe("Scan finished: 45 out of 100. +5 points.");
    expect(screen.getByText("Completed: Add a bio.")).toBeTruthy();
    const tasks = within(tasksSection());
    expect(tasks.getByText("1 open, 1 completed")).toBeTruthy();
    expect(tasks.getByRole("heading", { level: 4, name: "Add a bio" })).toBeTruthy();
    expect(tasks.queryByRole("heading", { level: 3, name: "Add a bio" })).toBeNull();
    expect(within(historySection()).getByRole("cell", { name: "+5 points" })).toBeTruthy();
  });

  it("shows a task that a scan has reopened", async () => {
    const doneBio = { ...bio, status: "completed", current: 1, completedAt: "2026-12-01T10:00:00.000Z" };
    serveDashboard(server, { user: tracker, scans: [makeScan("s1", 45)], tasks: [doneBio] });
    const user = await openDashboard();
    expect(within(tasksSection()).getByText("All checks passed. Nice work!")).toBeTruthy();

    server.on("POST /api/scans", scanAnswer(40, { scoreChange: -5, reopenedTasks: [bio] }));
    serveDashboard(server, {
      user: tracker,
      scans: [makeScan("s2", 40, "2026-12-02T10:00:00.000Z"), makeScan("s1", 45)],
      tasks: [bio],
    });
    await user.click(screen.getByRole("button", { name: "Scan now" }));

    expect(await findScanSummary(40)).toBe("Scan finished: 40 out of 100. −5 points.");
    expect(screen.getByText("Needs work again: Add a bio.")).toBeTruthy();
    const tasks = within(tasksSection());
    expect(tasks.getByText("1 open, 0 completed")).toBeTruthy();
    expect(tasks.getByRole("heading", { level: 3, name: "Add a bio" })).toBeTruthy();
  });

  it("keeps the existing data on screen when a scan fails", async () => {
    serveDashboard(server, {
      user: tracker,
      scans: [makeScan("s2", 45, "2026-12-02T10:00:00.000Z"), makeScan("s1", 40)],
      tasks: [readmes],
    });
    const user = await openDashboard();

    server.on("POST /api/scans", fail(502, "GitHub could not be reached. Please try again later."));
    await user.click(screen.getByRole("button", { name: "Scan now" }));

    expect((await screen.findByRole("alert")).textContent).toBe(
      "GitHub could not be reached. Please try again later.",
    );
    expect(screen.getByRole("heading", { level: 2, name: "@octocat" })).toBeTruthy();
    expect(within(tasksSection()).getByRole("heading", { name: "Write READMEs" })).toBeTruthy();
    expect(within(historySection()).getByRole("cell", { name: "45" })).toBeTruthy();
    expect(within(historySection()).getByRole("cell", { name: "40" })).toBeTruthy();
    expect(screen.queryByText(/Scan finished/)).toBeNull();
    expect(screen.getByRole("button", { name: "Scan now" }).disabled).toBe(false);
  });

  it("shows no score changes when the scans used different scoring rules", async () => {
    serveDashboard(server, {
      user: tracker,
      scans: [makeScan("s2", 45, "2026-12-02T10:00:00.000Z"), makeScan("s1", 40, undefined, 1)],
    });
    await openDashboard();

    const history = within(historySection());
    expect(history.getByText(/can't be compared with each other/)).toBeTruthy();
    expect(history.getByRole("cell", { name: "Unknown" })).toBeTruthy();
    expect(history.queryByText("+5 points")).toBeNull();
  });

  it("gives no way to complete a task by hand", async () => {
    const doneBio = { ...bio, status: "completed", current: 1, completedAt: "2026-12-01T10:00:00.000Z" };
    serveDashboard(server, { user: tracker, scans: [makeScan("s1", 45)], tasks: [readmes, doneBio] });
    await openDashboard();

    const tasks = within(tasksSection());
    expect(tasks.getByRole("heading", { name: "Write READMEs" })).toBeTruthy();
    expect(tasks.getByRole("heading", { name: "Add a bio" })).toBeTruthy();
    expect(tasks.queryAllByRole("checkbox")).toEqual([]);
    expect(tasks.queryAllByRole("button")).toEqual([]);
    expect(tasks.queryAllByRole("switch")).toEqual([]);
  });
});
