import { asBool } from "../values.ts";
import { defaultsOf } from "../defaults.ts";

// 工具调用前拦截：判不合格就不让这次调用执行。
// 开关关掉之后判据照样跑，只是不拦——这样计数仍能看出「判了多少次」。
// 两行（2026-11-23）：原来四行带空行，每行都进上下文。留最短的可核对信息——
// 次数是给模型的指针，块本身一眼就能看见，不必再抄一遍。
// 提示词本身要被同等判据约束：中文、无复诵、可操作。删掉含糊的「改掉再调」——
// 模型不知道要改什么，于是下一轮原样再来一次（实测：同一句英文思考连拦三次）。
function preview(text: string): string {
  let sample = "";
  let count = 0;
  for (const ch of text) {
    if (count++ === 30) return sample + "…";
    sample += ch;
  }
  return sample;
}

export const SAY_BLOCK = (v: any) =>
  "禁止复诵：「" + preview(String(v?.ev?.blk || "")) + "」在思考里出现了 " + (v?.ev?.reps ?? "?")
  + " 次。本次调用未执行。核对是否有新增信息，保留必要差异，不重复无效尝试。";

// 说明触发条件和作用范围，语言命中不证明任务结论错误。
export const SAY_LANG = (v: any) => {
  const n = v?.ev?.lines || "几";
  const want = v?.ev?.dir === "en" ? "英文" : "中文";
  return "本次调用未执行：语言检查发现 " + n + " 行不是" + want + "。请核对配置和文本；保留代码、引文与必要术语。";
};

export default {
  name: "intercept",
  // R12：只留一个开关。boundaryMinExempt 随边界判据一起删了——那个判据是防御，不是使用者要的。
  defaults: defaultsOf("intercept"),
  configure(raw: any) {
    const r = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
    return { on: asBool(true, r.on, "intercept.on") };
  },
  // 没有判红、或开关关掉，都返回 null 表示放行。
  reason(v: any, on: any) {
    if (!on || !v || v.kind === "none") return null;
    return v.kind === "retract" ? SAY_LANG(v) : SAY_BLOCK(v);
  },
};