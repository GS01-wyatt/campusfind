process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-access-secret";
process.env.JWT_REFRESH_SECRET = "test-refresh-secret";
process.env.JWT_ACCESS_EXPIRES_IN = "15m";
process.env.CLIENT_URL = "http://localhost:5173";
process.env.EMAIL_FROM = "test@campusfind.app";
// Nodemailer transport is skipped/no-ops gracefully in tests since SMTP_* env vars are unset —
// see utils/sendEmail.js, which already tolerates missing SMTP config in dev/test.
