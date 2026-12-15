import express from "express";
import { verifyProxy } from "../middlewares/verifyProxy.js";
import { testProxy } from "../controllers/proxyController.js";

// Storefront requests via Shopify's app proxy ([app_proxy] in shopify.app.toml):
//   https://{shop}/apps/{subpath}/test  ->  /api/proxy/test
// There is no admin session here (no res.locals.shopify); verifyProxy checks the signature.
const router = express.Router();

router.use(verifyProxy);
router.use(express.json());

router.get("/test", testProxy);

export default router;
