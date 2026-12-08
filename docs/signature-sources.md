# 签名清理的来源与检查

通用测试复用 fast-check；上下文投影复用 Pi 宿主。这里只保留针对 thinkingSignature 的专用策略，不重写会话存储、分支或随机测试框架。

## 来源

- Pi 会话格式：context_edit 只影响未来上下文；最新改写生效，null 表示隐藏，不改原消息元数据。
- 出处：Pi 仓库的 `packages/coding-agent/docs/session-format.md`。

- 本机同一份文档在 `C:/Users/15066212pp/AppData/Roaming/npm/node_modules/@earendil-works/pi-coding-agent/docs/session-format.md`。
- [fast-check](https://github.com/dubzzz/fast-check)：MIT，开发版本 `4.11.0`；用 Context7（文档检索服务）核对该版本的 `seed`、`numRuns` 与反例缩减接口。
- 签名策略的唯一编辑出处：会话医生的 `bin/lib/signature-policy.mjs`。本仓的副本在 `src/vendor/signature-policy.mjs`，用 `SHA-256` 摘要核对。

同步要在两个仓库相邻的布局下运行：

```bash
node scripts/sync-signature-policy.mjs --from ../session-doctor/bin/lib/signature-policy.mjs
node scripts/check-signature-vendor.mjs
node --experimental-strip-types --test test/signatureSafety.test.ts test/signatureBoundary.test.ts test/hostProjection.test.ts
```

三条期望都是 rc=0。最后一条用已安装宿主的 buildSessionProjection 再算一次；没有宿主就明确显示跳过。

可用 `PI_HOST_ENTRY` 指定宿主入口文件，不把跳过报成已验证。

## 安全条件

| 命题 | 怎么验（期望） | 反例 | 第二入口 |
| --- | --- | --- | --- |
| 已隐藏消息不恢复 | signatureSafety.test.ts，rc=0 | 最新替换为 null，却从原消息生成替换 | 宿主投影里没有这条消息 |
| 只移除目标字段 | signatureSafety.test.ts，rc=0 | 清签名时覆盖最新正文或丢掉工具调用 | 会话医生的 check-signature-semantics.mjs |
| 不同插件的同轮提案保留 | signatureBoundary.test.ts，rc=0 | 清理基于原消息，覆盖其他插件的新回答 | 最新提案与最终提案逐字段比较 |
| 保存后重复执行零新增 | signatureSafety.test.ts，rc=0 | 扫描位置前移但记录没保存，下一次永不重试 | 宿主投影后再规划一次 |

这些检查是有限输入下的工程证据，不是所有 provider 的形式化兼容性证明。

未知协议与模型不自动清理：只认 openai-completions 与策略明确识别的模型族，代价是保留部分本可清掉的签名。
