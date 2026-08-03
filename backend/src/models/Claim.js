import mongoose from "mongoose";

const claimSchema = new mongoose.Schema(
  {
    item: { type: mongoose.Schema.Types.ObjectId, required: true, refPath: "itemModel" },
    itemModel: { type: String, required: true, enum: ["LostItem", "FoundItem"] },
    claimant: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    verificationAnswers: [
      {
        question: String,
        answer: String,
      },
    ],
    studentIdImage: {
      url: String,
      publicId: String,
    },
    status: {
      type: String,
      enum: ["pending", "under_review", "approved", "rejected", "returned"],
      default: "pending",
    },
    adminNote: { type: String, default: "" },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    reviewedAt: Date,
    rating: {
      score: { type: Number, min: 1, max: 5 },
      comment: String,
    },
  },
  { timestamps: true }
);

export default mongoose.model("Claim", claimSchema);
