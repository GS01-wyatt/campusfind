import express from "express";
import { startChat, listChats, getMessages, sendMessage } from "../controllers/chatController.js";
import { protect } from "../middleware/auth.js";
import { upload } from "../middleware/upload.js";

const router = express.Router();

router.use(protect);
router.post("/", startChat);
router.get("/", listChats);
router.get("/:id/messages", getMessages);
router.post("/:id/messages", upload.single("image"), sendMessage);

export default router;
