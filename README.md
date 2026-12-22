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

## What the app contains

The generated app's `README.md` starts with our guide, taken from [app-readme.md](app-readme.md): what we add to the template, example endpoints, common tasks (add a route, webhook or proxy route, tests, environment variables, MongoDB) and what to change before you deploy. Shopify's original README follows below it.

At the app root, `AGENTS.md` tells AI coding tools how the app is built and the rules to follow. It starts with Shopify's own text (use the Shopify AI Toolkit), followed by ours. `CLAUDE.md` contains only `@AGENTS.md`, the same as in Shopify's template, so Claude Code reads the same file as Codex and Cursor. Each app fills in the `[APP]` sections; change `[ORG]` sections in this repo's `overlay/AGENTS.md`, so every new app gets the change.

## Changing this scaffold

| File | What it does |
|---|---|
| `index.mjs` | Runs the Shopify CLI, then the steps below |
| `overlay/` | Files copied over the generated app, including `CLAUDE.md` and `AGENTS.md` |
| `app-readme.md` | Our guide, put above Shopify's text in the app's `README.md` |
| `patch.mjs` | Edits the generated `web/index.js`, `shopify.app.toml` and `README.md` |
| `packages.mjs`, `org.config.json` | Packages, scripts and `package.json` fields to add |

To try local changes, run this from a folder outside the repo:

```sh
node path/to/create-shopify-app/index.mjs
```

Changes only affect newly created apps. Once pushed to `main`, they are what `npx` uses.

If you see `Anchor not found` or `Text to replace not found`, Shopify has changed its template. Update the matching text in `patch.mjs`.

