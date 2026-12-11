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
  const assistants = entries.filter(e => e?.type === "message" && e.message?.role === "assistant");
  const lastEdit = new Map<string, Entry>();
  for (const e of entries) if (e?.type === "context_edit" && typeof e.targetId === "string") lastEdit.set(e.targetId, e);
  const out: Edit[] = [];
  // 无穷 = 一条都不清：boundary 直接落到末尾。
  const keep = Number.isFinite(keepTurns) ? Math.max(0, Math.floor(keepTurns)) : assistants.length;
  const boundary = Math.max(0, assistants.length - keep);
  for (let i = 0; i < boundary; i++) {
    const e = assistants[i];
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
