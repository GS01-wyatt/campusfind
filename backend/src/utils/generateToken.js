import jwt from "jsonwebtoken";
import crypto from "crypto";

const ACCESS_EXPIRES_IN = process.env.JWT_ACCESS_EXPIRES_IN || "15m";
const REFRESH_EXPIRES_DAYS = Number(process.env.JWT_REFRESH_EXPIRES_DAYS) || 7;
const REMEMBER_ME_REFRESH_EXPIRES_DAYS = Number(process.env.JWT_REMEMBER_ME_REFRESH_EXPIRES_DAYS) || 30;

/**
 * Short-lived access token. Sent back in the JSON body; the frontend keeps it
 * in localStorage and attaches it as `Authorization: Bearer <token>`.
 */
export const signAccessToken = (id) =>
  jwt.sign({ id, type: "access" }, process.env.JWT_SECRET, { expiresIn: ACCESS_EXPIRES_IN });

/**
 * Long-lived refresh token. Signed with a SEPARATE secret so a leaked access
 * token can never be replayed as a refresh token. Embeds `refreshTokenVersion`
 * so changing password / "log out everywhere" invalidates every refresh token
 * issued before that point, even if the JWT itself hasn't expired yet.
 */
export const signRefreshToken = (id, version) =>
  jwt.sign({ id, version, type: "refresh" }, process.env.JWT_REFRESH_SECRET, {
    expiresIn: `${REMEMBER_ME_REFRESH_EXPIRES_DAYS}d`, // signed with the max lifetime; cookie maxAge enforces the real expiry
  });

const refreshCookieOptions = (maxAgeMs) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
  path: "/api/auth", // only sent to auth endpoints (refresh/logout), reducing exposure
  maxAge: maxAgeMs,
});

const csrfCookieOptions = (maxAgeMs) => ({
  httpOnly: false, // must be readable by frontend JS so it can echo it back as a header
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
  path: "/api/auth",
  maxAge: maxAgeMs,
});

/**
 * Issues an access token (JSON body) + sets the refresh token and CSRF
 * double-submit cookies. Used by login, register, refresh, password change/reset.
 */
export const sendAuthResponse = (user, statusCode, res, { rememberMe = false } = {}) => {
  const accessToken = signAccessToken(user._id);
  const refreshToken = signRefreshToken(user._id, user.refreshTokenVersion);
  const csrfToken = crypto.randomBytes(24).toString("hex");

  const days = rememberMe ? REMEMBER_ME_REFRESH_EXPIRES_DAYS : REFRESH_EXPIRES_DAYS;
  const maxAgeMs = days * 24 * 60 * 60 * 1000;

  res.cookie("refreshToken", refreshToken, refreshCookieOptions(maxAgeMs));
  res.cookie("csrfToken", csrfToken, csrfCookieOptions(maxAgeMs));

  res.status(statusCode).json({
    success: true,
    token: accessToken,
    csrfToken,
    user: user.publicProfile(),
  });
};

export const clearAuthCookies = (res) => {
  res.clearCookie("refreshToken", { path: "/api/auth" });
  res.clearCookie("csrfToken", { path: "/api/auth" });
};
