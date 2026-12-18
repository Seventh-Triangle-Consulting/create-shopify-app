import express from "express";
import metafieldRouter from "./metafieldRouter.js";
import productRouter from "./productRouter.js";

// Mounted at /api/v1
const router = express.Router();
router.use("/products", productRouter);
router.use("/metafields", metafieldRouter);

export default router;
