import { ApiVersion } from "@shopify/shopify-api";
import { shopifyApp } from "@shopify/shopify-app-express";
import { SQLiteSessionStorage } from "@shopify/shopify-app-session-storage-sqlite";
import { fileURLToPath } from "node:url";
import path from "node:path";
import * as dotenv from "dotenv";
dotenv.config({ quiet: true });
// Org: replaces the template's shopify.js (copied over it by create-shopify-app).
// Requires @shopify/shopify-app-express 8+ / @shopify/shopify-api 15+ (see org.config.json).

// Anchored to web/ (not process.cwd()) so workers/scripts started from any folder
// use the same session DB as the server.
const DB_PATH = path.join(path.dirname(fileURLToPath(import.meta.url)), "database.sqlite");

const shopify = shopifyApp({
  api: {
    apiVersion: ApiVersion.October26,
    future: {
      customerAddressDefaultFix: true,
      unstable_managedPricingSupport: true,
    },
    billing: undefined,
  },
  future: {
    // Shopify no longer accepts non-expiring offline tokens for new apps.
    // Gets a 1h access token + refresh token and renews it automatically.
    expiringOfflineAccessTokens: true,
  },
  auth: {
    path: "/api/auth",
    callbackPath: "/api/auth/callback",
  },
  webhooks: {
    path: "/api/webhooks",
  },
  sessionStorage: new SQLiteSessionStorage(DB_PATH),
});

export default shopify;
