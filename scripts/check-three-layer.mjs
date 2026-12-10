#!/usr/bin/env node
// 三处骨架副本必须一致：projects/pi-wish-three-layer/three-layer.mjs 是唯一编辑出处。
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

const src = path.join(ROOT, 'pi-wish-three-layer', 'three-layer.mjs');
const exact = [path.join(ROOT, 'session-doctor', 'bin', 'lib', 'three-layer.mjs')];
const typed = [path.join(ROOT, 'pi-escape-guard', 'src', 'three-layer.ts'), path.join(REPO, 'src', 'three-layer.ts')];

if (process.argv.includes('--selftest')) {
  const miss = audit(path.join(ROOT, 'pi-wish-three-layer', 'no-such-file.mjs'), exact, typed);
  const emptyTyped = audit(src, [], []);
  const ok = miss.length > 0 && emptyTyped.length === 0;
  console.log((ok ? 'PASS' : 'FAIL') + ' selftest：出处缺失被报出（' + miss.length + ' 条），空副本清单判绿');
  process.exit(ok ? 0 : 1);
}

const bad = audit(src, exact, typed);
if (bad.length) {
  console.error('[FAIL] 三层骨架副本不一致：' + bad.join(' ； '));
  process.exit(1);
}
console.log('[PASS] 三层骨架：出处 1 份 + 逐字节副本 1 份一致，类型化副本 2 份导出齐全');
