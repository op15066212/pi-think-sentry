import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { test } from "node:test";
import { awaitResponse } from "./rpc-helper.mjs";

function childProcess() {
  const child = new EventEmitter();
  child.stdout = new EventEmitter();
  return child;
}

test("prompt acknowledgement waits for the completed agent run", async () => {
  const child = childProcess();
  const state = { stdout: "", responded: false };
  const pending = awaitResponse(child, state, 1000);
  let completed = false;
  pending.then(() => { completed = true; });
  child.stdout.emit("data", '{"type":"response","command":"prompt","success":true}\n');
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(completed, false);
  child.stdout.emit("data", '{"type":"agent_');
  child.stdout.emit("data", 'end"}\n');
  assert.equal(await pending, "responded");
  assert.equal(child.stdout.listenerCount("data"), 0);
  assert.equal(child.listenerCount("exit"), 0);
});

test("failed prompt and early process exit cannot pass", async () => {
  const child = childProcess();
  const pending = awaitResponse(child, { stdout: "", responded: false }, 1000);
  child.stdout.emit("data", '{"type":"response","command":"prompt","success":false}\n');
  assert.equal(await pending, "prompt-error");
  const exited = childProcess();
  const waiting = awaitResponse(exited, { stdout: "", responded: false }, 1000);
  exited.emit("exit", 0);
  assert.equal(await waiting, "exit:0");
});

test("a run already buffered is recognized and timeout releases listeners", async () => {
  const child = childProcess();
  const stdout = '{"type":"response","command":"prompt","success":true}\n{"type":"agent_end"}\n';
  assert.equal(await awaitResponse(child, { stdout, responded: false }, 1000), "responded");
  assert.equal(await awaitResponse(child, { stdout: "", responded: false }, 1), "timeout");
  assert.equal(child.stdout.listenerCount("data"), 0);
  assert.equal(child.listenerCount("exit"), 0);
});
