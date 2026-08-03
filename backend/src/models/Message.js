import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    chat: { type: mongoose.Schema.Types.ObjectId, ref: "Chat", required: true },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    text: { type: String, default: "", maxlength: 2000 },
    image: {
      url: { type: String, default: "" },
      publicId: { type: String, default: "" },
    },
    status: { type: String, enum: ["sent", "delivered", "read"], default: "sent" },
    read: { type: Boolean, default: false }, // kept for backward-compat filtering; `status` is the source of truth
    deliveredAt: Date,
    readAt: Date,
  },
  { timestamps: true }
);

messageSchema.pre("validate", function (next) {
  if (!this.text?.trim() && !this.image?.url) {
    return next(new Error("A message must contain text or an image."));
  }
  next();
});

export default mongoose.model("Message", messageSchema);
