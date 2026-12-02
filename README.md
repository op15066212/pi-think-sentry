# pi-think-sentry

在工具调用前检查最近一条 assistant thinking，并在一轮结束时清理保留范围外的 thinkingSignature。插件只按明确配置的表面规则判断，不判断观点真伪，也不识别换词后的语义重复。

## 钩子

| 钩子 | 行为 |
| --- | --- |
| `tool_call` | 检查 thinking；判红时阻止调用并返回原因 |
| `turn_end` | 完整结束后，只给保留范围外的兼容消息追加去签名改写；原 JSONL 消息不动 |

插件目录：`~/.pi/agent/extensions/pi-think-sentry/`。

## 判据

| 规则 | 条件 | 结果 | 反例 |
| --- | --- | --- | --- |
| `dup` | 同一投票行出现次数达到 `dup.min` | 按判决行号执行 `strip` | 三次重复、门槛为四时放行 |
| `lang` | 非目标语言投票行多于目标语言投票行 | `retract`，不采用当前 thinking | 两类行数相等时不触发 |

空行、围栏代码、四空格或制表符缩进行不参与投票。插件注入的内部处置标记先排除。判决类型为 `none`、`strip`、`retract`；执行阶段复用判决行号，不另算一次。

## 配置

配置文件为插件目录下的 `settings.json`，首次运行生成。`tool_call` 与 `turn_end` 入口会检测文件变化并重读；改动在下一次相关钩子调用生效，不必等新会话。默认值唯一来源为 `src/defaults.ts`，完整字段和取值见 [SETTINGS.md](SETTINGS.md)。

常用项：

- `dup.min`：重复行门槛，默认 `4`。
- `lang.dir`：目标语言，默认 `zh`。
- `lang.on`：语言守护默认关闭；缺字段沿用关闭默认值，旧式字符串配置 `"zh"` / `"en"` 仍表示显式开启。
- `signature.keepTurns`：保留最近的 assistant 最小轮数，默认 `30`。
- `binding`、`intercept`、`strip`：provider 绑定、拦截和处置开关。

## 签名清理的安全边界

清理以宿主提供的当前上下文为准；旧版宿主退回当前分支。最后一条 `context_edit` 生效；隐藏消息不恢复，已有正文、工具调用及其他字段不回退。清理也纳入同一轮其他插件已经提出、尚未落盘的改写。

只清明确兼容的 `openai-completions` 消息，同时检查当前模型和历史消息元数据。Anthropic、Bedrock、OpenAI Responses、模型或协议未知时保留签名。代价是部分自定义别名不会自动清理，磁盘原消息签名也不会减少；安全性优先于清理数量。

规则的唯一可编辑源是[会话医生的签名策略模块](https://github.com/op15066212/session-doctor/blob/main/bin/lib/signature-policy.mjs)；本仓 `src/vendor/signature-policy.mjs` 是部署快照，由同步脚本生成并用摘要检查。没有跨仓绝对路径依赖。

不再以“扫过某个下标”表示清理成功：每次重新检查生效层，只有去签名记录真的保存后，下一次才不再产出。代价为每轮线性扫描当前上下文，而不是只扫新增部分。

使用 [fast-check](https://github.com/dubzzz/fast-check)（MIT，仅开发依赖）自动生成输入，并在失败时缩小反例，不自行编写随机测试器。固定种子、有限样本上限见 `test/signatureSafety.test.ts`。

## 实现边界

`src/judges.ts` 负责投票行分类与判决，`src/verdict.ts` 定义判决形状，`src/config.ts` 读取配置，`src/sentences.ts` 切句并识别内部标记。跳过清单非空时才创建 Set，行号保持为原文位置。

## 元理论
依赖类型理论：规则须有命题、证明项、反例和消去。直觉主义：通过必须由实际命令与坏样本支撑。需要从累积覆盖恢复逐项贡献时，先指名偏序格与 μ，这叫莫比乌斯反演；独立子集构成布尔格，其 μ(S)=(-1)^|S|，反演式就是容斥，称为布尔格上的莫比乌斯反演。仓内规则表位于 `src/meta.ts`。

形成：`src/meta.ts` 的规则类型；引入：`npm run verify` 返回 0；反例：单元测试坏样本；消去：`node scripts/check-rules-coverage.mjs` 独立核对规则入口。

`src/meta.ts` 的 `RULES` 一共 6 条（2 条产生判决，4 条是机制约束）。`SIGN-OFF-DTT.md` 记录指纹与签核；`node scripts/check-rules-coverage.mjs` 验证规则的独立入口和组合样本。

## 验证

```bash
npm ci
npm test
npm run verify
node scripts/check-doc-accuracy.mjs
node scripts/check-rules-coverage.mjs
```

`npm run verify` 返回 `0` 表示仓内总闸通过。规则覆盖检查要求每条规则有独立入口，并验证组合输入。

## 排错

| 现象 | 检查 |
| --- | --- |
| 没有拦截 | 检查 provider 绑定、`intercept.on` 与规则开关 |
| 判红过多 | 调整 `dup.min`，再运行 `npm run status` 检查配置与状态 |
| 配置未生效 | 检查插件目录下的 JSON 与 `npm run status`；下一次相关钩子调用会重读 |
| 签名被清理 | 调整 `signature.keepTurns` 或关闭 `signature.on` |

<!-- fp-selftest-probe -->
