import mongoose from "mongoose";

const auditLogSchema = new mongoose.Schema(
  {
    admin: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    action: { type: String, required: true }, // e.g. "user.ban", "item.delete", "claim.review"
    targetType: { type: String, default: "" }, // e.g. "User", "LostItem", "Claim"
    targetId: { type: mongoose.Schema.Types.ObjectId, default: null },
    details: { type: String, default: "" },
    ip: { type: String, default: "" },
  },
  { timestamps: true }
);

auditLogSchema.index({ createdAt: -1 });

export default mongoose.model("AuditLog", auditLogSchema);
