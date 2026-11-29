#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const hash = s => crypto.createHash("sha256").update(s.replace(/\r\n/g, "\n")).digest("hex");
export const matches = (s, digest) => hash(s) === digest;
if (import.meta.main) {
  if (process.argv.includes("--selftest")) {
    const good = "export const policy = 1;\n"; const digest = hash(good);
    assert(matches(good, digest)); assert(matches(good.replace(/\n/g, "\r\n"), digest));
    for (const bad of [good.replace("1", "2"), "", good + "// changed"]) assert(!matches(bad, digest));
    console.log("PASS vendor hash: 3 mutations rejected");
  } else {
    const source = fs.readFileSync(path.join(root, "src/vendor/signature-policy.mjs"), "utf8");
    const m = JSON.parse(fs.readFileSync(path.join(root, "src/vendor/signature-policy.json"), "utf8"));
    assert(matches(source, m.sha256), "Vendored policy drifted from canonical source snapshot");
    const upstream = path.resolve(root, "..", m.source);
    if (fs.existsSync(upstream)) assert(matches(fs.readFileSync(upstream, "utf8"), m.sha256), "Canonical source changed; regenerate the deployment snapshot");
    console.log("PASS synchronized signature policy " + m.sha256.slice(0, 16));
  }
}
