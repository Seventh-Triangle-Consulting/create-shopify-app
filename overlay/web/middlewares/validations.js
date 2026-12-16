import AppError from "./appError.js";
import { catchAsync } from "../utils/helpers.js";

export const validateRequest = (schema) =>
  catchAsync(async (req, res, next) => {
    const { error, value } = schema.validate(req.body, { abortEarly: false });
    if (error) {
      return next(
        Object.assign(new AppError("Validation Error", 400), {
          name: "ValidationError",
          details: error.details,
        }),
      );
    }
    req.body = value; // exactly what Joi validated — works for array bodies too, not just objects
    next();
  });

// Same contract as validateRequest, for GET query strings. Values are left on
// req.query untouched (query params are strings already; Express 5 makes
// req.query read-only, so we don't reassign it).
// Don't use this on app proxy routes: Shopify adds its own params (shop, signature,
// timestamp, ...) that aren't in the schema, so every request would get a 400.
export const validateQuery = (schema) =>
  catchAsync(async (req, res, next) => {
    const { error } = schema.validate(req.query, { abortEarly: false });
    if (error) {
      return next(
        Object.assign(new AppError("Validation Error", 400), {
          name: "ValidationError",
          details: error.details,
        }),
      );
    }
    next();
  });

// Same contract again, for route parameters.
export const validateParams = (schema) =>
  catchAsync(async (req, res, next) => {
    const { error } = schema.validate(req.params, { abortEarly: false });
    if (error) {
      return next(
        Object.assign(new AppError("Validation Error", 400), {
          name: "ValidationError",
          details: error.details,
        }),
      );
    }
    next();
  });
