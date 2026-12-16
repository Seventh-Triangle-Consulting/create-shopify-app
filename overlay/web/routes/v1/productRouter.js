import { Router } from "express";
import {
  validateParams,
  validateQuery,
  validateRequest,
} from "../../middlewares/validations.js";
import {
  createProduct,
  getProducts,
  updateProduct,
} from "../../controllers/productController.js";
import {
  createProductBody,
  getProductsQuery,
  productIdParams,
  updateProductBody,
} from "../../utils/validationSchemas/productSchema.js";

const router = Router();

router
  .route("/")
  .get(validateQuery(getProductsQuery), getProducts)
  .post(validateRequest(createProductBody), createProduct);

router
  .route("/:id")
  .patch(
    validateParams(productIdParams),
    validateRequest(updateProductBody),
    updateProduct,
  );

export default router;
