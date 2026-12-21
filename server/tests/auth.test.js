import jwt from "jsonwebtoken";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import app from "../src/app.js";
import { connectDatabase, disconnectDatabase } from "../src/config/db.js";
import { authLimitStore } from "../src/middleware/rateLimit.js";
import User from "../src/models/User.js";

const TEST_SECRET = "a-secret-that-is-only-used-in-tests";
const ada = { name: "Ada", email: "ada@example.com", password: "correct horse" };

let mongo;

// A temporary database in memory, so the real one is never used.
// The long timeouts are for the first run, which may download MongoDB and starts slowly.
beforeAll(async () => {
  process.env.JWT_SECRET = TEST_SECRET;
  mongo = await MongoMemoryServer.create({ instance: { launchTimeout: 60000 } });
  await connectDatabase(mongo.getUri());
  await User.init();
}, 300000);

afterAll(async () => {
  await disconnectDatabase();
  await mongo?.stop();
});

beforeEach(async () => {
  await User.deleteMany();
  await authLimitStore.resetAll();
});

const register = (body = ada) => request(app).post("/api/auth/register").send(body);
const login = (body) => request(app).post("/api/auth/login").send(body);
const getMe = (cookie) => request(app).get("/api/auth/me").set("Cookie", cookie);

describe("register", () => {
  it("creates the user and logs them in with a safe cookie", async () => {
    const res = await register({ ...ada, name: " Ada ", email: " ADA@Example.com " });

    expect(res.status).toBe(201);
    expect(res.body).toEqual({
      user: { id: expect.any(String), name: "Ada", email: "ada@example.com" },
    });

    const [cookie] = res.headers["set-cookie"];
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Lax");
    expect(cookie).toContain("Max-Age=604800");
    expect(cookie).not.toContain("Secure");
    expect((await getMe(cookie)).status).toBe(200);
  });

  it("uses a Secure cookie in production", async () => {
    const original = process.env.NODE_ENV;
    process.env.NODE_ENV = "production";
    try {
      const res = await register();
      expect(res.headers["set-cookie"][0]).toContain("Secure");
    } finally {
      process.env.NODE_ENV = original;
    }
  });

  it("stores the password only as a hash and does not load it by default", async () => {
    await register();

    const saved = await User.collection.findOne({ email: ada.email });
    expect(saved.passwordHash).toMatch(/^\$2[aby]\$12\$/);
    expect(JSON.stringify(saved)).not.toContain(ada.password);
    expect(saved.createdAt).toBeInstanceOf(Date);
    expect((await User.findOne({ email: ada.email })).passwordHash).toBeUndefined();
  });

  it("reports every invalid field", async () => {
    const res = await register({ name: " ", email: "not-an-email", password: "short" });

    expect(res.status).toBe(400);
    expect(res.body.error.message).toEqual(expect.any(String));
    expect(Object.keys(res.body.error.fields)).toEqual(["name", "email", "password"]);
  });

  it("rejects a request without a body", async () => {
    const res = await request(app).post("/api/auth/register");
    expect(res.status).toBe(400);
  });

  it("limits passwords to 72 bytes, not 72 characters", async () => {
    // Each "é" is one character but two bytes
    expect((await register({ ...ada, password: "é".repeat(37) })).status).toBe(400);
    expect((await register({ ...ada, password: "é".repeat(36) })).status).toBe(201);
  });

  it("rejects an email that is already in use", async () => {
    await register();
    const res = await register({ ...ada, email: "ADA@example.com" });

    expect(res.status).toBe(409);
    expect(res.body.error.fields).toHaveProperty("email");
    expect(res.headers["set-cookie"]).toBeUndefined();
  });

  it("creates one user when two identical requests arrive together", async () => {
    const responses = await Promise.all([register(), register()]);

    expect(responses.map((res) => res.status).sort()).toEqual([201, 409]);
    expect(await User.countDocuments()).toBe(1);
  });
});

describe("login", () => {
  it("logs in and returns only public details", async () => {
    await register();
    const res = await login({ email: "ADA@example.com", password: ada.password });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      user: { id: expect.any(String), name: "Ada", email: "ada@example.com" },
    });
    expect((await getMe(res.headers["set-cookie"][0])).status).toBe(200);
  });

  it("gives the same answer for a wrong password and an unknown email", async () => {
    await register();
    const wrongPassword = await login({ email: ada.email, password: "wrong password" });
    const unknownEmail = await login({ email: "nobody@example.com", password: ada.password });

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(unknownEmail.body).toEqual(wrongPassword.body);
    expect(wrongPassword.headers["set-cookie"]).toBeUndefined();
  });
});

describe("object injection", () => {
  it.each(["name", "email", "password"])("rejects an object as the %s when registering", async (field) => {
    const res = await register({ ...ada, [field]: { $gt: "" } });

    expect(res.status).toBe(400);
    expect(Object.keys(res.body.error.fields)).toEqual([field]);
    expect(await User.countDocuments()).toBe(0);
  });

  it.each(["email", "password"])("rejects an object as the %s when logging in", async (field) => {
    await register();
    const res = await login({ email: ada.email, password: ada.password, [field]: { $gt: "" } });

    expect(res.status).toBe(400);
    expect(res.headers["set-cookie"]).toBeUndefined();
  });
});

describe("logout", () => {
  it("clears the cookie", async () => {
    const browser = request.agent(app);
    await browser.post("/api/auth/register").send(ada);
    expect((await browser.get("/api/auth/me")).status).toBe(200);

    const res = await browser.post("/api/auth/logout");

    expect(res.status).toBe(204);
    expect((await browser.get("/api/auth/me")).status).toBe(401);
  });
});

describe("me", () => {
  const subject = new mongoose.Types.ObjectId().toString();
  const sign = (options, secret = TEST_SECRET) => jwt.sign({}, secret, options);

  it("returns only the logged-in user's public details", async () => {
    const registered = await register();
    const res = await getMe(registered.headers["set-cookie"][0]);

    expect(res.status).toBe(200);
    expect(res.body).toEqual(registered.body);
  });

  it("rejects a request without a cookie", async () => {
    const res = await request(app).get("/api/auth/me");

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: { message: "Please log in" } });
  });

  it.each([
    ["is not a real token", () => "nonsense"],
    ["was signed with another secret", (id) => sign({ subject: id }, "another-secret-of-decent-length!")],
    ["has no signature", (id) => sign({ subject: id, algorithm: "none" }, "")],
    ["has expired", (id) => sign({ subject: id, expiresIn: -10 })],
  ])("rejects a token that %s", async (_, makeToken) => {
    // Use a real user's id, so only the token itself can be the reason for the 401
    const { body } = await register();
    expect((await getMe(`token=${makeToken(body.user.id)}`)).status).toBe(401);
  });

  it("rejects a valid token whose user no longer exists", async () => {
    expect((await getMe(`token=${sign({ subject })}`)).status).toBe(401);
  });
});

describe("rate limit", () => {
  it("blocks the 21st attempt", async () => {
    // Empty requests count too, and are quick because nothing is hashed
    for (let i = 0; i < 20; i++) expect((await login({})).status).toBe(400);
    const res = await login({});

    expect(res.status).toBe(429);
    expect(res.body.error.message).toContain("Too many attempts");
  });
});
