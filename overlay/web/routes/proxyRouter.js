import express from "express";
import AppError from "../middlewares/appError.js";
import { verifyProxy } from "../middlewares/verifyProxy.js";
import v1ProxyRouter from "./v1/v1ProxyRouter.js";

// Storefront requests via Shopify's app proxy ([app_proxy] in shopify.app.toml):
//   https://{shop}/apps/{subpath}/v1/test  ->  /api/proxy/v1/test
// There is no admin session here (no res.locals.shopify); verifyProxy checks the signature.
const router = express.Router();

router.use(verifyProxy);
router.use(express.json());

router.use("/v1", v1ProxyRouter);

// Without this, an unknown proxy URL would redirect the shopper to the app's admin login.
router.use(() => {
  throw new AppError("Proxy route not found", 404);
});

export default router;
