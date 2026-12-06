#!/usr/bin/env node
/**
 * Writes the open-source licenses of everything Groundwork ships, for the
 * Open-source licenses page (docs/going-public.md, *License notices*). Runs
 * after `vite build`, which has already listed the npm packages it bundled
 * (`build.license` in vite.config.ts):
 *
 *   node scripts/licenses.mjs dist
 *
 * The Rust side comes from `cargo metadata`: only the crates that go into the
 * program for the system being built (Tauri sets TAURI_ENV_TARGET_TRIPLE;
 * otherwise this computer's), not build tools. Each crate's own license files
 * are copied. A crate that ships none gets the standard text of a license it
 * offers, with its authors as the copyright holders; a license with no text
 * here stops the build, so nothing ships without its notice.
 *
 * Writes `<dist>/licenses.json`: { texts: {id: text}, npm: [...], rust: [...] },
 * each package { name, version, license, text } where `text` is an id in `texts`
 * (the same Apache text would otherwise be stored a few hundred times).
 */

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

/** Standard texts, for a crate that ships no license file of its own. */
const MIT = `MIT License

Copyright (c) {holders}

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`;

const BSD_3 = `BSD 3-Clause License

Copyright (c) {holders}

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this
   list of conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice,
   this list of conditions and the following disclaimer in the documentation
   and/or other materials provided with the distribution.

3. Neither the name of the copyright holder nor the names of its
   contributors may be used to endorse or promote products derived from
   this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.`;

const dist = process.argv[2];
const NPM_FILE = "licenses-npm.json";
if (!dist || !fs.existsSync(path.join(dist, NPM_FILE))) {
  console.error(`✗ No ${NPM_FILE} in ${dist ?? "(no folder given)"}: run this after \`vite build\`.`);
  process.exit(1);
}

const texts = {};
/** Stores a text once, and returns its id. */
function keep(text) {
  const id = createHash("sha256").update(text).digest("hex").slice(0, 12);
  texts[id] = text;
  return id;
}

// npm: what Vite bundled. One package ships no license text; it says MIT.
const npm = JSON.parse(fs.readFileSync(path.join(dist, NPM_FILE), "utf8")).map((entry) => ({
  name: entry.name,
  version: entry.version,
  license: entry.identifier ?? "",
  text: keep(entry.text?.trim() || standardText(entry.identifier, "its authors", entry.name)),
}));
fs.rmSync(path.join(dist, NPM_FILE));

// Rust: the crates the program is built from, for each system it's built for.
const triple = process.env.TAURI_ENV_TARGET_TRIPLE || hostTriple();
const targets =
  triple === "universal-apple-darwin" ? ["aarch64-apple-darwin", "x86_64-apple-darwin"] : [triple];
const crates = new Map();
for (const target of targets) {
  for (const crate of shippedCrates(target)) crates.set(crate.id, crate);
}
const rust = [...crates.values()]
  .map((crate) => ({ name: crate.name, version: crate.version, license: crate.license ?? "", text: keep(crateText(crate)) }))
  .sort((a, b) => a.name.localeCompare(b.name));

fs.writeFileSync(path.join(dist, "licenses.json"), JSON.stringify({ texts, npm, rust }));
console.log(`✓ Licenses for ${npm.length} npm packages and ${rust.length} Rust crates (${targets.join(", ")}).`);

function hostTriple() {
  const out = execFileSync("rustc", ["-vV"], { encoding: "utf8" });
  return /^host: (.+)$/m.exec(out)[1];
}

/** The packages linked into the program for `target`: the root's normal dependencies, followed down. */
function shippedCrates(target) {
  const metadata = JSON.parse(
    execFileSync(
      "cargo",
      ["metadata", "--format-version", "1", "--locked", "--filter-platform", target, "--manifest-path", "src-tauri/Cargo.toml"],
      { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 },
    ),
  );
  const packages = new Map(metadata.packages.map((p) => [p.id, p]));
  const nodes = new Map(metadata.resolve.nodes.map((n) => [n.id, n]));
  const root = metadata.resolve.root;
  const seen = new Set();
  const todo = [root];
  while (todo.length > 0) {
    const id = todo.pop();
    if (seen.has(id)) continue;
    seen.add(id);
    for (const dep of nodes.get(id).deps) {
      if (dep.dep_kinds.some((kind) => kind.kind === null)) todo.push(dep.pkg);
    }
  }
  seen.delete(root);
  return [...seen].map((id) => packages.get(id));
}

/** A crate's own license files, joined; or a standard text for a license it offers. */
function crateText(crate) {
  const folder = path.dirname(crate.manifest_path);
  const files = fs
    .readdirSync(folder)
    .filter((name) => /^(licen[cs]e|copying|notice|unlicense)/i.test(name))
    .filter((name) => fs.statSync(path.join(folder, name)).isFile())
    .sort();
  if (files.length > 0) {
    return files.map((name) => fs.readFileSync(path.join(folder, name), "utf8").trim()).join("\n\n---\n\n");
  }
  const holders = crate.authors.length > 0 ? crate.authors.join(", ") : `the ${crate.name} authors`;
  return standardText(crate.license, holders, crate.name);
}

/** The text of a license in `expression` that this script knows, MIT first. */
function standardText(expression, holders, name) {
  const offered = (expression ?? "").split(/\s+(?:OR|AND)\s+|\//).map((id) => id.replace(/[()]/g, "").trim());
  if (offered.includes("MIT")) return MIT.replace("{holders}", holders);
  if (offered.includes("BSD-3-Clause")) return BSD_3.replace("{holders}", holders);
  for (const id of ["Apache-2.0", "MPL-2.0"]) {
    if (offered.includes(id)) {
      const text = borrowedText(id);
      if (text) return text;
    }
  }
  console.error(`✗ ${name} ships no license file, and this script has no text for “${expression}”.`);
  process.exit(1);
}

/**
 * The full text of a long license, taken from a shipped crate whose only
 * license it is and whose single license file holds it unchanged.
 */
function borrowedText(id) {
  const marker = { "Apache-2.0": "Apache License\n", "MPL-2.0": "Mozilla Public License Version 2.0" }[id];
  for (const crate of crates.values()) {
    if (crate.license !== id) continue;
    const folder = path.dirname(crate.manifest_path);
    const files = fs.readdirSync(folder).filter((n) => /^licen[cs]e/i.test(n));
    if (files.length !== 1) continue;
    const text = fs.readFileSync(path.join(folder, files[0]), "utf8").trim();
    if (text.startsWith(marker) || text.includes(marker)) return text;
  }
  return null;
}
