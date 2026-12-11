# think-sentry

覆盖：本仓根

- 目的：思考链哨兵。两条判据（`dup` 同一行复诵、`lang` 语言不匹配）；判红后删行或撤回该轮；判决追写 `ledger/judgments.jsonl`。
- 机器判据：`npm run verify`（= `npm test` + 指纹自检 + 总闸 `scripts/gate.mjs`）
- 能改哪里：这个仓内的文件；跨仓改动要先说明那是另一个 ownership。

## 元理论与执行层

最高准则是宪法两条：可废止推理 + 直觉主义。结论可被新证据推翻（先改结论不改证据），没有本回合跑过的命令作证不得声称完成。三个自定义资产与它们的文档都按这两条判成立。

执行层是三层骨架，见下。依赖类型理论只当工具：每条规则要有命题、证明项、反例、消去办法。

## 执行层：三层骨架

`tool_call` 钩子按三层骨架摆（`src/three-layer.ts`）：观察取最后一条思考、裁决 `judgeThinking` 再走 `answerSet`、行动返回 block、复核写回执。

骨架的唯一编辑出处是 `C:/Users/15066212pp/projects/three-layer/three-layer.mjs`；改一处不同步，`node scripts/check-three-layer.mjs` 就红。

## 改之前

- 先跑上面那条，拿到当前 rc；改完同一条必须还是 0。
- 只跑好样本会绿的不算判据：带 `--selftest` 的必须一起跑（总闸已经这么做）。
- 改 `README.md` 会让它的 sha256 变，`scripts/check-dtt-fingerprint.mjs` 会红。按 `node verify-dtt.mjs --fingerprint` 的新值更新 `SIGN-OFF-DTT.md` 后重签。
- 配置默认值只有一处：`src/defaults.ts` 的 `DEFAULTS`。`SETTINGS.md` 与它不一致时以代码为准。
