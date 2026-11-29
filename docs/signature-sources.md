# 签名清理的来源与检查

通用测试复用 fast-check；上下文投影复用 Pi 宿主。这里只保留针对 thinkingSignature 的专用策略，不重写会话存储、分支或随机测试框架。

## 来源

- [Pi 会话格式](https://github.com/earendil-works/pi/blob/b9aae35961ad04dac4eba04fd64e66678efe9d12/packages/coding-agent/docs/session-format.md)：context_edit 只影响未来上下文，最新改写生效，null 隐藏，不改原消息元数据。
- [fast-check](https://github.com/dubzzz/fast-check)：MIT，开发版本 `4.11.0`；Context7 对该版本确认 `fc.assert` 的 `seed`、`numRuns` 和反例缩减接口。
- 签名策略唯一编辑源：session-doctor 的 `bin/lib/signature-policy.mjs`；本仓保存可独立部署的快照与 SHA-256。

同步（从两个仓库相邻的布局运行）：

```bash
node scripts/sync-signature-policy.mjs --from ../session-doctor/bin/lib/signature-policy.mjs
node scripts/check-signature-vendor.mjs
node --experimental-strip-types --test test/signatureSafety.test.ts test/signatureBoundary.test.ts test/hostProjection.test.ts
```

三条期望均为 rc=0。最后一条通过已安装宿主的 buildSessionProjection 再算一次；没有宿主则明确显示跳过，可用 `PI_HOST_ENTRY` 指定宿主 dist/index.js，不把跳过报成已验证。

## 安全条件

| 命题 | 证明项（期望） | 反例 | 第二入口 |
| --- | --- | --- | --- |
| 已隐藏消息不恢复 | signatureSafety.test.ts，rc=0 | 最新 replacement 为 null，却从原消息生成替换 | 宿主 projection 无消息 |
| 只移除目标字段 | signatureSafety.test.ts，rc=0 | 清签名时覆盖最新正文或丢 toolCall | 会话医生 check-signature-semantics.mjs |
| 不同插件的同轮提案保留 | signatureBoundary.test.ts，rc=0 | 清理基于原消息，覆盖其他插件的新回答 | 最新提案与最终提案逐字段比较 |
| 保存后重复执行零新增 | signatureSafety.test.ts，rc=0 | 扫描水位前移但记录没保存，下一次永不重试 | 宿主 projection 后再次规划 |

这些检查是有限输入下的工程证据，不是所有 provider 的形式化兼容性证明。未知协议与模型不自动清理；只认 openai-completions 和策略明确识别的模型族，代价是保留部分可清签名。
