import mongoose from "mongoose";

export const CATEGORIES = [
  "Phone", "Laptop", "Tablet", "Bag", "Wallet", "Keys", "ID Card",
  "Water Bottle", "Charger", "Earbuds", "Books", "Watch", "Helmet",
  "Clothing", "Others",
];

const lostItemSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, maxlength: 2000 },
    category: { type: String, enum: CATEGORIES, required: true },
    brand: { type: String, trim: true, default: "" },
    color: { type: String, trim: true, default: "" },
    dateLost: { type: Date, required: true },
    lastSeenLocation: { type: String, required: true, trim: true },
    building: { type: String, trim: true, default: "" },
    coordinates: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
    },
    images: [
      {
        url: String,
        publicId: String,
      },
    ],
    reward: { type: Number, default: 0, min: 0 },
    // Owner-defined verification questions a claimant must answer (e.g. "what
    // sticker is on the laptop lid?"). Falls back to generic prompts if empty.
    verificationQuestions: {
      type: [String],
      default: ["Describe a unique identifying mark or feature on this item.", "What else was with the item, if anything?"],
    },
    contactNumber: { type: String, required: true },
    contactEmail: { type: String, required: true },
    status: {
      type: String,
      enum: ["open", "matched", "claimed", "returned", "closed"],
      default: "open",
    },
    reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    qrCode: { type: String, default: "" },
    keywords: [{ type: String }],
    views: { type: Number, default: 0 },
    isSpam: { type: Boolean, default: false },
    spamReasons: { type: [String], default: [] },
  },
  { timestamps: true }
);

lostItemSchema.index({ title: "text", description: "text", brand: "text", keywords: "text" });
lostItemSchema.index({ category: 1, status: 1, building: 1, dateLost: -1 });

lostItemSchema.pre("save", function (next) {
  this.keywords = `${this.title} ${this.brand} ${this.color} ${this.category}`
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
  next();
});

export default mongoose.model("LostItem", lostItemSchema);
