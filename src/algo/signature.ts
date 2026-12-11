// Online adapter for the shared signature-only policy. No filesystem writes.
import { canCleanSignature, effectiveContent, hasThinkingSignature, stripThinkingSignatures } from "../vendor/signature-policy.mjs";
export type Entry = { id?: string; type?: string; message?: any; targetId?: string; replacement?: { content: any } | null };
export type Edit = { type: "context_edit"; targetId: string; replacement: { content: any[] } };
export const hasSignature = (e: Entry): boolean => e?.type === "message" && e.message?.role === "assistant" && hasThinkingSignature(e.message.content);
export function stripOne(content: any[]): any[] {
  const cleaned = stripThinkingSignatures(content);
  return Array.isArray(cleaned) ? cleaned : content;
}

/** Latest branch edit wins; omitted messages stay omitted. Unknown protocols are untouched. */
export function planSignatureCleanup(entries: readonly Entry[], keepTurns: number): Edit[] {
  const lastEdit = new Map<string, Entry>();
  for (const e of entries) if (e?.type === "context_edit" && typeof e.targetId === "string") lastEdit.set(e.targetId, e);
  const out: Edit[] = [];
  // 2026-12-11 用户要求：轮次按「大轮」算 —— 一条 user 消息是一个大轮，不是一条 assistant 消息。
  // 之前 keepTurns 数的是 assistant 条数（300 条 ≈ 150 个大轮），于是「最近 3 轮」在界面上
  // 看起来清不动、或者清到了用户正在看的那一轮。现在 boundary = 最近 keepTurns 个 user 消息
  // 中最早那一条的位置，它之前的 assistant 才清。
  // 无穷 = 一条都不清（boundary 落到 0）。
  const keep = Number.isFinite(keepTurns) ? Math.max(0, Math.floor(keepTurns)) : 0;
  let boundary = entries.length;
  if (!Number.isFinite(keepTurns)) {
    boundary = 0;
  } else if (keep <= 0) {
    boundary = entries.length;
  } else {
    let seen = 0;
    boundary = 0;
    for (let i = entries.length - 1; i >= 0; i -= 1) {
      if (entries[i]?.message?.role === "user") {
        seen += 1;
        if (seen >= keep) { boundary = i; break; }
      }
    }
  }
  for (let i = 0; i < boundary; i++) {
    const e = entries[i];
    if (e?.type !== "message" || e.message?.role !== "assistant") continue;
    if (!e.id || !canCleanSignature(e.message)) continue;
    const content = effectiveContent(e, lastEdit.get(e.id));
    if (!hasThinkingSignature(content)) continue;
    out.push({ type: "context_edit", targetId: e.id, replacement: { content: stripOne(content) } });
  }
  return out;
}

// Compatibility entry point. Re-evaluate latest edits instead of trusting a stale index waterline:
// another extension, a branch change or an unpersisted proposal can alter older effective content.
export type CleanupState = { boundary: number };
export function planSignatureCleanupIncremental(entries: readonly Entry[], keepTurns: number, _state: CleanupState, _tailWindow = 512): { edits: Edit[]; state: CleanupState } {
  return { edits: planSignatureCleanup(entries, keepTurns), state: { boundary: 0 } };
}
