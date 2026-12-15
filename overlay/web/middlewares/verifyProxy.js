import shopify from "../shopify.js";
import AppError from "./appError.js";
import { catchAsync } from "../utils/helpers.js";

// Checks Shopify's app proxy signature. Also rejects requests signed more than 90 seconds ago.
export const verifyProxy = catchAsync(async (req, _res, next) => {
  const valid = await shopify.api.utils
    .validateHmac(req.query, { signator: "appProxy" })
    .catch(() => false);

  if (!valid) {
    throw new AppError("Invalid Shopify app proxy signature", 401);
  }

  next();
});
