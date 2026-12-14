import shopify from "../shopify.js";

/**
 * GraphQL client for a shop, backed by Shopify's official Admin API client
 * (@shopify/shopify-app-express) — same client delta-inventory uses. Gives us
 * the SDK's rate-limit handling, retries and version negotiation for free.
 *
 * API version comes from `apiVersion` in web/shopify.js (single source of truth).
 *
 * Adapter note: the SDK's request signature is request(query, { variables }).
 * We expose the existing request(query, variables) shape so all callers stay
 * unchanged; the returned object is the SDK body ({ data, errors, extensions }).
 */
export const shopifyClient = (shop, accessToken) => {
  const client = new shopify.api.clients.Graphql({
    session: { shop, accessToken },
  });
  return {
    request: (query, variables = {}) => client.request(query, { variables }),
  };
};
