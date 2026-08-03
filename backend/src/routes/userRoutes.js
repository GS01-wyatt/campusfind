import express from "express";
import { getLeaderboard, getPublicProfile } from "../controllers/userController.js";

const router = express.Router();

router.get("/leaderboard", getLeaderboard);
router.get("/:id", getPublicProfile);

export default router;
