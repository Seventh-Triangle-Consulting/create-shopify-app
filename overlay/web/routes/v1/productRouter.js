import { Router } from "express";
import {
  validateParams,
  validateQuery,
  validateRequest,
} from "../../middlewares/validations.js";
import { getProducts, updateProduct } from "../../controllers/productController.js";
import {
  getProductsQuery,
  productIdParams,
  updateProductBody,
} from "../../utils/validationSchemas/productSchema.js";

const router = Router();

router.get("/", validateQuery(getProductsQuery), getProducts);
router.patch(
  "/:id",
  validateParams(productIdParams),
  validateRequest(updateProductBody),
  updateProduct,
);

export default router;
