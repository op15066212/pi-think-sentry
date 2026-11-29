#!/usr/bin/env node
// Explicit source -> vendored deployment snapshot. Never edit both independently.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dest = path.join(root, "src/vendor/signature-policy.mjs");
const manifest = path.join(root, "src/vendor/signature-policy.json");
const norm = s => s.replace(/\r\n/g, "\n");
const hash = s => crypto.createHash("sha256").update(norm(s)).digest("hex");
const from = process.argv.indexOf("--from");
if (from >= 0) {
  const source = fs.readFileSync(process.argv[from + 1], "utf8");
  if (!source.includes("export function stripThinkingSignatures")) throw new Error("Not a signature policy source");
  fs.writeFileSync(dest, norm(source));
  fs.writeFileSync(manifest, JSON.stringify({ source: "session-doctor/bin/lib/signature-policy.mjs", sha256: hash(source) }, null, 2) + "\n");
} else {
  const m = JSON.parse(fs.readFileSync(manifest, "utf8"));
  if (hash(fs.readFileSync(dest, "utf8")) !== m.sha256) { console.error("Snapshot differs from synchronized source; run --from <source>"); process.exit(1); }
}
console.log("Signature deployment snapshot matches recorded canonical source");
