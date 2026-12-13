# 思考检查代码导航

先查看[实际设置](../../SETTINGS.md)，不要从 README 推断用户的生效值。

| 问题 | 从哪里追踪 |
| --- | --- |
| 为什么会拦 | [事件入口](../../src/index.ts) → [投票规则](../../src/judges.ts) → [提示内容](../../src/features/intercept.ts) |
| 为什么设置不同 | [配置加载](../../src/config.ts)和[内置值](../../src/defaults.ts) |
| 为什么旧签名仍在 | [模型绑定](../../src/features/binding.ts)和[签名复核](../signature-sources.md) |

只用合成文本或经授权的副本复现。不要将真实会话、原始思考片段或本机路径加入测试报告。[验证入口](../../dtt/inject-audit.md)
