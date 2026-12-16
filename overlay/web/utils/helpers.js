import AppError from "../middlewares/appError.js";

// Wraps an async route handler so rejected promises go to next() -> globalErrorHandler.
export const catchAsync = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

// For Shopify mutations: throw if the payload has userErrors (e.g. productCreate.userErrors).
export const throwOnUserErrors = (label, userErrors) => {
  if (userErrors && userErrors.length > 0) {
    throw new AppError(`${label} failed`, 400, {
      errors: userErrors.map((e) => ({
        field: e.field?.join(".") ?? null,
        message: e.message,
      })),
    });
  }
};

// Run an Admin GraphQL operation and turn a top-level GraphQL failure into an
// AppError the globalErrorHandler can render, instead of a bare 500.
// `client` must be the wrapper from clients/shopifyClient.js (request(query, variables)), not Shopify's raw client.
export const shopifyRequest = async (client, query, variables = {}) => {
  try {
    return await client.request(query, variables);
  } catch (error) {
    const graphQLErrors = error?.body?.errors?.graphQLErrors;
    if (Array.isArray(graphQLErrors) && graphQLErrors.length > 0) {
      throw new AppError(graphQLErrors[0].message, 502, {
        errors: graphQLErrors.map((e) => ({ field: null, message: e.message })),
      });
    }
    throw error;
  }
};

// Turn a validated createProductBody into Shopify's ProductSetInput.
export const buildProductSetInput = ({ description, images, options, variants, ...fields }) => ({
  ...fields, // title, status, handle, tags and seo have the same names in Shopify
  descriptionHtml: description,
  files: images?.map((image) => {
    const { url, alt } = typeof image === "string" ? { url: image } : image;
    return { originalSource: url, alt, contentType: "IMAGE" };
  }),
  productOptions: options.map(({ name, values }) => ({
    name,
    values: values.map((value) => ({ name: value })),
  })),
  variants: variants.map((variant) => ({
    optionValues: Object.entries(variant.options).map(([optionName, name]) => ({
      optionName,
      name,
    })),
    price: variant.price,
    compareAtPrice: variant.compareAtPrice,
    sku: variant.sku,
    inventoryItem: {
      requiresShipping: variant.requiresShipping,
      measurement: variant.weight && { weight: variant.weight },
    },
  })),
});
