import express from "express";
import v1Router from "./v1/v1IndexRouter.js";

// Mounted at /api. For a breaking change, add routes/v2/ and mount it here; keep v1
// working until nothing calls it. Controllers and services can be shared by versions.
const router = express.Router();
router.use("/v1", v1Router);

export default router;
