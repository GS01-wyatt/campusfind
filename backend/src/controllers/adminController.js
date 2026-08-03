import asyncHandler from "express-async-handler";
import PDFDocument from "pdfkit";
import { Parser as CsvParser } from "json2csv";
import User from "../models/User.js";
import LostItem from "../models/LostItem.js";
import FoundItem from "../models/FoundItem.js";
import Claim from "../models/Claim.js";
import Announcement from "../models/Announcement.js";
import Notification from "../models/Notification.js";
import AuditLog from "../models/AuditLog.js";
import { emitToUser, emitBroadcast } from "../sockets/index.js";
import { logAdminAction } from "../utils/auditLog.js";

// @desc Admin dashboard summary stats
// @route GET /api/admin/stats
export const getStats = asyncHandler(async (req, res) => {
  const [totalLost, totalFound, totalReturned, pendingClaims, totalUsers] = await Promise.all([
    LostItem.countDocuments({}),
    FoundItem.countDocuments({}),
    LostItem.countDocuments({ status: "returned" }) + FoundItem.countDocuments({ status: "returned" }),
    Claim.countDocuments({ status: { $in: ["pending", "under_review"] } }),
    User.countDocuments({}),
  ]);

  const totalReports = totalLost + totalFound;
  const successRate = totalReports ? Math.round((totalReturned / totalReports) * 100) : 0;

  // Monthly trend (last 6 months)
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
  sixMonthsAgo.setDate(1);

  const monthlyAgg = async (Model, dateField) =>
    Model.aggregate([
      { $match: { [dateField]: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: { y: { $year: `$${dateField}` }, m: { $month: `$${dateField}` } },
          count: { $sum: 1 },
        },
      },
    ]);

  const [lostMonthly, foundMonthly] = await Promise.all([
    monthlyAgg(LostItem, "dateLost"),
    monthlyAgg(FoundItem, "dateFound"),
  ]);

  const monthKey = (y, m) => `${y}-${String(m).padStart(2, "0")}`;
  const monthLabels = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    monthLabels.push({ key: monthKey(d.getFullYear(), d.getMonth() + 1), label: d.toLocaleString("default", { month: "short" }) });
  }
  const lostMap = Object.fromEntries(lostMonthly.map((x) => [monthKey(x._id.y, x._id.m), x.count]));
  const foundMap = Object.fromEntries(foundMonthly.map((x) => [monthKey(x._id.y, x._id.m), x.count]));
  const monthlyGraph = monthLabels.map((m) => ({ month: m.label, lost: lostMap[m.key] || 0, found: foundMap[m.key] || 0 }));

  // Campus heatmap (by building)
  const heatmapAgg = async (Model) =>
    Model.aggregate([
      { $match: { building: { $ne: "" } } },
      { $group: { _id: "$building", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]);
  const [lostHeat, foundHeat] = await Promise.all([heatmapAgg(LostItem), heatmapAgg(FoundItem)]);
  const heatMap = {};
  [...lostHeat, ...foundHeat].forEach((h) => {
    heatMap[h._id] = (heatMap[h._id] || 0) + h.count;
  });
  const campusHeatmap = Object.entries(heatMap)
    .map(([building, count]) => ({ building, count }))
    .sort((a, b) => b.count - a.count);

  // Recent activity
  const [recentLost, recentFound, recentClaims] = await Promise.all([
    LostItem.find().sort({ createdAt: -1 }).limit(5).populate("reportedBy", "name"),
    FoundItem.find().sort({ createdAt: -1 }).limit(5).populate("reportedBy", "name"),
    Claim.find().sort({ createdAt: -1 }).limit(5).populate("claimant", "name"),
  ]);
  const recentActivity = [
    ...recentLost.map((i) => ({ type: "lost", text: `${i.reportedBy?.name || "Someone"} reported lost: ${i.title}`, at: i.createdAt })),
    ...recentFound.map((i) => ({ type: "found", text: `${i.reportedBy?.name || "Someone"} reported found: ${i.title}`, at: i.createdAt })),
    ...recentClaims.map((c) => ({ type: "claim", text: `${c.claimant?.name || "Someone"} submitted a claim (${c.status})`, at: c.createdAt })),
  ]
    .sort((a, b) => new Date(b.at) - new Date(a.at))
    .slice(0, 10);

  res.status(200).json({
    success: true,
    stats: {
      totalLost,
      totalFound,
      totalReturned,
      pendingClaims,
      totalUsers,
      successRate,
      monthlyGraph,
      campusHeatmap,
      recentActivity,
    },
  });
});

// @desc List all users
// @route GET /api/admin/users
export const listUsers = asyncHandler(async (req, res) => {
  const users = await User.find().sort({ createdAt: -1 });
  res.status(200).json({ success: true, users });
});

// @desc Ban / unban a user
// @route PUT /api/admin/users/:id/ban
export const toggleBan = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    res.status(404);
    throw new Error("User not found.");
  }
  user.isBanned = !user.isBanned;
  user.banReason = req.body.reason || (user.isBanned ? "Policy violation" : "");
  await user.save({ validateBeforeSave: false });
  await logAdminAction(req, user.isBanned ? "user.ban" : "user.unban", {
    targetType: "User",
    targetId: user._id,
    details: user.banReason,
  });
  res.status(200).json({ success: true, user: user.publicProfile() });
});

