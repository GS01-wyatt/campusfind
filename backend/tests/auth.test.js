import "../setupEnv.js";
import request from "supertest";
import app from "../../app.js";
import User from "../../src/models/User.js";
import { connectTestDB, clearTestDB, closeTestDB } from "../helpers/db.js";

beforeAll(async () => {
  await connectTestDB();
});
afterEach(async () => {
  await clearTestDB();
});
afterAll(async () => {
  await closeTestDB();
});

const validUser = {
  name: "Ada Lovelace",
  email: "ada@campus.edu",
  password: "SuperSecret1",
};

describe("Auth: register", () => {
  it("creates a new account and returns an access token + user", async () => {
    const res = await request(app).post("/api/auth/register").send(validUser);
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user.email).toBe(validUser.email);
    expect(res.body.user.password).toBeUndefined();
    expect(res.body.user.emailVerified).toBe(false);
  });

  it("rejects a duplicate email", async () => {
    await request(app).post("/api/auth/register").send(validUser);
    const res = await request(app).post("/api/auth/register").send(validUser);
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it("rejects a password shorter than 8 characters", async () => {
    const res = await request(app).post("/api/auth/register").send({ ...validUser, password: "short" });
    expect(res.status).toBe(400);
  });

  it("never allows self-registration as admin", async () => {
    const res = await request(app).post("/api/auth/register").send({ ...validUser, role: "admin" });
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe("student");
  });
});

describe("Auth: login", () => {
  beforeEach(async () => {
    await request(app).post("/api/auth/register").send(validUser);
  });

  it("logs in with correct credentials", async () => {
    const res = await request(app).post("/api/auth/login").send({ email: validUser.email, password: validUser.password });
    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
  });

  it("rejects an incorrect password", async () => {
    const res = await request(app).post("/api/auth/login").send({ email: validUser.email, password: "wrongpass1" });
    expect(res.status).toBe(401);
  });

  it("rejects a banned user", async () => {
    await User.findOneAndUpdate({ email: validUser.email }, { isBanned: true, banReason: "test ban" });
    const res = await request(app).post("/api/auth/login").send({ email: validUser.email, password: validUser.password });
    expect(res.status).toBe(403);
  });
});

describe("Auth: protected routes", () => {
  it("rejects /auth/me with no token", async () => {
    const res = await request(app).get("/api/auth/me");
    expect(res.status).toBe(401);
  });

  it("returns the current user with a valid token", async () => {
    const registerRes = await request(app).post("/api/auth/register").send(validUser);
    const token = registerRes.body.token;
    const res = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe(validUser.email);
  });
});

describe("Auth: refresh token flow", () => {
  it("mints a new access token from the refresh cookie, protected by CSRF", async () => {
    const agent = request.agent(app); // keeps cookies across requests
    const registerRes = await agent.post("/api/auth/register").send(validUser);
    const csrfToken = registerRes.body.csrfToken;
    expect(csrfToken).toEqual(expect.any(String));

    const refreshRes = await agent.post("/api/auth/refresh").set("X-CSRF-Token", csrfToken);
    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.token).toEqual(expect.any(String));
  });

  it("rejects a refresh attempt without a matching CSRF header", async () => {
    const agent = request.agent(app);
    await agent.post("/api/auth/register").send(validUser);
    const res = await agent.post("/api/auth/refresh").set("X-CSRF-Token", "wrong-token");
    expect(res.status).toBe(403);
  });
});

describe("Auth: change password revokes old sessions", () => {
  it("increments refreshTokenVersion on password change", async () => {
    const registerRes = await request(app).post("/api/auth/register").send(validUser);
    const token = registerRes.body.token;

    const before = await User.findOne({ email: validUser.email });
    expect(before.refreshTokenVersion).toBe(0);

    await request(app)
      .put("/api/auth/password")
      .set("Authorization", `Bearer ${token}`)
      .send({ currentPassword: validUser.password, newPassword: "AnotherSecret2" });

    const after = await User.findOne({ email: validUser.email });
    expect(after.refreshTokenVersion).toBe(1);
  });
});
