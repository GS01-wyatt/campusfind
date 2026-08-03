import asyncHandler from "express-async-handler";
import LostItem, { CATEGORIES } from "../models/LostItem.js";
import FoundItem from "../models/FoundItem.js";
import Notification from "../models/Notification.js";
import Bookmark from "../models/Bookmark.js";
import { generateItemQR } from "../utils/qrcode.js";
import { findMatches } from "../utils/matching.js";
import { sendEmail } from "../utils/sendEmail.js";
import { emitToUser } from "../sockets/index.js";
import { detectSpam } from "../utils/spamDetection.js";

const modelFor = (type) => (type === "lost" ? LostItem : FoundItem);

const buildFilters = (query) => {
  const filters = { isSpam: false };
  if (query.category && query.category !== "all") filters.category = query.category;
  if (query.status && query.status !== "all") filters.status = query.status;
  if (query.building && query.building !== "all") filters.building = query.building;
  if (query.dateFrom || query.dateTo) {
    const dateField = query.type === "lost" ? "dateLost" : "dateFound";
    filters[dateField] = {};
    if (query.dateFrom) filters[dateField].$gte = new Date(query.dateFrom);
    if (query.dateTo) filters[dateField].$lte = new Date(query.dateTo);
  }
  if (query.q) {
    filters.$text = { $search: query.q };
  }
  return filters;
};

// @desc List items (lost or found) with search/filter/pagination
// @route GET /api/items/:type   (type = lost | found)
export const listItems = asyncHandler(async (req, res) => {
  const { type } = req.params;
  const Model = modelFor(type);
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Number(req.query.limit) || 12);
  const filters = buildFilters({ ...req.query, type });

  const sortMap = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    most_viewed: { views: -1 },
  };
  const sort = req.query.q ? { score: { $meta: "textScore" } } : sortMap[req.query.sort] || sortMap.newest;
  const projection = req.query.q ? { score: { $meta: "textScore" } } : {};

  const [items, total] = await Promise.all([
    Model.find(filters, projection)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("reportedBy", "name avatar reputationPoints"),
    Model.countDocuments(filters),
  ]);

  let bookmarkedIds = new Set();
  if (req.user) {
    const bookmarks = await Bookmark.find({ user: req.user._id, item: { $in: items.map((i) => i._id) } }).select("item");
    bookmarkedIds = new Set(bookmarks.map((b) => String(b.item)));
  }
  const itemsWithBookmarks = items.map((i) => ({ ...i.toObject(), isBookmarked: bookmarkedIds.has(String(i._id)) }));

  res.status(200).json({
    success: true,
    items: itemsWithBookmarks,
    page,
    pages: Math.ceil(total / limit) || 1,
    total,
  });
});

// @desc Get single item
// @route GET /api/items/:type/:id
export const getItem = asyncHandler(async (req, res) => {
  const { type, id } = req.params;
  const Model = modelFor(type);
  const item = await Model.findByIdAndUpdate(id, { $inc: { views: 1 } }, { new: true }).populate(
    "reportedBy",
    "name avatar reputationPoints itemsReturned"
  );
  if (!item) {
    res.status(404);
    throw new Error("Item not found.");
  }
  let isBookmarked = false;
  if (req.user) {
    isBookmarked = !!(await Bookmark.exists({ user: req.user._id, item: id }));
  }
  res.status(200).json({ success: true, item: { ...item.toObject(), isBookmarked } });
});

// @desc Create item (lost or found)
// @route POST /api/items/:type
export const createItem = asyncHandler(async (req, res) => {
  const { type } = req.params;
  const Model = modelFor(type);

  if (!CATEGORIES.includes(req.body.category)) {
    res.status(400);
    throw new Error("Invalid category.");
  }

  const images = (req.files || []).map((f) => ({ url: f.path, publicId: f.filename }));

  let verificationQuestions;
  const rawQuestions = req.body.verificationQuestions;
  delete req.body.verificationQuestions; // never let the raw (possibly stringified) value reach Mongoose directly
  if (rawQuestions) {
    try {
      const parsed = JSON.parse(rawQuestions);
      if (Array.isArray(parsed) && parsed.every((q) => typeof q === "string")) {
        verificationQuestions = parsed.filter((q) => q.trim()).slice(0, 5);
      }
    } catch {
      // Leave undefined -> schema default questions apply
    }
  }

  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const [recentLost, recentFound] = await Promise.all([
    LostItem.find({ reportedBy: req.user._id, createdAt: { $gte: oneDayAgo } }).select("title description createdAt"),
    FoundItem.find({ reportedBy: req.user._id, createdAt: { $gte: oneDayAgo } }).select("title description createdAt"),
  ]);
  const spamCheck = detectSpam(
    { title: req.body.title, description: req.body.description },
    [...recentLost, ...recentFound]
  );

  const item = await Model.create({
    ...req.body,
    ...(verificationQuestions?.length ? { verificationQuestions } : {}),
    images,
    reportedBy: req.user._id,
    isSpam: spamCheck.isSpam,
    spamReasons: spamCheck.reasons,
  });

  if (spamCheck.isSpam) {
    // Flagged items stay hidden from public listings (see buildFilters: isSpam: false)
    // until an admin clears or removes them, but the reporter still gets a normal response.
    return res.status(201).json({
      success: true,
      item,
      flaggedForReview: true,
      message: "Your report was submitted but flagged for admin review before it appears publicly.",
    });
  }

  item.qrCode = await generateItemQR(item._id.toString(), type);
  await item.save();

  // Run lightweight cross-collection matching and notify on strong matches
  const OppositeModel = modelFor(type === "lost" ? "found" : "lost");
  const candidates = await OppositeModel.find({ category: item.category, status: "open" }).limit(100);
  const matches = await findMatches(item, candidates, { threshold: 0.45, limit: 5 });

  for (const m of matches) {
    await Notification.create({
      user: m.item.reportedBy,
      type: "new_match",
      title: "Possible match found!",
      body: `Your ${type === "lost" ? "found" : "lost"} report "${m.item.title}" may match a new ${type} report: "${item.title}".`,
      link: `/items/${type}/${item._id}`,
      meta: { matchScore: Math.round(m.score * 100) },
    });
    emitToUser(m.item.reportedBy.toString(), "notification:new", {
      title: "Possible match found!",
      link: `/items/${type}/${item._id}`,
    });
  }

  res.status(201).json({ success: true, item, matchesFound: matches.length });
});