// @desc Change a user's role
// @route PUT /api/admin/users/:id/role
export const changeRole = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndUpdate(req.params.id, { role: req.body.role }, { new: true });
  await logAdminAction(req, "user.role_change", { targetType: "User", targetId: user._id, details: `New role: ${req.body.role}` });
  res.status(200).json({ success: true, user: user.publicProfile() });
});

// @desc List all items (both types) for moderation
// @route GET /api/admin/items
export const listAllItems = asyncHandler(async (req, res) => {
  const [lost, found] = await Promise.all([
    LostItem.find().sort({ createdAt: -1 }).populate("reportedBy", "name email"),
    FoundItem.find().sort({ createdAt: -1 }).populate("reportedBy", "name email"),
  ]);
  res.status(200).json({ success: true, lost, found });
});

// @desc Delete spam / any item as admin
// @route DELETE /api/admin/items/:type/:id
export const adminDeleteItem = asyncHandler(async (req, res) => {
  const { type, id } = req.params;
  const Model = type === "lost" ? LostItem : FoundItem;
  await Model.findByIdAndDelete(id);
  await logAdminAction(req, "item.delete", { targetType: type === "lost" ? "LostItem" : "FoundItem", targetId: id });
  res.status(200).json({ success: true, message: "Item removed." });
});

// @desc Flag item as spam
// @route PUT /api/admin/items/:type/:id/spam
export const flagSpam = asyncHandler(async (req, res) => {
  const { type, id } = req.params;
  const Model = type === "lost" ? LostItem : FoundItem;
  const item = await Model.findByIdAndUpdate(id, { isSpam: true }, { new: true });
  await logAdminAction(req, "item.flag_spam", { targetType: type === "lost" ? "LostItem" : "FoundItem", targetId: id });
  res.status(200).json({ success: true, item });
});

// @desc Clear a false-positive spam flag so the item is public again
// @route PUT /api/admin/items/:type/:id/unspam
export const unflagSpam = asyncHandler(async (req, res) => {
  const { type, id } = req.params;
  const Model = type === "lost" ? LostItem : FoundItem;
  const item = await Model.findByIdAndUpdate(id, { isSpam: false, spamReasons: [] }, { new: true });
  await logAdminAction(req, "item.unflag_spam", { targetType: type === "lost" ? "LostItem" : "FoundItem", targetId: id });
  res.status(200).json({ success: true, item });
});

// @desc Create campus-wide announcement
// @route POST /api/admin/announcements
export const createAnnouncement = asyncHandler(async (req, res) => {
  const announcement = await Announcement.create({ ...req.body, postedBy: req.user._id });

  const users = await User.find({}, "_id");
  await Notification.insertMany(
    users.map((u) => ({
      user: u._id,
      type: "announcement",
      title: announcement.title,
      body: announcement.body,
    }))
  );
  emitBroadcast("announcement:new", announcement);

  res.status(201).json({ success: true, announcement });
});

// @desc List announcements
// @route GET /api/admin/announcements
export const listAnnouncements = asyncHandler(async (req, res) => {
  const announcements = await Announcement.find().sort({ createdAt: -1 });
  res.status(200).json({ success: true, announcements });
});

