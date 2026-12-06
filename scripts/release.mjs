#!/usr/bin/env node
/**
 * Builds Groundwork and installs it on this Mac as the beta app — see
 * docs/releasing.md. Run from a terminal (it needs GitHub and the desktop):
 *
 *   npm run release            # 1.0.0 → 1.0.1
 *   npm run release -- minor   # 1.0.x → 1.1.0
 *   npm run release -- major   # 1.x.y → 2.0.0 (and 0.x → 1.0.0)
 *
 * Checks → version bump and sample-plan snapshot → build, sign and notarize →
 * back up the plan folder → install to /Applications (keeping the previous
 * app for a roll-back) and open → commit, tag, push. A failure before the install undoes the version bump and snapshot.
 * Signing needs the one-time setup in docs/signing.md.
 */

import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const APP_ID = "org.groundwork.desktop";
const APP_NAME = "Groundwork.app";
const BUILT_APP = `src-tauri/target/release/bundle/macos/${APP_NAME}`;
const INSTALLED_APP = `/Applications/${APP_NAME}`;
const SUPPORT = path.join(os.homedir(), "Library", "Application Support");
const SETTINGS = path.join(SUPPORT, APP_ID, "app-settings.json");
const BACKUPS = path.join(SUPPORT, "Groundwork Backups");
const KEEP_BACKUPS = 20;
const PREVIOUS_APP = /^Groundwork .+\.app$/; // the app the last release replaced, kept in BACKUPS
const SAMPLE_PLAN = "e2e/fixtures/sample-plan";
const VERSIONED_FILES = ["package.json", "package-lock.json", "src-tauri/Cargo.toml", "src-tauri/Cargo.lock"];
const NOTARY_ITEM = "Groundwork notarization"; // login keychain item holding the app-specific password

const run = (cmd, args, env) => execFileSync(cmd, args, { stdio: "inherit", env: env && { ...process.env, ...env } });
const output = (cmd, args) => execFileSync(cmd, args, { encoding: "utf8" }).trim();
const step = (text) => console.log(`\n▸ ${text}`);

function fail(message) {
  console.error(`\n✗ ${message}`);
  process.exit(1);
}

// ── 1. Checks ────────────────────────────────────────────────────────────────

const kind = process.argv[2] ?? "patch";
if (!["patch", "minor", "major"].includes(kind)) fail(`Unknown release kind "${kind}" — use patch, minor or major.`);

step("Checking the repository");
if (output("git", ["rev-parse", "--abbrev-ref", "HEAD"]) !== "main") fail("Release from main.");
if (output("git", ["status", "--porcelain"])) fail("Commit or stash your changes first.");
run("git", ["fetch", "--quiet", "origin", "main"]);
if (output("git", ["rev-parse", "HEAD"]) !== output("git", ["rev-parse", "origin/main"])) {
  fail("main isn't in step with origin/main — push or pull first.");
}

step("Finding the signing certificate and notary password");
const identities = [
  ...output("security", ["find-identity", "-v", "-p", "codesigning"]).matchAll(
    /"(Developer ID Application: .+ \(([A-Z0-9]{10})\))"/g,
  ),
];
if (identities.length === 0) fail("No Developer ID Application certificate — see docs/signing.md, step 1.");
if (identities.length > 1) fail("More than one Developer ID Application certificate — remove the extras.");
const [, signingIdentity, teamId] = identities[0];
let appleId, notaryPassword;
try {
  appleId = output("security", ["find-generic-password", "-s", NOTARY_ITEM]).match(/"acct"<blob>="(.+)"/)?.[1];
  notaryPassword = output("security", ["find-generic-password", "-s", NOTARY_ITEM, "-w"]);
} catch {
  // reported below
}
if (!appleId || !notaryPassword) fail(`No "${NOTARY_ITEM}" item in the keychain — see docs/signing.md, steps 2–3.`);
console.log(`  ${signingIdentity}`);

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

/** Puts the repo back as it was — for a failure before the app is installed. */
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
fs.cpSync(SAMPLE_PLAN, snapshot, { recursive: true });

// ── 3. Build ─────────────────────────────────────────────────────────────────

