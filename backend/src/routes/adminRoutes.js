import express from "express";
import {
  getStats,
  listUsers,
  toggleBan,
  changeRole,
  listAllItems,
  adminDeleteItem,
  flagSpam,
  unflagSpam,
  createAnnouncement,
  listAnnouncements,
  exportReport,
  exportCsv,
  listLogs,
} from "../controllers/adminController.js";
import { protect } from "../middleware/auth.js";
import { authorize } from "../middleware/roleCheck.js";

const router = express.Router();

router.use(protect, authorize("admin"));

router.get("/stats", getStats);
router.get("/users", listUsers);
router.put("/users/:id/ban", toggleBan);
router.put("/users/:id/role", changeRole);
router.get("/items", listAllItems);
router.delete("/items/:type/:id", adminDeleteItem);
router.put("/items/:type/:id/spam", flagSpam);
router.put("/items/:type/:id/unspam", unflagSpam);
router.get("/announcements", listAnnouncements);
router.post("/announcements", createAnnouncement);
router.get("/export/pdf", exportReport);
router.get("/export/csv", exportCsv);
router.get("/logs", listLogs);

export default router;
