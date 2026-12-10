// 三层骨架：执行链、非单调裁决、许愿到承诺。零依赖，纯函数。
// 唯一编辑出处是 projects/three-layer/three-layer.mjs；本文件是它的类型化副本，
// 由 scripts/check-three-layer.mjs 用 SHA-256 核对，改一处就必须同步另一处。
// 分工：不判定业务对错，只提供三种形状——执行链、默认放行加例外阻断、愿望升承诺的三道门。

export const STAGE = Object.freeze({ OBSERVE: 'observe', DECIDE: 'decide', ACT: 'act', REVIEW: 'review' } as const);

export interface Falsifier {
  cmd: string;
  expectRc: 0 | 1;
}

export interface Wish {
  /** 元愿望：保留在议程上的原要求，不豁免预算或冲突。 */
  meta?: boolean;
  id: string;
  goal?: string;
  falsifier?: Falsifier | null;
  cost?: number;
  priority?: number;
  conflicts?: string[];
}

export interface BlockRule<T> {
  id: string;
  when: (item: T) => boolean;
  why: string;
}

export interface Verdict {
  verdict: 'allowed' | 'blocked';
  blockedBy: { id: string; why: string }[];
  why: string;
}

export function wish(w: Wish): Wish {
  if (typeof w.id !== 'string' || w.id === '') throw new Error('wish 需要非空 id');
  return { cost: 0, priority: 0, ...w, conflicts: [...(w.conflicts ?? [])] };
}

export function hasWitness(falsifier: unknown): boolean {
  if (!falsifier || typeof falsifier !== 'object') return false;
  const { cmd, expectRc } = falsifier as Falsifier;
  if (typeof cmd !== 'string' || cmd.trim() === '') return false;
  return expectRc === 0 || expectRc === 1;
}

export function answerSet<T>(item: T, rules: BlockRule<T>[] = []): Verdict {
  const blockedBy: { id: string; why: string }[] = [];
  for (const r of rules) {
    let hit = false;
    try { hit = r.when(item) === true; } catch (e) { hit = false; }
    if (hit) blockedBy.push({ id: r.id, why: r.why });
  }
  return {
    verdict: blockedBy.length ? 'blocked' : 'allowed',
    blockedBy,
    why: blockedBy.length ? blockedBy.map((b) => b.why).join('；') : '没有规则命中',
  };
}

export function commit(wishes: Wish[], { budget = Infinity }: { budget?: number } = {}) {
  const committed: Wish[] = [];
  const retracted: { id: string; why: string }[] = [];
  const pending: { id: string; why: string }[] = [];
  const order = [...wishes].sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0) || a.id.localeCompare(b.id));
  const eligible = order.filter((w) => {
    const why = !hasWitness(w.falsifier) ? '没有证伪条件' : (w.cost ?? 0) > budget ? '超过预算' : '';
    if (!why) return true;
    (w.meta === true ? pending : retracted).push({ id: w.id, why });
    return false;
  });
  for (const w of eligible) {
    const rivals = eligible.filter((x) => x.id !== w.id &&
      ((x.conflicts ?? []).includes(w.id) || (w.conflicts ?? []).includes(x.id)));
    if (rivals.some((x) => (x.priority ?? 0) === (w.priority ?? 0))) {
      pending.push({ id: w.id, why: '同级冲突未裁决' });
    } else if (rivals.some((x) => (x.priority ?? 0) > (w.priority ?? 0))) {
      (w.meta === true ? pending : retracted).push({ id: w.id, why: '有更高优先级的冲突路线' });
    } else if (committed.length) {
      pending.push({ id: w.id, why: '本次只执行一项；原要求仍保留' });
    } else {
      committed.push(w);
    }
  }
  return { committed, retracted, pending };
}

export type Stage<S> = (state: S) => Partial<S> | void;

export function runStages<S extends Record<string, unknown>>(
  stages: Record<string, Stage<S>>,
  initial: Partial<S> = {},
  { resumeFrom = null }: { resumeFrom?: string | null } = {},
) {
  const state = Object.assign({ trace: [], errors: [] }, initial) as unknown as S & {
    trace: { stage: string; ok: boolean }[];
    errors: { stage: string; why: string }[];
  };
  const names = Object.keys(stages);
  const at = resumeFrom ? names.indexOf(resumeFrom) : 0;
  const from = at < 0 ? 0 : at;
  for (let i = from; i < names.length; i += 1) {
    const name = names[i];
    try {
      const patch = stages[name](state);
      if (patch && typeof patch === 'object') Object.assign(state, patch);
      state.trace.push({ stage: name, ok: true });
    } catch (e) {
      state.errors.push({ stage: name, why: String(e && (e as Error).message ? (e as Error).message : e) });
      state.trace.push({ stage: name, ok: false });
      break;
    }
  }
  return { state, ok: state.errors.length === 0 };
}

export const ORDER = [STAGE.OBSERVE, STAGE.DECIDE, STAGE.ACT, STAGE.REVIEW];