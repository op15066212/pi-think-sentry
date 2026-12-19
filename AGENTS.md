# 维护思考检查

**工具调用前的拦截与轮结束后的签名处理分别验证。** 不用拦截结果判断答案正确性，不把签名处理说成删除历史正文。

- 入口：[代码导航](docs/for-agents/think-sentry.md)、[使用说明](README.md)和[设置来源](SETTINGS.md)。Doc Bridge 归属为 `think-sentry`。仓库设置、内置回退值和用户生效值可能不同。
- 只用合成样本或获准的副本。区分重复次数边界、语言平票与禁用状态；测试签名时按用户大轮计数。报告不含真实会话、文本片段、身份标识或本机路径。
- 在仓库根运行 `npm test` 和 `node --experimental-strip-types scripts/check-rules-coverage.mjs`。按[复核说明](dtt/inject-audit.md)另验改动涉及的功能。单元测试、宿主加载与真实使用分开报告。
