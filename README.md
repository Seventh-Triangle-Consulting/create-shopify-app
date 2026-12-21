# create-shopify-app

Creates a Shopify app from Shopify's official Node template, with our backend structure already set up: error handling, validation, an example product API, webhooks, an app proxy route and expiring access tokens.

## Requirements

- Node.js 22 or newer
- A Shopify account that can create apps, and a development store

## Create an app

```sh
npx github:javed-STCI290/create-shopify-app
```

The Shopify CLI asks for the organization and app name. To skip the name question, add the name to the end of the command: it is checked before anything is created (no "shopify" in it, because Shopify doesn't allow it). If the Shopify CLI fails, for example because Shopify refuses the name, the folder it started is removed. Then start the app:

```sh
cd my-app
npm run dev
```

Open the preview link from the terminal and install the app on your development store.

Use a short app name made of letters, numbers and hyphens. It also becomes the app's proxy path, which is cut off at 30 characters.

## What you get

Most of what we add to the template is in `web/`. The app proxy settings and the `write_app_proxy` scope are in `shopify.app.toml`.

| Path | Purpose |
|---|---|
| `shopify.js` | Shopify setup: API version, sessions, expiring tokens |
| `routes/` → `controllers/` → `services/` | API code, with product and metafield examples |
| `clients/` | Admin GraphQL client for a session or a shop |
| `middlewares/` | Success and error responses, Joi validation, proxy signature check, JSON parser for other services' webhooks |
| `webhooks/` | Webhook handlers |
| `utils/` | GraphQL queries and mutations, metafield and metaobject names (`constants/`), helpers, Joi schemas |
| `config/database.js` | MongoDB connection (not used until you call it) |

At the app root, `CLAUDE.md` tells AI coding tools how the app is built and the rules to follow. `AGENTS.md` points other tools (Codex, Cursor) to it. Fill in the `[APP]` sections for your app; change `[ORG]` sections in this repo's `overlay/CLAUDE.md`, so every app gets the change.

### Example endpoints

| Request | Where it is called from |
|---|---|
| `GET /api/v1/products?limit=5` | The embedded app, which needs an admin session |
| `POST /api/v1/products` with `title`, `options` and `variants` | The embedded app, which needs an admin session |
| `PATCH /api/v1/products/:id` with `title` and/or `status` | The embedded app, which needs an admin session |
| `POST /api/v1/metafields` with `ownerType`, `ownerId`, `namespace`, `key`, `value` and optional `type` | The embedded app, which needs an admin session |
| `GET /apps/{subpath}/v1/test` on the storefront | The theme, through the app proxy |
| `GET /api/healthcheck` | Your hosting platform, to check that the server is running |

To get more products, send a cursor from the last response: `after={pageInfo.endCursor}` for the next page or `before={pageInfo.startCursor}` for the previous one.

## Common tasks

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

- Change `node:18-alpine` to `node:22-alpine` in the generated `Dockerfile`.
- Replace `https://example.com` in `shopify.app.toml` with your app's real URL.
- For an App Store app, subscribe to the privacy topics (`compliance_topics`) in `shopify.app.toml`.

## Changing this scaffold

| File | What it does |
|---|---|
| `index.mjs` | Runs the Shopify CLI, then the steps below |
| `overlay/` | Files copied over the generated app, including `CLAUDE.md` and `AGENTS.md` |
| `patch.mjs` | Edits the generated `web/index.js` and `shopify.app.toml` |
| `packages.mjs`, `org.config.json` | Packages, scripts and `package.json` fields to add |

To try local changes, run this from a folder outside the repo:

```sh
node path/to/create-shopify-app/index.mjs
```

Changes only affect newly created apps. Once pushed to `main`, they are what `npx` uses.

If you see `Anchor not found` or `Text to replace not found`, Shopify has changed its template. Update the matching text in `patch.mjs`.

