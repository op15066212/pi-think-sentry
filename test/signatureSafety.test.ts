import test from "node:test";
import assert from "node:assert/strict";
import * as fc from "fast-check";
import { planSignatureCleanup, planSignatureCleanupIncremental } from "../src/algo/signature.ts";
import { stripThinkingSignatures, canCleanSignature } from "../src/vendor/signature-policy.mjs";
const message = (content: any[], patch: any = {}) => ({ id: "a1", type: "message", message: { role: "assistant", api: "openai-completions", provider: "test", model: "qwen", content, ...patch } });
const content = (body = "original", sig = "s") => [{ type: "thinking", thinking: body, thinkingSignature: sig, cache_control: { type: "ephemeral" } }, { type: "text", text: body }];
const edit = (replacement: any) => ({ id: "ed", type: "context_edit", targetId: "a1", replacement });

test("hidden and malformed replacements never resurrect original messages", () => {
  for (const replacement of [null, {}, { content: "changed text" }, { content: [] }]) assert.deepEqual(planSignatureCleanup([message(content()), edit(replacement)], 0), []);
});
test("cleanup preserves the latest modified answer, tool blocks and metadata", () => {
  const replacement = { content: [...content("new answer"), { type: "toolCall", id: "call", name: "read", arguments: { path: "new" } }] };
  const entries = [message(content()), edit(replacement)];
  const before = JSON.stringify(entries);
  assert.deepEqual(planSignatureCleanup(entries, 0)[0].replacement.content, stripThinkingSignatures(replacement.content));
  assert.equal(JSON.stringify(entries), before);
});
test("replacement-only signature is cleaned even if original has no signature", () => {
  const raw = message([{ type: "text", text: "original" }]);
  assert.equal(planSignatureCleanup([raw, edit({ content: content("new") })], 0).length, 1);
});
test("unsafe and unknown protocols are protected", () => {
  for (const patch of [{ api: "anthropic-messages" }, { api: "openai-responses" }, { provider: "bedrock" }, { model: "claude-sonnet" }, { provider: "magpie", model: "hidden" }, { api: undefined }, { provider: undefined }]) {
    const e = message(content(), patch);
    assert.equal(canCleanSignature(e.message), false);
    assert.deepEqual(planSignatureCleanup([e], 0), []);
  }
});
test("failed/unpersisted proposals and later re-signed edits are re-evaluated", () => {
  const entries = [message(content())];
  const first = planSignatureCleanupIncremental(entries, 0, { boundary: 0 });
  assert.equal(planSignatureCleanupIncremental(entries, 0, first.state).edits.length, 1);
  const persisted = [...entries, edit(first.edits[0].replacement)];
  assert.deepEqual(planSignatureCleanup(persisted, 0), []);
  const reSigned = [...persisted, edit({ content: content("later", "new-signature") })];
  assert.equal(planSignatureCleanupIncremental(reSigned, 0, first.state).edits[0].replacement.content[1].text, "later");
});
test("property: only thinking signatures change, and a persisted cleanup is idempotent", () => {
  fc.assert(fc.property(fc.array(fc.record({ type: fc.constantFrom("thinking", "text", "toolCall"), thinking: fc.string(), text: fc.string(), thinkingSignature: fc.string() }), { maxLength: 12 }), blocks => {
    const entries = [message(blocks)];
    const before = JSON.stringify(entries);
    const edits = planSignatureCleanup(entries, 0);
    assert.equal(JSON.stringify(entries), before);
    const expected = blocks.map(b => { if (b.type !== "thinking") return b; const { thinkingSignature, ...rest } = b; return rest; });
    if (!edits.length) assert.deepEqual(expected, blocks);
    else {
      assert.deepEqual(edits[0].replacement.content, expected);
      assert.deepEqual(planSignatureCleanup([...entries, edit(edits[0].replacement)], 0), []);
    }
  }), { seed: 20261129, numRuns: 300 });
});