step("Building, signing and notarizing Groundwork.app (several minutes)");
try {
  // Tauri signs when it sees the identity, and notarizes and staples when it
  // sees the Apple ID, password and team.
  run("npx", ["tauri", "build", "--bundles", "app"], {
    APPLE_SIGNING_IDENTITY: signingIdentity,
    APPLE_ID: appleId,
    APPLE_PASSWORD: notaryPassword,
    APPLE_TEAM_ID: teamId,
  });
} catch {
  undo();
  fail("The build failed — nothing was installed, and the version is unchanged.");
}

step("Checking the signature and notarization");
try {
  run("codesign", ["--verify", "--deep", "--strict", BUILT_APP]);
  run("xcrun", ["stapler", "validate", BUILT_APP]);
  // spctl reports on stderr, and says how the app was approved.
  const gatekeeper = spawnSync("spctl", ["--assess", "--type", "execute", "-vv", BUILT_APP], { encoding: "utf8" });
  if (gatekeeper.status !== 0 || !gatekeeper.stderr.includes("source=Notarized Developer ID")) {
    throw new Error(gatekeeper.stderr.trim());
  }
  console.log("  Signed, notarized and stapled.");
} catch (error) {
  undo();
  fail(`The built app isn't properly signed — nothing was installed: ${error instanceof Error ? error.message : error}`);
}

// ── 4. Back up the plan folder ───────────────────────────────────────────────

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

// ── 5. Install ───────────────────────────────────────────────────────────────

step(`Installing ${INSTALLED_APP}`);
// Looks for the installed app's process directly: asking macOS by app id
// fails outright until the app has been installed once.
const isRunning = () => {
  try {
    execFileSync("pgrep", ["-f", `^${INSTALLED_APP}/Contents/MacOS/`], { stdio: "ignore" });
    return true;
  } catch (error) {
    if (error.status === 1) return false; // nothing matched
    throw new Error("Couldn't check whether Groundwork is running.", { cause: error });
  }
};
let previousApp = null;
try {
  if (isRunning()) {
    run("osascript", ["-e", `tell application id "${APP_ID}" to quit`]);
    for (let i = 0; i < 40 && isRunning(); i++) execFileSync("sleep", ["0.5"]);
    if (isRunning()) throw new Error("Groundwork didn't quit — quit it and run the release again.");
  }
  // Keep the app being replaced, so it can be put back by hand (docs/releasing.md,
  // "Rolling back"). Only the latest one is kept.
  if (fs.existsSync(INSTALLED_APP)) {
    const plist = `${INSTALLED_APP}/Contents/Info.plist`;
    const previousVersion = output("plutil", ["-extract", "CFBundleShortVersionString", "raw", plist]);
    fs.mkdirSync(BACKUPS, { recursive: true });
    for (const name of fs.readdirSync(BACKUPS).filter((name) => PREVIOUS_APP.test(name))) {
      fs.rmSync(path.join(BACKUPS, name), { recursive: true });
    }
    previousApp = path.join(BACKUPS, `Groundwork ${previousVersion}.app`);
    fs.renameSync(INSTALLED_APP, previousApp);
  }
  run("ditto", [BUILT_APP, INSTALLED_APP]);
} catch (error) {
  // Put the previous app back if it was moved aside.
  if (previousApp && fs.existsSync(previousApp)) {
    fs.rmSync(INSTALLED_APP, { recursive: true, force: true });
    fs.renameSync(previousApp, INSTALLED_APP);
  }
  undo();
  fail(`Installing failed, and the version is unchanged: ${error instanceof Error ? error.message : error}`);
}
run("open", [INSTALLED_APP]);

// ── 6. Record ────────────────────────────────────────────────────────────────

step(`Committing and tagging ${tag}`);
run("git", ["add", ...VERSIONED_FILES, snapshot]);
run("git", ["commit", "--quiet", "-m", `Release ${tag}`]);
run("git", ["tag", "-a", tag, "-m", `Groundwork ${tag}`]);
try {
  run("git", ["push", "--quiet", "--follow-tags", "origin", "main"]);
} catch {
  console.log("  Couldn't push — run `git push --follow-tags origin main` later.");
}

console.log(`\n✓ Groundwork ${version} is installed.`);
if (previousApp) console.log(`  The previous app is kept as ${previousApp} — see "Rolling back" in docs/releasing.md.`);
