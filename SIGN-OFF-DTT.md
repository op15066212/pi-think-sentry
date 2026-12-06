# 签核 · 依赖类型理论作为唯一元理论

- 元理论写在 `README.md`。
- 检查能跑：`node verify-dtt.mjs` 返回 0。
- 指纹对得上：一旦变了签名作废，要重签。

| 项 | 值 |
| --- | --- |
| 目标 | `.pi/agent/extensions/pi-think-sentry` |
| 文档 | `README.md` |
| 怎么验 | `node verify-dtt.mjs` → 期望 rc=0 |
| 坏样本 | `node verify-dtt.mjs --selftest` → 期望 5/5 全红 |
| 指纹一致 | `node scripts/check-dtt-fingerprint.mjs` → 期望 rc=0；本表那行与现值不同就红 |
| 指纹 | `471b0510b39c7ef9fb8740a74e91f9e1128c9bf12c1dd7f75e47672a9a81497c` |
| 既有测试 | `npm test` |
| sorry | 无 |

## 乙方（改动方）

| 项 | 内容 |
| --- | --- |
| 改了什么 | README 按当前钩子、配置生效时机、检查边界与验证入口重写；保留 `settings.json` 里已有的未提交配置改动。 |
| 2026-11-26 重签 | 取条目从文件全集改成当前分支：tab 报「条目不存在」，根本原因是清签名时指向了废弃分支。新增分支模块与坏样本。 |
| 2026-11-26 重签（二） | README 的配置生效说明改成与代码一致：按文件修改时间现读，不是靠会话开始。 |
| 2026-11-27 重签 | 签字行记的指纹过期，两个文件与 main 逐字节相同，所以只改签字行。 |
| 2026-11-27 重签（三） | README 的验证步骤补 `npm ci`：不装依赖会红在两条 tsc 用例上，那是环境缺失不是代码坏。 |
| 2026-11-27 重签（四） | 规则条数从七条改成六条（2 条出判决 + 4 条约束机制），并加一条对拍这个数的检查。 |
| 怎么验 | `npm run verify` → rc=0（签字行里记这一次的实跑结果） |
| 指纹取法 | `node verify-dtt.mjs --fingerprint`：`README.md` 与 `verify-dtt.mjs` 两个文件的 sha256 |
| 宣布不了收敛 | 下表空着等甲方 |

## 甲方（复核方）

复核命令两条：`node verify-dtt.mjs --fingerprint` 与 `node scripts/check-dtt-fingerprint.mjs`。输出与上表逐字符相同，才算盘上没有事后改动。

| 项 | 填什么 |
| --- | --- |
| 复核时刻 | |
| 结论 | |
| 签名 | |
