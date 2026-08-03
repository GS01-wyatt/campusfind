import express from "express";
import {
  submitClaim,
  myClaims,
  getClaim,
  listClaims,
  reviewClaim,
  rateClaim,
} from "../controllers/claimController.js";
import { protect } from "../middleware/auth.js";
import { authorize } from "../middleware/roleCheck.js";
import { upload } from "../middleware/upload.js";
import { runValidation } from "../middleware/validate.js";
import { reviewClaimRules, rateClaimRules } from "../validators/claimValidators.js";

const router = express.Router();

/**
 * @openapi
 * tags:
 *   - name: Claims
 * /claims/mine:
 *   get:
 *     tags: [Claims]
 *     summary: List the current user's own claims
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: The caller's claims. }
 * /claims:
 *   get:
 *     tags: [Claims]
 *     summary: (Admin) list all claims, optionally filtered by status
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: status
 *         schema: { type: string }
 *     responses:
 *       200: { description: All claims. }
 *       403: { description: Admins only. }
 * /claims/{type}/{itemId}:
 *   post:
 *     tags: [Claims]
 *     summary: Submit a claim on an item (dynamic verification answers + optional ID photo)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: type
 *         required: true
 *         schema: { type: string, enum: [lost, found] }
 *       - in: path
 *         name: itemId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       201: { description: Claim submitted; item marked "claimed" pending review. }
 *       400: { description: Item not available for claims. }
 * /claims/{id}:
 *   get:
 *     tags: [Claims]
 *     summary: Get a single claim's detail
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Claim detail. }
 *       404: { description: Claim not found. }
 * /claims/{id}/review:
 *   put:
 *     tags: [Claims]
 *     summary: (Admin) approve, reject, request more proof, or mark a claim returned
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [status]
 *             properties:
 *               status: { type: string, enum: [pending, under_review, approved, rejected, returned, more_proof_requested] }
 *               adminNote: { type: string }
 *     responses:
 *       200: { description: Claim updated. }
 *       403: { description: Admins only. }
 * /claims/{id}/rate:
 *   put:
 *     tags: [Claims]
 *     summary: Rate the finder after a successful return (1-5 stars)
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [score]
 *             properties:
 *               score: { type: integer, minimum: 1, maximum: 5 }
 *               comment: { type: string }
 *     responses:
 *       200: { description: Rating recorded. }
 *       400: { description: Item not yet returned, or already rated. }
 */
router.get("/mine", protect, myClaims);
router.get("/", protect, authorize("admin"), listClaims);
router.post("/:type/:itemId", protect, upload.single("studentIdImage"), submitClaim);
router.get("/:id", protect, getClaim);
router.put("/:id/review", protect, authorize("admin"), runValidation(reviewClaimRules), reviewClaim);
router.put("/:id/rate", protect, runValidation(rateClaimRules), rateClaim);

export default router;
