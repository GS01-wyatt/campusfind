import mongoose from "mongoose";

const bookmarkSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    item: { type: mongoose.Schema.Types.ObjectId, required: true, refPath: "itemModel" },
    itemModel: { type: String, required: true, enum: ["LostItem", "FoundItem"] },
  },
  { timestamps: true }
);

// A user can only bookmark a given item once
bookmarkSchema.index({ user: 1, item: 1 }, { unique: true });

export default mongoose.model("Bookmark", bookmarkSchema);
