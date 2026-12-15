import { DeliveryMethod } from "@shopify/shopify-api";

/**
 * Order webhooks. Same shape as privacy.js; both are passed to
 * shopify.processWebhooks() in web/index.js, which verifies the HMAC first.
 *
 * A new topic needs a handler here AND an entry in shopify.app.toml
 * ([[webhooks.subscriptions]]), which is what subscribes to it.
 *
 * @type {{[key: string]: import("@shopify/shopify-api").WebhookHandler}}
 */
export default {
  ORDERS_PAID: {
    deliveryMethod: DeliveryMethod.Http,
    callbackUrl: "/api/webhooks",
    callback: async (topic, shop, body, webhookId) => {
      const order = JSON.parse(body);
      console.log(`[webhook] ${topic} received`, { shop, webhookId, order: order.name });

      // Process it here
    },
  },

  ORDERS_CANCELLED: {
    deliveryMethod: DeliveryMethod.Http,
    callbackUrl: "/api/webhooks",
    callback: async (topic, shop, body, webhookId) => {
      const order = JSON.parse(body);
      console.log(`[webhook] ${topic} received`, { shop, webhookId, order: order.name });

      // Process it here
    },
  },
};
