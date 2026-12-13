# 旧签名何时会被清理

Pi 完成一轮后，插件对当前有效上下文生成改写条目。原始消息仍留在会话中；后续请求使用改写后的内容。更改保留轮数不会自动撤销已经写入的改写。

## 判断顺序

1. 检查本轮正常结束、开关开启、模型绑定允许处理。
2. [签名策略](../src/vendor/signature-policy.mjs)再检查消息角色、协议、服务商与模型。只接受明确匹配的 OpenAI Completions 兼容消息；Anthropic、Bedrock、OpenAI Responses 及无法识别的模型不处理。
3. 保护最近指定数量的用户大轮；对更早且符合条件的思考块移除签名字段，保留正文。已改写的消息以有效版本为准。

## 维护副本

源文件在 [session-doctor](https://github.com/op15066212/session-doctor/blob/main/bin/lib/signature-policy.mjs)。消费者使用仓库内副本，不需要安装会话医生。

在本仓库根目录运行 `node scripts/check-signature-vendor.mjs`。它核对[摘要记录](../src/vendor/signature-policy.json)，只有相邻目录存在源文件时才额外比对源文件。

维护者把两个仓库放在同一父目录后，可用 `node scripts/sync-signature-policy.mjs --from ../session-doctor/bin/lib/signature-policy.mjs` 更新副本，再运行上述检查及 `npm run verify`。不要只改摘要。

[保留轮数设置](../SETTINGS.md) · [签名边界测试](../test/signatureBoundary.test.ts)
