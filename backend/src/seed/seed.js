import dotenv from "dotenv";
import connectDB from "../config/db.js";
import User from "../models/User.js";
import LostItem, { CATEGORIES } from "../models/LostItem.js";
import FoundItem from "../models/FoundItem.js";
import Claim from "../models/Claim.js";
import Announcement from "../models/Announcement.js";
import Chat from "../models/Chat.js";
import Message from "../models/Message.js";
import Rating from "../models/Rating.js";

dotenv.config();

const BUILDINGS = ["Library", "Engineering Block", "Main Cafeteria", "Sports Complex", "Hostel A", "Hostel B", "Admin Block", "Auditorium"];
const LOST_COUNT = 100;
const FOUND_COUNT = 100;

const rand = (arr) => arr[Math.floor(Math.random() * arr.length)];
const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const randDate = (daysBack) => new Date(Date.now() - Math.floor(Math.random() * daysBack) * 86400000);

const FIRST_NAMES = [
  "Aditi", "Rohan", "Sara", "Kabir", "Meera", "Farhan", "Priya", "Arjun", "Neha", "Vikram",
  "Ananya", "Karan", "Divya", "Rahul", "Ishita", "Aman", "Pooja", "Siddharth", "Riya", "Yash",
  "Tanya", "Aryan", "Nisha", "Dev", "Kavya", "Rishi", "Simran", "Varun", "Anjali", "Manav",
];
const LAST_NAMES = [
  "Rao", "Mehta", "Thomas", "Singh", "Iyer", "Ali", "Sharma", "Nair", "Gupta", "Reddy",
  "Kapoor", "Chatterjee", "Bose", "Verma", "Malhotra", "Pillai", "Joshi", "Desai", "Menon", "Kulkarni",
];
const DEPARTMENTS = ["Computer Science", "Mechanical", "Electronics", "Business", "Design", "Civil", "Physics", "Mathematics"];

const TITLES_BY_CATEGORY = {
  Phone: ["iPhone 13", "Samsung Galaxy S22", "OnePlus Nord", "Redmi Note 12", "Google Pixel 7"],
  Laptop: ["Dell XPS 13", "MacBook Air M2", "HP Pavilion", "Lenovo ThinkPad", "Asus ROG"],
  Tablet: ["iPad Air", "Samsung Galaxy Tab", "Lenovo Tab"],
  Bag: ["Black Backpack", "Blue Tote Bag", "Wildcraft Rucksack", "Canvas Messenger Bag"],
  Wallet: ["Brown Leather Wallet", "Card Holder Wallet", "Black Bifold Wallet"],
  Keys: ["Bunch of Keys with Red Tag", "Scooter Key", "House Key Set"],
  "ID Card": ["Student ID Card", "Faculty ID Card", "Library Access Card"],
  "Water Bottle": ["Milton Steel Bottle", "Blue Sipper Bottle", "Insulated Flask"],
  Charger: ["MacBook Charger", "Type-C Fast Charger", "iPhone Lightning Cable"],
  Earbuds: ["AirPods Pro", "boAt Earbuds", "Sony WF-1000XM4"],
  Books: ["Data Structures Textbook", "Organic Chemistry Notes", "Calculus Reference Book"],
  Watch: ["Titan Wristwatch", "Apple Watch SE", "Fossil Analog Watch"],
  Helmet: ["Black Full-Face Helmet", "Half Helmet", "Modular Helmet"],
  Clothing: ["Grey Hoodie", "Denim Jacket", "Varsity Jacket"],
  Others: ["Umbrella", "Calculator", "Spectacles Case", "Water Flask"],
};

