import AuditLog from "../models/AuditLog.js";

/**
 * Fire-and-forget audit log write. Never throws into the calling request —
 * a logging failure should not block the admin action itself.
 */
export const logAdminAction = async (req, action, { targetType = "", targetId = null, details = "" } = {}) => {
  try {
    await AuditLog.create({
      admin: req.user._id,
      action,
      targetType,
      targetId,
      details,
      ip: req.ip,
    });
  } catch (err) {
    console.error(`[audit-log] Failed to record "${action}":`, err.message);
  }
};
