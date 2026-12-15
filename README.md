# create-shopify-app

Creates a Shopify app from Shopify's official Node template, with our backend structure already set up: error handling, validation, an example product API, webhooks, an app proxy route and expiring access tokens.

## Requirements

- Node.js 22 or newer
- A Shopify account that can create apps, and a development store

## Create an app

```sh
npx github:javed-STCI290/create-shopify-app my-app
cd my-app
npm run dev
```

Open the preview link from the terminal and install the app on your development store.

Use a short app name made of letters, numbers and hyphens. It also becomes the app's proxy path, which is cut off at 30 characters.

## What you get

Everything we add to the template is in `web/`:

| Path | Purpose |
|---|---|
| `shopify.js` | Shopify setup: API version, sessions, expiring tokens |
| `routes/` → `controllers/` → `services/` | API code, with a product example |
| `clients/` | Admin GraphQL client for a session or a shop |
| `middlewares/` | Success and error responses, Joi validation, proxy signature check |
| `webhooks/` | Webhook handlers |
| `utils/` | GraphQL queries, helpers, Joi schemas |
| `config/database.js` | MongoDB connection (not used until you call it) |

### Example endpoints

| Request | Where it is called from |
|---|---|
| `GET /api/index/products?first=5` | The embedded app, which needs an admin session |
| `GET /apps/{subpath}/test` on the storefront | The theme, through the app proxy |
| `GET /healthcheck` | Your hosting platform, to check that the server is running |

## Common tasks

### Add an API route

1. Add the GraphQL query to `utils/graphQlQueries.js`.
2. Add a service that calls `shopifyRequest(client, QUERY, variables)`.
3. Add a controller wrapped in `catchAsync` that returns `new AppSuccess(res, { data })`.
4. Add a router and mount it in `routes/indexRouter.js`.

To return an error, use `throw new AppError("Message", 404)`. For mutations, also call `throwOnUserErrors`, because Shopify returns invalid input errors in a successful response.

### Run the tests

```sh
cd web
npm test
```

Add tests to `web/__tests__/` as `*.test.js`. `productService.test.js` shows how to test a service without a real store.

### Add a webhook

1. Add a handler to `webhooks/productWebhooks.js`.
2. Add the topic to `[[webhooks.subscriptions]]` in `shopify.app.toml`.

Make handlers safe to run twice, because the same event can be delivered more than once.

Order and customer topics contain protected customer data. Request access in the Dev Dashboard first (**Apps → your app → Settings → Access requests**), or `npm run dev` will fail.

### Add a proxy route

Add it to `routes/proxyRouter.js`. The Shopify signature is already checked there. Proxy requests have no admin session, so use `getClientForShop(req.query.shop)` to call the Admin API and `req.query.logged_in_customer_id` to identify the customer.

### Call Shopify from a worker or script

Use `getClientForShop(shop)`. It refreshes the access token when needed. Don't read tokens from the database yourself, because they expire after an hour.

### Use MongoDB or a `.env` file

Neither is active by default. `.env` files are not loaded, so install `dotenv` and load it at the top of `shopify.js`. Then set `MONGO_URI` and call `connectDB()` in `web/index.js`.

## Before you deploy

- Change `node:18-alpine` to `node:22-alpine` in the generated `Dockerfile`.
- Replace `https://example.com` in `shopify.app.toml` with your app's real URL.
- For an App Store app, subscribe to the privacy topics (`compliance_topics`) in `shopify.app.toml`.

## Changing this scaffold

| File | What it does |
|---|---|
| `index.mjs` | Runs the Shopify CLI, then the steps below |
| `overlay/` | Files copied over the generated app |
| `patch.mjs` | Edits the generated `web/index.js` and `shopify.app.toml` |
| `packages.mjs`, `org.config.json` | Packages, scripts and `package.json` fields to add |

To try local changes, run this from a folder outside the repo:

```sh
node path/to/create-shopify-app/index.mjs test-app
```

Changes only affect newly created apps. Once pushed to `main`, they are what `npx` uses.

If you see `Anchor not found` or `Text to replace not found`, Shopify has changed its template. Update the matching text in `patch.mjs`.