// @desc Update item (owner or admin)
// @route PUT /api/items/:type/:id
export const updateItem = asyncHandler(async (req, res) => {
  const { type, id } = req.params;
  const Model = modelFor(type);
  const item = await Model.findById(id);
  if (!item) {
    res.status(404);
    throw new Error("Item not found.");
  }
  if (String(item.reportedBy) !== String(req.user._id) && req.user.role !== "admin") {
    res.status(403);
    throw new Error("Not authorized to edit this item.");
  }

  const disallowed = ["reportedBy", "qrCode", "views", "isSpam"];
  disallowed.forEach((k) => delete req.body[k]);

  if (typeof req.body.verificationQuestions === "string") {
    try {
      const parsed = JSON.parse(req.body.verificationQuestions);
      req.body.verificationQuestions =
        Array.isArray(parsed) && parsed.every((q) => typeof q === "string") ? parsed.filter((q) => q.trim()).slice(0, 5) : undefined;
    } catch {
      delete req.body.verificationQuestions;
    }
  }

  if (req.files?.length) {
    const images = req.files.map((f) => ({ url: f.path, publicId: f.filename }));
    req.body.images = [...(item.images || []), ...images];
  }

  Object.assign(item, req.body);
  await item.save();
  res.status(200).json({ success: true, item });
});

// @desc Delete item (owner or admin)
// @route DELETE /api/items/:type/:id
export const deleteItem = asyncHandler(async (req, res) => {
  const { type, id } = req.params;
  const Model = modelFor(type);
  const item = await Model.findById(id);
  if (!item) {
    res.status(404);
    throw new Error("Item not found.");
  }
  if (String(item.reportedBy) !== String(req.user._id) && req.user.role !== "admin") {
    res.status(403);
    throw new Error("Not authorized to delete this item.");
  }
  await item.deleteOne();
  res.status(200).json({ success: true, message: "Item deleted." });
});

// @desc Mark item returned
// @route PUT /api/items/:type/:id/status
export const updateStatus = asyncHandler(async (req, res) => {
  const { type, id } = req.params;
  const { status } = req.body;
  const Model = modelFor(type);
  const item = await Model.findById(id);
  if (!item) {
    res.status(404);
    throw new Error("Item not found.");
  }
  if (String(item.reportedBy) !== String(req.user._id) && req.user.role !== "admin") {
    res.status(403);
    throw new Error("Not authorized.");
  }
  item.status = status;
  await item.save();
  res.status(200).json({ success: true, item });
});

// @desc Get suggested matches for an item
// @route GET /api/items/:type/:id/matches
export const getItemMatches = asyncHandler(async (req, res) => {
  const { type, id } = req.params;
  const Model = modelFor(type);
  const item = await Model.findById(id);
  if (!item) {
    res.status(404);
    throw new Error("Item not found.");
  }
  const OppositeModel = modelFor(type === "lost" ? "found" : "lost");
  const candidates = await OppositeModel.find({ category: item.category, status: { $ne: "closed" } }).limit(150);
  const matches = await findMatches(item, candidates, { threshold: 0.3, limit: 8 });
  res.status(200).json({
    success: true,
    matches: matches.map((m) => ({ item: m.item, score: Math.round(m.score * 100) })),
  });
});

// @desc AI keyword suggestions for search box
// @route GET /api/items/suggestions?q=
export const searchSuggestions = asyncHandler(async (req, res) => {
  const q = (req.query.q || "").toLowerCase().trim();
  if (!q) return res.status(200).json({ success: true, suggestions: [] });

  const categoryMatches = CATEGORIES.filter((c) => c.toLowerCase().includes(q));
  const [lostTitles, foundTitles] = await Promise.all([
    LostItem.find({ title: { $regex: q, $options: "i" } }).limit(5).select("title"),
    FoundItem.find({ title: { $regex: q, $options: "i" } }).limit(5).select("title"),
  ]);

  const suggestions = [
    ...categoryMatches.map((c) => ({ type: "category", label: c })),
    ...lostTitles.map((t) => ({ type: "lost", label: t.title })),
    ...foundTitles.map((t) => ({ type: "found", label: t.title })),
  ].slice(0, 10);

  res.status(200).json({ success: true, suggestions });
});

// @desc Bookmark / unbookmark an item (backed by its own Bookmark collection)
// @route POST /api/items/:type/:id/bookmark
export const toggleBookmark = asyncHandler(async (req, res) => {
  const { type, id } = req.params;
  const itemModel = type === "lost" ? "LostItem" : "FoundItem";

  const existing = await Bookmark.findOne({ user: req.user._id, item: id });
  if (existing) {
    await existing.deleteOne();
    return res.status(200).json({ success: true, bookmarked: false });
  }

  await Bookmark.create({ user: req.user._id, item: id, itemModel });
  res.status(200).json({ success: true, bookmarked: true });
});

export { CATEGORIES };
