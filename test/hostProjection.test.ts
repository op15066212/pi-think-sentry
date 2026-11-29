import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { pathToFileURL } from "node:url";
import path from "node:path";
import os from "node:os";
import { planSignatureCleanup } from "../src/algo/signature.ts";
import { stripThinkingSignatures } from "../src/vendor/signature-policy.mjs";

test("installed host projection agrees: preserve edited body, hidden targets and idempotence", async t => {
  const entry = process.env.PI_HOST_ENTRY || path.join(os.homedir(), "AppData/Roaming/npm/node_modules/@earendil-works/pi-coding-agent/dist/index.js");
  if (!fs.existsSync(entry)) { t.skip("Host SDK not installed; set PI_HOST_ENTRY to test the actual host"); return; }
  const host: any = await import(pathToFileURL(entry).href);
  const raw = { type: "message", id: "a1", parentId: null, message: { role: "assistant", api: "openai-completions", provider: "test", model: "qwen", content: [{ type: "thinking", thinking: "original", thinkingSignature: "s" }, { type: "text", text: "original" }] } };
  for (const hidden of [false, true]) {
    const replacement = hidden ? null : { content: [{ type: "thinking", thinking: "new thought", thinkingSignature: "new sig" }, { type: "text", text: "new answer" }] };
    const entries: any[] = [raw, { type: "context_edit", id: "ed", parentId: "a1", targetId: "a1", replacement }];
    const before = host.buildSessionProjection(entries, "ed");
    const edits = planSignatureCleanup(entries, 0).map((ed, i) => ({ ...ed, id: "clean-" + i, parentId: i ? "clean-" + (i - 1) : "ed" }));
    const all = [...entries, ...edits];
    const after = host.buildSessionProjection(all, all.at(-1).id);
    const normalize = (messages: any[]) => messages.map(m => ({ ...m, content: stripThinkingSignatures(m.content) }));
    assert.deepEqual(after.messages, normalize(before.messages));
    assert.deepEqual(planSignatureCleanup(all, 0), []);
    if (hidden) { assert.equal(after.messages.length, 0); assert.equal(edits.length, 0); }
    else assert.equal(after.messages[0].content[1].text, "new answer");
  }
});
