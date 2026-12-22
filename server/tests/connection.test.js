import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import request from "supertest";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import app from "../src/app.js";
import User from "../src/models/User.js";

// A temporary database in memory stands in for the real one. Nothing connects until a request
// needs the database, as on Vercel.
let mongo;
const meRequest = () => request(app).get("/api/auth/me");

beforeAll(async () => {
  mongo = await MongoMemoryServer.create({ instance: { launchTimeout: 60000 } });
}, 300000);

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});

describe("when the database cannot be reached", () => {
  it("answers 503 in JSON and logs no secret", async () => {
    vi.stubEnv("MONGODB_URI", "mongodb://secret-user:secret-password@db.example.com/devscope");
    const failure = Object.assign(new Error("secret-user:secret-password"), { name: "MongooseServerSelectionError" });
    vi.spyOn(mongoose, "connect").mockRejectedValue(failure);
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});

    const res = await meRequest();

    expect(res.status).toBe(503);
    expect(res.body).toEqual({
      error: { message: "The database is not available right now. Please try again in a moment." },
    });
    expect(consoleError.mock.calls.join(" ")).toContain("Network problem");
    expect(consoleError.mock.calls.join(" ")).not.toContain("secret");
  });

  it("reports the database as disconnected on /api/health", async () => {
    vi.stubEnv("MONGODB_URI", "");
    vi.spyOn(console, "error").mockImplementation(() => {});

    const res = await request(app).get("/api/health");

    expect(res.status).toBe(503);
    expect(res.body).toEqual({ status: "error", database: "disconnected" });
  });

  it("still answers unknown routes with the JSON 404", async () => {
    const res = await request(app).get("/api/does-not-exist");

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: { message: "Route not found" } });
  });
});

describe("when the database can be reached", () => {
  it("connects on the first request, once, even for requests that arrive together", async () => {
    vi.stubEnv("MONGODB_URI", mongo.getUri());
    const connect = vi.spyOn(mongoose, "connect");
    expect(mongoose.connection.readyState).toBe(mongoose.ConnectionStates.disconnected);

    const answers = await Promise.all([meRequest(), meRequest(), meRequest()]);
    expect(answers.map((res) => res.status)).toEqual([401, 401, 401]);
    expect((await meRequest()).status).toBe(401);
    expect((await request(app).get("/api/health")).body).toEqual({ status: "ok", database: "connected" });

    expect(connect).toHaveBeenCalledOnce();
  });

  it("creates the indexes the app needs, such as unique emails", async () => {
    const indexes = await User.collection.indexes();
    expect(indexes).toContainEqual(expect.objectContaining({ key: { email: 1 }, unique: true }));
  });
});
