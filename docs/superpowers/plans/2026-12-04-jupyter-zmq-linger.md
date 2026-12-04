# Jupyter ZMQ Linger Implementation Plan

> **For agentic workers:** Inline superpowers:executing-plans, read-only independent reviewer only.

**Goal:** Closed channels cannot deliver old-key frames to endpoint replacements; real Python/R execution and cross-process R startup remain functional.
**Architecture:** Set zeromq.context.blocky=false before new enchannel sockets; preserve live sockets and existing explicit shutdown/retry guards.
**Tech Stack:** TypeScript, ZeroMQ/enchannel, Jupyter, Python ipykernel, /usr/local/bin/R IRkernel, Vitest, Electron.

- [x] Inspect fixed reference/local dependency and current channel. Real native TCP probe proves old pending frame survives close with default linger-1 and is absent with0. Interpreter metadata checked without formalApp config.
- [x] Add `tests/kernel/run-zmq-residual.ts` and `tests/kernel/zmq-linger.test.ts`: actual attach to absent endpoints, fail handshake/explicit close, then lateRouter same shell endpoint, count valid old-key HMAC frames; existing vs new native linger values and child exit/signal checks. Run `npx vitest run --project node tests/kernel/zmq-linger.test.ts tests/kernel/channel.test.ts --maxWorkers=1` and record red before src edit.
- [x] In src/kernel/channel.ts add dynamic import zeromq context to existing Promise.all and set context.blocky=false immediately before createMainChannel; no other source changes. Repeat true residual test and channel/startup unit neighbors, type/build; separate commits.
- [x] Add/replay isolated real Python/R runner using explicit interpreter paths, private XDG/Jupyter/IPython roots and cleanup. Add explicit cross-process R starts with barrier, per-child output/PID/exit evidence, no inference from serial test. Stop owned children only.
- [x] Appropriate real Notebook/exit desktop acceptance serially, independent review and verified corrections. Save failures, do not replace visual snapshots.
- [x] Update report/history/remaining ledger/master plan; merge local main --no-ff/tree-equal, repeat appropriate tests/type/build/index/real runtime acceptance. Preserve branch/evidence; whole goal active.

追加经证据确认的任务：新增src/kernel/local-connection.ts分配/同时预留5个OS端口并写私有文件，返回config/path/cleanup；channel改用spawnteract.launchSpecFromConnectionInfo并接exit/error/启动异常清理；spikes/types声明和launch-port-retry mock按真实API更新。tests/kernel/local-connection.test.ts先缺模块红灯，真实并发R的HMAC失败是实际行为红例。新/旧retry断言仍最多3次且不发execute，随后重新跑全部3真实用例，两轮三host均须实际通过。

进展：真实旧key帧反例和并发R HMAC反例均闭环，追加独立OS端口私有连接文件；66项/类型重建、最终8真实内核15.05s、4不同桌面通过，独立38项/P2worker清理修正闭合。手动cell冷恢复共同内存基线边界单列，未宣称已实现；最终验证只保留已导出文件。完整Node/UI执行中，main待验。

最终分支：完整默认并发1旧SFTP100ms失败，原文件/生产未改；单文件15项及2worker完整776文件7589项通过、21条件跳过，407.58s。额外真实启动中停止7.0s通过，共5不同桌面，最终类型通过。8次提交待main合并复验；其余全目标不变。

8次提交以7face382合本地main，合并树c7466666与分支72088d07一致；main66相邻项、类型/完整重建/index、3项真实用例（8内核、两波3R）15.18s及5真实桌面21.1s全部通过。main4波cleanup均无强杀/超时且私有根删除，外层环境根也删除。保留分支/外部证据，F14s关闭；其余全部差异池和总goal active，不推送发布。
