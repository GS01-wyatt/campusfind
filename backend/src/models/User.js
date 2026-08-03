import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, "Name is required"], trim: true, maxlength: 80 },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Enter a valid email"],
    },
    password: { type: String, required: true, minlength: 8, select: false },
    role: { type: String, enum: ["student", "faculty", "admin"], default: "student" },
    studentId: { type: String, trim: true },
    phone: { type: String, trim: true },
    avatar: {
      url: { type: String, default: "" },
      publicId: { type: String, default: "" },
    },
    department: { type: String, trim: true },
    isBanned: { type: Boolean, default: false },
    banReason: { type: String, default: "" },
    reputationPoints: { type: Number, default: 0 },
    itemsReturned: { type: Number, default: 0 },
    bookmarks: [{ type: mongoose.Schema.Types.ObjectId, refPath: "bookmarkModel" }],
    recentSearches: [{ type: String }],
    notificationPrefs: {
      email: { type: Boolean, default: true },
      realtime: { type: Boolean, default: true },
      matchAlerts: { type: Boolean, default: true },
    },
    theme: { type: String, enum: ["light", "dark", "system"], default: "system" },
    passwordResetToken: String,
    passwordResetExpires: Date,
    lastLogin: Date,

    // --- Refresh token / session invalidation ---
    // Bumped on password change or explicit "log out of all devices", which
    // instantly invalidates every refresh token issued before the bump.
    refreshTokenVersion: { type: Number, default: 0 },

    // --- Email verification ---
    emailVerified: { type: Boolean, default: false },
    emailVerificationToken: String,
    emailVerificationExpires: Date,
  },
  { timestamps: true }
);

userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = async function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

userSchema.methods.publicProfile = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.passwordResetToken;
  delete obj.passwordResetExpires;
  delete obj.emailVerificationToken;
  delete obj.emailVerificationExpires;
  delete obj.refreshTokenVersion;
  return obj;
};

export default mongoose.model("User", userSchema);
