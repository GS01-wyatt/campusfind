import mongoose from "mongoose";
import { CATEGORIES } from "./LostItem.js";

const foundItemSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, maxlength: 2000 },
    category: { type: String, enum: CATEGORIES, required: true },
    brand: { type: String, trim: true, default: "" },
    color: { type: String, trim: true, default: "" },
    dateFound: { type: Date, required: true },
    foundLocation: { type: String, required: true, trim: true },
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
    contactNumber: { type: String, required: true },
    contactEmail: { type: String, required: true },
    currentHolding: { type: String, default: "Security Office" },
    // Finder-defined verification questions a claimant must answer correctly
    // before an admin will approve the claim. Falls back to generic prompts.
    verificationQuestions: {
      type: [String],
      default: ["Describe a unique identifying mark or feature on this item.", "What else was with the item, if anything?"],
    },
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

foundItemSchema.index({ title: "text", description: "text", brand: "text", keywords: "text" });
foundItemSchema.index({ category: 1, status: 1, building: 1, dateFound: -1 });

foundItemSchema.pre("save", function (next) {
  this.keywords = `${this.title} ${this.brand} ${this.color} ${this.category}`
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
  next();
});

export default mongoose.model("FoundItem", foundItemSchema);
