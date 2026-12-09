#!/usr/bin/env node
// 三处骨架副本必须一致：projects/three-layer/three-layer.mjs 是唯一编辑出处。
// 逐字节副本一处（session-doctor），类型化副本两处（两个插件）。
// 跑法：node scripts/check-three-layer.mjs            期望 rc=0
//       node scripts/check-three-layer.mjs --selftest 喂坏输入必须被报出来；期望 rc=0
// 反例：只改其中一份的任一个字符，本判据必须变红。
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.join(HERE, '..');
const ROOT = path.join(REPO, '..');
const sha = (f) => createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const NAMES = ['wish', 'hasWitness', 'answerSet', 'commit', 'runStages', 'STAGE', 'ORDER'];

export function audit(src, exact, typed) {
  const bad = [];
  if (!fs.existsSync(src)) return ['唯一出处不存在：' + src];
  const digest = sha(src);
  for (const f of exact) {
    if (!fs.existsSync(f)) { bad.push('副本缺失：' + f); continue; }
    if (sha(f) !== digest) bad.push('与出处不一致：' + f);
  }
  for (const f of typed) {
    if (!fs.existsSync(f)) { bad.push('类型化副本缺失：' + f); continue; }
    const t = fs.readFileSync(f, 'utf8');
    for (const n of NAMES) if (!t.includes(n)) bad.push('类型化副本缺导出：' + n + '（' + f + '）');
  }
  return bad;
}

const src = path.join(ROOT, 'three-layer', 'three-layer.mjs');
const exact = [path.join(ROOT, 'session-doctor', 'bin', 'lib', 'three-layer.mjs')];
const typed = [path.join(ROOT, 'pi-escape-guard', 'src', 'three-layer.ts'), path.join(REPO, 'src', 'three-layer.ts')];


// isMain 保护（2026-12-09）：check-main-guard 抓到本文件被 import 时直接跑主流程并 exit，
// import 方拿不到 audit 导出。主流程只在直接运行时执行。
const isMain = import.meta.main;

// 自检不依赖三层骨架工作区是否在这台机器上：两个用例都用本仓真实文件或必不存在的路径。
const SELF_ABSENT = path.join(ROOT, 'three-layer', 'no-such-file.mjs');
const SELF_TYPED = path.join(REPO, 'src', 'three-layer.ts');

if (isMain && process.argv.includes('--selftest')) {
  const miss = audit(SELF_ABSENT, [], []);
  const emptyTypedOk = fs.existsSync(SELF_TYPED) && audit(SELF_TYPED, [], []).length === 0;
  const ok = miss.length > 0 && (emptyTypedOk || !fs.existsSync(SELF_TYPED));
  console.log((ok ? 'PASS' : 'FAIL') + ' selftest：出处缺失被报出（' + miss.length + ' 条），空副本清单判绿');
  process.exit(ok ? 0 : 1);
}

if (isMain) {
  const bad = audit(src, exact, typed);
  if (bad.length) {
    console.error('[FAIL] 三层骨架副本不一致：' + bad.join(' ； '));
    // rc=2：本机没有三层骨架工作区（缺 three-layer/ 或 session-doctor/）——环境缺失，不是判据失败。
    const envMissing = bad.every((b) => b.includes('唯一出处不存在'));
    process.exit(envMissing ? 2 : 1);
  }
  console.log('[PASS] 三层骨架：出处 1 份 + 逐字节副本 1 份一致，类型化副本 2 份导出齐全');
}
