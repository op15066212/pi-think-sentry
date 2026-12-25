import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

// 配置改动能不能真的走到判据上。
//
// 每次 tool_call 检查配置文件的版本；未变化则复用已解析的配置。
// 编辑保存或同时间戳的文件替换都应在下一次调用生效。

const CFG = path.join(os.tmpdir(), "curb-reconfig-" + process.pid + ".json");
process.env.CURB_CONFIG_FILE = CFG;

const { default: installGuard } = await import("../src/index.ts");
import { fakePi, call, ctxOf } from "../test/harness.ts";

const msgOf = (thinking: string) => ({ content: [{ type: "thinking", thinking }, { type: "text", text: "答" }] });
const REP = "做。\n做。\n做。\n做。";

test("手改门槛之后，下一次调用就用新门槛：3 次重复在 min=5 下不该拦", async () => {
  fs.writeFileSync(CFG, JSON.stringify({ dup: { on: true, min: 3 } }));
  const p = fakePi();
  await installGuard(p);
  const first = await call(p, "tool_call", {}, ctxOf(REP));
  assert.ok(first.some((x: any) => x && x.block), "前提：min=3 时这一段判红");

  // 场外手改：门槛抬到 5，并保证 mtime 变了
  fs.writeFileSync(CFG, JSON.stringify({ dup: { on: true, min: 5 } }));
  const t = new Date(Date.now() + 5000);
  fs.utimesSync(CFG, t, t);

  const second = await call(p, "tool_call", {}, ctxOf(REP));
  assert.ok(!second.some((x: any) => x && x.block), "配置已改成 min=5，同一段文本必须重算成 clean");
  fs.rmSync(CFG, { force: true });
});

test("对照：配置没动时，同一段判红的思考两次都拦（判决不漂移）", async () => {
  fs.writeFileSync(CFG, JSON.stringify({ dup: { on: true, min: 3 } }));
  const p = fakePi();
  await installGuard(p);
  const a = await call(p, "tool_call", {}, ctxOf(REP));
  const b = await call(p, "tool_call", {}, ctxOf(REP));
  assert.ok(a.some((x: any) => x && x.block), "第一次该拦");
  assert.ok(b.some((x: any) => x && x.block), "配置没动，第二次同样该拦（现场判：同一输入同一结论）");
  fs.rmSync(CFG, { force: true });
});

test("原子替换保留相同 mtime 与大小时，下一次仍使用新配置", async () => {
  const next = CFG + ".next";
  const t = new Date(1700000000000);
  try {
    fs.writeFileSync(CFG, JSON.stringify({ dup: { on: true, min: 3 } }));
    fs.utimesSync(CFG, t, t);
    const p = fakePi();
    await installGuard(p);
    const blocks = async () => (await call(p, "tool_call", {}, ctxOf(REP))).some((x: any) => x?.block);
    assert.equal(await blocks(), true);
    const before = fs.statSync(CFG, { bigint: true });
    fs.writeFileSync(next, JSON.stringify({ dup: { on: true, min: 5 } }));
    fs.utimesSync(next, t, t);
    fs.renameSync(next, CFG);
    const after = fs.statSync(CFG, { bigint: true });
    assert.equal(after.mtimeNs, before.mtimeNs);
    assert.equal(after.size, before.size);
    assert.notEqual(after.ino, before.ino, "夹具必须替换文件而不是只改内容");
    assert.equal(await blocks(), false);
  } finally {
    fs.rmSync(CFG, { force: true });
    fs.rmSync(next, { force: true });
  }
});
