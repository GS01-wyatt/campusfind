import { body } from "express-validator";

export const reviewClaimRules = [
  body("status")
    .isIn(["pending", "under_review", "approved", "rejected", "returned", "more_proof_requested"])
    .withMessage("Invalid claim status."),
  body("adminNote").optional().trim().isLength({ max: 1000 }),
];

export const rateClaimRules = [
  body("score").isInt({ min: 1, max: 5 }).withMessage("Rating must be between 1 and 5."),
  body("comment").optional().trim().isLength({ max: 500 }),
];
