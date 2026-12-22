# Shopify app development

This app is scaffolded from a Shopify app template. See the README for framework-specific details.

Use the [Shopify AI Toolkit](https://shopify.dev/docs/apps/build/ai-toolkit) for all Shopify API and platform work. If missing, install it in the agent host per that page (or `npx skills add Shopify/shopify-ai-toolkit --list` for skill-compatible hosts) — do not add tooling to this repo.

It was made with our create-shopify-app scaffold: Shopify's Node template plus our backend code in `web/`.

- **[ORG]** sections are the same in every app. To change one, change it in the create-shopify-app repo, so all apps stay consistent.
- **[APP]** sections describe this app only. Keep them up to date: when a change adds a decision or fixes a gotcha, update them in the same PR.

## [APP] What this app does

<!-- The app's name, then 2-3 lines: what it is for and its main features for merchants. -->

## [ORG] Stack

- Node 22+, Express 5, ES modules (`import`/`export`, `.js` extensions in import paths).
- Backend in `web/`; embedded admin UI in `web/frontend/` (React, Polaris, App Bridge) from Shopify's template.
- Shopify Admin **GraphQL** API only; don't use REST. API version is set once, in `web/shopify.js`.
- Joi for validation. MongoDB (mongoose) is optional and off until `connectDB()` is called in `web/index.js`.

## [ORG] Commands

- Run locally: `npm run dev` (from the app root)
- Deploy app config and extensions: `npm run deploy`
- Tests: `cd web && npm test` (Jest, native ESM)

<!-- [APP] Add other commands this app needs. -->

## [ORG] Structure (`web/`)

| Path | Contents |
|---|---|
| `index.js` | Express entry: middleware order, webhooks, routes |
| `shopify.js` | Shopify setup: API version, session storage, expiring tokens |
| `routes/indexRouter.js` → `routes/v1/v1IndexRouter.js` → `routes/v1/*Router.js` | Admin API routes, mounted at `/api/v1` |
| `routes/proxyRouter.js` → `routes/v1/v1ProxyRouter.js` | Storefront app proxy routes, mounted at `/api/proxy/v1` |
| `controllers/` | Read the request, create the client, call a service, send `AppSuccess` |
| `services/` | Business logic. Take `client` as the first argument; no `req`/`res` |
| `clients/shopifyAuth.js` | `getClientForSession(session)` and `getClientForShop(shop)` |
| `middlewares/` | `AppError`, `AppSuccess`, `globalErrorHandler`, Joi validators, `verifyProxy`, `jsonParser` |
| `utils/queries/`, `utils/mutations/` | GraphQL documents, one file per resource |
| `utils/validationSchemas/` | Joi schemas, one file per resource |
| `utils/constants/shopifyConstants.js` | Metafield and metaobject names and types |
| `utils/helpers.js` | `catchAsync`, `shopifyRequest`, `throwOnUserErrors` |
| `webhooks/` | Webhook handlers (Shopify subscribes them after each install) |
| `__tests__/` | Tests, in folders that match the code (`services/`, `controllers/`, ...) |

## [ORG] Conventions

- **Responses:** send success with `return new AppSuccess(res, { message, data, statusCode })`. Never call `res.json()` directly.
- **Errors:** `throw new AppError("Message", statusCode)`; `globalErrorHandler` formats every error. Wrap every async handler in `catchAsync`.
- **Validation:** `validateRequest`, `validateQuery` or `validateParams` with a Joi schema in the router. Never use `validateQuery` on proxy routes: Shopify adds its own query params, so every request would fail.
- **Calling Shopify:** always `shopifyRequest(client, QUERY, variables)`. After every mutation, call `throwOnUserErrors("mutationName", data.mutationName.userErrors)`, because Shopify returns invalid-input errors in a successful response.
- **Which client:**
  - In admin routes: `getClientForSession(res.locals.shopify.session)`, created in the controller.
  - In webhooks, proxy routes, workers and scripts: `await getClientForShop(shop)`.
  - Never read access tokens from the database yourself; they expire after an hour, and the clients refresh them.
- **Routes:** add a router in `routes/v1/` and mount it in `routes/v1/v1IndexRouter.js`. For breaking changes, add `routes/v2/`; keep v1 working until nothing calls it.
- **Metafields:** use the entries in `shopifyConstants.js` instead of writing namespace, key and type inline.
- **Tests:** mock imported modules with `jest.unstable_mockModule` before importing the code under test; test services with a fake `client`. Add or update tests with every change.

## [ORG] Rules that keep the app working and secure

- Order in `web/index.js` matters. Routes without an admin session (healthcheck, `/api/proxy`, webhooks from other services) must be mounted **before** `shopify.validateAuthenticatedSession()`.
- Proxy routes are only safe behind `verifyProxy`, which checks Shopify's signature. Use `req.query.shop` and `req.query.logged_in_customer_id` from the signed query.
- Shopify webhooks: `shopify.processWebhooks()` checks the HMAC. Handlers must be safe to run twice. Return quickly and do heavy work elsewhere.
- Webhooks from other services: use `express.raw()`, check their signature, then `jsonParser`.
- Don't enable `[[webhooks.subscriptions]]` in `shopify.app.toml` for topics already in `web/webhooks/`, or each webhook arrives twice.
- Order and customer topics need protected customer data access, requested in the Dev Dashboard.
- Secrets come from `web/.env` or the hosting platform. Never commit them or hard-code shop domains.

## [APP] Webhooks, extensions and integrations

<!-- Webhook topics, extension types, app proxy routes, other services this app talks to. -->

## [APP] Decisions

<!-- Newest first: "We chose X over Y because Z (YYYY-MM-DD)". -->

## [APP] Gotchas

<!-- Things that broke once and must not break again. -->
