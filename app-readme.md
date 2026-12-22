<!-- Added by create-shopify-app. Shopify's original README is below the line further down. -->

# Our app setup

This app was created with our create-shopify-app scaffold: Shopify's Node template plus our backend code. This first part describes what we added. Shopify's original README follows below the line and describes the plain template; where the two differ, follow this part. For example, we use only the GraphQL Admin API (no REST), the session database is `web/database.sqlite`, and the app needs Node.js 22 or newer.

## What you get

Most of what we add to the template is in `web/`. The app proxy settings and the `write_app_proxy` scope are in `shopify.app.toml`.

| Path in `web/` | Purpose |
|---|---|
| `shopify.js` | Shopify setup: API version, sessions, expiring tokens |
| `routes/` → `controllers/` → `services/` | API code, with product and metafield examples |
| `clients/` | Admin GraphQL client for a session or a shop |
| `middlewares/` | Success and error responses, Joi validation, proxy signature check, JSON parser for other services' webhooks |
| `webhooks/` | Webhook handlers |
| `utils/` | GraphQL queries and mutations, metafield and metaobject names (`constants/`), helpers, Joi schemas |
| `config/database.js` | MongoDB connection (not used until you call it) |

`AGENTS.md` tells AI coding tools how the app is built and the rules to follow; `CLAUDE.md` loads it for Claude Code. Fill in its `[APP]` sections for this app. Its `[ORG]` sections are the same in every app: change those in the create-shopify-app repo.

### Example endpoints

| Request | Where it is called from |
|---|---|
| `GET /api/v1/products?limit=5` | The embedded app, which needs an admin session |
| `POST /api/v1/products` with `title`, `options` and `variants` | The embedded app, which needs an admin session |
| `PATCH /api/v1/products/:id` with `title` and/or `status` | The embedded app, which needs an admin session |
| `POST /api/v1/metafields` with `ownerType`, `ownerId`, `namespace`, `key`, `value` and optional `type` | The embedded app, which needs an admin session |
| `GET /apps/{subpath}/v1/test` on the storefront | The theme, through the app proxy |
| `GET /api/healthcheck` | Your hosting platform, to check that the server is running |

`{subpath}` is the `subpath` in the `[app_proxy]` section of `shopify.app.toml`.

To get more products, send a cursor from the last response: `after={pageInfo.endCursor}` for the next page or `before={pageInfo.startCursor}` for the previous one.

## Common tasks

Paths are in `web/`.

### Add an API route

1. Add the GraphQL query to `utils/queries/` or the mutation to `utils/mutations/`, in a file per resource such as `productQueries.js`.
2. Add a service that takes `client` and calls `shopifyRequest(client, QUERY, variables)`. The controller creates the client with `getClientForSession(res.locals.shopify.session)`.
3. Add a controller wrapped in `catchAsync` that returns `new AppSuccess(res, { data })`.
4. Add a router in `routes/v1/` and mount it in `routes/v1/v1IndexRouter.js`.

For a breaking change to an existing route, add it to a new `routes/v2/` folder and mount that in `routes/indexRouter.js`. Keep `v1` working until nothing calls it.

To return an error, use `throw new AppError("Message", 404)`. For mutations, also call `throwOnUserErrors`, because Shopify returns invalid input errors in a successful response.

### Run the tests

```sh
cd web
npm test
```

Add tests to `web/__tests__/` as `*.test.js`, in a folder that matches the file you are testing (`services/`, `controllers/`, `clients/`, `utils/`). `productService.test.js` shows how to test a service without a real store, and `productController.test.js` shows how to mock imported files with `jest.unstable_mockModule`.

### Add a webhook

1. Add a handler to `webhooks/productWebhooks.js`.
2. Reinstall the app. The Shopify library subscribes every handler after an install.

The `[[webhooks.subscriptions]]` block in `shopify.app.toml` is commented out on purpose. With both active, each webhook could arrive twice.

Make handlers safe to run twice, because the same event can be delivered more than once.

Order and customer topics contain protected customer data. Request access in the Dev Dashboard first (**Apps → your app → Settings → Access requests**), or Shopify will refuse the subscription.

### Add a proxy route

Add it to `routes/v1/v1ProxyRouter.js`. The Shopify signature is already checked there. Proxy requests have no admin session, so use `getClientForShop(req.query.shop)` to call the Admin API and `req.query.logged_in_customer_id` to identify the customer.

### Call Shopify from a worker or script

Use `getClientForShop(shop)` anywhere there is no admin session, such as webhooks, proxy routes and workers. It checks the access token before every request and refreshes it when needed, so one client works however long the job runs. Don't read tokens from the database yourself, because they expire after an hour.

### Add environment variables

Copy `web/.env.example` to `web/.env` and add your values. `shopify.js` loads it. Values already set by the Shopify CLI or your hosting platform are kept, so during `npm run dev` you don't need to fill in the Shopify ones.

### Use MongoDB

It isn't connected by default. Set `MONGO_URI` in `web/.env` and call `connectDB()` in `web/index.js`.

## Before you deploy

- Change `node:18-alpine` to `node:22-alpine` in the `Dockerfile`.
- Replace `https://example.com` in `shopify.app.toml` with your app's real URL.
- For an App Store app, subscribe to the privacy topics (`compliance_topics`) in `shopify.app.toml`.
