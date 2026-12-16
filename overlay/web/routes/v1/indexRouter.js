import express from "express";
import productRouter from "./productRouter.js";

// Mounted at /api/v1
const router = express.Router();
router.use("/products", productRouter);

export default router;
