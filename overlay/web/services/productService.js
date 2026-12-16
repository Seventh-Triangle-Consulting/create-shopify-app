import { shopifyRequest, throwOnUserErrors } from "../utils/helpers.js";
import { GET_PRODUCTS } from "../utils/queries/productQueries.js";
import { UPDATE_PRODUCT } from "../utils/mutations/productMutations.js";

// Business logic only — no req/res or session here. The caller creates the client
// (see clients/shopifyAuth.js), so the same service works in routes, webhooks and workers.
export const getProductsService = async (client, { limit, after, before }) => {
  const page = before ? { last: limit, before } : { first: limit, after };
  const { data } = await shopifyRequest(client, GET_PRODUCTS, page);
  return {
    products: data.products.edges.map(({ node }) => node),
    pageInfo: data.products.pageInfo,
  };
};

export const updateProductService = async (client, id, changes) => {
  const { data } = await shopifyRequest(client, UPDATE_PRODUCT, {
    product: { id: `gid://shopify/Product/${id}`, ...changes },
  });
  throwOnUserErrors("productUpdate", data.productUpdate.userErrors);
  return data.productUpdate.product;
};
