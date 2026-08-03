import asyncHandler from "express-async-handler";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { sendAuthResponse, clearAuthCookies, signAccessToken } from "../utils/generateToken.js";
import { sendEmail } from "../utils/sendEmail.js";

const hashToken = (raw) => crypto.createHash("sha256").update(raw).digest("hex");

// @desc Register new user
// @route POST /api/auth/register
export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role, studentId, department, phone } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    res.status(400);
    throw new Error("An account with this email already exists.");
  }

  const user = await User.create({
    name,
    email,
    password,
    role: role === "faculty" ? "faculty" : "student", // admins are never self-registered
    studentId,
    department,
    phone,
  });

  // --- Email verification token ---
  const verifyToken = crypto.randomBytes(32).toString("hex");
  user.emailVerificationToken = hashToken(verifyToken);
  user.emailVerificationExpires = Date.now() + 24 * 60 * 60 * 1000; // 24h
  await user.save({ validateBeforeSave: false });

  const verifyUrl = `${process.env.CLIENT_URL}/verify-email/${verifyToken}`;
  await sendEmail({
    to: user.email,
    subject: "Welcome to CampusFind — verify your email",
    title: `Welcome, ${user.name.split(" ")[0]}!`,
    bodyHtml: `<p>Your CampusFind account has been created. Please verify your email address to unlock claim submissions and email alerts:</p><p><a href="${verifyUrl}">${verifyUrl}</a></p><p>This link expires in 24 hours.</p>`,
  });

  sendAuthResponse(user, 201, res, { rememberMe: false });
});

// @desc Verify email address
// @route GET /api/auth/verify-email/:token
export const verifyEmail = asyncHandler(async (req, res) => {
  const hashed = hashToken(req.params.token);
  const user = await User.findOne({
    emailVerificationToken: hashed,
    emailVerificationExpires: { $gt: Date.now() },
  });
  if (!user) {
    res.status(400);
    throw new Error("Verification link is invalid or has expired.");
  }
  user.emailVerified = true;
  user.emailVerificationToken = undefined;
  user.emailVerificationExpires = undefined;
  await user.save({ validateBeforeSave: false });
  res.status(200).json({ success: true, message: "Email verified successfully." });
});

// @desc Resend verification email
// @route POST /api/auth/resend-verification
export const resendVerification = asyncHandler(async (req, res) => {
  const user = req.user;
  if (user.emailVerified) {
    return res.status(200).json({ success: true, message: "Your email is already verified." });
  }
  const verifyToken = crypto.randomBytes(32).toString("hex");
  user.emailVerificationToken = hashToken(verifyToken);
  user.emailVerificationExpires = Date.now() + 24 * 60 * 60 * 1000;
  await user.save({ validateBeforeSave: false });

  const verifyUrl = `${process.env.CLIENT_URL}/verify-email/${verifyToken}`;
  await sendEmail({
    to: user.email,
    subject: "Verify your CampusFind email",
    title: "Verify your email",
    bodyHtml: `<p><a href="${verifyUrl}">${verifyUrl}</a></p><p>This link expires in 24 hours.</p>`,
  });
  res.status(200).json({ success: true, message: "Verification email sent." });
});

// @desc Login
// @route POST /api/auth/login
export const login = asyncHandler(async (req, res) => {
  const { email, password, rememberMe } = req.body;

  const user = await User.findOne({ email }).select("+password");
  if (!user || !(await user.comparePassword(password))) {
    res.status(401);
    throw new Error("Invalid email or password.");
  }
  if (user.isBanned) {
    res.status(403);
    throw new Error(`Your account has been suspended. Reason: ${user.banReason || "policy violation"}`);
  }

  user.lastLogin = new Date();
  await user.save({ validateBeforeSave: false });

  sendAuthResponse(user, 200, res, { rememberMe: !!rememberMe });
});

