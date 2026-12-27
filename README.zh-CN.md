# StandardIsAllYouNeed

[English](./README.md) | 简体中文

这套工具包含 11 个面向编程助手的技能。开发新功能时，用 [`$standard-workflow`](skills/standard-workflow/SKILL.md) 串联需求、实现和验证。审查代码、验收界面或准备发布时，也可以只调用对应的技能。各阶段都遵循项目的技术栈与设计约定。

## 安装到 Codex

准备好 Git 和 Node.js 24.x 的最新维护版本，将仓库克隆到打算长期保留的目录。安装器会把技能链接到这份源码，拉取仓库更新后，已链接的技能也会同步更新。

```sh
git clone https://github.com/icelemon233/StandardIsAllYouNeed.git
cd StandardIsAllYouNeed
node scripts/install.mjs --lang zh --dry-run
node scripts/install.mjs --lang zh
```

带 `--dry-run` 的命令会列出每个技能的来源和目标位置。安装器先检查全部目标，再在 `$CODEX_HOME/skills` 或 `~/.codex/skills` 中创建链接。遇到冲突时会停止并保留已有技能。刷新技能列表或开启新会话后，可以在项目中试试下面的请求。

```text
用 $standard-workflow 给导出功能增加取消操作，保留现有文件格式。
验证取消后没有残留的不完整文件，重试后导出的文件可以正常打开。
```

<details>
<summary>按需安装、切换语言或使用其他编程助手</summary>

如果只需要界面设计和验收，在仓库目录中用以下命令代替全量安装命令。

```sh
node scripts/install.mjs --lang zh standard-design standard-ui-audit
```

默认安装中文版。选择英文版时使用 `--lang en`。同一目录中的同名技能只安装一种语言，使用 `--target "<目录>"` 可指定其他安装位置。

使用其他编程助手时，按照它的说明导入[中文](skills)或[英文](locales/en/skills)目录下的完整技能子目录。支持读取文件的助手也可以直接读取对应的 `SKILL.md`。

</details>

## 选择技能

| 技能 | 用途 |
| --- | --- |
| [`standard-workflow`](skills/standard-workflow/SKILL.md) | 选择任务所需的开发阶段，传递验收条件和验证结果。 |
| [`standard-requirements`](skills/standard-requirements/SKILL.md) | 明确需求范围、使用场景和可验证的预期。 |
| [`standard-architecture`](skills/standard-architecture/SKILL.md) | 比较技术方案，确定数据归属、接口和恢复方式。 |
| [`standard-preferences`](skills/standard-preferences/SKILL.md) | 查询偏好的生效值和来源，使用本地编辑器调整个人与项目配置。 |
| [`standard-design`](skills/standard-design/SKILL.md) | 设计响应式布局、控件状态和键盘操作。 |
| [`standard-implementation`](skills/standard-implementation/SKILL.md) | 开发功能、修复缺陷，验证受影响的调用路径。 |
| [`standard-review`](skills/standard-review/SKILL.md) | 审查代码变更，定位可复现的缺陷和回归风险。 |
| [`standard-testing`](skills/standard-testing/SKILL.md) | 验证功能、数据完整性、性能和构建产物。 |
| [`standard-ui-audit`](skills/standard-ui-audit/SKILL.md) | 实际操作界面，按页面、组件和状态报告覆盖范围。 |
| [`standard-docs`](skills/standard-docs/SKILL.md) | 编写使用指南、接口说明和项目 README。 |
| [`standard-release`](skills/standard-release/SKILL.md) | 核对安装包、部署和回滚方案，执行已授权的交付操作。 |

## 验收界面

```text
用 $standard-ui-audit 检查设置页和导出页的页签。
按项目设计核对鼠标悬停、方向键切换和焦点提示。
列出缺陷和未测状态，只检查，不修改应用。
```

助手会根据[界面检查清单](skills/standard-ui-audit/references/checklist.md)安排用例。实测需要能访问运行中的界面，并具备可用的操作工具。可选的[覆盖报告](skills/standard-ui-audit/references/report.md)会指出漏测、构建版本不匹配，以及必测项被标为不适用等问题。

## 验证技能包

在仓库根目录运行 `node scripts/check.mjs`，校验两种语言版本、独立安装流程、配置工具和验收脚本。

[维护说明](AGENTS.md) · [MIT 许可证](LICENSE)
