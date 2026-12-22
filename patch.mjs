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

  // The template's type checking flags our untyped org code, so turn it off.
  src = src.replace(/^\/\/ @ts-check\r?\n/, "");

  src = insert(
    src,
    `import PrivacyWebhookHandlers from "./privacy.js";`,
    `import globalErrorHandler from "./middlewares/globalErrorHandler.js";\nimport indexRouter from "./routes/indexRouter.js";\nimport proxyRouter from "./routes/proxyRouter.js";\nimport ProductWebhookHandlers from "./webhooks/productWebhooks.js";\nimport { connectDB } from "./config/database.js";\n`,
    "after",
  );

  // Before the /api session check, so hosting platforms can call it without logging in.
  src = insert(
    src,
    `const app = express();`,
    `
  app.get("/api/healthcheck", async (req, res) => {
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
    `app.use("/api", indexRouter);`,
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

// Add the app proxy, its scope and a commented-out webhook subscription.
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

# Not active: the Shopify library already subscribes the handlers in web/webhooks/ after
# each install. With both active, each webhook could arrive twice.
# [[webhooks.subscriptions]]
# topics = ["app/uninstalled", "products/create"]
# uri = "/api/webhooks"
`;

  // Subpath comes from the app name so two apps on one store don't clash (max 30 chars).
  const subpath = path.basename(appDir).toLowerCase().replace(/[^a-z0-9_-]/g, "-").slice(0, 30);
  if (!/^\[app_proxy\]/m.test(src)) {
    src += `
# Storefront: https://{shop}/apps/${subpath}/v1/test -> web/routes/v1/v1ProxyRouter.js
[app_proxy]
url = "/api/proxy"
prefix = "apps"
subpath = "${subpath}"
`;
  }

  fs.writeFileSync(file, src);
}

// Put our guide (app-readme.md) above Shopify's README, separated by a line.
export function patchReadme(appDir, guidePath) {
  const file = path.join(appDir, "README.md");
  const guide = fs.readFileSync(guidePath, "utf8").trimEnd();
  const shopify = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
  if (shopify.includes("Added by create-shopify-app")) return; // already added
  fs.writeFileSync(file, shopify.trim() ? `${guide}\n\n---\n\n${shopify}` : `${guide}\n`);
}
