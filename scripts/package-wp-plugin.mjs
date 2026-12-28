import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const root = process.cwd();
const pluginDir = path.join(root, "wordpress-plugin", "trussline");
const assetsDir = path.join(pluginDir, "assets");
const jsAsset = path.join(assetsDir, "trussline.js");
const cssAsset = path.join(assetsDir, "trussline.css");
const outDir = path.join(root, "dist-wp");
const zipPath = path.join(outDir, "trussline-wp-plugin.zip");

if (!fs.existsSync(jsAsset) || !fs.existsSync(cssAsset)) {
  console.error("Missing compiled WordPress assets. Run npm run build:wp first.");
  process.exit(1);
}

// Keep LICENSE synced inside plugin folder
const rootLicense = path.join(root, "LICENSE");
if (fs.existsSync(rootLicense)) {
  fs.copyFileSync(rootLicense, path.join(pluginDir, "LICENSE"));
}

fs.mkdirSync(outDir, { recursive: true });
if (fs.existsSync(zipPath)) {
  fs.unlinkSync(zipPath);
}

execFileSync("zip", ["-rq", zipPath, "trussline"], {
  cwd: path.join(root, "wordpress-plugin"),
  stdio: "inherit",
});

const stats = fs.statSync(zipPath);
console.log(`Packaged WordPress plugin: ${zipPath} (${(stats.size / 1024).toFixed(1)} KB)`);
