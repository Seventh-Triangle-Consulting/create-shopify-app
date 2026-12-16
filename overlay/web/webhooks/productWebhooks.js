import { DeliveryMethod } from "@shopify/shopify-api";

/**
 * Product webhooks. Same shape as privacy.js; both are passed to
 * shopify.processWebhooks() in web/index.js, which verifies the HMAC first.
 *
 * The Shopify library subscribes every handler here after the app is installed,
 * so reinstall the app after adding a topic.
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
};
