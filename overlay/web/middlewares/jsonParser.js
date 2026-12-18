import AppError from "./appError.js";

// For webhooks from other services that sign the raw body. Use it after
// express.raw() and the signature check, which needs the original bytes:
//   router.post("/", express.raw({ type: "application/json" }), verifySignature, jsonParser, handler);
// Mount such routes before validateAuthenticatedSession() in web/index.js.
export default function jsonParser(req, res, next) {
  if (!Buffer.isBuffer(req.body)) {
    return next(); // already parsed, or no body
  }

  try {
    req.body = JSON.parse(req.body.toString("utf8"));
    next();
  } catch {
    next(new AppError("Invalid JSON body", 400));
  }
}
