#!/usr/bin/env node
/**
 * Releases Groundwork — see docs/releasing.md. Run from a terminal on the
 * maintainer's Mac (it needs GitHub and the real plan folder):
 *
 *   npm run release            # 1.0.0 → 1.0.1
 *   npm run release -- minor   # 1.0.x → 1.1.0
 *   npm run release -- major   # 1.x.y → 2.0.0 (and 0.x → 1.0.0)
 *
 * Checks → version bump and sample-plan snapshot → back up the plan folders →
 * keep a copy of the installed app → commit, tag, push. The tag starts
 * .github/workflows/release.yml, which builds and signs the installers into a
 * draft release; the installed app updates from it once it's published.
 * A failure before the commit undoes the version bump and snapshot.
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const APP_ID = "org.groundwork.desktop";
const APP_NAME = "Groundwork.app";
const INSTALLED_APP = `/Applications/${APP_NAME}`;
const SUPPORT = path.join(os.homedir(), "Library", "Application Support");
const SETTINGS = path.join(SUPPORT, APP_ID, "app-settings.json");
const BACKUPS = path.join(SUPPORT, "Groundwork Backups");
const KEEP_BACKUPS = 20;
const PREVIOUS_APP = /^Groundwork .+\.app$/; // the copy of the installed app kept in BACKUPS
const SAMPLE_PLAN = "e2e/fixtures/sample-plan";
const VERSIONED_FILES = ["package.json", "package-lock.json", "src-tauri/Cargo.toml", "src-tauri/Cargo.lock"];
const ACTIONS = "https://github.com/bravo-pixels/groundwork/actions/workflows/release.yml";

const run = (cmd, args) => execFileSync(cmd, args, { stdio: "inherit" });
const output = (cmd, args) => execFileSync(cmd, args, { encoding: "utf8" }).trim();
const step = (text) => console.log(`\n▸ ${text}`);

function fail(message) {
  console.error(`\n✗ ${message}`);
  process.exit(1);
}

// ── 1. Checks ────────────────────────────────────────────────────────────────

const kind = process.argv[2] ?? "patch";
if (!["patch", "minor", "major"].includes(kind)) fail(`Unknown release kind "${kind}" — use patch, minor or major.`);

if (process.platform !== "darwin") fail("The release script runs on the maintainer's Mac.");

step("Checking the repository");
if (output("git", ["rev-parse", "--abbrev-ref", "HEAD"]) !== "main") fail("Release from main.");
if (output("git", ["status", "--porcelain"])) fail("Commit or stash your changes first.");
run("git", ["fetch", "--quiet", "origin", "main"]);
if (output("git", ["rev-parse", "HEAD"]) !== output("git", ["rev-parse", "origin/main"])) {
  fail("main isn't in step with origin/main — push or pull first.");
}

step("Typecheck, lint, unit tests and smoke tests");
run("npm", ["run", "--silent", "typecheck"]);
run("npm", ["run", "--silent", "lint"]);
run("npm", ["run", "--silent", "test"]);
run("npm", ["run", "--silent", "test:e2e"]);

step("Rust lint and tests");
run("cargo", ["clippy", "--manifest-path", "src-tauri/Cargo.toml", "--all-targets", "--", "-D", "warnings"]);
run("cargo", ["test", "--manifest-path", "src-tauri/Cargo.toml"]);

// ── 2. Version and snapshot ──────────────────────────────────────────────────

const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));
const [major, minor, patch] = pkg.version.split(".").map(Number);
const version =
  kind === "major"
    ? `${major + 1}.0.0`
    : kind === "minor"
      ? `${major}.${minor + 1}.0`
      : `${major}.${minor}.${patch + 1}`;
const tag = `v${version}`;
const snapshot = `e2e/fixtures/released/${tag}`;
if (output("git", ["tag", "--list", tag])) fail(`${tag} is already tagged.`);

/** Puts the repo back as it was — for a failure before the release is committed. */
function undo() {
  run("git", ["checkout", "--", ...VERSIONED_FILES]);
  fs.rmSync(snapshot, { recursive: true, force: true });
}

step(`Version ${pkg.version} → ${version}`);
for (const file of ["package.json", "package-lock.json"]) {
  const json = JSON.parse(fs.readFileSync(file, "utf8"));
  json.version = version;
  if (json.packages?.[""]) json.packages[""].version = version;
  fs.writeFileSync(file, JSON.stringify(json, null, 2) + "\n");
}
const cargo = fs.readFileSync("src-tauri/Cargo.toml", "utf8");
fs.writeFileSync("src-tauri/Cargo.toml", cargo.replace(/^version = ".*"$/m, `version = "${version}"`));
// CI builds with --locked, so the lockfile's entry for the app itself moves with it.
const lock = fs.readFileSync("src-tauri/Cargo.lock", "utf8");
const lockEntry = /^(name = "groundwork"\nversion = )".*"$/m;
if (!lockEntry.test(lock)) {
  undo();
  fail("Couldn't find groundwork's own entry in src-tauri/Cargo.lock.");
}
fs.writeFileSync("src-tauri/Cargo.lock", lock.replace(lockEntry, `$1"${version}"`));
fs.cpSync(SAMPLE_PLAN, snapshot, { recursive: true });

