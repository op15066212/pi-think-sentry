// 同一插件实例连续处理不同帧，不能让上次拦截覆盖当前判断。
import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { judgeCfg, judgeThinking } from '../src/judges.ts';

const ctxOf = (think: string) => ({ sessionManager: { getEntries: () => [{ type: "message", message: { role: "assistant", content: [{ type: "thinking", thinking: think }] } }] } });
const DUP7 = "做。\n做。\n做。\n做。\n做。\n做。\n做。";
const FIX2 = "又被拦。问题在我的思考里重复「做。」多次。\n\n要避免思考里的重复行。直接写调用，少写思考。\n\n改：思考简短，不重复同一行。\n\n写。";
const FIX3 = "阻碍来自我思考里的重复行被检测。我需要不写重复行。这次直接调用，思考只写一段不重复的。";
const FIX = "我核对了配置的三处入口，它们都指向同一个文件，没有第二份。接着把判据的门槛与兜底分开写清楚，再跑一遍全量测试确认没有回归，最后把这次的错误记进历史，免得下一轮又忘。";

async function setup(t: TestContext) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sentry-replay-'));
  const paths = {
    CURB_CONFIG_FILE: path.join(dir, 'settings.json'),
    CURB_STATE_FILE: path.join(dir, 'state.json'),
    PI_THINK_SENTRY_LEDGER: path.join(dir, 'events.jsonl'),
  };
  const previous = Object.keys(paths).map(key => [key, process.env[key]] as const);
  t.after(() => {
    for (const [key, value] of previous) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    fs.rmSync(dir, { recursive: true, force: true });
  });
  Object.assign(process.env, paths);
  fs.writeFileSync(paths.CURB_CONFIG_FILE, '{}');
  const install = (await import('../src/index.ts')).default;
  const hooks: Record<string, any> = {};
  await install({ on(event: string, handler: any) { hooks[event] = handler; }, registerCommand() {} });
  assert.equal(typeof hooks.tool_call, 'function');
  let id = 0;
  return (input: string) => hooks.tool_call({ toolCallId: 'c' + (++id) }, ctxOf(input));
}

const repeated = (line: string, count: number) => Array(count).fill(line).join('\n');
function recover(first: string, ...rest: string[]) {
  return async (t: TestContext) => {
    const call = await setup(t);
    assert.ok((await call(first))?.block);
    for (const input of rest) assert.equal(await call(input), undefined);
  };
}

test('改成多行后放行', recover(DUP7, FIX2));
test('改成单行后放行', recover(DUP7, FIX3));
test('连续两条不同的有效输入都放行', recover(DUP7, FIX2, FIX3));
test('长重复行不抬高恢复门槛', recover(repeated('我核对了配置的三处入口，它们都指向同一个文件，没有第二份。', 4), FIX));
test('少量重复不延续上次拦截', recover(DUP7, '先说结论\n再列步骤\n同上\n同上'));
test('不按全局字符种类数拦截', recover(DUP7, '这一段的结论是甲。\n这一段的答案是乙。\n同上。\n同上。'));
test('长段落恢复后仍能处理短输入', recover(DUP7, FIX, '好。'));

test('17 帧固定回归：直接判定与实际工具钩子逐帧符合预期', async t => {
  // 人工样本不读取个人会话。缺失、截短、重复或只有单一结果都要失败。
  const file = new URL('./fixtures/deadlock-frames.json', import.meta.url);
  const frames: { thinking: string; blocked: boolean }[] = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.equal(frames.length, 17);
  assert.equal(new Set(frames.map(f => f.thinking)).size, 17);
  assert.equal(frames.filter(f => f.blocked).length, 8);
  const call = await setup(t);
  const cfg = judgeCfg({});
  for (const [i, { thinking, blocked }] of frames.entries()) {
    assert.ok(thinking.trim());
    assert.equal(judgeThinking(thinking, cfg).kind !== 'none', blocked, '判定器：帧 ' + (i + 1));
    assert.equal(Boolean((await call(thinking))?.block), blocked, '工具钩子：帧 ' + (i + 1));
  }
});
