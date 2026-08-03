import express from "express";
import { myBookmarks } from "../controllers/bookmarkController.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

router.get("/", protect, myBookmarks);

export default router;
