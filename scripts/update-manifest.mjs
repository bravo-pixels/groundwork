#!/usr/bin/env node
/**
 * Writes latest.json, which installed copies read to find a new version
 * (docs/updates.md). Takes the folder of built files and the version tag:
 *
 *   node scripts/update-manifest.mjs installers v1.2.0
 *
 * Only `linux-x86_64-appimage` for Linux, never plain `linux-x86_64`: a .deb
 * copy would fall back to that and be sent an AppImage.
 */

import fs from "node:fs";
import path from "node:path";

const REPO = "https://github.com/bravo-pixels/groundwork";
const [folder, tag] = process.argv.slice(2);
if (!folder || !/^v\d+\.\d+\.\d+$/.test(tag ?? "")) {
  console.error("Usage: node scripts/update-manifest.mjs <folder> v1.2.3");
  process.exit(1);
}

const files = fs.readdirSync(folder, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile());

/** The one file with this ending, and the signature beside it. */
function entry(ending) {
  const found = files.filter((file) => file.name.endsWith(ending));
  if (found.length !== 1) {
    console.error(`✗ Expected one ${ending} file, found ${found.length}.`);
    process.exit(1);
  }
  const [{ name, parentPath }] = found;
  if (!/^[\w.-]+$/.test(name)) {
    console.error(`✗ GitHub would rename ${name}.`);
    process.exit(1);
  }
  const signature = fs.readFileSync(path.join(parentPath, `${name}.sig`), "utf8").trim();
  return { signature, url: `${REPO}/releases/download/${tag}/${name}` };
}

const manifest = {
  version: tag.slice(1),
  pub_date: new Date().toISOString(),
  platforms: {
    // One build per chip (docs/going-public.md, "Mac downloads by chip").
    "darwin-aarch64": entry("_Mac-Apple-silicon.app.tar.gz"),
    "darwin-x86_64": entry("_Mac-Intel.app.tar.gz"),
    "windows-x86_64": entry("-setup.exe"),
    "linux-x86_64-appimage": entry(".AppImage"),
  },
};
fs.writeFileSync(path.join(folder, "latest.json"), JSON.stringify(manifest, null, 2) + "\n");
console.log(`✓ Wrote latest.json for ${tag}.`);
