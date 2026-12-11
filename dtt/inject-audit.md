# 规则变更审计

本文件只写当前成立的判定条件：不放过程记录，不放日期，也不放走过的弯路。

## 元理论：四条主线 + 执行层

唯一元理论是可废止推理的形式化（非单调 + TMS + Dung + AGM）：结论可被新证据推翻；没有本回合跑过的命令作证，不得声称完成。

执行层是三层骨架，唯一编辑出处 `C:/Users/15066212pp/projects/three-layer/three-layer.mjs`：

- 执行链管流程：观察→裁决→行动→复核，状态可导出、可从断点续跑。
- 默认放行加例外阻断管取舍：命中规则才拒绝，理由写进返回。
- 许愿到承诺管立项：没有证伪条件的愿望升不成承诺。

三处副本是否一致由本仓 `node scripts/check-three-layer.mjs` 判，期望 rc=0；`--selftest` 喂不存在的出处必须报红。

## 运行依赖与开发工具分开

约束：运行依赖不得缺部署载荷；开发面允许已核验的 fast-check。`scripts/check-runtime-deps.mjs` 按 dependencyKind 分开判，测试库只允许出现在 devDependencies。

- 证明项：`node scripts/check-runtime-deps.mjs --selftest`，期望 rc=0。
- 第二入口：`node scripts/check-runtime-deps.mjs` 与 `npm run verify`，期望都是 0。
- 反例：fast-check 放进 dependencies 为红，放进 devDependencies 为绿；三个运行字段各有坏样本。

## 签名清理的完成条件

约束：按最后生效内容计算替换，不用增量位置。null 不恢复；只有已保存的记录才影响下一次结果。未知协议与模型保留签名。

证明项：`node --experimental-strip-types --test test/signatureSafety.test.ts test/signatureBoundary.test.ts test/hostProjection.test.ts`，期望 rc=0。

反例覆盖三件：正文回退、隐藏消息恢复、失败提案被反复重试。第二入口是宿主投影与会话医生的离线实现。

## 语言守护默认关闭

命题：首次生成配置、缺字段、坏配置以及检查的默认入口都关闭语言守护；显式开启仍走原来的语言规则。默认值只在 `src/defaults.ts` 声明，配置回退与检查都从它读。

证明项：`node --experimental-strip-types --test test/config.test.ts test/install.test.ts`，期望 rc=0。

反例：只改默认模板，却让缺字段的 configure 仍返回 true。第二入口：配置文档检查与 `npm run verify`，期望 rc=0。

## 语言配置兼容

命题：语言守护没配置时默认关闭；显式旧格式 `"zh"` / `"en"` 仍是使用者的配置，应保持开启。

证明项：`node --experimental-strip-types --test test/config.test.ts`，期望 rc=0；同一文件分别核对 `DEFAULTS.lang.on === false` 与 `lang.configure("zh"/"en").on === true`。

反例有两面：把旧格式字符串默认改成关闭，既有配置会无提示失效；把空配置改成开启，违反默认关闭。第二入口：`npm run verify`，期望 rc=0。

## 拦截理由本身是提示词

命题：写进模型上下文的拦截理由要过一遍判它自己的判据——中文、不复诵、给一个能执行的动作。

- 证明项：`node --experimental-strip-types --test test/self.test.ts`，期望 2 pass、rc=0。
- 反例：把理由写成「改掉再调」这类空动作时模型下一轮重犯同一错（同一句英文思考连拦三次）；真复诵三次时理由拼进去会自己判红。
- 消去：`test/self.test.ts` 同时验「理由自身判 none」与「真贴三次判 strip」两个方向。

## 形式化验证（Lean 4）

命题：本文件写的判定规则有可计算的模型，与代码同构的那一层由定理固定，不靠读注释相信。

- 证明项：`cd C:/Users/15066212pp/.pi/agent/formal && lake build` → 期望 rc=0。
- 模型：`~/.pi/agent/formal/Formal/Dup.lean`；定理：red_empty、red_at_min、red_below。
- 反例：把阈值比较改成相反方向、或换一种计数办法，对应定理不再成立，文件内已列出。
- 边界：形式化覆盖判定模型（计数、阈值、容斥），不覆盖整仓语义；实现与模型的一致性由本仓测试与总检查支撑。模型文件在 `~/.pi/agent/formal/Formal/`，模块名与定理名可在盘上核对。
