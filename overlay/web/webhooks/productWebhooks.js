import { DeliveryMethod } from "@shopify/shopify-api";

/**
 * Product webhooks. Same shape as privacy.js; both are passed to
 * shopify.processWebhooks() in web/index.js, which verifies the HMAC first.
 *
 * A new topic needs a handler here AND an entry in shopify.app.toml
 * ([[webhooks.subscriptions]]).
 *
 * @type {{[key: string]: import("@shopify/shopify-api").WebhookHandler}}
 */
export default {
  PRODUCTS_CREATE: {
    deliveryMethod: DeliveryMethod.Http,
    callbackUrl: "/api/webhooks",
    callback: async (topic, shop, body, webhookId) => {
      const product = JSON.parse(body);
      console.log(`[webhook] ${topic} received`, { shop, webhookId, product: product.title });

      // Process it here
    },
  },

  PRODUCTS_UPDATE: {
    deliveryMethod: DeliveryMethod.Http,
    callbackUrl: "/api/webhooks",
    callback: async (topic, shop, body, webhookId) => {
      const product = JSON.parse(body);
      console.log(`[webhook] ${topic} received`, { shop, webhookId, product: product.title });

      // Process it here
    },
  },
};
