import asyncHandler from "express-async-handler";
import User from "../models/User.js";
import Rating from "../models/Rating.js";

// @desc Leaderboard of most helpful users, ranked by reputation points
// @route GET /api/users/leaderboard
export const getLeaderboard = asyncHandler(async (req, res) => {
  const limit = Math.min(50, Number(req.query.limit) || 20);

  const topUsers = await User.find({ isBanned: false })
    .sort({ reputationPoints: -1 })
    .limit(limit)
    .select("name avatar reputationPoints itemsReturned department role");

  // Attach each user's average rating from the Rating collection
  const ratingAverages = await Rating.aggregate([
    { $group: { _id: "$toUser", avgScore: { $avg: "$score" }, count: { $sum: 1 } } },
  ]);
  const ratingMap = Object.fromEntries(ratingAverages.map((r) => [String(r._id), { avg: r.avgScore, count: r.count }]));

  const leaderboard = topUsers.map((u, i) => ({
    rank: i + 1,
    _id: u._id,
    name: u.name,
    avatar: u.avatar,
    department: u.department,
    role: u.role,
    reputationPoints: u.reputationPoints,
    itemsReturned: u.itemsReturned,
    averageRating: ratingMap[String(u._id)]?.avg ? Math.round(ratingMap[String(u._id)].avg * 10) / 10 : null,
    ratingCount: ratingMap[String(u._id)]?.count || 0,
  }));

  res.status(200).json({ success: true, leaderboard });
});

// @desc Get a public user profile (for viewing who reported/found an item)
// @route GET /api/users/:id
export const getPublicProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select("name avatar reputationPoints itemsReturned department createdAt");
  if (!user) {
    res.status(404);
    throw new Error("User not found.");
  }
  const ratingAgg = await Rating.aggregate([
    { $match: { toUser: user._id } },
    { $group: { _id: null, avgScore: { $avg: "$score" }, count: { $sum: 1 } } },
  ]);
  const rating = ratingAgg[0] ? { average: Math.round(ratingAgg[0].avgScore * 10) / 10, count: ratingAgg[0].count } : null;

  res.status(200).json({ success: true, user, rating });
});
