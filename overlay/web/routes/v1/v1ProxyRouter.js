import express from "express";
import { testProxy } from "../../controllers/proxyController.js";

// Mounted at /api/proxy/v1, after the signature check in routes/proxyRouter.js
const router = express.Router();

// Don't use validateQuery here: Shopify adds its own params (shop, signature,
// timestamp, ...) that aren't in the schema, so every request would get a 400.
// Check the params you need in the controller instead.
router.get("/test", testProxy);

export default router;
