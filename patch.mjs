import fs from "node:fs";
import path from "node:path";

// Insert `text` right after/before an anchor line; fail loudly if the anchor is gone.
function insert(src, anchor, text, where) {
  if (!src.includes(anchor)) {
    throw new Error(
      `Anchor not found in web/index.js:\n  ${anchor}\nShopify's template changed - update patch.mjs.`,
    );
  }
  return src.replace(
    anchor,
    where === "after" ? `${anchor}\n${text}` : `${text}\n${anchor}`,
  );
}

// Replace an exact piece of text; fail loudly if it is gone.
function replace(src, from, to) {
  if (!src.includes(from)) {
    throw new Error(
      `Text to replace not found in web/index.js:\n  ${from}\nShopify's template changed - update patch.mjs.`,
    );
  }
  return src.replace(from, to);
}

export function patchIndex(appDir) {
  const file = path.join(appDir, "web", "index.js");
  let src = fs.readFileSync(file, "utf8");
  if (src.includes("./middlewares/globalErrorHandler.js")) return; // already patched

  src = insert(
    src,
    `import PrivacyWebhookHandlers from "./privacy.js";`,
    `import globalErrorHandler from "./middlewares/globalErrorHandler.js";\nimport indexRouter from "./routes/indexRouter.js";\nimport proxyRouter from "./routes/proxyRouter.js";\nimport ProductWebhookHandlers from "./webhooks/productWebhooks.js";\nimport { connectDB } from "./config/database.js";\n`,
    "after",
  );

  // Outside /api and before all auth, so hosting platforms can call it.
  src = insert(
    src,
    `const app = express();`,
    `
    app.get("/healthcheck", async (req, res) => {
      console.log(
        "================================================================",
      );
      console.log("health check triggered");
      console.log(
        "================================================================",
      );
      res.status(200).send("HealthCheck - OK!!!");
    });`,
    "after",
  );

  src = replace(
    src,
    `webhookHandlers: PrivacyWebhookHandlers`,
    `webhookHandlers: { ...PrivacyWebhookHandlers, ...ProductWebhookHandlers }`,
  );

  // Express 5 rejects bare "*" in paths; app.use already matches everything under its path.
  src = replace(
    src,
    `app.use("/api/*", shopify.validateAuthenticatedSession());`,
    `app.use("/api", shopify.validateAuthenticatedSession());`,
  );
  // Storefront proxy requests have no admin session, so mount before the session check.
  src = insert(
    src,
    `app.use("/api", shopify.validateAuthenticatedSession());`,
    `app.use("/api/proxy", proxyRouter);\n`,
    "before",
  );
  src = replace(
    src,
    `app.use("/*", shopify.ensureInstalledOnShop(),`,
    `app.use(shopify.ensureInstalledOnShop(),`,
  );

  src = insert(
    src,
    `app.use(express.json());`,
    `app.use("/api/index", indexRouter);`,
    "after",
  );

  src = insert(
    src,
    `app.listen(PORT);`,
    `// Org: central error handler for /api routes\napp.use("/api", globalErrorHandler);\n`,
    "before",
  );

  fs.writeFileSync(file, src);
}

// Add webhook subscriptions, the app proxy and the scopes they need.
export function patchToml(appDir) {
  const file = path.join(appDir, "shopify.app.toml");
  let src = fs.readFileSync(file, "utf8");
  if (src.includes("products/create")) return; // already patched

  const scopes = /^scopes = "([^"]*)"/m;
  if (!scopes.test(src)) {
    throw new Error("No scopes line in shopify.app.toml - update patch.mjs.");
  }
  src = src.replace(scopes, (_line, list) => {
    const all = list.split(",").map((s) => s.trim()).filter(Boolean);
    return `scopes = "${[...new Set([...all, "write_app_proxy"])].join(",")}"`;
  });

  if (!/^\[webhooks\]/m.test(src)) {
    src = `${src.trimEnd()}\n\n[webhooks]\napi_version = "2026-10"\n`;
  }

  src = `${src.trimEnd()}

# Handlers: web/webhooks/productWebhooks.js (app/uninstalled is handled by the Shopify library)
[[webhooks.subscriptions]]
topics = ["app/uninstalled", "products/create", "products/update"]
uri = "/api/webhooks"
`;

  // Subpath comes from the app name so two apps on one store don't clash (max 30 chars).
  const subpath = path.basename(appDir).toLowerCase().replace(/[^a-z0-9_-]/g, "-").slice(0, 30);
  if (!/^\[app_proxy\]/m.test(src)) {
    src += `
# Storefront: https://{shop}/apps/${subpath}/test -> web/routes/proxyRouter.js
[app_proxy]
url = "/api/proxy"
prefix = "apps"
subpath = "${subpath}"
`;
  }

  fs.writeFileSync(file, src);
}
