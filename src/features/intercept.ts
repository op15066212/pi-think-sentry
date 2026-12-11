import { asBool } from "../values.ts";
import { defaultsOf } from "../defaults.ts";

// 工具调用前拦截：判不合格就不让这次调用执行。
// 开关关掉之后判据照样跑，只是不拦——这样计数仍能看出「判了多少次」。
// 两行（2026-11-23）：原来四行带空行，每行都进上下文。留最短的可核对信息——
// 次数是给模型的指针，块本身一眼就能看见，不必再抄一遍。
// 提示词本身要被同等判据约束：中文、无复诵、可操作。删掉含糊的「改掉再调」——
// 模型不知道要改什么，于是下一轮原样再来一次（实测：同一句英文思考连拦三次）。
export const SAY_BLOCK = (v: any) =>
  "禁止复诵：「" + String(v?.ev?.blk || "").slice(0, 30) + "」在思考里出现了 " + (v?.ev?.reps ?? "?")
  + " 次。复诵不推进任务，还挤掉新内容。只留一次，删掉其余，再调用工具。";

// 语言这条判据的落点不是「回答用中文」，是「思考也用中文」。
// 原来只说「几行不是中文。改掉再调」，模型读完不知道改哪一段，于是反复撞同一堵墙。
// 现在点名对象（这一轮的思考）、给动作（整段重写）、说明理由（思考也要中文）。
export const SAY_LANG = (v: any) => {
  const n = v?.ev?.lines || "几";
  const want = v?.ev?.dir === "en" ? "英文" : "中文";
  return "禁止用" + (want === "中文" ? "英文" : "中文") + "思考：这一轮有 " + n + " 行不是" + want + "。" + want
    + "是这台机器的工作语言，思考也要用" + want + "，不只有回答。整段改成" + want + "，再调用工具。";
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