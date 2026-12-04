# Jupyter ZMQ Linger Implementation Plan

> **For agentic workers:** Inline superpowers:executing-plans, read-only independent reviewer only.

**Goal:** Closed channels cannot deliver old-key frames to endpoint replacements; real Python/R execution and cross-process R startup remain functional.
**Architecture:** Set zeromq.context.blocky=false before new enchannel sockets; preserve live sockets and existing explicit shutdown/retry guards.
**Tech Stack:** TypeScript, ZeroMQ/enchannel, Jupyter, Python ipykernel, /usr/local/bin/R IRkernel, Vitest, Electron.

- [x] Inspect fixed reference/local dependency and current channel. Real native TCP probe proves old pending frame survives close with default linger-1 and is absent with0. Interpreter metadata checked without formalApp config.
- [ ] Add `tests/kernel/run-zmq-residual.ts` and `tests/kernel/zmq-linger.test.ts`: actual attach to absent endpoints, fail handshake/explicit close, then lateRouter same shell endpoint, count valid old-key HMAC frames; existing vs new native linger values and child exit/signal checks. Run `npx vitest run --project node tests/kernel/zmq-linger.test.ts tests/kernel/channel.test.ts --maxWorkers=1` and record red before src edit.
- [ ] In src/kernel/channel.ts add dynamic import zeromq context to existing Promise.all and set context.blocky=false immediately before createMainChannel; no other source changes. Repeat true residual test and channel/startup unit neighbors, type/build; separate commits.
- [ ] Add/replay isolated real Python/R runner using explicit interpreter paths, private XDG/Jupyter/IPython roots and cleanup. Add explicit cross-process R starts with barrier, per-child output/PID/exit evidence, no inference from serial test. Stop owned children only.
- [ ] Appropriate real Notebook/exit desktop acceptance serially, independent review and verified corrections. Save failures, do not replace visual snapshots.
- [ ] Update report/history/remaining ledger/master plan; merge local main --no-ff/tree-equal, repeat appropriate tests/type/build/index/real runtime acceptance. Preserve branch/evidence; whole goal active.

追加经证据确认的任务：新增src/kernel/local-connection.ts分配/同时预留5个OS端口并写私有文件，返回config/path/cleanup；channel改用spawnteract.launchSpecFromConnectionInfo并接exit/error/启动异常清理；spikes/types声明和launch-port-retry mock按真实API更新。tests/kernel/local-connection.test.ts先缺模块红灯，真实并发R的HMAC失败是实际行为红例。新/旧retry断言仍最多3次且不发execute，随后重新跑全部3真实用例，两轮三host均须实际通过。
