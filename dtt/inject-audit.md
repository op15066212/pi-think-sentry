# 规则变更审计

## 运行依赖与开发工具分开

原错误：scripts/check-runtime-deps.mjs 把 fast-check 这样的测试库当作运行依赖禁止。现约束保留运行依赖不得缺部署载荷，开发面允许已核验的 fast-check。

证明项：`node scripts/check-runtime-deps.mjs --selftest`，期望 rc=0；fast-check 放入 dependencies 为红、放入 devDependencies 为绿，三个运行字段分别有坏样本。

## 签名清理的完成条件

原错误：用增量水位代替保存结果，且从原消息生成替换。现按最后生效内容计算，null 不恢复；已保存记录才影响下一次结果。未知协议及模型保留签名。

证明项：`node --experimental-strip-types --test test/signatureSafety.test.ts test/signatureBoundary.test.ts test/hostProjection.test.ts`，期望 rc=0；覆盖正文回退、隐藏恢复、失败提案不再重试三个具体反例。第二入口为宿主投影和会话医生离线实现。