const run = async () => {
  await connectDB();

  const collections = [User, LostItem, FoundItem, Claim, Announcement, Chat, Message, Rating];

  if (process.argv.includes("--destroy")) {
    await Promise.all(collections.map((m) => m.deleteMany()));
    console.log("[seed] All collections cleared.");
    process.exit(0);
  }

  console.log("[seed] Clearing existing data...");
  await Promise.all(collections.map((m) => m.deleteMany()));

  console.log("[seed] Creating admin...");
  const admin = await User.create({
    name: "Admin User",
    email: process.env.ADMIN_EMAIL || "admin@campusfind.app",
    password: process.env.ADMIN_PASSWORD || "Admin@12345",
    role: "admin",
    department: "Campus Security",
    emailVerified: true,
  });

  console.log("[seed] Creating students and faculty...");
  const peopleSpecs = [];
  for (let i = 0; i < 24; i++) {
    peopleSpecs.push({ role: "student", name: `${rand(FIRST_NAMES)} ${rand(LAST_NAMES)}` });
  }
  for (let i = 0; i < 6; i++) {
    peopleSpecs.push({ role: "faculty", name: `Dr. ${rand(FIRST_NAMES)} ${rand(LAST_NAMES)}` });
  }

  const users = await User.insertMany(
    peopleSpecs.map((p, i) => ({
      name: p.name,
      email: `${p.name.toLowerCase().replace(/[^a-z]+/g, ".").replace(/^\.+|\.+$/g, "")}.${i}@campus.edu`,
      password: "Password@123",
      role: p.role,
      studentId: p.role === "student" ? `STU${randInt(1000, 9999)}` : undefined,
      department: rand(DEPARTMENTS),
      reputationPoints: randInt(0, 150),
      itemsReturned: randInt(0, 6),
      emailVerified: Math.random() > 0.3,
    }))
  );

  console.log(`[seed] Creating ${LOST_COUNT} lost items...`);
  const lostItems = [];
  for (let i = 0; i < LOST_COUNT; i++) {
    const category = rand(CATEGORIES.filter((c) => TITLES_BY_CATEGORY[c]));
    const title = rand(TITLES_BY_CATEGORY[category]);
    const owner = rand(users);
    lostItems.push({
      title,
      description: `Lost my ${title.toLowerCase()} somewhere on campus, likely near ${rand(BUILDINGS)}. It has some visible wear and a distinct mark. Please contact if found — reward available for its safe return.`,
      category,
      brand: title.split(" ")[0],
      color: rand(["Black", "Blue", "Red", "White", "Grey", "Silver"]),
      dateLost: randDate(45),
      lastSeenLocation: rand(BUILDINGS),
      building: rand(BUILDINGS),
      reward: Math.random() > 0.6 ? randInt(100, 600) : 0,
      contactNumber: `98765${randInt(10000, 99999)}`,
      contactEmail: owner.email,
      reportedBy: owner._id,
      status: rand(["open", "open", "open", "open", "matched", "claimed", "returned"]),
    });
  }
  await LostItem.insertMany(lostItems);

  console.log(`[seed] Creating ${FOUND_COUNT} found items...`);
  const foundItems = [];
  for (let i = 0; i < FOUND_COUNT; i++) {
    const category = rand(CATEGORIES.filter((c) => TITLES_BY_CATEGORY[c]));
    const title = rand(TITLES_BY_CATEGORY[category]);
    const finder = rand(users);
    foundItems.push({
      title,
      description: `Found a ${title.toLowerCase()} near ${rand(BUILDINGS)}. Currently held at the security office pending a verified claim.`,
      category,
      brand: title.split(" ")[0],
      color: rand(["Black", "Blue", "Red", "White", "Grey", "Silver"]),
      dateFound: randDate(45),
      foundLocation: rand(BUILDINGS),
      building: rand(BUILDINGS),
      contactNumber: `98765${randInt(10000, 99999)}`,
      contactEmail: finder.email,
      reportedBy: finder._id,
      status: rand(["open", "open", "open", "open", "matched", "claimed", "returned"]),
    });
  }
  const createdFound = await FoundItem.insertMany(foundItems);

  console.log("[seed] Creating claims...");
  const claimStatuses = ["pending", "under_review", "approved", "rejected", "returned"];
  const sampleClaims = createdFound.slice(0, 20).map((item, idx) => ({
    item: item._id,
    itemModel: "FoundItem",
    claimant: users[idx % users.length]._id,
    verificationAnswers: [
      { question: "Describe a unique identifying mark or feature on this item.", answer: "There's a small scratch on the back panel." },
      { question: "What else was with the item, if anything?", answer: "It was in a grey pouch." },
    ],
    status: rand(claimStatuses),
  }));
  const createdClaims = await Claim.insertMany(sampleClaims);

  console.log("[seed] Creating ratings for returned claims...");
  const returnedClaims = createdClaims.filter((c) => c.status === "returned");
  if (returnedClaims.length) {
    await Rating.insertMany(
      returnedClaims.map((c) => ({
        claim: c._id,
        fromUser: c.claimant,
        toUser: rand(users)._id,
        score: randInt(3, 5),
        comment: rand(["Super helpful, thank you!", "Quick and easy exchange.", "Very trustworthy, appreciated it."]),
      }))
    );
  }

  console.log("[seed] Creating sample chats and messages...");
  for (let i = 0; i < 8; i++) {
    const [userA, userB] = [rand(users), rand(users)];
    if (String(userA._id) === String(userB._id)) continue;
    const item = rand(createdFound);
    const chat = await Chat.create({
      participants: [userA._id, userB._id],
      item: item._id,
      itemModel: "FoundItem",
      lastMessage: "Sounds good, thank you!",
      lastMessageAt: new Date(),
    });
    await Message.insertMany([
      { chat: chat._id, sender: userA._id, text: "Hi! I think this might be my item, is it still available?", status: "read", read: true },
      { chat: chat._id, sender: userB._id, text: "Yes it is! Can you describe it in more detail?", status: "read", read: true },
      { chat: chat._id, sender: userA._id, text: "Sounds good, thank you!", status: "delivered" },
    ]);
  }

  console.log("[seed] Creating announcement...");
  await Announcement.create({
    title: "Welcome to CampusFind",
    body: "Report lost items, browse found items, and help reunite the campus community with their belongings.",
    severity: "info",
    postedBy: admin._id,
  });

  console.log("[seed] Done!");
  console.log(`[seed] Admin login      -> ${admin.email} / ${process.env.ADMIN_PASSWORD || "Admin@12345"}`);
  console.log(`[seed] Sample student   -> ${users.find((u) => u.role === "student").email} / Password@123`);
  console.log(`[seed] Sample faculty   -> ${users.find((u) => u.role === "faculty").email} / Password@123`);

  process.exit(0);
};

run().catch((err) => {
  console.error("[seed] Failed:", err);
  process.exit(1);
});
