import shopify from "../shopify.js";
import { shopifyClient } from "./shopifyClient.js";

/**
 * Shopify auth — resolve an authenticated Admin GraphQL client for a shop.
 *
 * For services/workers that run outside an embedded admin request (no
 * `res.locals.shopify.session`). Loads the shop's offline session and refreshes
 * the access token first if it expires within 5 minutes, so the token is valid.
 */
export const getClientForShop = async (shop) => {
  const session = await shopify.ensureValidOfflineSession(shop);
  if (!session?.accessToken) {
    throw new Error(`Access token not found for shop: ${shop}`);
  }
  return shopifyClient(session.shop, session.accessToken);
};

// Inside an admin request (behind validateAuthenticatedSession) the session is
// already on res.locals.shopify.session and already refreshed.
export const getClientForSession = (session) =>
  shopifyClient(session.shop, session.accessToken);
