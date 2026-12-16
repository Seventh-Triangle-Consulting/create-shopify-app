import shopify from "../shopify.js";
import { shopifyClient } from "./shopifyClient.js";

// Session checks in progress, so parallel requests for a shop share one refresh.
// Works within one Node process only, not across several servers or workers.
const pendingSessions = new Map();

const loadValidSession = async (shop) => {
  const session = await shopify.ensureValidOfflineSession(shop);
  if (!session?.accessToken) {
    throw new Error(`Access token not found for shop: ${shop}`);
  }
  return session;
};

const getValidSession = (shop) => {
  if (!pendingSessions.has(shop)) {
    pendingSessions.set(
      shop,
      loadValidSession(shop).finally(() => pendingSessions.delete(shop))
    );
  }
  return pendingSessions.get(shop);
};

/**
 * Admin GraphQL client for a shop, for code that runs outside an admin request
 * (no `res.locals.shopify.session`), such as webhooks and proxy routes.
 *
 * Checks the token once, here, and refreshes it if it expires within 5 minutes.
 * Use it for short work: the client may stop working after 5 minutes.
 */
export const getClientForShop = async (shop) => {
  const session = await getValidSession(shop);
  return shopifyClient(session.shop, session.accessToken);
};

/**
 * Same as getClientForShop, but checks the token before every request, so one
 * client keeps working however long the job runs. Use it for background jobs and
 * workers. Costs one session read from the database per request.
 */
export const getAutoRefreshClientForShop = async (shop) => {
  await getValidSession(shop); // fail straight away if the app isn't installed

  return {
    request: async (query, variables = {}) => {
      const session = await getValidSession(shop);
      return shopifyClient(session.shop, session.accessToken).request(query, variables);
    },
  };
};

// Inside an admin request (behind validateAuthenticatedSession) the session is
// already on res.locals.shopify.session and already refreshed.
export const getClientForSession = (session) =>
  shopifyClient(session.shop, session.accessToken);
