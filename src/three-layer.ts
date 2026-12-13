// 本插件内部执行流程。规则由调用方提供；本仓测试直接验证阶段与阻断行为。
export const STAGE = Object.freeze({ OBSERVE: 'observe', DECIDE: 'decide', ACT: 'act', REVIEW: 'review' } as const);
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