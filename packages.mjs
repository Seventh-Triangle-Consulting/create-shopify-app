import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

// Reads org.config.json and, for each folder in it, installs packages and adds scripts.
export function installOrgPackages(appDir, configPath) {
  const config = JSON.parse(fs.readFileSync(configPath, "utf8"));

  for (const [folder, cfg] of Object.entries(config)) {
    const dir = path.join(appDir, folder);
    if (!fs.existsSync(path.join(dir, "package.json"))) {
      throw new Error(`org.config.json: no package.json in "${folder}"`);
    }
    const run = (cmd) => execSync(cmd, { cwd: dir, stdio: "inherit" });
    // Quoted, because cmd.exe on Windows drops an unquoted "^" (express@^5 -> express@5)
    const quote = (names) => names.map((n) => `"${n}"`).join(" ");

    const deps = cfg.dependencies ?? [];
    const devDeps = cfg.devDependencies ?? [];
    if (deps.length) run(`npm install ${quote(deps)}`);
    if (devDeps.length) run(`npm install --save-dev ${quote(devDeps)}`);

    for (const [name, cmd] of Object.entries(cfg.scripts ?? {})) {
      run(`npm pkg set "scripts.${name}=${cmd}"`);
    }

    // Any other package.json field, e.g. { "engines.node": ">=22.0.0" }
    for (const [key, value] of Object.entries(cfg.pkg ?? {})) {
      run(`npm pkg set "${key}=${value}"`);
    }
  }
}
