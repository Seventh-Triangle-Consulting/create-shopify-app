#!/usr/bin/env node
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline/promises";
import { fileURLToPath } from "node:url";
import { patchIndex, patchToml } from "./patch.mjs";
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

// We ask for the name ourselves (instead of letting the Shopify CLI ask) so we can check it.
let name = process.argv[2]?.trim();
if (name !== undefined) {
  const problem = nameProblem(name);
  if (problem) {
    console.error(`✖ ${problem}`);
    process.exit(1);
  }
} else {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  for (;;) {
    name = (await rl.question("App name: ")).trim();
    const problem = nameProblem(name);
    if (!problem) break;
    console.error(`✖ ${problem}`);
  }
  rl.close();
}

// Remember folders that exist before, so we can spot the new one
const before = new Set(fs.readdirSync("."));

// 1. Shopify's latest Node template
try {
  execSync(`npm init @shopify/app@latest -- --template=node --path=. --name="${name}"`, {
    stdio: "inherit",
  });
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

// 2. Find the folder the CLI just created
const created = fs.readdirSync(".").filter(
  (d) => !before.has(d) && fs.existsSync(path.join(d, "shopify.app.toml"))
);
if (created.length !== 1) throw new Error("Could not find the generated app folder");
const appDir = path.resolve(created[0]);

// 3. Copy org files (web/middlewares/..., CLAUDE.md, AGENTS.md)
fs.cpSync(path.join(here, "overlay"), appDir, { recursive: true, force: true });

// 4. Wire the imports and other code into web/index.js, and webhooks into shopify.app.toml
patchIndex(appDir);
patchToml(appDir);

// 5. Install npm packages the org code needs (empty for now)
installOrgPackages(appDir, path.join(here, "org.config.json"));

console.log(`\n✔ ${created[0]} created with Shopify's latest template`);
