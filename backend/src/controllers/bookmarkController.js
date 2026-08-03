import asyncHandler from "express-async-handler";
import Bookmark from "../models/Bookmark.js";

// @desc List current user's bookmarks, with the underlying item populated
// @route GET /api/bookmarks
export const myBookmarks = asyncHandler(async (req, res) => {
  const bookmarks = await Bookmark.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .populate({ path: "item", populate: { path: "reportedBy", select: "name avatar" } });

  // A bookmark's underlying item may have been deleted since — filter those out.
  const valid = bookmarks.filter((b) => b.item);
  res.status(200).json({
    success: true,
    bookmarks: valid.map((b) => ({ _id: b._id, itemModel: b.itemModel, item: b.item, createdAt: b.createdAt })),
  });
});
