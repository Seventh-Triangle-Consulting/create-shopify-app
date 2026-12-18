import { Router } from "express";
import { validateRequest } from "../../middlewares/validations.js";
import { setMetafield } from "../../controllers/metafieldController.js";
import { setMetafieldBody } from "../../utils/validationSchemas/metafieldSchema.js";

const router = Router();

router.route("/").post(validateRequest(setMetafieldBody), setMetafield);

export default router;
