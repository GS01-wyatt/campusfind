import { body } from "express-validator";
import { CATEGORIES } from "../models/LostItem.js";

export const createLostItemRules = [
  body("title").trim().isLength({ min: 3, max: 120 }).withMessage("Title must be 3-120 characters."),
  body("description").trim().isLength({ min: 10, max: 2000 }).withMessage("Description must be at least 10 characters."),
  body("category").isIn(CATEGORIES).withMessage("Invalid category."),
  body("dateLost").isISO8601().withMessage("Date lost must be a valid date."),
  body("lastSeenLocation").trim().notEmpty().withMessage("Last seen location is required."),
  body("contactEmail").isEmail().withMessage("Enter a valid contact email."),
  body("contactNumber").trim().isLength({ min: 7, max: 20 }).withMessage("Enter a valid contact number."),
  body("reward").optional().isFloat({ min: 0 }).withMessage("Reward must be a positive number."),
];

export const createFoundItemRules = [
  body("title").trim().isLength({ min: 3, max: 120 }).withMessage("Title must be 3-120 characters."),
  body("description").trim().isLength({ min: 10, max: 2000 }).withMessage("Description must be at least 10 characters."),
  body("category").isIn(CATEGORIES).withMessage("Invalid category."),
  body("dateFound").isISO8601().withMessage("Date found must be a valid date."),
  body("foundLocation").trim().notEmpty().withMessage("Found location is required."),
  body("contactEmail").isEmail().withMessage("Enter a valid contact email."),
  body("contactNumber").trim().isLength({ min: 7, max: 20 }).withMessage("Enter a valid contact number."),
];

// Same fields are optional on update (partial edits allowed)
export const updateItemRules = [
  body("title").optional().trim().isLength({ min: 3, max: 120 }),
  body("description").optional().trim().isLength({ min: 10, max: 2000 }),
  body("category").optional().isIn(CATEGORIES).withMessage("Invalid category."),
  body("contactEmail").optional().isEmail().withMessage("Enter a valid contact email."),
];

export const statusUpdateRules = [
  body("status").isIn(["open", "matched", "claimed", "returned", "closed"]).withMessage("Invalid status."),
];
