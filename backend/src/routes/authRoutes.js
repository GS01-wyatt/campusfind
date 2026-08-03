import express from "express";
import { body } from "express-validator";
import {
  register,
  login,
  logout,
  refresh,
  getMe,
  updateProfile,
  changePassword,
  forgotPassword,
  resetPassword,
  verifyEmail,
  resendVerification,
} from "../controllers/authController.js";
import { protect, optionalAuth } from "../middleware/auth.js";
import { validateRequest } from "../middleware/validate.js";
import { csrfProtection } from "../middleware/csrf.js";
import { authLimiter } from "../middleware/rateLimiter.js";

const router = express.Router();

// --- express-validator chains (backend request validation, per spec) ---
const registerRules = [
  body("name").trim().isLength({ min: 2, max: 80 }).withMessage("Name must be 2-80 characters."),
  body("email").isEmail().withMessage("Enter a valid email.").normalizeEmail(),
  body("password").isLength({ min: 8 }).withMessage("Password must be at least 8 characters."),
  body("role").optional().isIn(["student", "faculty"]).withMessage("Role must be student or faculty."),
];

const loginRules = [
  body("email").isEmail().withMessage("Enter a valid email.").normalizeEmail(),
  body("password").notEmpty().withMessage("Password is required."),
  body("rememberMe").optional().isBoolean().toBoolean(),
];

const changePasswordRules = [
  body("currentPassword").notEmpty().withMessage("Current password is required."),
  body("newPassword").isLength({ min: 8 }).withMessage("New password must be at least 8 characters."),
];

const resetPasswordRules = [body("password").isLength({ min: 8 }).withMessage("Password must be at least 8 characters.")];

/**
 * @openapi
 * tags:
 *   - name: Auth
 * /auth/register:
 *   post:
 *     tags: [Auth]
 *     summary: Create a new student/faculty account
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email, password]
 *             properties:
 *               name: { type: string }
 *               email: { type: string }
 *               password: { type: string, minLength: 8 }
 *               role: { type: string, enum: [student, faculty] }
 *     responses:
 *       201:
 *         description: Account created; access token + user returned, refresh/csrf cookies set.
 *       400:
 *         description: Validation error or email already in use.
 * /auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: Log in with email + password
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email: { type: string }
 *               password: { type: string }
 *               rememberMe: { type: boolean }
 *     responses:
 *       200: { description: Logged in successfully. }
 *       401: { description: Invalid credentials. }
 * /auth/refresh:
 *   post:
 *     tags: [Auth]
 *     summary: Exchange the httpOnly refresh-token cookie for a new access token
 *     parameters:
 *       - in: header
 *         name: X-CSRF-Token
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: New access token issued. }
 *       401: { description: Refresh token missing, invalid, or revoked. }
 * /auth/logout:
 *   post:
 *     tags: [Auth]
 *     summary: Log out (optionally `?all=true` to revoke every device's session)
 *     parameters:
 *       - in: header
 *         name: X-CSRF-Token
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Logged out. }
 * /auth/me:
 *   get:
 *     tags: [Auth]
 *     summary: Get the current authenticated user
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Current user profile. }
 *       401: { description: Not authenticated. }
 * /auth/verify-email/{token}:
 *   get:
 *     tags: [Auth]
 *     summary: Verify an account's email address
 *     parameters:
 *       - in: path
 *         name: token
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Email verified. }
 *       400: { description: Link invalid or expired. }
 * /auth/forgot-password:
 *   post:
 *     tags: [Auth]
 *     summary: Request a password reset email
 *     responses:
 *       200: { description: Reset email sent if the address exists. }
 * /auth/reset-password/{token}:
 *   put:
 *     tags: [Auth]
 *     summary: Set a new password using the emailed reset token
 *     parameters:
 *       - in: path
 *         name: token
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Password reset; new session issued. }
 *       400: { description: Link invalid or expired. }
 */
router.post("/register", authLimiter, registerRules, validateRequest, register);
router.post("/login", authLimiter, loginRules, validateRequest, login);

// Cookie-driven endpoints get CSRF double-submit protection (see middleware/csrf.js)
router.post("/refresh", csrfProtection, refresh);
// optionalAuth (not protect): logout must still succeed even if the access
// token already expired — we only need req.user for the "?all=true" case.
router.post("/logout", optionalAuth, csrfProtection, logout);

router.get("/me", protect, getMe);
router.put("/profile", protect, updateProfile);
router.put("/password", protect, changePasswordRules, validateRequest, changePassword);
router.post("/forgot-password", authLimiter, forgotPassword);
router.put("/reset-password/:token", resetPasswordRules, validateRequest, resetPassword);
router.get("/verify-email/:token", verifyEmail);
router.post("/resend-verification", protect, resendVerification);

export default router;
