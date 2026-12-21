import express from "express";
import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import app from "../src/app.js";
import { isDatabaseConnected } from "../src/config/db.js";
import { errorHandler } from "../src/middleware/errors.js";

// Replace the database module with a fake, so the tests never use a real database
vi.mock("../src/config/db.js", () => ({ isDatabaseConnected: vi.fn() }));

describe("app", () => {
  it("reports that the server is healthy when the database is connected", async () => {
    isDatabaseConnected.mockReturnValue(true);

    const res = await request(app).get("/api/health");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok", database: "connected" });
  });

  it("returns 503 when the database is disconnected", async () => {
    isDatabaseConnected.mockReturnValue(false);

    const res = await request(app).get("/api/health");

    expect(res.status).toBe(503);
    expect(res.body).toEqual({ status: "error", database: "disconnected" });
  });

  it("returns a JSON 404 for unknown routes", async () => {
    const res = await request(app).get("/api/does-not-exist");

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: { message: "Route not found" } });
  });

  it("returns 400 for malformed JSON", async () => {
    const res = await request(app)
      .post("/api/health")
      .set("Content-Type", "application/json")
      .send('{"name":');

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: { message: "Request body is not valid JSON" } });
  });
});

describe("errorHandler", () => {
  it("hides internal details on a 500 error", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    const failingApp = express();
    failingApp.get("/", () => {
      throw new Error("private detail");
    });
    failingApp.use(errorHandler);

    const res = await request(failingApp).get("/");

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: { message: "Something went wrong" } });
    expect(consoleError).toHaveBeenCalledOnce();
    consoleError.mockRestore();
  });
});