// @desc Exchange a valid refresh-token cookie for a new access token (silent re-auth)
// @route POST /api/auth/refresh
export const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies?.refreshToken;
  if (!token) {
    res.status(401);
    throw new Error("No refresh token provided.");
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
  } catch {
    clearAuthCookies(res);
    res.status(401);
    throw new Error("Refresh token is invalid or expired. Please log in again.");
  }

  const user = await User.findById(decoded.id);
  if (!user || user.isBanned) {
    clearAuthCookies(res);
    res.status(401);
    throw new Error("Session no longer valid.");
  }
  if (decoded.version !== user.refreshTokenVersion) {
    // Token was issued before a password change / "log out everywhere"
    clearAuthCookies(res);
    res.status(401);
    throw new Error("Session has been revoked. Please log in again.");
  }

  // Rotate: issue a fresh access token (and refresh/csrf cookies) on every use.
  sendAuthResponse(user, 200, res, { rememberMe: false });
});

// @desc Logout. `?all=true` revokes every device by bumping refreshTokenVersion.
// @route POST /api/auth/logout
export const logout = asyncHandler(async (req, res) => {
  if (req.query.all === "true" && req.user) {
    await User.findByIdAndUpdate(req.user._id, { $inc: { refreshTokenVersion: 1 } });
  }
  clearAuthCookies(res);
  res.status(200).json({ success: true, message: "Logged out successfully." });
});

// @desc Get current user
// @route GET /api/auth/me
export const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({ success: true, user: req.user.publicProfile() });
});

// @desc Update profile
// @route PUT /api/auth/profile
export const updateProfile = asyncHandler(async (req, res) => {
  const allowed = ["name", "phone", "department", "studentId", "notificationPrefs", "theme"];
  const updates = {};
  allowed.forEach((key) => {
    if (req.body[key] !== undefined) updates[key] = req.body[key];
  });
  const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true });
  res.status(200).json({ success: true, user: user.publicProfile() });
});

// @desc Change password (revokes all existing refresh tokens/sessions)
// @route PUT /api/auth/password
export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select("+password");
  if (!(await user.comparePassword(currentPassword))) {
    res.status(401);
    throw new Error("Current password is incorrect.");
  }
  user.password = newPassword;
  user.refreshTokenVersion += 1; // invalidate old refresh tokens on every other device
  await user.save();
  sendAuthResponse(user, 200, res, { rememberMe: false });
});

// @desc Forgot password - sends reset link
// @route POST /api/auth/forgot-password
export const forgotPassword = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email });
  if (!user) {
    // Do not reveal whether the email exists
    return res.status(200).json({ success: true, message: "If that email exists, a reset link has been sent." });
  }

  const resetToken = crypto.randomBytes(32).toString("hex");
  user.passwordResetToken = hashToken(resetToken);
  user.passwordResetExpires = Date.now() + 30 * 60 * 1000;
  await user.save({ validateBeforeSave: false });

  const resetUrl = `${process.env.CLIENT_URL}/reset-password/${resetToken}`;
  await sendEmail({
    to: user.email,
    subject: "Reset your CampusFind password",
    title: "Password reset requested",
    bodyHtml: `<p>Click the link below to reset your password. This link expires in 30 minutes.</p><p><a href="${resetUrl}">${resetUrl}</a></p>`,
  });

  res.status(200).json({ success: true, message: "If that email exists, a reset link has been sent." });
});

// @desc Reset password (revokes all existing refresh tokens/sessions)
// @route PUT /api/auth/reset-password/:token
export const resetPassword = asyncHandler(async (req, res) => {
  const hashed = hashToken(req.params.token);
  const user = await User.findOne({
    passwordResetToken: hashed,
    passwordResetExpires: { $gt: Date.now() },
  });
  if (!user) {
    res.status(400);
    throw new Error("Reset link is invalid or has expired.");
  }
  user.password = req.body.password;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  user.refreshTokenVersion += 1;
  await user.save();
  sendAuthResponse(user, 200, res, { rememberMe: false });
});
