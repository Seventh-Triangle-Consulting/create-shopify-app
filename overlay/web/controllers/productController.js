import AppSuccess from "../middlewares/appSuccess.js";
import { getClientForSession } from "../clients/shopifyAuth.js";
import { catchAsync } from "../utils/helpers.js";
import {
  createProductService,
  getProductsService,
  updateProductService,
} from "../services/productService.js";

export const getProducts = catchAsync(async (req, res) => {
  const { limit = 10, after, before } = req.query;
  // The session is set by validateAuthenticatedSession (web/index.js). The client is
  // created here because the service layer should not be aware of req/res objects,
  // it should only handle business logic.
  const client = getClientForSession(res.locals.shopify.session);
  const { products, pageInfo } = await getProductsService(client, {
    limit: Number(limit),
    after,
    before,
  });

  return new AppSuccess(res, {
    message: "Products fetched",
    data: { products, pageInfo },
  });
});

export const createProduct = catchAsync(async (req, res) => {
  const client = getClientForSession(res.locals.shopify.session);
  const product = await createProductService(client, req.body);

  return new AppSuccess(res, {
    statusCode: 201,
    message: "Product created",
    data: { product },
  });
});

export const updateProduct = catchAsync(async (req, res) => {
  const client = getClientForSession(res.locals.shopify.session);
  const product = await updateProductService(client, req.params.id, req.body);

  return new AppSuccess(res, {
    message: "Product updated",
    data: { product },
  });
});
