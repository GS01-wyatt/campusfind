import "../setupEnv.js";
import request from "supertest";
import app from "../../app.js";
import LostItem from "../../src/models/LostItem.js";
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

const registerAndGetToken = async (email = "finder@campus.edu") => {
  const res = await request(app).post("/api/auth/register").send({ name: "Test User", email, password: "SuperSecret1" });
  return res.body.token;
};

describe("Items: create + list", () => {
  it("rejects creating an item without auth", async () => {
    const res = await request(app).post("/api/items/lost").field("title", "Lost wallet");
    expect(res.status).toBe(401);
  });

  it("creates a lost item report and it appears in the public listing", async () => {
    const token = await registerAndGetToken();
    const createRes = await request(app)
      .post("/api/items/lost")
      .set("Authorization", `Bearer ${token}`)
      .field("title", "Black leather wallet")
      .field("description", "Lost my black leather wallet near the library entrance yesterday.")
      .field("category", "Wallet")
      .field("dateLost", new Date().toISOString())
      .field("lastSeenLocation", "Library entrance")
      .field("contactNumber", "9876543210")
      .field("contactEmail", "finder@campus.edu");

    expect(createRes.status).toBe(201);
    expect(createRes.body.item.title).toBe("Black leather wallet");
    expect(createRes.body.item.status).toBe("open");

    const listRes = await request(app).get("/api/items/lost");
    expect(listRes.status).toBe(200);
    expect(listRes.body.items.some((i) => i.title === "Black leather wallet")).toBe(true);
  });

  it("rejects an invalid category", async () => {
    const token = await registerAndGetToken();
    const res = await request(app)
      .post("/api/items/lost")
      .set("Authorization", `Bearer ${token}`)
      .field("title", "Something lost")
      .field("description", "A description that is long enough to pass validation.")
      .field("category", "NotARealCategory")
      .field("dateLost", new Date().toISOString())
      .field("lastSeenLocation", "Somewhere")
      .field("contactNumber", "9876543210")
      .field("contactEmail", "finder@campus.edu");
    expect(res.status).toBe(400);
  });

  it("flags an obviously spammy report instead of publishing it", async () => {
    const token = await registerAndGetToken();
    const res = await request(app)
      .post("/api/items/lost")
      .set("Authorization", `Bearer ${token}`)
      .field("title", "WIN FREE crypto now")
      .field("description", "Click here http://scam-site.biz to claim your prize, whatsapp me at 9998887777")
      .field("category", "Others")
      .field("dateLost", new Date().toISOString())
      .field("lastSeenLocation", "Somewhere")
      .field("contactNumber", "9876543210")
      .field("contactEmail", "finder@campus.edu");

    expect(res.status).toBe(201);
    expect(res.body.flaggedForReview).toBe(true);

    const listRes = await request(app).get("/api/items/lost");
    expect(listRes.body.items.some((i) => i.title === "WIN FREE crypto now")).toBe(false);
  });
});

describe("Items: matching engine", () => {
  it("surfaces a genuinely similar found item as a match for a lost item", async () => {
    const finderToken = await registerAndGetToken("finder2@campus.edu");
    const ownerToken = await registerAndGetToken("owner2@campus.edu");

    await request(app)
      .post("/api/items/found")
      .set("Authorization", `Bearer ${finderToken}`)
      .field("title", "Black Wildcraft backpack")
      .field("description", "Found a black Wildcraft backpack with a laptop sleeve near the Engineering block.")
      .field("category", "Bag")
      .field("dateFound", new Date().toISOString())
      .field("foundLocation", "Engineering block")
      .field("contactNumber", "9876543211")
      .field("contactEmail", "finder2@campus.edu");

    const lostRes = await request(app)
      .post("/api/items/lost")
      .set("Authorization", `Bearer ${ownerToken}`)
      .field("title", "Black Wildcraft backpack lost")
      .field("description", "Lost my black Wildcraft backpack with a laptop sleeve near Engineering block.")
      .field("category", "Bag")
      .field("dateLost", new Date().toISOString())
      .field("lastSeenLocation", "Engineering block")
      .field("contactNumber", "9876543212")
      .field("contactEmail", "owner2@campus.edu");

    expect(lostRes.status).toBe(201);

    const matchesRes = await request(app).get(`/api/items/lost/${lostRes.body.item._id}/matches`);
    expect(matchesRes.status).toBe(200);
    expect(matchesRes.body.matches.length).toBeGreaterThan(0);
    expect(matchesRes.body.matches[0].item.title).toMatch(/backpack/i);
    expect(matchesRes.body.matches[0].score).toBeGreaterThan(0);
  });
});

describe("Items: bookmarks", () => {
  it("toggles a bookmark on and off", async () => {
    const token = await registerAndGetToken();
    const item = await LostItem.create({
      title: "Test item",
      description: "A description long enough to pass validation checks.",
      category: "Keys",
      dateLost: new Date(),
      lastSeenLocation: "Somewhere",
      contactNumber: "9876543210",
      contactEmail: "finder@campus.edu",
      reportedBy: (await request(app).get("/api/auth/me").set("Authorization", `Bearer ${token}`)).body.user._id,
    });

    const onRes = await request(app).post(`/api/items/lost/${item._id}/bookmark`).set("Authorization", `Bearer ${token}`);
    expect(onRes.status).toBe(200);
    expect(onRes.body.bookmarked).toBe(true);

    const offRes = await request(app).post(`/api/items/lost/${item._id}/bookmark`).set("Authorization", `Bearer ${token}`);
    expect(offRes.body.bookmarked).toBe(false);
  });
});
