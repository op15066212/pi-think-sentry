// RPC 模式：验 strip 判决真的能走到 block 这条链路。
// 与 rpc.test.mjs 的分工：那条验 retract（撤消息 + continue），这条验 strip 的拦截分支。
// 不设 CURB_FORCE_STRIP 就只能赌模型恰好写出退化思考。
//
// 子进程脚手架在 rpc-helper.mjs：起进程、收流、等响应、汇总断言四条此前与 rpc.test.mjs
// 逐字重复，改一处忘另一处时两条测试会对同一个插件给出不同结论。
import { startPi, sendPrompt, awaitResponse, report } from "./rpc-helper.mjs";
import { createFixture } from "./rpc-fixture.mjs";

const fixture = await createFixture();
process.on("exit", () => fixture.close());

const started = Date.now();
const { child, s } = startPi({
  args: ["--mode", "rpc", "--no-session", ...fixture.args, "-e", "./src/index.ts"],
  // CURB_FORCE_EMPTY：让强制对空思考也生效。没有它，模型不发 thinking 时这条永远 SKIP，
  // 于是 strip 链路在真进程里从来没被验证过。
  env: { CURB_FORCE_STRIP: "1", CURB_FORCE_EMPTY: "1" },
  stateName: "rpcstrip",
});

// 读 stderr 必须等进程结束再整段解析（2026-11-18 实测）：原来在 data 回调里逐块做正则，
// 一行 JSON 被切成两块时永远匹配不到，于是「拦截没发生」是个假红——判据读的是分块边界，
// 不是被测行为。同一份 stderr 整段匹配就稳。
const blockedOf = (err) => {
  const out = [];
  for (const m of err.matchAll(/"h":"tool_call","kind":"(\w+)"/g)) {
    if (m[1] && m[1] !== "none") out.push(m[1]);
  }
  return out;
};

sendPrompt(
  child,
  // 提示必须把「调工具」写成硬要求（2026-11-18 实测）：原来只说「然后读它」，模型有时
  // 直接凭上下文答了 name 字段，一次工具都没调，于是「拦截没发生」是假红——判据读的是
  // 模型的选择，不是被测行为。要求「先调用 bash 再回答」之后，工具调用是必然的。
  "先用 bash 读 ./package.json，再告诉我 name 字段。在读之前不许回答。",
);

const why = await awaitResponse(child, s);
const blocked = blockedOf(s.stderr);
try { child.kill(); } catch {}

const checks = [
  ["pi 起得来并回了响应", why === "responded", why],
  ["无模块解析错误", !/ERR_MODULE_NOT_FOUND|Cannot find module|SyntaxError/.test(s.stderr), s.stderr.slice(0, 200)],
];

// 本地响应保证有非空思考和一次工具调用，缺少判决必须失败。
checks.push(["工具调用前产生 strip 判决并拦截", blocked.includes("strip"), blocked.join(" -> ") || "无判决"]);
fixture.close();
process.exit(report("rpc-strip", checks, started));
