import { getClientForShop } from "../clients/shopifyAuth.js";
import { GET_WEBHOOK_SUBSCRIPTIONS } from "./queries/webhookQueries.js";

/**
 * Boot-time diagnostic: query Shopify for the registered webhook subscriptions
 * and log whether orders/paid (W1) is wired. Never throws — purely informational
 * (a missing token/subscription just logs; `shopify app deploy` registers them).
 */
export const logWebhookSubscriptions = async (shop = process.env.SHOP) => {
  try {
    if (!shop) {
      console.log("[webhooks] SHOP env not set — skipping subscription check");
      return;
    }
    // Same store-token client as every other flow; throws if the app isn't installed
    // yet (no access token) — caught below so boot never fails on a diagnostic.
    const client = await getClientForShop(shop);
    const resp = await client.request(GET_WEBHOOK_SUBSCRIPTIONS, { first: 100 });
    const subs = (resp?.data?.webhookSubscriptions?.edges || []).map((e) => ({
      topic: e.node.topic,
      endpoint: e.node.endpoint?.callbackUrl || e.node.endpoint?.__typename || "?",
    }));

    console.log(`[webhooks] ${shop} has ${subs.length} subscription(s):`);
    subs.forEach((s) => console.log(`   - ${s.topic} → ${s.endpoint}`));


  } catch (error) {
    console.log(`[webhooks] subscription check failed: ${error.message}`);
  }
};
