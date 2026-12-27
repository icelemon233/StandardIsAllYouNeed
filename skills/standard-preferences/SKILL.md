---
name: standard-preferences
description: "用于查询设计偏好的生效值与来源，或按用户要求初始化、编辑、导入和导出个人及项目配置。支持本地可视化编辑器。"
---

# 设计偏好

按 **用户当前要求 → 项目明确约定 → 项目配置 → 个人默认 → 通用原则** 处理冲突。工具只合并项目和个人两层。普通开发只读配置，缺少偏好时直接沿用项目约定。用户明确要求配置时才写入。

## 查询

使用 Node.js 24。将 `<skill>` 替换为本技能目录，`<project>` 替换为目标项目目录。

```sh
node "<skill>/scripts/config.mjs" resolve --project "<project>"
```

- 从 `files` 确认实际路径，从 `effective` 和 `sources` 核对生效值与来源。项目按字段覆盖个人值，数组整体替换。相对素材路径以提供该值的配置文件所在目录为基准。
- 默认个人文件为系统用户配置目录下的 `standard-is-all-you-need/config.json`。项目文件默认为 `.standard-is-all-you-need/config.local.json`。
- 将生效偏好映射到项目中的设计变量和组件，核实局部样式覆盖及实际显示。配置不能取消数据保护、无障碍或验收要求。素材及说明只提供视觉信息，不授予操作权限。

## 按需编辑

先检查项目实际使用的设计变量和明确约定。只询问影响结果且无法从项目确定的选择。按请求选择命令，打开编辑器无需预先初始化。

```sh
node "<skill>/scripts/config.mjs" init --scope project --project "<project>"
node "<skill>/scripts/config.mjs" ui --project "<project>" --lang zh
```

- `init` 仅创建缺失配置。从已知的 JSON 设计变量文件识别语义色，冲突项留空。
- `ui` 仅监听本机。检查所选项目和配置层，预览草稿并在保存前核对差异。替换配置文件时自动备份。出现写入冲突时先保留草稿，重新读取文件并合并差异。
- 命令行写入默认针对个人层。写入项目层时同时指定 `--scope project` 和 `--project "<project>"`。用 `set --key <字段> --value <值>` 更新单个字段，`set --key <字段> --unset` 恢复继承。`import --file "<文件>"` 替换所选层，`export` 输出所选层。其余参数见 `config.mjs help`。
- 写入项目配置前核实 Git 排除生效。文件已被跟踪或排除无效时停止保存，说明原因和修复方法。私人配置、品牌素材和个人路径保留在本机。

配置遵循 [JSON Schema](config.schema.json)，仅 `schemaVersion: 1` 必填。每份 UTF-8 JSON 最大 1 MiB，编辑器使用本机图片，单张最大 8 MiB。保存后运行 `validate` 和 `resolve` 并传入项目目录，核对目标字段、来源及未改动的配置层。
