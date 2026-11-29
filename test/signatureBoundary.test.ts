import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "signature-boundary-"));
process.env.CURB_CONFIG_FILE = path.join(dir, "settings.json");
process.env.CURB_STATE_FILE = path.join(dir, "state.json");
process.env.PI_THINK_SENTRY_LEDGER = path.join(dir, "ledger.jsonl");
const { default: install } = await import("../src/index.ts");
const model = { provider: "test", api: "openai-completions", id: "qwen" };
const raw = { type: "message", id: "a1", parentId: null, message: { ...model, model: "qwen", role: "assistant", content: [{ type: "thinking", thinking: "original", thinkingSignature: "s" }, { type: "text", text: "original" }] } };
async function run(proposed: any[], active: any = model, outcome = "completed", on = true) {
  fs.writeFileSync(process.env.CURB_CONFIG_FILE!, JSON.stringify({ signature: { on, keepTurns: 0 } }));
  const hooks: Record<string, any> = {};
  await install({ on: (name: string, fn: any) => { hooks[name] = fn; }, registerCommand: () => {} });
  return hooks.turn_end({ outcome, entries: proposed }, { model: active, sessionManager: { getBranch: () => [raw] } });
}
test("previous boundary proposals are preserved and their latest body is cleaned", async () => {
  const theirs = { type: "context_edit", targetId: "a1", replacement: { content: [{ type: "thinking", thinking: "changed", thinkingSignature: "new" }, { type: "text", text: "new answer" }] } };
  const result = await run([theirs]);
  assert.deepEqual(result.entries[0], theirs);
  assert.equal(result.entries[1].replacement.content[1].text, "new answer");
  assert.equal(result.entries[1].replacement.content[0].thinkingSignature, undefined);
});
test("pending hide is not undone", async () => {
  assert.equal(await run([{ type: "context_edit", targetId: "a1", replacement: null }]), undefined);
});
test("current provider protection, unknown context, switch off and incomplete turns produce no edits", async () => {
  for (const active of [{ ...model, api: "anthropic-messages" }, { ...model, api: "openai-responses" }, { provider: "magpie", api: "openai-completions", id: "hidden" }, {}]) assert.equal(await run([], active), undefined);
  assert.equal(await run([], model, "completed", false), undefined);
  for (const outcome of ["aborted", "error"]) assert.equal(await run([], model, outcome), undefined);
});
test.after(() => fs.rmSync(dir, { recursive: true, force: true }));
