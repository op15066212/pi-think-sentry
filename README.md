# pi-think-sentry

**在模型调用工具前检查最近一条思考，在一轮结束时清掉保留范围外的签名；命中规则就拦下并说明原因。**

它只看明确配置写下的表面规则：同行重复、语言方向。不判断观点真假，也不识别换词之后的语义重复。

## 两个钩子

| 钩子 | 行为 |
| --- | --- |
| `tool_call` | 检查思考；命中时阻止这次调用并返回原因 |
| `turn_end` | 一轮完整结束后，只对保留范围外的兼容消息追加去签名改写；原 JSONL（按行存的 JSON 会话文件）消息不动 |

插件目录：`~/.pi/agent/extensions/pi-think-sentry/`。

## 两条规则

| 规则 | 条件 | 结果 | 反例 |
| --- | --- | --- | --- |
| `dup` | 同一投票行出现次数达到 `dup.min` | 按判决行号执行 `strip` | 三次重复、门槛为四时放行 |
| `lang` | 非目标语言投票行多于目标语言投票行 | `retract`，不采用当前思考 | 两类行数相等时不触发 |

空行、围栏代码、四空格或制表符缩进行不参与投票；插件注入的内部处置标记先排除。判决类型只有 3 种：`none`、`strip`、`retract`。执行阶段复用判决里的行号，不另算一次。

## 配置

配置文件是插件目录下的 `settings.json`，首次运行生成。两个钩子入口都会检查文件变化并重读，改动在下一次相关调用生效，不必等新会话。默认值只有一处：`src/defaults.ts`。完整字段与取值见设置说明 `SETTINGS.md`。

常用项：

- `dup.min`：重复行门槛，默认 `4`。
- `lang.dir`：目标语言，默认 `zh`。
- `lang.on`：语言守护默认关闭；缺字段沿用关闭；旧式字符串配置 `"zh"` / `"en"` 仍表示显式开启。
- `signature.keepTurns`：保留最近多少轮 assistant，默认 `30`。
- `binding`、`intercept`、`strip`：模型绑定、拦截与处置开关。

## 清签名的安全边界

清理以宿主给的当前上下文为准；旧版宿主退回当前分支。最后一条 `context_edit` 生效；隐藏消息不恢复，已有正文、工具调用及其他字段不回退。同一轮里其他插件已提出、还没写进文件的改写也一起算。

只清明确兼容的 `openai-completions` 消息，同时看当前模型和历史消息的元数据。Anthropic、Bedrock、OpenAI 的 Responses 接口、模型或协议未知时，一律保留签名。

代价是部分自定义别名不会自动清理，磁盘上原消息的签名也不会减少；这里优先安全，不优先数量。

规则的唯一可编辑出处是 [session-doctor](https://github.com/op15066212/session-doctor) 里的签名策略模块；本仓 `src/vendor/signature-policy.mjs` 是部署副本。

副本由同步脚本生成、用摘要核对，没有跨仓的绝对路径依赖。

不再用「扫过某个下标」表示清理成功：每次都重新检查生效层，只有去签名记录真的写进文件，下一次才不再产出。代价是每轮线性扫当前上下文，而不是只扫新增部分。

用 [fast-check](https://github.com/dubzzz/fast-check)（MIT，只作开发依赖）自动生成输入，失败时缩小反例，不自己写随机测试器。固定种子与样本上限见 `test/signatureSafety.test.ts`。

## 代码分工

`src/judges.ts` 给投票行分类并出判决，`src/verdict.ts` 定义判决的形状，`src/config.ts` 读配置，`src/sentences.ts` 切句并识别内部标记。跳过清单非空时才建 Set；行号始终是原文位置。

## 执行层：这三层骨架

`tool_call` 钩子按三层骨架摆（`src/three-layer.ts`，唯一编辑出处是 `C:/Users/15066212pp/projects/three-layer/three-layer.mjs`）：

- 观察：取当前分支里最后一条 assistant 的思考原文。
- 裁决：`judgeThinking` 出判决，再过 `answerSet`；默认放行，只有「思考命中退化规则」这一条阻断。
- 行动：返回 `block` 与理由；命中但被放行的，把计数落一次状态。
- 复核：拒绝时写回执与计数。

怎么验：跑 `node scripts/check-three-layer.mjs`，它比三处骨架是否一致；改一处不同步就红。

许愿本身是元理论加元要求，不可退让：骨架里标 `meta: true` 的愿望不受预算与冲突约束，缺证伪条件时进 `pending` 留档而不被撤回。判据 `node --test projects/three-layer/meta-wish.test.mjs` 期望 4 条全过。

## 元理论与签核

- 依赖类型理论：每条规则要有命题、证明项（命令加期望退出码）、反例、消去办法。
- 直觉主义：通过必须由实际命令与坏样本撑起来。
- 莫比乌斯反演：需要把累积量拆回逐项时，先指明偏序格与 μ 函数。
- 布尔格上的莫比乌斯反演：子集按包含排序时 μ(S)=(-1)^|S|，反演式就是容斥。

形成来自 `src/meta.ts` 的规则类型；引入靠 `npm run verify` 返回 0；反例是单元测试里的坏样本；消去靠 `node scripts/check-rules-coverage.mjs` 独立核对规则入口。

`src/meta.ts` 的 `RULES` 一共 6 条（2 条产生判决，4 条是机制约束）。签核与指纹记录在 `SIGN-OFF-DTT.md` 与 `SIGN-OFF.md`。

## 自己验一遍

```bash
npm ci
npm test
npm run verify
node scripts/check-doc-accuracy.mjs
node scripts/check-rules-coverage.mjs
```

`npm run verify` 返回 `0` 表示仓内总检查通过。规则覆盖检查要求每条规则有独立入口，并验组合输入。

## 排错

| 现象 | 检查 |
| --- | --- |
| 没有拦截 | 看模型绑定、`intercept.on` 与规则开关 |
| 拦得太多 | 调 `dup.min`，再跑 `npm run status` 看配置与状态 |
| 配置没生效 | 看插件目录下的 JSON 与 `npm run status`；下一次相关调用会重读 |
| 签名被清理 | 调 `signature.keepTurns` 或关掉 `signature.on` |

<!-- fp-selftest-probe -->