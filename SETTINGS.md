# 检查生效配置

在 Pi 输入 `/think-sentry json`，先看实际文件位置、读取问题及被拒的值。默认读插件根目录的 [settings.json](settings.json)，也可用 `CURB_CONFIG_FILE` 指向单独文件。下一次工具调用或轮结束会检查配置版本；即使编辑器替换文件时保留原修改时间，也能发现文件已换。未变化时复用已解析的配置。

## 文件和默认值不是一回事

下表列出[代码默认值](src/defaults.ts)。仓库随附文件将 `binding.allowGateway` 设为 true，其余默认项相同。不要把允许网关理解为允许清理所有模型的签名。

需要从内置默认值开始时，可复制以下完整配置。已有配置先备份。

```json
{
  "intercept": { "on": true },
  "dup": { "on": true, "min": 4 },
  "lang": { "on": false, "dir": "zh" },
  "signature": { "on": true, "keepTurns": 3 },
  "strip": { "on": true, "min": 4 },
  "binding": { "allowGateway": false }
}
```

| 设置 | 内置值 | 用途 |
| --- | --- | --- |
| `intercept.on` | true | 是否在工具调用前检查并拦截。 |
| `dup.on` | true | 检查重复行。 |
| `dup.min` | 4 | 同一有效行达到几次算重复。 |
| `lang.on` | false | 是否检查语言。旧格式直接写语言字符串表示开启。 |
| `lang.dir` | zh | 中文用 zh，英文用 en。检查的是表面特征，不是翻译质量。 |
| `signature.on` | true | 在兼容的模型和协议下清理旧签名。 |
| `signature.keepTurns` | 3 | 按用户消息划分大轮。0 不保护最近轮次；null 表示全部保留。 |
| `binding.allowGateway` | false | 未知网关是否允许进入后续兼容性检查。 |
| `strip.on` | true | 删行模块配置，不代表当前工具调用入口会改写正文。 |
| `strip.min` | 4 | 删行模块的门槛；高于重复阈值且两者开启时会报告 strip-gt-dup。 |

## 常用命令

- 查看单项：`/think-sentry dup`。
- 开启语言检查：`/think-sentry lang dir zh`，再执行 `/think-sentry lang on`。关闭用 `/think-sentry lang off`。
- 保护最近五个用户大轮：`/think-sentry signature keepTurns 5`。这不是五次工具调用。
- 只关拦截：`/think-sentry intercept off`。恢复用 `/think-sentry intercept on`。开关命令后不加 true 或 false。

## 数据位置

`CURB_STATE_FILE` 指定状态文件，`PI_THINK_SENTRY_LEDGER` 指定拦截记录。默认分别在插件目录的 state.json 和 ledger 子目录中。配置、状态和记录是三种文件，删除记录不会改设置。共享诊断信息前请移除原始文本、路径及会话标识。

[返回使用说明](README.md)
