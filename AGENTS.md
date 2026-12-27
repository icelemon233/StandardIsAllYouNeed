# StandardIsAllYouNeed

## 维护

- 中文技能位于 `skills/<name>`，英文技能位于 `locales/en/skills/<name>`。保持目录名、入口名称和调用名一致。每个技能可独立安装，引用文件限于本技能目录。跨阶段工作从 `standard-workflow` 选择实际需要的步骤。
- 每次更新直接替换失效内容，核对中英文入口、引用、界面元数据、命令示例和首页。只写当前有效的做法。视觉表达避免多余标签与重复说明。将应用专属设计留在对应项目。
- 修改脚本、配置格式或编辑器后，核对两版差异，从确认的来源执行 `node scripts/sync.mjs zh` 或 `node scripts/sync.mjs en`。同步范围由 [suite.mjs](scripts/suite.mjs) 定义。自然语言和技能元数据分别维护。新增阶段时更新清单、流程入口、首页与测试。
- 使用 Node.js 24 和 Git，运行 `node scripts/check.mjs`。单个入口用 `node scripts/validate.mjs --package skills/<name>` 校验。检查改动后的实际行为，用隔离反例证明回归测试能识别问题。涉及编辑器时实测草稿、继承、冲突和保存；桌面协调测试使用独立状态目录。
- 真实偏好、个人素材、运行凭据、界面证据和临时结果保留在公开源码之外。维护技能不自动触发产品巡检、修改日常配置或发布。

## Maintenance

- Keep Chinese skills in `skills/<name>` and English skills in `locales/en/skills/<name>`. Match folder, entry, and invocation names. Keep each package self-contained. Use `standard-workflow` to select relevant stages.
- Replace superseded material in place. Check both editions, references, UI metadata, command examples, and the README. Document only current behavior. Keep labels concise and product-specific design in its project.
- Review both editions before synchronizing scripts, schema, or editor files with `node scripts/sync.mjs zh` or `node scripts/sync.mjs en` from the chosen source. See [suite.mjs](scripts/suite.mjs) for the inventory. Maintain translations and skill metadata individually. Update the inventory, workflow, README, and tests when adding a stage.
- With Node.js 24 and Git, run `node scripts/check.mjs`. Validate one skill using `node scripts/validate.mjs --package skills/<name>`. Test observable behavior and failing examples. Exercise drafts, inheritance, conflicts, and saving for editor changes. Use isolated state directories for desktop coordination tests.
- Keep real preferences, private assets, credentials, UI evidence, and temporary outputs outside public source. Skill maintenance alone does not trigger product audits, change daily configuration, or authorize publishing.
