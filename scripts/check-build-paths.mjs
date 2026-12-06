#!/usr/bin/env node
/**
 * Fails if a built program contains someone's home folder path, which the Rust
 * compiler adds to its error messages (docs/going-public.md, step 3). GitHub's
 * own build accounts are fine: they name no one.
 *
 *   node scripts/check-build-paths.mjs src-tauri/target/release
 */

import fs from "node:fs";
import path from "node:path";

const HOME = /(?:\/Users\/|\/home\/|[A-Za-z]:[\\/]Users[\\/])([A-Za-z0-9._-]+)[\\/]/g;
const ALLOWED = new Set(["runner", "runneradmin"]);

const folder = process.argv[2];
const program = ["groundwork", "groundwork.exe"].map((name) => path.join(folder ?? "", name)).find((file) => fs.existsSync(file));
if (!folder || !program) {
  console.error(`✗ No built program in ${folder ?? "(no folder given)"}.`);
  process.exit(1);
}

const found = new Map();
for (const [, name] of fs.readFileSync(program, "latin1").matchAll(HOME)) {
  if (!ALLOWED.has(name)) found.set(name, (found.get(name) ?? 0) + 1);
}
if (found.size > 0) {
  // A count, not the names: the build log is public.
  console.error(`✗ ${program} contains ${[...found.values()].reduce((a, b) => a + b)} home folder paths.`);
  process.exit(1);
}
console.log(`✓ No home folder paths in ${program}.`);
