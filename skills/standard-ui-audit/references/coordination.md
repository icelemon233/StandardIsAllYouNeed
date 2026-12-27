# 桌面协调

[控制权模块](../scripts/desktop-lease.mjs)协调接入同一状态目录的操作者。它不调用 UI，无法阻止用户或外部程序操作。遵守实际工具的定位、接管和结束规则。用户接管时暂停自动输入。

## 获取与调用

使用支持 `node:sqlite` 的 Node.js 环境，可用 Node.js 24。建议用独立、持久的 Node 会话保存凭据。受限的 UI 工具内只使用允许的接口。分开调用时在 Node 中登记，执行一次 UI 工具调用，返回后在 Node 中结清。

所有操作者核对模块导出的 `defaultStateDir` 指向同一位置。真实任务使用默认目录，只有隔离模块测试可传入独立的绝对 `stateDir`。模块无法加载、目录不一致或状态异常时暂停桌面操作，继续静态工作。

由实际操作者申请一次控制权，协调者不代领。将 `moduleFile` 设为脚本绝对路径。用 `runId`、`owner`、`buildId` 标识本轮、操作者和构建。完整 `grant` 仅留在操作者的私有运行上下文，禁止输出、交接或写入报告。

```js
const { pathToFileURL } = await import('node:url');
const lease = await import(pathToFileURL(moduleFile).href);
const grant = await lease.acquire({ runId, owner, buildId });
```

每次调用前执行 `const ticket = await lease.beginCall(grant)` 并等待成功。每张票只允许一次 UI 调用，内部动作串行。同一桌面的窗口、标签、隐藏窗口和自动截图均须串行。`status()` 和 `check(grant)` 仅用于诊断。

确认调用已返回且目标和结果可信时执行 `await lease.finishCall({ ...grant, ...ticket, outcome: 'ok' })`。产品出现可确认的失败时，正常结清调用并单独记录用例失败。结果不确定时按下节处理，禁止在 `finally` 中无条件结清或释放。

## 暂停与恢复

- 调用已返回但结果或目标不明，使用 `await lease.finishCall({ ...grant, ...ticket, outcome: 'uncertain', reason })` 结清并暂停。事后发现异常时使用 `await lease.block({ ...grant, reason })`。
- 无法确定调用是否返回时，使用 `block` 保留在途记录。等待原调用真正结束，按实际结果结清。超时、取消和窗口失去响应都不能证明操作已停止。
- 阻塞且无在途调用时，只允许恢复观察。按下列顺序登记、只读观察、结清。确认窗口、前台、构建及操作结果后，用本次观察凭据恢复。观察仍不可靠时继续按不确定结果处理。
- 系统模态可能不在窗口列表中。遇到授权、登录或人工接管时遵守工具规则，确认目标重新可用后才继续。每次进入阻塞都须重新观察。

```js
const probe = await lease.beginCall({ ...grant, observationOnly: true });
```

此时执行一次受支持的只读 UI 观察。确认观察已返回且可信，将新证据或私有引用赋给 `evidence` 后执行以下操作。

```js
const { observationId } = await lease.finishCall({ ...grant, ...probe, outcome: 'ok' });
await lease.resume({ ...grant, observationId, evidence });
```

## 交接与离线恢复

停止发出新操作，确认所有调用和可操作桌面的后台工作已经结束。持有者在正常状态执行 `await lease.release({ ...grant, callsSettled: true })`。接手者或改用其他构建的操作者重新申请并定位目标，重新核对前台和用例。不要复用他人的窗口句柄、元素编号、截图 ID 或坐标。

模块或运行内核重启后先用 `await lease.status()` 核对状态。空值表示无持有者，仍需申请后才能操作。数据库忙时等待并复查。保留 `desktop-control` 标记、数据库和异常文件，不清锁或改用其他目录。

只有独立证据确认操作者已停止、全部调用已结束时，才可离线恢复。记录确认依据，不能根据等待时长推断。

- 凭据完整且无在途记录时，向 `recover` 传入完整 `grant` 的字段、已核实的 `ownerStopped` 与 `callsSettled` 以及非空 `reason`。
- 凭据丢失、进程退出后留有在途记录或状态为 `legacy` 时，使用 `recoverStopped`，传入本次 `status()` 的 `snapshot`、两项停止确认和原因。存在在途记录时还须单独核实该调用已停止并提供 `pendingCallStopped`。
- 状态变化或归档中断时重新核实。恢复后复查状态，必要时以 `history()` 核对最近 20 次已完成的恢复。证据不足时保留阻塞。
