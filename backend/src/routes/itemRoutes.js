import express from "express";
import {
  listItems,
  getItem,
  createItem,
  updateItem,
  deleteItem,
  updateStatus,
  getItemMatches,
  searchSuggestions,
  toggleBookmark,
} from "../controllers/itemController.js";
import { protect, optionalAuth } from "../middleware/auth.js";
import { upload } from "../middleware/upload.js";
import { runValidation } from "../middleware/validate.js";
import {
  createLostItemRules,
  createFoundItemRules,
  updateItemRules,
  statusUpdateRules,
} from "../validators/itemValidators.js";

const router = express.Router();

// Type param is validated inline in the controller (must be "lost" or "found")
router.param("type", (req, res, next, type) => {
  if (!["lost", "found"].includes(type)) {
    res.status(400);
    return next(new Error("Item type must be 'lost' or 'found'."));
  }
  next();
});

// Lost and found items have slightly different required fields (dateLost vs
// dateFound, lastSeenLocation vs foundLocation), so the rule set is picked
// dynamically off the :type param rather than statically per-route.
const validateCreateBody = (req, res, next) =>
  runValidation(req.params.type === "found" ? createFoundItemRules : createLostItemRules)(req, res, next);

/**
 * @openapi
 * tags:
 *   - name: Items
 * /items/{type}:
 *   get:
 *     tags: [Items]
 *     summary: List lost or found items (paginated, filterable, searchable)
 *     parameters:
 *       - in: path
 *         name: type
 *         required: true
 *         schema: { type: string, enum: [lost, found] }
 *       - in: query
 *         name: q
 *         schema: { type: string }
 *         description: Full-text search across title/description/brand/keywords
 *       - in: query
 *         name: category
 *         schema: { type: string }
 *       - in: query
 *         name: building
 *         schema: { type: string }
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [open, matched, claimed, returned, closed] }
 *       - in: query
 *         name: sort
 *         schema: { type: string, enum: [newest, oldest, most_viewed] }
 *       - in: query
 *         name: dateFrom
 *         schema: { type: string, format: date }
 *       - in: query
 *         name: dateTo
 *         schema: { type: string, format: date }
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 12 }
 *     responses:
 *       200: { description: Paginated list of items. }
 *   post:
 *     tags: [Items]
 *     summary: Report a new lost or found item (multipart/form-data with up to 6 images)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: type
 *         required: true
 *         schema: { type: string, enum: [lost, found] }
 *     responses:
 *       201: { description: Item created (or flagged for review if it looks like spam). }
 *       400: { description: Validation error. }
 *       401: { description: Not authenticated. }
 * /items/{type}/{id}:
 *   get:
 *     tags: [Items]
 *     summary: Get a single item by id
 *     parameters:
 *       - in: path
 *         name: type
 *         required: true
 *         schema: { type: string, enum: [lost, found] }
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Item detail. }
 *       404: { description: Item not found. }
 * /items/{type}/{id}/matches:
 *   get:
 *     tags: [Items]
 *     summary: Get AI-matched candidates from the opposite collection (text + image similarity)
 *     parameters:
 *       - in: path
 *         name: type
 *         required: true
 *         schema: { type: string, enum: [lost, found] }
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Ranked list of candidate matches with similarity scores. }
 * /items/{type}/{id}/bookmark:
 *   post:
 *     tags: [Items]
 *     summary: Toggle a bookmark on this item for the current user
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: New bookmark state. }
 */
router.get("/suggestions", searchSuggestions);

router.get("/:type", optionalAuth, listItems);
router.post("/:type", protect, upload.array("images", 6), validateCreateBody, createItem);
router.get("/:type/:id", optionalAuth, getItem);
router.put("/:type/:id", protect, upload.array("images", 6), runValidation(updateItemRules), updateItem);
router.delete("/:type/:id", protect, deleteItem);
router.put("/:type/:id/status", protect, runValidation(statusUpdateRules), updateStatus);
router.get("/:type/:id/matches", getItemMatches);
router.post("/:type/:id/bookmark", protect, toggleBookmark);

export default router;
