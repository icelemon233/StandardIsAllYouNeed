# 核对验收覆盖范围

按需使用 Node.js 24 运行[覆盖检查](../scripts/audit-report.mjs)。在私有测试目录保存两份 UTF-8 JSON 文件。先根据用户要求、页面清单和项目规则确定检查项，再记录实测结果。为每个页面、组件、初始状态和操作组合分配独立编号。

`plan.json` 示例

```json
{
  "build": "candidate-7",
  "cases": [{
    "id": "settings-tabs-hover",
    "required": true,
    "page": "设置",
    "component": "分类页签",
    "state": "第一项选中，浅色宽窗",
    "method": "pointer",
    "action": "将指针移到第二项",
    "expected": "第一项保持选中，第二项显示项目规定的悬停反馈"
  }]
}
```

`results.json` 示例

```json
[
  {
    "id": "settings-tabs-hover",
    "build": "candidate-7",
    "method": "pointer",
    "status": "pass",
    "actual": "第一项选中线保持可见，第二项文字加深，字框位置不变",
    "evidence": [{"observation": "检查者 A，第 7 次实测，设置页第二项悬停时的画面"}]
  }
]
```

```sh
node "<skill>/scripts/audit-report.mjs" plan.json results.json
```

- 以实际产物指纹填写 `build`。方法可选 `pointer`、`keyboard`、`touch`、`visual`、`measurement`、`assistive`。通过与失败均需记录匹配的方法、实测结果和证据。证据可以指向可定位的会话观察，也可用 `{"file":"captures/hover.png"}` 指向相对结果文件的非空文件。
- 每项默认必测。实测后记 `pass` 或 `fail`。缺少桌面、工具、权限或数据记 `blocked`，尚未执行记 `untested`。仅当计划已明确 `"required": false` 且产品确实不适用时才可记 `na`。后三种状态须填写 `reason`，缺失的结果自动计入未测。
- 新发现的入口先加入计划。复验沿用用例编号，每个构建、检查者和轮次各存一份结果。
- 退出码 0 表示至少有一项适用且所有适用项均记录通过。1 表示有失败、阻塞、未测或全部不适用。2 表示输入、编号、版本、方法或证据引用无效。
- 脚本只核对声明的覆盖和证据引用。人工核实页面清单是否完整、证据是否真实、画面是否合格，以及独立验收的人员与复验要求。
