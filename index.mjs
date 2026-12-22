#!/usr/bin/env node
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { patchIndex, patchReadme, patchToml } from "./patch.mjs";
import { installOrgPackages } from "./packages.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));

// Shopify refuses some names only after the CLI has made the folder, so check them first.
function nameProblem(name) {
  if (!name.trim()) return "App name is required.";
  if (/shopify/i.test(name)) return `App name can't contain "shopify".`;
  // The name goes into a shell command, where characters like " % ! & would break it
  if (!/^[A-Za-z0-9 _-]+$/.test(name)) {
    return "Use only letters, numbers, spaces, hyphens and underscores in the app name.";
  }
  return null;
}

// Optional: without it, the Shopify CLI asks for the name. A name passed here is checked
// first, because the CLI only checks it after it has made the folder.
const name = process.argv[2]?.trim();
if (name !== undefined) {
  const problem = nameProblem(name);
  if (problem) {
    console.error(`✖ ${problem}`);
    process.exit(1);
  }
}

// Remember folders that exist before, so we can spot the new one
const before = new Set(fs.readdirSync("."));

// 1. Shopify's latest Node template
try {
  execSync(
    `npm init @shopify/app@latest -- --template=node --path=.${name ? ` --name="${name}"` : ""}`,
    { stdio: "inherit" },
  );
} catch {
  // The CLI registers the app with Shopify (where the name is checked) only after it has
  // made the folder, and doesn't remove the folder when that step fails. Remove it here:
  // only new folders that hold a package.json, so nothing else in this directory is touched.
  const leftovers = fs
    .readdirSync(".")
    .filter((d) => !before.has(d) && fs.existsSync(path.join(d, "package.json")));
  for (const d of leftovers) {
    try {
      // Retries: on Windows, antivirus or an editor can briefly lock files in node_modules
      fs.rmSync(d, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
      console.error(`Removed unfinished folder: ${d}`);
    } catch (err) {
      console.error(`Could not remove unfinished folder "${d}" (${err.code}). Delete it yourself.`);
    }
  }
  console.error("✖ The Shopify CLI failed - see its message above.");
  process.exit(1);
}

// From here on the app exists on Shopify and on disk, so a failure leaves a half-made app.
// Each step says what failed, what is already done and what to do, instead of a stack trace.
let appFolder; // set by step 2

function step(label, state, fn) {
  try {
    return fn();
  } catch (err) {
    const indent = (text) => text.trim().replace(/^/gm, "  ");
    console.error(`\n✖ Failed: ${label}\n\n${indent(String(err?.message ?? err))}\n`);
    console.error(`${indent(state)}\n`);
    console.error(
      indent(
        [
          "To start again:",
          appFolder ? `  1. Delete the folder "${appFolder}".` : "  1. Delete the new app folder, if there is one.",
          "  2. Run this script again. When the Shopify CLI asks, connect to the app it just",
          "     registered, or create a new one and delete that app in the Dev Dashboard.",
        ].join("\n"),
      ) + "\n",
    );
    process.exit(1);
  }
}

// 2. Find the folder the CLI just created
appFolder = step(
  "finding the app folder the Shopify CLI created",
  "The Shopify CLI finished, but this script added none of the org code.",
  () => {
    const created = fs
      .readdirSync(".")
      .filter((d) => !before.has(d) && fs.existsSync(path.join(d, "shopify.app.toml")));
    if (created.length !== 1) {
      throw new Error(
        created.length === 0
          ? "No new folder with a shopify.app.toml was found here."
          : `Found more than one new app folder (${created.join(", ")}). ` +
              "Was another app created in this directory at the same time?",
      );
    }
    return created[0];
  },
);
const appDir = path.resolve(appFolder);

// 3. Copy org files (web/middlewares/..., CLAUDE.md, AGENTS.md)
step(
  "copying the org files (overlay/) into the app",
  "Some org files may have been copied. Check there is free disk space and that no\n" +
    "program (editor, antivirus) has files in the app folder open.",
  () => fs.cpSync(path.join(here, "overlay"), appDir, { recursive: true, force: true }),
);

// 4. Wire the imports and other code into web/index.js, and webhooks into shopify.app.toml
step(
  "patching web/index.js",
  `The org files are copied, but web/index.js is unchanged, so the app runs\nwithout the org routes, error handler and webhooks.`,
  () => patchIndex(appDir),
);
step(
  "patching shopify.app.toml",
  `web/index.js is patched, but shopify.app.toml is not (no app proxy and no\nwrite_app_proxy scope).`,
  () => patchToml(appDir),
);

// Our guide on top of Shopify's README
step(
  "adding the org guide to README.md",
  "The org code and patches are in place, but README.md is unchanged and the org\n" +
    "packages are not installed yet.",
  () => patchReadme(appDir, path.join(here, "app-readme.md")),
);

// 5. Install npm packages the org code needs (empty for now)
step(
  "installing the org packages (org.config.json)",
  "The org code and patches are in place; only packages, scripts or package.json\n" +
    "fields are missing. Fix the npm error above (network, version conflict) and\n" +
    `install what org.config.json lists in "${appFolder}", or start again.`,
  () => installOrgPackages(appDir, path.join(here, "org.config.json")),
);

console.log(`\n✔ ${appFolder} created with Shopify's latest template`);
