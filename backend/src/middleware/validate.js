import { validationResult } from "express-validator";

/**
 * Runs after an array of express-validator check chains on a route. Collects
 * every failing rule into one readable message and returns 400 if any failed;
 * otherwise passes control to the controller.
 */
export const validateRequest = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400);
    const message = errors
      .array()
      .map((e) => `${e.path}: ${e.msg}`)
      .join("; ");
    return next(new Error(message));
  }
  next();
};

/**
 * Runs an express-validator rule chain that isn't attached statically to a
 * route (e.g. picked dynamically based on `req.params.type` for lost vs
 * found items) and forwards to validateRequest's error formatting.
 */
export const runValidation = (rules) => async (req, res, next) => {
  await Promise.all(rules.map((rule) => rule.run(req)));
  validateRequest(req, res, next);
};