// @desc List admin audit logs (most recent first)
// @route GET /api/admin/logs
export const listLogs = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Number(req.query.limit) || 50);
  const [logs, total] = await Promise.all([
    AuditLog.find()
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("admin", "name email"),
    AuditLog.countDocuments(),
  ]);
  res.status(200).json({ success: true, logs, page, pages: Math.ceil(total / limit) || 1, total });
});

// @desc Export items or claims as CSV
// @route GET /api/admin/export/csv?resource=items|claims|users
export const exportCsv = asyncHandler(async (req, res) => {
  const resource = req.query.resource || "items";
  let rows = [];
  let fields = [];

  if (resource === "items") {
    const [lost, found] = await Promise.all([
      LostItem.find().populate("reportedBy", "name email").lean(),
      FoundItem.find().populate("reportedBy", "name email").lean(),
    ]);
    rows = [
      ...lost.map((i) => ({ type: "lost", ...flattenItemForCsv(i, "dateLost", "lastSeenLocation") })),
      ...found.map((i) => ({ type: "found", ...flattenItemForCsv(i, "dateFound", "foundLocation") })),
    ];
    fields = ["type", "title", "category", "brand", "color", "status", "location", "date", "reportedByName", "reportedByEmail", "isSpam", "createdAt"];
  } else if (resource === "claims") {
    const claims = await Claim.find().populate("item", "title").populate("claimant", "name email").lean();
    rows = claims.map((c) => ({
      itemTitle: c.item?.title || "Deleted item",
      claimantName: c.claimant?.name || "N/A",
      claimantEmail: c.claimant?.email || "N/A",
      status: c.status,
      adminNote: c.adminNote || "",
      createdAt: c.createdAt,
    }));
    fields = ["itemTitle", "claimantName", "claimantEmail", "status", "adminNote", "createdAt"];
  } else if (resource === "users") {
    const users = await User.find().select("name email role department reputationPoints itemsReturned isBanned createdAt").lean();
    rows = users;
    fields = ["name", "email", "role", "department", "reputationPoints", "itemsReturned", "isBanned", "createdAt"];
  } else {
    res.status(400);
    throw new Error("Unknown export resource. Use items, claims, or users.");
  }

  const csv = new CsvParser({ fields }).parse(rows);
  await logAdminAction(req, "export.csv", { details: `resource=${resource}, rows=${rows.length}` });

  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Disposition", `attachment; filename=campusfind-${resource}.csv`);
  res.status(200).send(csv);
});

const flattenItemForCsv = (item, dateField, locationField) => ({
  title: item.title,
  category: item.category,
  brand: item.brand || "",
  color: item.color || "",
  status: item.status,
  location: item[locationField] || "",
  date: item[dateField],
  reportedByName: item.reportedBy?.name || "N/A",
  reportedByEmail: item.reportedBy?.email || "N/A",
  isSpam: item.isSpam,
  createdAt: item.createdAt,
});
// @desc Export items/claims report as PDF
// @route GET /api/admin/export/pdf
export const exportReport = asyncHandler(async (req, res) => {
  const [lost, found, claims] = await Promise.all([
    LostItem.countDocuments({}),
    FoundItem.countDocuments({}),
    Claim.find().populate("item").populate("claimant", "name"),
  ]);

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", "attachment; filename=campusfind-report.pdf");

  const doc = new PDFDocument({ margin: 40 });
  doc.pipe(res);

  doc.fontSize(20).fillColor("#14213D").text("CampusFind — Activity Report", { align: "left" });
  doc.moveDown(0.5);
  doc.fontSize(10).fillColor("#666").text(`Generated: ${new Date().toLocaleString()}`);
  doc.moveDown(1);

  doc.fontSize(14).fillColor("#14213D").text("Summary");
  doc.fontSize(11).fillColor("#333");
  doc.text(`Total Lost Reports: ${lost}`);
  doc.text(`Total Found Reports: ${found}`);
  doc.text(`Total Claims: ${claims.length}`);
  doc.moveDown(1);

  doc.fontSize(14).fillColor("#14213D").text("Claims");
  doc.moveDown(0.3);
  claims.forEach((c, idx) => {
    doc
      .fontSize(10)
      .fillColor("#333")
      .text(`${idx + 1}. ${c.item?.title || "Deleted item"} — claimant: ${c.claimant?.name || "N/A"} — status: ${c.status}`);
  });

  doc.end();
});
