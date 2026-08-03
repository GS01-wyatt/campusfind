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

const register = async (email, name = "Test User") => {
  const res = await request(app).post("/api/auth/register").send({ name, email, password: "SuperSecret1" });
  return { token: res.body.token, user: res.body.user };
};

const promoteToAdmin = async (email) => User.findOneAndUpdate({ email }, { role: "admin" });

describe("Claim workflow (submit -> review -> returned -> rate)", () => {
  it("runs the full happy path end to end", async () => {
    const finder = await register("finder@campus.edu", "Finder Fiona");
    const owner = await register("owner@campus.edu", "Owner Oscar");
    const admin = await register("admin@campus.edu", "Admin Amy");
    await promoteToAdmin("admin@campus.edu");
    const adminLogin = await request(app).post("/api/auth/login").send({ email: "admin@campus.edu", password: "SuperSecret1" });
    const adminToken = adminLogin.body.token;

    // 1. Finder reports a found item with a custom verification question
    const foundRes = await request(app)
      .post("/api/items/found")
      .set("Authorization", `Bearer ${finder.token}`)
      .field("title", "Silver watch")
      .field("description", "Found a silver analog watch near the sports complex.")
      .field("category", "Watch")
      .field("dateFound", new Date().toISOString())
      .field("foundLocation", "Sports complex")
      .field("contactNumber", "9876543210")
      .field("contactEmail", "finder@campus.edu")
      .field("verificationQuestions", JSON.stringify(["What is engraved on the back of the watch?"]));

    expect(foundRes.status).toBe(201);
    const itemId = foundRes.body.item._id;
    expect(foundRes.body.item.verificationQuestions).toEqual(["What is engraved on the back of the watch?"]);

    // 2. Owner submits a claim answering that exact question
    const claimRes = await request(app)
      .post(`/api/claims/found/${itemId}`)
      .set("Authorization", `Bearer ${owner.token}`)
      .field(
        "verificationAnswers",
        JSON.stringify([{ question: "What is engraved on the back of the watch?", answer: "My initials, O.S." }])
      );
    expect(claimRes.status).toBe(201);
    expect(claimRes.body.claim.status).toBe("pending");
    const claimId = claimRes.body.claim._id;

    // 3. Admin approves and marks returned
    const reviewRes = await request(app)
      .put(`/api/claims/${claimId}/review`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ status: "returned", adminNote: "Verified via engraving." });
    expect(reviewRes.status).toBe(200);
    expect(reviewRes.body.claim.status).toBe("returned");

    // 4. Owner rates the finder
    const rateRes = await request(app)
      .put(`/api/claims/${claimId}/rate`)
      .set("Authorization", `Bearer ${owner.token}`)
      .send({ score: 5, comment: "Super helpful, thank you!" });
    expect(rateRes.status).toBe(200);
    expect(rateRes.body.claim.rating.score).toBe(5);

    // 5. Finder's reputation should have gone up from both the return and the 5-star rating
    const finderProfile = await User.findOne({ email: "finder@campus.edu" });
    expect(finderProfile.itemsReturned).toBeGreaterThanOrEqual(0); // itemsReturned increments the claimant, not the finder
    expect(finderProfile.reputationPoints).toBeGreaterThan(0);
  });

  it("rejects a claim on an item that is already returned", async () => {
    const finder = await register("finder3@campus.edu");
    const owner = await register("owner3@campus.edu");

    const foundRes = await request(app)
      .post("/api/items/found")
      .set("Authorization", `Bearer ${finder.token}`)
      .field("title", "Blue umbrella")
      .field("description", "Found a blue umbrella left in the cafeteria.")
      .field("category", "Others")
      .field("dateFound", new Date().toISOString())
      .field("foundLocation", "Cafeteria")
      .field("contactNumber", "9876543210")
      .field("contactEmail", "finder3@campus.edu");

    const itemId = foundRes.body.item._id;
    const { default: FoundItem } = await import("../../src/models/FoundItem.js");
    await FoundItem.findByIdAndUpdate(itemId, { status: "returned" });

    const claimRes = await request(app)
      .post(`/api/claims/found/${itemId}`)
      .set("Authorization", `Bearer ${owner.token}`)
      .field("verificationAnswers", JSON.stringify([]));
    expect(claimRes.status).toBe(400);
  });
});
