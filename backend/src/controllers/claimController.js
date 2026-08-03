import asyncHandler from "express-async-handler";
import Claim from "../models/Claim.js";
import LostItem from "../models/LostItem.js";
import FoundItem from "../models/FoundItem.js";
import User from "../models/User.js";
import Rating from "../models/Rating.js";
import Notification from "../models/Notification.js";
import { sendEmail } from "../utils/sendEmail.js";
import { emitToUser } from "../sockets/index.js";

const modelFor = (type) => (type === "lost" ? LostItem : FoundItem);

// @desc Submit a claim on an item (with verification answers + student ID upload)
// @route POST /api/claims/:type/:itemId
export const submitClaim = asyncHandler(async (req, res) => {
  const { type, itemId } = req.params;
  const Model = modelFor(type);
  const item = await Model.findById(itemId);
  if (!item) {
    res.status(404);
    throw new Error("Item not found.");
  }
  if (item.status !== "open" && item.status !== "matched") {
    res.status(400);
    throw new Error("This item is no longer available for claims.");
  }

  const verificationAnswers = JSON.parse(req.body.verificationAnswers || "[]");
  const studentIdImage = req.file ? { url: req.file.path, publicId: req.file.filename } : undefined;

  const claim = await Claim.create({
    item: itemId,
    itemModel: type === "lost" ? "LostItem" : "FoundItem",
    claimant: req.user._id,
    verificationAnswers,
    studentIdImage,
  });

  item.status = "claimed";
  await item.save();

  await Notification.create({
    user: item.reportedBy,
    type: "claim_update",
    title: "New claim submitted",
    body: `${req.user.name} submitted a claim on "${item.title}". Awaiting admin review.`,
    link: `/claims/${claim._id}`,
  });
  emitToUser(item.reportedBy.toString(), "notification:new", { title: "New claim submitted" });

  res.status(201).json({ success: true, claim });
});

// @desc Get claims for current user (as claimant)
// @route GET /api/claims/mine
export const myClaims = asyncHandler(async (req, res) => {
  const claims = await Claim.find({ claimant: req.user._id }).populate("item").sort({ createdAt: -1 });
  res.status(200).json({ success: true, claims });
});

// @desc Get single claim
// @route GET /api/claims/:id
export const getClaim = asyncHandler(async (req, res) => {
  const claim = await Claim.findById(req.params.id).populate("item").populate("claimant", "name email avatar");
  if (!claim) {
    res.status(404);
    throw new Error("Claim not found.");
  }
  res.status(200).json({ success: true, claim });
});

// @desc Admin: list all claims (optionally by status)
// @route GET /api/claims
export const listClaims = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  const claims = await Claim.find(filter)
    .populate("item")
    .populate("claimant", "name email avatar")
    .sort({ createdAt: -1 });
  res.status(200).json({ success: true, claims });
});

// @desc Admin: review a claim (approve / reject / mark returned)
// @route PUT /api/claims/:id/review
export const reviewClaim = asyncHandler(async (req, res) => {
  const { status, adminNote } = req.body; // status: under_review | approved | rejected | returned
  const claim = await Claim.findById(req.params.id).populate("item");
  if (!claim) {
    res.status(404);
    throw new Error("Claim not found.");
  }

  claim.status = status;
  claim.adminNote = adminNote || claim.adminNote;
  claim.reviewedBy = req.user._id;
  claim.reviewedAt = new Date();
  await claim.save();

  const Model = claim.itemModel === "LostItem" ? LostItem : FoundItem;
  const item = await Model.findById(claim.item._id);

  if (status === "returned") {
    item.status = "returned";
    await item.save();
    await User.findByIdAndUpdate(claim.claimant, { $inc: { itemsReturned: 1, reputationPoints: 10 } });
    await User.findByIdAndUpdate(item.reportedBy, { $inc: { reputationPoints: 15 } });
  } else if (status === "rejected") {
    item.status = "open";
    await item.save();
  }

  const claimant = await User.findById(claim.claimant);
  await Notification.create({
    user: claim.claimant,
    type: "claim_update",
    title: `Claim ${status.replace("_", " ")}`,
    body: `Your claim on "${item.title}" is now: ${status.replace("_", " ")}.`,
    link: `/claims/${claim._id}`,
  });
  emitToUser(claim.claimant.toString(), "notification:new", { title: `Claim ${status.replace("_", " ")}` });

  if (claimant?.notificationPrefs?.email) {
    await sendEmail({
      to: claimant.email,
      subject: `Claim update: ${item.title}`,
      title: `Your claim status: ${status.replace("_", " ")}`,
      bodyHtml: `<p>${adminNote || "An administrator has reviewed your claim."}</p>`,
    });
  }

  res.status(200).json({ success: true, claim });
});

// @desc Rate the finder after a successful return
// @route PUT /api/claims/:id/rate
export const rateClaim = asyncHandler(async (req, res) => {
  const { score, comment } = req.body;
  const claim = await Claim.findById(req.params.id);
  if (!claim) {
    res.status(404);
    throw new Error("Claim not found.");
  }
  if (String(claim.claimant) !== String(req.user._id)) {
    res.status(403);
    throw new Error("Only the claimant can rate this exchange.");
  }
  if (claim.status !== "returned") {
    res.status(400);
    throw new Error("You can only rate after the item has been returned.");
  }
  if (claim.rating?.score) {
    res.status(400);
    throw new Error("You have already rated this exchange.");
  }

  const ItemModel = claim.itemModel === "LostItem" ? LostItem : FoundItem;
  const item = await ItemModel.findById(claim.item);

  claim.rating = { score, comment };
  await claim.save();

  if (item?.reportedBy) {
    await Rating.create({ claim: claim._id, fromUser: req.user._id, toUser: item.reportedBy, score, comment });
    // Small reputation nudge scaled by how good the rating was (1-5 stars -> -2..+2)
    await User.findByIdAndUpdate(item.reportedBy, { $inc: { reputationPoints: score - 3 } });
  }

  res.status(200).json({ success: true, claim });
});
