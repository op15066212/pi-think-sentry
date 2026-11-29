# 规则变更审计

## 运行依赖与开发工具分开

原错误：scripts/check-runtime-deps.mjs 把 fast-check 这样的测试库当作运行依赖禁止。现约束保留运行依赖不得缺部署载荷，开发面允许已核验的 fast-check。

证明项：`node scripts/check-runtime-deps.mjs --selftest`，期望 rc=0；fast-check 放入 dependencies 为红、放入 devDependencies 为绿，三个运行字段分别有坏样本。

## 签名清理的完成条件

原错误：用增量水位代替保存结果，且从原消息生成替换。现按最后生效内容计算，null 不恢复；已保存记录才影响下一次结果。未知协议及模型保留签名。

证明项：`node --experimental-strip-types --test test/signatureSafety.test.ts test/signatureBoundary.test.ts test/hostProjection.test.ts`，期望 rc=0；覆盖正文回退、隐藏恢复、失败提案不再重试三个具体反例。第二入口为宿主投影和会话医生离线实现。

## 语言守护默认关闭

命题：首次生成配置、缺字段、坏配置及判据默认入口均关闭语言守护；显式开启仍执行原语言规则。默认值只在 src/defaults.ts 声明，配置回退与判据从它读取。

证明项：`node --experimental-strip-types --test test/config.test.ts test/install.test.ts`，期望 rc=0。反例：只改默认模板却让缺字段的 configure 仍返回 true。第二入口：配置文档检查与 `npm run verify`，期望 rc=0。

## 语言配置兼容

命题：语言守护的无配置默认值为关闭；显式旧格式 `"zh"` / `"en"` 仍表示使用者配置，应保持开启。

证明项：`node --experimental-strip-types --test test/config.test.ts`，期望 rc=0；同一文件分别断言 `DEFAULTS.lang.on === false` 与 `lang.configure("zh"/"en").on === true`。反例：把旧格式字符串默认改为关闭，会让既有配置无提示失效；把空配置改为开启，会违反默认关闭。第二入口：`npm run verify`，期望 rc=0。