// ── 3. Back up the plan folders ──────────────────────────────────────────────

step("Backing up the plan folders");
// The open plan and every other plan on the list (docs/plans.md).
const settings = fs.existsSync(SETTINGS) ? JSON.parse(fs.readFileSync(SETTINGS, "utf8")) : {};
const planFolder = settings.planFolderPath ?? null;
const otherPlans = (settings.plans ?? []).filter((plan) => plan.path !== planFolder);
if (!planFolder && otherPlans.length === 0) {
  console.log("  No plan folder chosen yet — nothing to back up.");
} else {
  if (planFolder && !fs.existsSync(planFolder)) {
    undo();
    fail(`The installed app's plan folder is missing: ${planFolder}`);
  }
  fs.mkdirSync(BACKUPS, { recursive: true });
  // Local time, so the name matches the clock: "2026-10-07 19-16". Still sorts oldest first.
  const now = new Date();
  const two = (n) => String(n).padStart(2, "0");
  const stamp = `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())} ${two(now.getHours())}-${two(now.getMinutes())}`;
  const prefix = `plan ${stamp} before ${tag}`;
  // The open plan keeps the plain name; others add theirs: "… before v0.16.0 (Oak Hollow).zip".
  const backups = [
    ...(planFolder ? [{ folder: planFolder, zip: `${prefix}.zip` }] : []),
    ...otherPlans.map((plan, i) => ({
      folder: plan.path,
      // The position keeps two plans with the same name from sharing a zip.
      zip: `${prefix} (${plan.name.replace(/[/:]/g, "-")} ${i + 2}).zip`,
    })),
  ];
  for (const { folder, zip } of backups) {
    if (!fs.existsSync(folder)) {
      console.log(`  Skipped ${folder} — it isn't there (moved or removed).`);
      continue;
    }
    try {
      run("ditto", ["-c", "-k", "--sequesterRsrc", "--keepParent", folder, path.join(BACKUPS, zip)]);
    } catch {
      undo();
      fail(`The backup of ${folder} failed — nothing was installed.`);
    }
    console.log(`  ${path.join(BACKUPS, zip)}`);
  }
  // Keep the backups from the newest KEEP_BACKUPS releases, however many plans each had.
  const releaseOf = (name) => name.slice(0, name.indexOf(" before "));
  const zips = fs.readdirSync(BACKUPS).filter((name) => name.startsWith("plan ") && name.endsWith(".zip"));
  const kept = new Set([...new Set(zips.map(releaseOf))].sort().slice(-KEEP_BACKUPS));
  for (const name of zips) if (!kept.has(releaseOf(name))) fs.rmSync(path.join(BACKUPS, name));
}

// ── 4. Keep a copy of the installed app ──────────────────────────────────────

// The app stays installed and running; the update reaches it later, from GitHub. This copy
// is for rolling back (docs/releasing.md). Only the latest one is kept.
let previousApp = null;
if (fs.existsSync(INSTALLED_APP)) {
  step("Keeping a copy of the installed app");
  try {
    const plist = `${INSTALLED_APP}/Contents/Info.plist`;
    const installedVersion = output("plutil", ["-extract", "CFBundleShortVersionString", "raw", plist]);
    fs.mkdirSync(BACKUPS, { recursive: true });
    previousApp = path.join(BACKUPS, `Groundwork ${installedVersion}.app`);
    for (const name of fs.readdirSync(BACKUPS).filter((name) => PREVIOUS_APP.test(name))) {
      if (path.join(BACKUPS, name) !== previousApp) fs.rmSync(path.join(BACKUPS, name), { recursive: true });
    }
    if (!fs.existsSync(previousApp)) {
      try {
        run("ditto", [INSTALLED_APP, previousApp]);
      } catch (error) {
        fs.rmSync(previousApp, { recursive: true, force: true }); // not a half copy
        throw error;
      }
    }
    console.log(`  ${previousApp}`);
  } catch (error) {
    undo();
    fail(`Couldn't copy the installed app, and the version is unchanged: ${error instanceof Error ? error.message : error}`);
  }
}

// ── 5. Record ────────────────────────────────────────────────────────────────

step(`Committing and tagging ${tag}`);
run("git", ["add", ...VERSIONED_FILES, snapshot]);
run("git", ["commit", "--quiet", "-m", `Release ${tag}`]);
run("git", ["tag", "-a", tag, "-m", `Groundwork ${tag}`]);
try {
  run("git", ["push", "--quiet", "--follow-tags", "origin", "main"]);
} catch {
  fail(
    `${tag} is committed and tagged here, but the push failed, so GitHub isn't building it.\n` +
      "  Push it by hand: git push --follow-tags origin main",
  );
}

console.log(`
✓ ${tag} is pushed. GitHub is building the installers (about 20 minutes):
  ${ACTIONS}
  Then check the draft release, publish it as the latest release, and update from
  Settings › Updates.`);
if (previousApp) console.log(`  The installed app is kept as ${previousApp} — see "Rolling back" in docs/releasing.md.`);
